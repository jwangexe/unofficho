/** The server's side of /review: a reviewer's own verdicts, and for the owner everyone's, with who may review what. */
import { useEffect, useState, type FormEvent } from 'react';
import { LEVELS } from '@/data/levels';
import { LEVEL_IDS, type LevelId } from '@/data/levels/types';
import { forgetOwnerPassword } from '@/features/account/ownerPassword';
import { useAccount } from '@/features/account/store';
import type { TeamReview } from './reviewLogic';
import { claimAdmin, loadPeople, setPerson, useTeam, type Person } from './team';

const btn = 'min-h-11 rounded-xl bg-surface-2 px-3 text-sm disabled:opacity-40';
const levelNames = (levels: readonly LevelId[]) => levels.map((l) => LEVELS[l]?.name ?? l).join(', ');

function ReviewList({
  onRemove,
  reviews,
  remove,
  label,
  onOpen,
}: {
  reviews: TeamReview[];
  remove: string;
  label: string;
  onOpen: (key: string) => void;
  onRemove?: () => void;
}) {
  return (
    <ul className="mt-2 space-y-1 text-sm" aria-label={label}>
      {reviews.map((r) => (
        <li key={r.id} className="flex items-start gap-2 rounded-lg bg-surface-2 py-1 pl-2">
          <div className="min-w-0 flex-1 py-1">
            <button type="button" onClick={() => onOpen(r.key)} className="min-h-6 text-left font-semibold underline underline-offset-4">
              {r.verdict === 'ok' ? '✓' : '✗'} {r.title}
            </button>
            {r.by && (
              <p className="text-xs break-all text-muted">
                {r.by} ({r.email}), {new Date(r.at).toLocaleDateString('en-GB')}
              </p>
            )}
            {r.note && <p className="whitespace-pre-wrap">{r.note}</p>}
            {r.instance?.myAnswer && (
              <p className="text-xs text-muted">
                Their answer {r.instance.myAnswer}; the app’s {r.instance.reference}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              onRemove?.();
              void useTeam.getState().remove(r.id);
            }}
            aria-label={`${remove} the review of ${r.title}`}
            className="min-h-11 min-w-11 shrink-0 text-muted"
          >
            ✕
          </button>
        </li>
      ))}
    </ul>
  );
}

/** A reviewer's own verdicts. Removing one puts its question back in the queue. */
export function MyReviews({ onOpen, onRemove }: { onOpen: (key: string) => void; onRemove: () => void }) {
  const { reviews, error } = useTeam();
  if (!reviews) return null;
  return (
    <section className="rounded-2xl border border-border p-4" aria-label="Your reviews">
      <h2 className="font-semibold">Your reviews: {reviews.length}</h2>
      <p className="mt-1 text-xs text-muted">Sent to the author as you go. Remove one to check its question again.</p>
      {error && (
        <p className="mt-2 text-sm text-bad" role="alert">
          {error}
        </p>
      )}
      <ReviewList reviews={reviews} remove="Remove" label="Your verdicts" onOpen={onOpen} onRemove={onRemove} />
    </section>
  );
}

