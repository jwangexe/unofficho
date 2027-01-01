/**
 * The owner's stats (/stats, from the Admin tab): how many students, where from, how long they use the app, and what they
 * practise. Totals only: the Worker never sends names or emails (worker/stats.ts). For an account with the 'stats' privilege, or with the same password as /inbox.
 * The last totals are kept on the device, so the page opens at once and updates itself.
 */
import { readOwnerPassword } from '@/features/account/ownerPassword';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { LEVELS } from '@/data/levels';
import type { LevelId } from '@/data/levels/types';
import { useAccount } from '@/features/account/store';
import { can } from '@/features/admin/access';
import { BackToAdmin } from '@/features/admin/BackToAdmin';
import { countryName } from '@/features/account/countries';
import { Page } from '@/ui/Page';
import { Tile } from './Tile';
import { fetchStats, forgetLast, hours, n, readLast, type Stats } from './totals';
import { useDocumentTitle } from '@/ui/useDocumentTitle';

const SECTION_NAMES: Record<string, string> = { calc: 'Calculations', reagents: 'Reagents', book: 'Book' };
const SOURCE_NAMES: Record<string, string> = {
  peers: 'Friends or classmates',
  teacher: 'Teacher',
  linkedin: 'LinkedIn',
  instagram: 'Instagram',
  x: 'X',
  discord: 'Discord',
  reddit: 'Reddit',
  search: 'Search engine',
  other: 'Somewhere else',
};
const levelName = (id: string) => (id === 'none' ? 'Not chosen' : (LEVELS[id as LevelId]?.name ?? id));
const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

type State = { kind: 'loading' } | { kind: 'locked'; error: string } | { kind: 'ready'; stats: Stats; updating: boolean; error: string };

export default function StatsPage() {
  useDocumentTitle('Stats');
  const admin = useAccount((s) => can(s.user, 'stats'));
  const [state, setState] = useState<State>(() => {
    const last = readOwnerPassword() || admin ? readLast() : null;
    return last ? { kind: 'ready', stats: last, updating: true, error: '' } : { kind: 'loading' };
  });

  const load = useCallback(
    async (token: string) => {
      if (!token && !admin) {
        forgetLast();
        // Keep the reason, if the server gave one before this device heard that the account had changed.
        return setState((s) => (s.kind === 'locked' ? s : { kind: 'locked', error: '' }));
      }
      setState((s) => (s.kind === 'ready' ? { ...s, updating: true, error: '' } : s));
      // Totals already on screen stay there if the server cannot be reached.
      const failed = (error: string) =>
        setState((s) => (s.kind === 'ready' ? { ...s, updating: false, error } : { kind: 'locked', error }));
      const got = await fetchStats(token);
      if (got.ok) return setState({ kind: 'ready', stats: got.stats, updating: false, error: '' });
      if (got.status === 401)
        return setState({ kind: 'locked', error: token ? 'Wrong password.' : 'This account can no longer see stats.' });
      failed(
        got.status === null
          ? 'Could not reach the server.'
          : got.status === 503
            ? 'Set the ADMIN_TOKEN secret on Cloudflare first.'
            : 'The server could not count just now.',
      );
    },
    [admin],
  );

  useEffect(() => {
    void load(readOwnerPassword());
  }, [load]);

  return (
    <Page>
      <BackToAdmin />
      <h1 className="mb-4 text-2xl font-semibold">Stats</h1>
      {state.kind === 'loading' && <p className="text-muted">Counting…</p>}
      {state.kind === 'locked' && <Gate error={state.error} onSubmit={load} />}
      {state.kind === 'ready' && (
        <Report stats={state.stats} updating={state.updating} error={state.error} onRefresh={() => void load(readOwnerPassword())} />
      )}
    </Page>
  );
}

function Gate({ error, onSubmit }: { error: string; onSubmit: (token: string) => Promise<void> }) {
  const [draft, setDraft] = useState('');
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (draft) void onSubmit(draft);
      }}
    >
      {error && (
        <p className="text-sm text-bad" role="alert">
          {error}
        </p>
      )}
      <label className="block text-sm">
        <span className="text-muted">Password (the same ADMIN_TOKEN as the suggestions inbox)</span>
        <input
          type="password"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          autoComplete="current-password"
          className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-2 px-3 text-base text-text"
        />
      </label>
      <button
        type="submit"
        disabled={!draft}
        className="min-h-11 w-full rounded-xl bg-accent font-semibold text-accent-ink disabled:opacity-40"
      >
        Show stats
      </button>
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2" aria-label={title}>
      <h2 className="pt-2 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Thin columns, one per day, with the busiest labelled; the same figures are in the table underneath. */
