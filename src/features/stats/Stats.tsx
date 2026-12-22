/**
 * The owner's stats (/stats, not linked anywhere): how many students, where from, how long they use the app, and what they
 * practise. Totals only: the Worker never sends names or emails (worker/stats.ts). Behind the same ADMIN_TOKEN as /inbox.
 * The last totals are kept on the device, so the page opens at once and updates itself.
 */
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { LEVELS } from '@/data/levels';
import type { LevelId } from '@/data/levels/types';
import { countryName } from '@/features/account/countries';
import { Page } from '@/ui/Page';
import { useDocumentTitle } from '@/ui/useDocumentTitle';

const TOKEN_KEY = 'unofficho.inboxToken';

interface Stats {
  generatedAt: number;
  users: { total: number; confirmed: number; google: number; password: number; new7: number; new30: number };
  signupsByWeek: { week: string; n: number }[];
  countries: { country: string | null; users: number; active30: number; minutes30: number }[];
  active: { day1: number; day7: number; day30: number };
  time: {
    totalMinutes: number;
    minutes7: number;
    minutes30: number;
    perActiveUser30: number;
    daily: { day: string; minutes: number; users: number }[];
  };
  practice: { answers: number; answered7: number; sections: Record<string, number>; levels: Record<string, number> };
}

const SECTION_NAMES: Record<string, string> = { calc: 'Calculations', reagents: 'Reagents', book: 'Book' };
const levelName = (id: string) => (id === 'none' ? 'Not chosen' : (LEVELS[id as LevelId]?.name ?? id));
const n = (v: number) => v.toLocaleString('en-GB');
const hours = (minutes: number) => (minutes < 120 ? `${n(minutes)} min` : `${n(Math.round(minutes / 6) / 10)} h`);
const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

const readToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
};

/** The last totals seen here. Change the key if `Stats` changes shape, so that old ones are not shown. */
const LAST_KEY = 'unofficho.stats.1';
const readLast = (): Stats | null => {
  try {
    return JSON.parse(localStorage.getItem(LAST_KEY) ?? 'null') as Stats | null;
  } catch {
    return null;
  }
};

type State = { kind: 'loading' } | { kind: 'locked'; error: string } | { kind: 'ready'; stats: Stats; updating: boolean; error: string };

export default function StatsPage() {
  useDocumentTitle('Stats');
  const [state, setState] = useState<State>(() => {
    const last = readToken() ? readLast() : null;
    return last ? { kind: 'ready', stats: last, updating: true, error: '' } : { kind: 'loading' };
  });

  const load = useCallback(async (token: string) => {
    if (!token) return setState({ kind: 'locked', error: '' });
    setState((s) => (s.kind === 'ready' ? { ...s, updating: true, error: '' } : s));
    // Totals already on screen stay there if the server cannot be reached.
    const failed = (error: string) => setState((s) => (s.kind === 'ready' ? { ...s, updating: false, error } : { kind: 'locked', error }));
    try {
      const res = await fetch('/api/admin/stats', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const stats = (await res.json()) as Stats;
        try {
          localStorage.setItem(TOKEN_KEY, token);
          localStorage.setItem(LAST_KEY, JSON.stringify(stats));
        } catch {
          // Kept for this visit only.
        }
        return setState({ kind: 'ready', stats, updating: false, error: '' });
      }
      if (res.status === 401) {
        try {
          localStorage.removeItem(LAST_KEY);
        } catch {
          // Nothing was kept.
        }
        return setState({ kind: 'locked', error: 'Wrong password.' });
      }
      failed(res.status === 503 ? 'Set the ADMIN_TOKEN secret on Cloudflare first.' : 'The server could not count just now.');
    } catch {
      failed('Could not reach the server.');
    }
  }, []);

  useEffect(() => {
    void load(readToken());
  }, [load]);

  return (
    <Page title="Stats">
      {state.kind === 'loading' && <p className="text-muted">Counting…</p>}
      {state.kind === 'locked' && <Gate error={state.error} onSubmit={load} />}
      {state.kind === 'ready' && (
        <Report stats={state.stats} updating={state.updating} error={state.error} onRefresh={() => void load(readToken())} />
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

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-2xl bg-surface px-4 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      {note && <p className="text-xs text-muted">{note}</p>}
    </div>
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

/** Thin columns, one per day or week, with the busiest labelled; the same figures are in the table underneath. */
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
        <Tile label="Students" value={n(s.users.total)} note={`${n(s.users.new7)} new this week, ${n(s.users.new30)} this month`} />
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

      <Section title="Sign-ups per week">
        <Bars
          label="Week starting"
          unit={(v) => `${n(v)} ${v === 1 ? 'student' : 'students'}`}
          rows={s.signupsByWeek.map((w) => ({ key: w.week, label: shortDate(w.week), value: w.n }))}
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