/** After the password, once: an admin account opens the owner's pages without it. */
export function ClaimAdmin() {
  const user = useAccount((s) => s.user);
  const [error, setError] = useState<string | null>(null);
  if (user?.admin) return null;
  return (
    <section className="rounded-2xl border border-border p-4" aria-label="Admin account">
      <h2 className="font-semibold">Admin account</h2>
      {user ? (
        <>
          <p className="mt-1 text-sm text-muted">
            Make <span className="break-all">{user.email}</span> an admin: /review, /inbox and /stats then open without the password
            wherever you are signed in.
          </p>
          <button
            type="button"
            className="mt-3 min-h-11 rounded-xl bg-accent px-3 text-sm font-semibold text-accent-ink"
            onClick={async () => {
              const r = await claimAdmin();
              if (r.data) {
                useAccount.getState().update(r.data.user);
                // The account opens these pages now, and is signed out of; a password left here would not be.
                forgetOwnerPassword();
              }
              setError(r.error);
            }}
          >
            Make this account an admin
          </button>
        </>
      ) : (
        <p className="mt-1 text-sm text-muted">Sign in to your own account, then come back here to make it an admin.</p>
      )}
      {error && (
        <p className="mt-2 text-sm text-bad" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

function People() {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [email, setEmail] = useState('');
  const [levels, setLevels] = useState<LevelId[]>(['gcse']);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const show = (r: Awaited<ReturnType<typeof loadPeople>>) => {
    if (r.data) setPeople(r.data.people);
    setError(r.error);
    return !!r.data;
  };
  useEffect(() => {
    void loadPeople().then(show);
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setNote('');
    if (!show(await setPerson(email.trim(), levels))) return;
    setNote(`${email.trim()} can now review ${levelNames(levels)}. Send them to /review.`);
    setEmail('');
  };

  return (
    <section className="rounded-2xl border border-border p-4" aria-label="Reviewers">
      <h2 className="font-semibold">Reviewers</h2>
      <p className="mt-1 text-xs text-muted">
        They see only questions at their levels. What they find comes to you: only you mark a question reviewed.
      </p>
      <ul className="mt-2 space-y-1 text-sm">
        {people?.map((p) => (
          <li key={p.email} className="flex items-center gap-2 rounded-lg bg-surface-2 pl-2">
            <span className="min-w-0 flex-1 py-1">
              {p.name} <span className="break-all text-muted">({p.email})</span>: {levelNames(p.levels)}
            </span>
            <button
              type="button"
              className="min-h-11 shrink-0 px-3 text-muted"
              aria-label={`Remove ${p.email}`}
              onClick={async () => {
                setNote('');
                if (window.confirm(`Stop ${p.email} reviewing? The reviews they sent stay.`)) show(await setPerson(p.email, []));
              }}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={save} className="mt-3 space-y-2">
        <label className="block text-sm">
          <span className="text-muted">Email of their account</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-2 px-3 text-base text-text"
          />
        </label>
        <fieldset className="flex flex-wrap gap-x-4 text-sm">
          <legend className="text-muted">Can review</legend>
          {LEVEL_IDS.map((l) => (
            <label key={l} className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                className="size-5 accent-accent"
                checked={levels.includes(l)}
                onChange={(e) => setLevels(LEVEL_IDS.filter((x) => (x === l ? e.target.checked : levels.includes(x))))}
              />
              {LEVELS[l].name}
            </label>
          ))}
        </fieldset>
        <button type="submit" disabled={!email.trim() || !levels.length} className={btn}>
          Save reviewer
        </button>
      </form>
      {error && (
        <p className="mt-2 text-sm text-bad" role="alert">
          {error}
        </p>
      )}
      <p className="mt-2 text-sm text-muted" role="status">
        {note}
      </p>
    </section>
  );
}

/** For the owner: what the reviewers found, problems first, then who they are. */
export function OwnerTeam({ reviews, onOpen }: { reviews: TeamReview[]; onOpen: (key: string) => void }) {
  const error = useTeam((s) => s.error);
  const problems = reviews.filter((r) => r.verdict === 'problem');
  const ok = reviews.filter((r) => r.verdict === 'ok');
  return (
    <>
      <section className="rounded-2xl border border-border p-4" aria-label="From reviewers">
        <h2 className="font-semibold">
          From reviewers: {problems.length} {problems.length === 1 ? 'problem' : 'problems'}, {ok.length} correct
        </h2>
        <p className="mt-1 text-xs text-muted">
          In the export below too. Remove a problem once it is fixed, and its question goes back to the reviewer. One they find correct
          leaves this list when you mark it reviewed.
        </p>
        {error && (
          <p className="mt-2 text-sm text-bad" role="alert">
            {error}
          </p>
        )}
        <ReviewList reviews={[...problems, ...ok]} remove="Remove" label="Reviewers’ verdicts" onOpen={onOpen} />
      </section>
      <People />
      <ClaimAdmin />
    </>
  );
}
