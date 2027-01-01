/** The server's side of /review: a reviewer's own verdicts, and for the owner everyone's, and the way in for a super admin. */
import { useState } from 'react';
import { Link } from 'react-router';
import { forgetOwnerPassword } from '@/features/account/ownerPassword';
import { useAccount } from '@/features/account/store';
import type { TeamReview } from './reviewLogic';
import { claimAdmin, useTeam } from './team';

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

/** After the password, once: a super admin account opens the owner's pages without it. */
export function ClaimAdmin() {
  const user = useAccount((s) => s.user);
  const [error, setError] = useState<string | null>(null);
  if (user?.admin) return null;
  return (
    <section className="rounded-2xl border border-border p-4" aria-label="Super admin">
      <h2 className="font-semibold">Super admin</h2>
      {user ? (
        <>
          <p className="mt-1 text-sm text-muted">
            Make <span className="break-all">{user.email}</span> a super admin: the Admin tab then opens every tool without the password
            wherever you are signed in, and you choose who else may use them.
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
            Make this account a super admin
          </button>
        </>
      ) : (
        <p className="mt-1 text-sm text-muted">Sign in to your own account, then come back here to make it a super admin.</p>
      )}
      {error && (
        <p className="mt-2 text-sm text-bad" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

/** For the owner: what the reviewers found, problems first. */
export function OwnerTeam({ reviews, onOpen }: { reviews: TeamReview[]; onOpen: (key: string) => void }) {
  const error = useTeam((s) => s.error);
  const superAdmin = useAccount((s) => !!s.user?.admin);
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
        {superAdmin && (
          <Link to="/admin/people" className="mt-2 inline-flex min-h-11 items-center text-sm text-accent underline underline-offset-4">
            Choose who can review
          </Link>
        )}
      </section>
      <ClaimAdmin />
    </>
  );
}
