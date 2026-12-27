import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { api, OFFLINE, type User } from './api';
import { countryName } from './countries';
import { COUNTRY_CODES } from './countryCodes';
import { CountrySelect, Field, field } from './SignInForm';
import { useAccount } from './store';
import { syncNow, useSync } from './sync';
import { localeTag, tr } from '@/i18n';

const btn = 'min-h-11 rounded-xl bg-surface-2 px-4 text-sm font-medium active:opacity-70 disabled:opacity-50';
const time = (ms: number) => new Date(ms).toLocaleTimeString(localeTag(), { hour: '2-digit', minute: '2-digit' });

/** The Account section of Settings: name, email confirmation, sync, sign out and delete. */
export function AccountSettings() {
  const user = useAccount((s) => s.user)!;
  const { update, signOut, deleteAccount } = useAccount.getState();
  const sync = useSync();
  const [name, setName] = useState(user.name);
  // An old record may hold a country no longer offered: it stays until the student chooses another.
  const listed = user.country && COUNTRY_CODES.includes(user.country) ? user.country : '';
  const [country, setCountry] = useState(listed);
  const [note, setNote] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [unsaved, setUnsaved] = useState(false);

  const rename = async (e: FormEvent) => {
    e.preventDefault();
    const r = await api<{ user: User }>('PATCH', '/api/auth/me', { name, ...(country && { country }) });
    if (r.data) update(r.data.user);
    setNote(r.data ? tr('Saved.') : r.status === 0 ? OFFLINE : r.error);
  };
  const resend = async () => {
    const r = await api('POST', '/api/auth/resend-verification');
    setNote(r.status === 200 ? tr('Sent to {0}. Check your spam folder too.', user.email) : r.status === 0 ? OFFLINE : r.error);
  };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-surface px-4 py-3">
        <p className="font-medium">{user.name}</p>
        <p className="text-sm break-all text-muted">{user.email}</p>
        {user.country && <p className="text-sm text-muted">{countryName(user.country)}</p>}
        <p className="mt-1 text-sm">
          {user.emailVerified ? (
            <span className="text-good">{tr('Email confirmed')}</span>
          ) : (
            <>
              <span className="text-warn">{tr('Email not confirmed yet.')}</span>{' '}
              <button type="button" onClick={resend} className="text-accent underline underline-offset-4">
                {tr('Send the link again')}
              </button>
            </>
          )}
        </p>
      </div>

      {(user.admin || !!user.reviewLevels?.length) && (
        <Link to="/review" className={`${btn} flex items-center justify-center`}>
          {tr('Review questions')}
        </Link>
      )}

      <form onSubmit={rename} className="space-y-3">
        <Field
          label={user.reviewLevels?.length ? tr('Your name (shown to the author with your reviews)') : tr('Your name (only shown to you)')}
        >
          {(id) => <input id={id} className={field} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />}
        </Field>
        <Field label={tr('Country (only counted in totals)')}>
          {(id) => <CountrySelect id={id} value={country} onChange={setCountry} required={!!listed} />}
        </Field>
        <button type="submit" className={`${btn} min-h-12`} disabled={name.trim() === user.name && country === listed}>
          {tr('Save')}
        </button>
      </form>
      {note && (
        <p className="text-sm text-muted" role="status">
          {note}
        </p>
      )}

      <div className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3">
        <p className="min-w-0 flex-1 text-sm text-muted" role="status">
          {sync.status === 'saving'
            ? tr('Saving your progress…')
            : sync.status === 'offline'
              ? tr('Offline: your progress is kept on this device and saved when you reconnect.')
              : sync.status === 'error'
                ? tr('Could not save your progress just now; it is kept on this device.')
                : sync.at
                  ? tr('Progress saved to your account at {0}.', time(sync.at))
                  : tr('Your progress is saved to your account as you go.')}
        </p>
        <button type="button" className={btn} onClick={() => void syncNow()} disabled={sync.status === 'saving'}>
          {tr('Sync now')}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={btn}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setUnsaved(!(await signOut()));
            setBusy(false);
          }}
        >
          {tr('Sign out')}
        </button>
        {!confirming && (
          <button type="button" className={`${btn} text-bad`} onClick={() => setConfirming(true)}>
            {tr('Delete account')}
          </button>
        )}
      </div>
      {unsaved && (
        <div className="rounded-2xl border border-bad/40 p-4" role="alert">
          <p className="text-sm leading-relaxed">
            {tr('Your latest answers could not be saved to your account. If you sign out now, they are deleted from this device.')}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={btn} onClick={() => setUnsaved(false)}>
              {tr('Stay signed in')}
            </button>
            <button
              type="button"
              className={`${btn} text-bad`}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await signOut(true);
              }}
            >
              {tr('Sign out anyway')}
            </button>
          </div>
        </div>
      )}
      {confirming && (
        <div className="rounded-2xl border border-bad/40 p-4" role="alert">
          <p className="text-sm leading-relaxed">
            {tr('This deletes your account and all the progress saved to it, on every device. It cannot be undone.')}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              className="min-h-11 rounded-xl bg-bad px-4 text-sm font-semibold text-bg disabled:opacity-50"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const problem = await deleteAccount();
                setBusy(false);
                if (problem) setNote(problem);
              }}
            >
              {tr('Delete permanently')}
            </button>
            <button type="button" className={btn} onClick={() => setConfirming(false)}>
              {tr('Cancel')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
