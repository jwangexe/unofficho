import { Link, useLocation } from 'react-router';
import { useAccount } from './store';
import { currentLocale, tr } from '@/i18n';

const LONG = ['es', 'fr'].includes(currentLocale());

/** The header's account link: "Sign in" when signed out, "Signed in as {name}" (to Settings) when signed in. */
export function AccountButton() {
  const user = useAccount((s) => s.user);
  const { pathname, search } = useLocation();
  if (!user) {
    // Return to this page afterwards, unless this page is itself a sign-in step.
    const here = /^\/(signin|verify|reset)(\/|$)/.test(pathname) ? '/calc' : pathname + search;
    return (
      <Link
        to={`/signin?next=${encodeURIComponent(here)}`}
        className="ml-1 flex min-h-11 items-center rounded-lg bg-accent px-2.5 text-sm font-semibold whitespace-nowrap text-accent-ink active:opacity-80"
      >
        {/* The Spanish and French for this are too long for a small phone. */}
        <span className={LONG ? 'max-[399px]:hidden' : ''}>{tr('Sign in')}</span>
        {LONG && <span className="min-[400px]:hidden">{tr('Account')}</span>}
      </Link>
    );
  }
  return (
    <Link to="/settings" className="ml-1 flex min-h-11 min-w-0 flex-col justify-center text-right leading-tight">
      {/* A 320 px phone has room for the name only. */}
      <span className="hidden text-[0.6875rem] whitespace-nowrap text-muted min-[360px]:block">{tr('Signed in as')}</span>
      <span className="truncate text-sm font-medium sm:max-w-[10rem]">{user.name}</span>
    </Link>
  );
}
