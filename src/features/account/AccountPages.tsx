import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { Page } from '@/ui/Page';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { api, OFFLINE, type User } from './api';
import { Field, field, primary, SignInForm } from './SignInForm';
import { useAccount } from './store';

const link = 'text-accent underline underline-offset-4';
const nextOf = (params: URLSearchParams) => {
  const n = params.get('next');
  return n && /^\/(?![/\\])/.test(n) ? n : '/calc';
};

/** /signin: where Google sign-in returns on failure, and a page to link to. */
export function SignInPage() {
  useDocumentTitle('Sign in');
  const [params] = useSearchParams();
  const user = useAccount((s) => s.user);
  const next = nextOf(params);
  if (user) return <Navigate to={next} replace />;
  return (
    <Page title="Sign in">
      <SignInForm
        next={next}
        initialError={params.get('error') === 'google' ? 'Google sign-in did not finish. Try again, or use your email.' : undefined}
      />
    </Page>
  );
}

/** /verify?token=…: the link in the confirmation email. */
export function VerifyPage() {
  useDocumentTitle('Confirm your email');
  const [params] = useSearchParams();
  const [state, setState] = useState<'working' | 'done' | string>('working');
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    void api('POST', '/api/auth/verify', { token: params.get('token') }).then((r) => {
      setState(r.status === 200 ? 'done' : r.status === 0 ? OFFLINE : (r.error ?? 'Something went wrong.'));
      if (r.status === 200) void useAccount.getState().refresh();
    });
  }, [params]);
  return (
    <Page title="Confirm your email">
      <p className="leading-relaxed" role="status">
        {state === 'working' ? 'Confirming…' : state === 'done' ? 'Thanks, your email is confirmed.' : state}
      </p>
      {state !== 'working' && (
        <p className="mt-4">
          <Link to="/calc" className={link}>
            Start practising
          </Link>
        </p>
      )}
    </Page>
  );
}

/** /reset?token=…: the link in the password-reset email. */
export function ResetPage() {
  useDocumentTitle('Choose a new password');
  const [params] = useSearchParams();
  const signedIn = useAccount((s) => s.signedIn);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await api<{ user: User }>('POST', '/api/auth/reset', { token: params.get('token'), password });
    setBusy(false);
    if (!r.data) return setError(r.status === 0 ? OFFLINE : r.error);
    await signedIn(r.data.user);
    setDone(true);
  };

  if (done) return <Navigate to="/calc" replace />;
  return (
    <Page title="Choose a new password">
      <form onSubmit={submit} className="space-y-3">
        <Field label="New password">
          {(id) => (
            <input
              id={id}
              className={field}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
          )}
        </Field>
        <p className="text-xs text-muted">At least 8 characters. You'll be signed out everywhere else.</p>
        {error && (
          <p className="text-sm text-bad" role="alert">
            {error}{' '}
            <Link to="/signin" className={link}>
              Ask for a new link
            </Link>
          </p>
        )}
        <button type="submit" className={primary} disabled={busy}>
          Save and sign in
        </button>
      </form>
    </Page>
  );
}
