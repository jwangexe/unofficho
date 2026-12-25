import { useTheme } from '@/app/theme';
import { AllFormulasToggle, LevelSettings } from '@/features/level/LevelChip';
import { Link, useNavigate } from 'react-router';
import { useOnboarding } from '@/features/calc/onboarding';
import { AccountSettings } from '@/features/account/AccountSettings';
import { Page } from '@/ui/Page';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { LanguageSelect } from '@/ui/LanguageSelect';
import { snowSeason } from '@/features/snow/season';
import { SnowControls } from '@/features/snow/SnowControls';
import { useSnow } from '@/features/snow/store';
import { tr } from '@/i18n';

export default function Settings() {
  useDocumentTitle(tr('Settings'));
  const { theme, toggle } = useTheme();
  const snow = useSnow();
  const navigate = useNavigate();
  return (
    <Page title={tr('Settings')}>
      <section aria-labelledby="settings-account" className="mb-6">
        <h2 id="settings-account" className="mb-3 font-semibold">
          {tr('Account')}
        </h2>
        <AccountSettings />
      </section>
      <section aria-labelledby="settings-level" className="mb-6">
        <h2 id="settings-level" className="mb-1 font-semibold">
          {tr('Level')}
        </h2>
        <p className="mb-3 text-sm text-muted">
          {tr('Questions, reagents and Book pages are chosen to match. Your progress on each item is kept whichever level you pick.')}
        </p>
        <LevelSettings />
      </section>
      <section aria-labelledby="settings-calc" className="mb-6">
        <h2 id="settings-calc" className="mb-1 font-semibold">
          {tr('Calculations')}
        </h2>
        <p className="mb-3 text-sm text-muted">
          {tr('Formulas beyond your level are hidden to keep the list short. UKChO Round 2 and IChO show them all anyway.')}
        </p>
        <AllFormulasToggle />
        <button
          type="button"
          onClick={() => {
            useOnboarding.getState().replayHints();
            void navigate('/calc');
          }}
          className="mt-3 min-h-12 w-full rounded-2xl bg-surface px-4 text-left font-medium"
        >
          {tr('Replay tutorial')}
          <span className="block text-sm font-normal text-muted">
            {tr("Rad's three tips on your next question, and the Mechanisms tour.")}
          </span>
        </button>
        <Link to="/start" className="mt-3 block rounded-2xl bg-surface px-4 py-2.5 font-medium">
          {tr('Learn the flowchart')}
          <span className="block text-sm font-normal text-muted">
            {tr('Three short problems, from almost finished to a blank canvas.')}
          </span>
        </Link>
      </section>
      <section aria-labelledby="settings-language" className="mb-6">
        <h2 id="settings-language" className="mb-1 font-semibold">
          {tr('Language')}
        </h2>
        <p className="mb-3 text-sm text-muted">{tr('Menus and buttons change. Questions, reagents and Book pages are in English.')}</p>
        <LanguageSelect className="w-full" />
      </section>
      <section aria-labelledby="settings-look">
        <h2 id="settings-look" className="mb-3 font-semibold">
          {tr('Appearance')}
        </h2>
        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl bg-surface px-4 py-3">
          <span className="flex-1 font-medium">{tr('Dark mode')}</span>
          <input type="checkbox" role="switch" checked={theme === 'dark'} onChange={toggle} className="size-5 shrink-0 accent-accent" />
        </label>
        {snowSeason() && (
          <div className="mt-3 rounded-2xl bg-surface px-4">
            <label className="flex min-h-12 cursor-pointer items-center gap-3 py-3">
              <span className="flex-1 font-medium">{tr('Snow')}</span>
              <input
                type="checkbox"
                role="switch"
                checked={snow.on}
                onChange={(e) => snow.set(e.target.checked)}
                className="size-5 shrink-0 accent-accent"
              />
            </label>
            {snow.on && <SnowControls />}
          </div>
        )}
      </section>
    </Page>
  );
}
