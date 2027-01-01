/** For super admins: who may open which of the owner's tools, and review which levels (worker/reviews.ts). */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LEVELS } from '@/data/levels';
import { LEVEL_IDS, type LevelId } from '@/data/levels/types';
import { loadPeople, setPerson, type Person } from '@/features/review/team';
import { Page } from '@/ui/Page';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { PRIVILEGES, type Privilege } from '../../../worker/privileges';
import { BackToAdmin } from './BackToAdmin';

const PRIVILEGE_LABEL: Record<Privilege, string> = { suggestions: 'Suggestions', stats: 'Stats' };

function summary({ privileges, levels }: Pick<Person, 'privileges' | 'levels'>) {
  const parts = privileges.map((p) => PRIVILEGE_LABEL[p]);
  if (levels.length) parts.push(`Review (${levels.map((l) => LEVELS[l]?.name ?? l).join(', ')})`);
  return parts.join(', ');
}

function Ticks<T extends string>({
  legend,
  all,
  label,
  chosen,
  onChange,
}: {
  legend: string;
  all: readonly T[];
  label: (x: T) => string;
  chosen: T[];
  onChange: (next: T[]) => void;
}) {
  return (
    <fieldset className="flex flex-wrap gap-x-4 text-sm">
      <legend className="text-muted">{legend}</legend>
      {all.map((x) => (
        <label key={x} className="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            className="size-5 accent-accent"
            checked={chosen.includes(x)}
            onChange={(e) => onChange(all.filter((y) => (y === x ? e.target.checked : chosen.includes(y))))}
          />
          {label(x)}
        </label>
      ))}
    </fieldset>
  );
}

export function People() {
  useDocumentTitle('People');
  const [people, setPeople] = useState<Person[] | null>(null);
  const [email, setEmail] = useState('');
  const [privileges, setPrivileges] = useState<Privilege[]>([]);
  const [levels, setLevels] = useState<LevelId[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  /** Whether the ticks are those of someone listed, not ones made here. */
  const theirs = useRef(false);
  const emailRef = useRef<HTMLInputElement>(null);

  const show = (r: Awaited<ReturnType<typeof loadPeople>>) => {
    if (r.data) setPeople(r.data.people);
    setError(r.error);
    return !!r.data;
  };
  useEffect(() => {
    void loadPeople().then(show);
  }, []);

  /** Saving replaces all that someone has, so an address already listed brings its ticks with it, and takes them away again. */
  const choose = (value: string) => {
    setEmail(value);
    const known = people?.find((p) => p.email === value.trim().toLowerCase());
    if (!known && !theirs.current) return;
    theirs.current = !!known;
    setPrivileges(known?.privileges ?? []);
    setLevels(known?.levels ?? []);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setNote('');
    setBusy(true);
    const saved = show(await setPerson(email.trim(), levels, privileges));
    setBusy(false);
    if (!saved) return;
    setNote(`${email.trim()} now has: ${summary({ privileges, levels })}. The Admin tab appears when they next open the site.`);
    setEmail('');
    theirs.current = false;
    setPrivileges([]);
    setLevels([]);
  };

  const remove = async (p: Person) => {
    setNote('');
    if (!window.confirm(`Take away everything ${p.email} has? Any reviews they sent stay.`)) return;
    if (show(await setPerson(p.email, [], []))) setNote(`${p.email} has no admin tools now.`);
  };

  return (
    <Page>
      <BackToAdmin />
      <h1 className="mb-4 text-2xl font-semibold">People</h1>
      {people ? (
        <ul className="space-y-2 text-sm" aria-label="People with access">
          {people.map((p) => (
            <li key={p.email} className="flex items-center gap-1 rounded-2xl bg-surface py-2 pl-4">
              <div className="min-w-0 flex-1 py-1 pr-2">
                <p className="font-semibold break-words">{p.name}</p>
                <p className="break-all text-muted">{p.email}</p>
                <p>{p.superAdmin ? 'Super admin: everything' : summary(p)}</p>
              </div>
              {!p.superAdmin && (
                <>
                  <button
                    type="button"
                    className="min-h-11 shrink-0 px-2 text-accent"
                    aria-label={`Change ${p.email}`}
                    onClick={() => {
                      setNote('');
                      setError(null);
                      choose(p.email);
                      emailRef.current?.focus();
                    }}
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    className="min-h-11 min-w-11 shrink-0 text-muted"
                    aria-label={`Remove ${p.email}`}
                    onClick={() => void remove(p)}
                  >
                    ✕
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : (
        !error && <p className="text-muted">Loading…</p>
      )}

      <form onSubmit={save} className="mt-6 space-y-3 rounded-2xl border border-border p-4" aria-label="Give access">
        <h2 className="font-semibold">Give or change access</h2>
        <label className="block text-sm">
          <span className="text-muted">Email of their account</span>
          <input
            ref={emailRef}
            type="email"
            required
            value={email}
            onChange={(e) => choose(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-2 px-3 text-base text-text"
          />
        </label>
        <Ticks legend="Can open" all={PRIVILEGES} label={(p) => PRIVILEGE_LABEL[p]} chosen={privileges} onChange={setPrivileges} />
        <Ticks legend="Can review" all={LEVEL_IDS} label={(l) => LEVELS[l].name} chosen={levels} onChange={setLevels} />
        <p className="text-xs text-muted">
          Suggestions can include names and contact details. Stats are totals only. Reviewers send you what they find; only you mark a
          question reviewed.
        </p>
        <button
          type="submit"
          disabled={busy || !people || !email.trim() || !(levels.length + privileges.length)}
          className="min-h-11 w-full rounded-xl bg-accent font-semibold text-accent-ink disabled:opacity-40"
        >
          Save access
        </button>
      </form>
      {error && (
        <p className="mt-3 text-sm text-bad" role="alert">
          {error}
        </p>
      )}
      <p className="mt-3 text-sm text-muted" role="status">
        {note}
      </p>
    </Page>
  );
}
