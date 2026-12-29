import { lazy, Suspense, useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { Logo } from '@/ui/Logo';
import { LanguageButton } from '@/ui/LanguageSelect';
import { GearIcon, InfoIcon, MoonIcon, SunIcon } from '@/ui/icons';
import { LevelPicker } from '@/features/level/LevelPicker';
import { useLevelStore } from '@/features/level/store';
import { ACCOUNT_ROUTE, useAccount } from '@/features/account/store';
import { startSync } from '@/features/account/sync';
import { startUsage } from '@/features/account/usage';
import { useFullScreen } from '@/features/calc/view';
import { AccountButton } from '@/features/account/AccountButton';
import { CountryPrompt } from '@/features/account/CountryPrompt';
import { SuggestButton, SuggestSheet } from '@/features/feedback/Suggest';
import { FireworksSwitch } from '@/features/fireworks/FireworksSwitch';
import { fireworksAt } from '@/features/fireworks/season';
import { useFireworks } from '@/features/fireworks/store';
import { useToday } from '@/features/fireworks/useToday';
import { PublicSnowSwitch } from '@/features/snow/PublicSnowSwitch';
import { snowSeason } from '@/features/snow/season';
import { useSnow } from '@/features/snow/store';
import { HEADER_BUTTON } from './headerButton';
import { Optional } from './LoadFailed';
import { TabBar } from './TabBar';
import { useTheme } from './theme';
import { tr } from '@/i18n';

const Snow = lazy(() => import('@/features/snow/Snow'));
const Fireworks = lazy(() => import('@/features/fireworks/Fireworks'));

/** Pages whose content depends on the level: the picker covers them until one is chosen. Others (About, guides, a 404) read fine without. */
const PICKER = /^\/($|learn|calc|reagents|book|progress)/;

export function Layout() {
  const { theme, toggle } = useTheme();
  const { loaded, level, load } = useLevelStore();
  useEffect(() => void load(), [load]);
  useEffect(startSync, []);
  useEffect(startUsage, []);
  const { pathname } = useLocation();
  // Signing in comes first: no level picker over the sign-in form.
  const signedOut = useAccount((s) => s.user === null);
  const picker = loaded && level === null && PICKER.test(pathname) && !(signedOut && ACCOUNT_ROUTE.test(pathname));
  const full = useFullScreen((s) => s.on);
  // The fireworks and the snow start and stop at midnight.
  useToday();
  const fireworks = useFireworks((s) => s.on) && fireworksAt(pathname);
  // One effect at a time: two full screens of it are a lot to look at, and for a phone to draw.
  const snow = useSnow((s) => s.on) && snowSeason() && !fireworks;
  // The pages share one scroller: start each new page at its top, not where the last one was left.
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    mainRef.current?.scrollTo?.(0, 0);
  }, [pathname]);
  return (
    <>
      <div className="flex h-dvh flex-col" inert={picker}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-ink"
        >
          {tr('Skip to content')}
        </a>
        <header
          className={`flex items-center justify-between border-b border-border bg-surface px-4 pt-[env(safe-area-inset-top)] ${full ? 'hidden' : ''}`}
        >
          <div className="flex shrink-0 items-center gap-2">
            <Link to="/" className="py-3 text-lg">
              <Logo />
            </Link>
            {/* Phones have no room for this; the About page links to it too. */}
            <Link to="/changelog" className="flex min-h-11 items-center max-[539px]:hidden">
              <span className="rounded-md bg-accent/15 px-2 py-1 text-xs font-medium whitespace-nowrap text-accent">
                {tr("What's new")}
              </span>
            </Link>
          </div>
          <div className="flex min-w-0 items-center">
            <LanguageButton />
            <SuggestButton />
            {/* Each icon has its word under it; the word is also the button's name for screen readers. */}
            <button type="button" onClick={toggle} className={HEADER_BUTTON}>
              {theme === 'dark' ? <SunIcon width={20} height={20} /> : <MoonIcon width={20} height={20} />}
              {/* The full name would squeeze the student's name on a phone. */}
              <span className="min-[540px]:hidden">{theme === 'dark' ? tr('Light') : tr('Dark')}</span>
              <span className="max-[539px]:hidden">{theme === 'dark' ? tr('Light mode') : tr('Dark mode')}</span>
            </button>
            {/* On phones the account button stands in for Settings: both open it. */}
            <Link to="/settings" className={`${HEADER_BUTTON} max-sm:hidden`}>
              <GearIcon width={20} height={20} />
              {tr('Settings')}
            </Link>
            {/* A 320 px phone has no room for this; the homepage links to it too. */}
            <Link to="/about" className={`${HEADER_BUTTON} max-[359px]:hidden`}>
              <InfoIcon width={20} height={20} />
              {tr('Info')}
            </Link>
            <AccountButton />
          </div>
        </header>
        <main ref={mainRef} id="main" tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto outline-none">
          {/* Hold the screen until the level is known (one IndexedDB read), so feeds start at the right level. */}
          <Suspense fallback={null}>{loaded && <Outlet />}</Suspense>
          {loaded && <FireworksSwitch path={pathname} />}
          {loaded && !fireworks && <PublicSnowSwitch path={pathname} />}
        </main>
        {!full && <TabBar />}
        <SuggestSheet />
        {/* Once per student, never over the level picker. */}
        {!picker && <CountryPrompt />}
      </div>
      {picker && <LevelPicker />}
      <Optional>
        <Suspense fallback={null}>{snow && <Snow />}</Suspense>
      </Optional>
      <Optional>
        <Suspense fallback={null}>{fireworks && <Fireworks />}</Suspense>
      </Optional>
    </>
  );
}
