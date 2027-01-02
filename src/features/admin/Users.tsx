/** For super admins: every account in a table, with filters, and an email to the ones ticked (worker/users.ts). */
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { LEVELS } from '@/data/levels';
import { LEVEL_IDS, type LevelId } from '@/data/levels/types';
import { countryName } from '@/features/account/countries';
import { send } from '@/features/review/team';
import { Page } from '@/ui/Page';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { MESSAGE_MAX, PER_SEND, SUBJECT_MAX } from '../../../worker/newsLimits';
import type { ListedUser } from '../../../worker/users';
import { BackToAdmin } from './BackToAdmin';
import { canEmail, filterUsers, NO_FILTERS, NONE, sortUsers, type Filters } from './userFilters';

const levelName = (id: string | null) => (id ? (LEVELS[id as LevelId]?.name ?? id) : '');
const country = (u: ListedUser) => (u.country ? countryName(u.country) : '');
const date = (at: number | string | null) =>
  at ? new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '–';
const people = (n: number) => (n === 1 ? '1 person' : `${n} people`);

const COLUMNS: { name: string; value: (u: ListedUser) => string | number | null; show: (u: ListedUser) => ReactNode; down?: boolean }[] = [
  { name: 'Name', value: (u) => u.name, show: (u) => u.name },
  { name: 'Email', value: (u) => u.email, show: (u) => u.email },
  { name: 'Confirmed', value: (u) => (u.confirmed ? 'Yes' : 'No'), show: (u) => (u.confirmed ? 'Yes' : 'No') },
  { name: 'Country', value: country, show: (u) => country(u) || '–' },
  // In the order of the levels, not the alphabet.
  { name: 'Level', value: (u) => LEVEL_IDS.indexOf(u.level as LevelId) + 1, show: (u) => levelName(u.level) || '–' },
  { name: 'Joined', value: (u) => u.createdAt, show: (u) => date(u.createdAt), down: true },
  { name: 'Last used', value: (u) => u.lastUsed, show: (u) => date(u.lastUsed), down: true },
  {
    name: 'Last emailed',
    value: (u) => u.emailedAt,
    show: (u) => (u.unsubscribed ? 'Unsubscribed' : date(u.emailedAt)),
    down: true,
  },
];