function Bars({
  rows,
  label,
  unit,
}: {
  rows: { key: string; label: string; value: number }[];
  label: string;
  unit: (v: number) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const busiest = rows.reduce((a, r) => (r.value > a.value ? r : a), rows[0]!);
  return (
    <div className="rounded-2xl bg-surface p-4">
      <div className="flex h-28 items-end gap-0.5" aria-hidden>
        {rows.map((r) => (
          <div key={r.key} className="flex h-full flex-1 items-end" title={`${r.label}: ${unit(r.value)}`}>
            <div
              className="w-full rounded-t-sm bg-accent"
              style={{ height: r.value ? `${Math.max(3, (r.value / max) * 100)}%` : '1px', opacity: r.value ? 1 : 0.3 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted" aria-hidden>
        <span>{rows[0]?.label}</span>
        <span>{rows.at(-1)?.label}</span>
      </div>
      <p className="mt-2 text-sm text-muted">
        Busiest: {busiest.label}, {unit(busiest.value)}.
      </p>
      <details className="mt-2 text-sm">
        <summary className="flex min-h-11 cursor-pointer items-center text-accent">Show as a table</summary>
        <table className="w-full tabular-nums">
          <thead>
            <tr className="text-left text-muted">
              <th className="py-1 font-normal">{label}</th>
              <th className="py-1 text-right font-normal">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t border-border">
                <td className="py-1">{r.label}</td>
                <td className="py-1 text-right">{unit(r.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

function Report({ stats: s, updating, error, onRefresh }: { stats: Stats; updating: boolean; error: string; onRefresh: () => void }) {
  const at = new Date(s.generatedAt);
  const time = at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const counted = at.toDateString() === new Date().toDateString() ? time : `${time}, ${shortDate(at.toLocaleDateString('en-CA'))}`;
  const levels = Object.entries(s.practice.levels).sort((a, b) => b[1] - a[1]);
  const sections = Object.entries(s.practice.sections).sort((a, b) => b[1] - a[1]);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-sm text-muted" role="status">
          Totals only, no names or emails. Counted at {counted}.{updating && ' Updating…'}
          {error && <span className="text-bad"> {error}</span>}
        </p>
        <button
          type="button"
          onClick={onRefresh}
          disabled={updating}
          className="min-h-11 rounded-xl bg-surface-2 px-4 text-sm font-medium active:opacity-70 disabled:opacity-40"
        >
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Tile label="Students" value={n(s.users.total)} note={`${n(s.users.new1)} new today, ${n(s.users.new30)} this month`} />
        <Tile label="Active today" value={n(s.active.day1)} note={`${n(s.active.day7)} this week, ${n(s.active.day30)} this month`} />
        <Tile label="Time this week" value={hours(s.time.minutes7)} note={`${hours(s.time.minutes30)} this month`} />
        <Tile label="Per active student" value={`${n(s.time.perActiveUser30)} min`} note="Average over 30 days" />
        <Tile label="Answers" value={n(s.practice.answers)} note={`${n(s.practice.answered7)} students answered this week`} />
        <Tile label="Time in total" value={hours(s.time.totalMinutes)} />
      </div>

      <Section title="Time in the app, last 30 days">
        <Bars
          label="Day"
          unit={(v) => `${n(v)} min`}
          rows={s.time.daily.map((d) => ({ key: d.day, label: shortDate(d.day), value: d.minutes }))}
        />
      </Section>

      <Section title="Countries">
        <div className="overflow-x-auto rounded-2xl bg-surface px-4 py-2">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1 font-normal">Country</th>
                <th className="py-1 text-right font-normal">Students</th>
                <th className="py-1 text-right font-normal">Active, 30 days</th>
                <th className="py-1 text-right font-normal">Time, 30 days</th>
              </tr>
            </thead>
            <tbody>
              {s.countries.map((c) => (
                <tr key={c.country ?? 'none'} className="border-t border-border">
                  <td className="py-1.5 pr-2">{c.country ? countryName(c.country) : 'Not given'}</td>
                  <td className="py-1.5 text-right">{n(c.users)}</td>
                  <td className="py-1.5 text-right">{n(c.active30)}</td>
                  <td className="py-1.5 text-right">{hours(c.minutes30)}</td>
                </tr>
              ))}
              {s.countries.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-2 text-muted">
                    No students yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="How they found UnoffIChO">
        <ul className="space-y-1 rounded-2xl bg-surface px-4 py-3 text-sm">
          {s.heard.sources.map(({ source, users }) => (
            <li key={source}>
              {SOURCE_NAMES[source] ?? source}: {n(users)}
            </li>
          ))}
          <li className="text-muted">
            {s.heard.answered === 0 ? 'No answers yet.' : `${n(s.heard.answered)} answered. They can choose more than one.`}
          </li>
        </ul>
      </Section>

      <Section title="New students per day, last 30 days">
        <Bars
          label="Day"
          unit={(v) => `${n(v)} ${v === 1 ? 'student' : 'students'}`}
          rows={s.signupsByDay.map((d) => ({ key: d.day, label: shortDate(d.day), value: d.n }))}
        />
      </Section>

      <Section title="Accounts">
        <ul className="space-y-1 rounded-2xl bg-surface px-4 py-3 text-sm">
          <li>
            Email confirmed: {n(s.users.confirmed)} of {n(s.users.total)}
          </li>
          <li>Signs in with Google: {n(s.users.google)}</li>
          <li>Has a password: {n(s.users.password)}</li>
        </ul>
      </Section>

      <Section title="Practice">
        <ul className="space-y-1 rounded-2xl bg-surface px-4 py-3 text-sm">
          {sections.map(([k, v]) => (
            <li key={k}>
              {SECTION_NAMES[k] ?? k}: {n(v)} answers
            </li>
          ))}
          {sections.length === 0 && <li className="text-muted">No answers saved yet.</li>}
        </ul>
        <h3 className="pt-1 text-sm font-semibold">Levels chosen</h3>
        <ul className="space-y-1 rounded-2xl bg-surface px-4 py-3 text-sm">
          {levels.map(([k, v]) => (
            <li key={k}>
              {levelName(k)}: {n(v)} {v === 1 ? 'student' : 'students'}
            </li>
          ))}
          {levels.length === 0 && <li className="text-muted">No progress saved yet.</li>}
        </ul>
      </Section>
    </div>
  );
}