const field = 'mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-2 px-3 text-base text-text';

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: [value: string, name: string][];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block min-w-0 text-sm">
      <span className="text-muted">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={field}>
        <option value="">Any</option>
        {options.map(([v, name]) => (
          <option key={v} value={v}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Users() {
  useDocumentTitle('Users');
  const [users, setUsers] = useState<ListedUser[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState({ column: COLUMNS.findIndex((c) => c.name === 'Joined'), down: true });
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    void send<{ users: ListedUser[] }>('GET', '/api/admin/users').then((r) => {
      if (r.data) setUsers(r.data.users);
      setLoadError(r.error);
    });
  }, []);

  const shown = useMemo(() => sortUsers(filterUsers(users ?? [], filters), COLUMNS[sort.column]!.value, sort.down), [users, filters, sort]);
  const available = shown.filter(canEmail);
  // Only people on the screen: a tick hidden by a filter is not emailed.
  const chosen = available.filter((u) => ticked.has(u.id));
  const set = (key: keyof Filters) => (value: string) => setFilters((f) => ({ ...f, [key]: value }));
  const tick = (ids: string[], on: boolean) =>
    setTicked((t) => {
      const next = new Set(t);
      for (const id of ids)
        if (on) next.add(id);
        else next.delete(id);
      return next;
    });

  const countries = [...new Set((users ?? []).map((u) => u.country ?? NONE))]
    .map((c): [string, string] => [c, c === NONE ? 'Not given' : countryName(c)])
    .sort((a, b) => a[1].localeCompare(b[1], 'en-GB'));

  const onSent = (ids: string[]) => {
    const now = Date.now();
    setUsers((all) => all && all.map((u) => (ids.includes(u.id) ? { ...u, emailedAt: now } : u)));
    tick(ids, false);
  };

  return (
    <Page wide>
      <BackToAdmin />
      <h1 className="mb-4 text-2xl font-semibold">Users</h1>
      {loadError && (
        <p className="text-sm text-bad" role="alert">
          {loadError}
        </p>
      )}
      {!users && !loadError && <p className="text-muted">Loading…</p>}
      {users && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="group" aria-label="Filters">
            <label className="col-span-2 block text-sm sm:col-span-1">
              <span className="text-muted">Name or email</span>
              <input type="search" value={filters.search} onChange={(e) => set('search')(e.target.value)} className={field} />
            </label>
            <Choice label="Country" value={filters.country} options={countries} onChange={set('country')} />
            <Choice
              label="Level"
              value={filters.level}
              options={[...LEVEL_IDS.map((l): [string, string] => [l, LEVELS[l].name]), [NONE, 'Not known']]}
              onChange={set('level')}
            />
            <Choice
              label="Joined"
              value={filters.joined}
              options={[
                ['7', 'In the last 7 days'],
                ['30', 'In the last 30 days'],
              ]}
              onChange={set('joined')}
            />
            <Choice
              label="Last used"
              value={filters.used}
              options={[
                ['7', 'In the last 7 days'],
                ['30', 'In the last 30 days'],
                ['-30', 'Not in the last 30 days'],
              ]}
              onChange={set('used')}
            />
            <Choice
              label="Emails"
              value={filters.email}
              options={[
                ['can', 'Can be emailed'],
                ['never', 'Not emailed yet'],
                ['emailed', 'Emailed before'],
                ['unsubscribed', 'Unsubscribed'],
              ]}
              onChange={set('email')}
            />
            <Choice
              label="Address"
              value={filters.confirmed}
              options={[
                ['confirmed', 'Confirmed'],
                ['unconfirmed', 'Not confirmed'],
              ]}
              onChange={set('confirmed')}
            />
          </div>
          <div className="my-2 flex flex-wrap items-center gap-x-4 text-sm">
            <p role="status">
              {shown.length} of {users.length} shown, {chosen.length} selected
            </p>
            <button type="button" className="min-h-11 text-accent" onClick={() => setFilters(NO_FILTERS)}>
              Clear filters
            </button>
          </div>

          {/* Focusable, so the keyboard can scroll it. */}
          <div className="max-h-[65dvh] overflow-auto rounded-2xl bg-surface" role="region" aria-label="Accounts" tabIndex={0}>
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="sticky top-0 z-10 bg-surface-2">
                <tr>
                  <th className="p-0">
                    <label className="flex size-11 items-center justify-center">
                      <input
                        type="checkbox"
                        className="size-5 accent-accent"
                        aria-label="Select everyone shown who can be emailed"
                        disabled={!available.length}
                        checked={available.length > 0 && chosen.length === available.length}
                        ref={(el) => {
                          if (el) el.indeterminate = chosen.length > 0 && chosen.length < available.length;
                        }}
                        onChange={(e) =>
                          tick(
                            available.map((u) => u.id),
                            e.target.checked,
                          )
                        }
                      />
                    </label>
                  </th>
                  {COLUMNS.map((c, i) => (
                    <th key={c.name} className="p-0" aria-sort={sort.column !== i ? undefined : sort.down ? 'descending' : 'ascending'}>
                      <button
                        type="button"
                        className="min-h-11 px-3 font-semibold"
                        onClick={() => setSort((s) => ({ column: i, down: s.column === i ? !s.down : !!c.down }))}
                      >
                        {c.name}
                        {sort.column === i && <span aria-hidden> {sort.down ? '↓' : '↑'}</span>}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((u) => (
                  <tr key={u.id} className="border-t border-border">
                    <td className="p-0">
                      <label className="flex size-11 items-center justify-center">
                        <input
                          type="checkbox"
                          className="size-5 accent-accent disabled:opacity-40"
                          aria-label={`Select ${u.email}`}
                          disabled={!canEmail(u)}
                          checked={canEmail(u) && ticked.has(u.id)}
                          onChange={(e) => tick([u.id], e.target.checked)}
                        />
                      </label>
                    </td>
                    {COLUMNS.map((c) => (
                      <td key={c.name} className="max-w-72 truncate px-3">
                        {c.show(u)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {!shown.length && <p className="p-4 text-sm text-muted">Nobody matches these filters.</p>}
          </div>
          <Compose to={chosen} onSent={onSent} />
        </>
      )}
    </Page>
  );
}

function Compose({ to, onSent }: { to: ListedUser[]; onSent: (ids: string[]) => void }) {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const written = !!subject.trim() && !!message.trim();
  const post = (extra: object) => send<{ sent: string[] }>('POST', '/api/admin/email', { subject, message, ...extra });

  const run = async (work: () => Promise<void>) => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setNote('');
    setError(null);
    await work();
    sending.current = false;
    setBusy(false);
  };

  const test = () =>
    run(async () => {
      const r = await post({ test: true });
      setError(r.error);
      if (r.data) setNote('Test sent to you.');
    });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const unconfirmed = to.filter((u) => !u.confirmed).length;
    const warning = unconfirmed ? ` ${unconfirmed} of them never confirmed their address, so it may be wrong or someone else’s.` : '';
    if (!window.confirm(`Email “${subject.trim()}” to ${people(to.length)}?${warning} This cannot be undone.`)) return;
    // Confirmed addresses first, in case the daily limit is reached.
    const ids = [...to].sort((a, b) => Number(b.confirmed) - Number(a.confirmed)).map((u) => u.id);
    void run(async () => {
      let sent = 0;
      for (let i = 0; i < ids.length; i += PER_SEND) {
        setNote(`Sending… ${sent} of ${ids.length}`);
        const r = await post({ ids: ids.slice(i, i + PER_SEND) });
        if (!r.data) {
          setError(`${r.error} The ${ids.length - i} not sent are still selected.`);
          break;
        }
        sent += r.data.sent.length;
        onSent(r.data.sent);
      }
      setNote(`Sent to ${people(sent)}.`);
    });
  };

  return (
    <form onSubmit={submit} className="mt-6 max-w-xl space-y-3 rounded-2xl border border-border p-4" aria-label="Email">
      <h2 className="font-semibold">Email the people selected</h2>
      <label className="block text-sm">
        <span className="text-muted">Subject</span>
        <input required maxLength={SUBJECT_MAX} value={subject} onChange={(e) => setSubject(e.target.value)} className={field} />
      </label>
      <label className="block text-sm">
        <span className="text-muted">Message</span>
        <textarea
          required
          rows={8}
          maxLength={MESSAGE_MAX}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={`${field} py-2`}
        />
      </label>
      <p className="text-xs text-muted">
        {'{name}'} becomes each person’s name, and web addresses become links. Everyone gets their own email, with an unsubscribe link, and
        cannot see who else did. Resend’s free plan sends 100 emails a day, sign-up and password emails included.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy || !written}
          onClick={() => void test()}
          className="min-h-11 rounded-xl border border-border px-4 font-semibold disabled:opacity-40"
        >
          Send me a test
        </button>
        <button
          type="submit"
          disabled={busy || !written || !to.length}
          className="min-h-11 flex-1 rounded-xl bg-accent px-4 font-semibold text-accent-ink disabled:opacity-40"
        >
          Email {people(to.length)}
        </button>
      </div>
      {error && (
        <p className="text-sm text-bad" role="alert">
          {error}
        </p>
      )}
      <p className="text-sm text-muted" role="status">
        {note}
      </p>
    </form>
  );
}
