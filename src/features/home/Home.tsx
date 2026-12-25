import { Link } from 'react-router';
import { AUTHOR } from '@/app/brand';
import { Footer } from '@/ui/Footer';
import { Rad } from '@/ui/Rad';
import { useSuggest } from '../feedback/Suggest';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { TITLES } from '@/app/seo';
import { LEVELS } from '@/data/levels';
import { useLevelPrefs } from '../level/store';
import { SocialLinks } from './SocialLinks';
import { ChristmasCard } from '../snow/ChristmasCard';
import { GUIDE_LIST, guidePath } from '../guides/guides';
import { rich, tr } from '@/i18n';

const pill = 'inline-flex min-h-10 items-center rounded-md bg-surface-2 px-3 text-sm font-medium active:opacity-70';
const link = 'font-semibold text-accent underline-offset-4 hover:underline';

export default function Home() {
  useDocumentTitle(TITLES.home);
  // Only the modes the student's level has.
  const { modes } = LEVELS[useLevelPrefs().level];

  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-4 pt-6">
        <ChristmasCard />
        <section
          aria-labelledby="home-title"
          className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:gap-6 sm:text-left"
        >
          <Rad pose="idle" size={176} className="shrink-0" />
          <div className="min-w-0">
            <h1 id="home-title" className="text-xl leading-snug font-semibold">
              {tr(AUTHOR.intro)}
            </h1>
            <p className="mt-1.5 text-xs text-muted">
              <Link to="/about" className="font-medium text-text underline underline-offset-4">
                {AUTHOR.name}
              </Link>{' '}
              · {tr(AUTHOR.byline)}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">{tr('Interactive practice for GCSE, A-Level, C3L6, UKChO and IChO.')}</p>
            <Link
              to="/calc"
              className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-accent px-6 font-semibold text-accent-ink active:opacity-80"
            >
              {tr('Start practising')}
            </Link>
          </div>
        </section>

        <section aria-label={tr('Sections')} className="mt-8">
          <ul className="space-y-2 leading-relaxed">
            <li>
              <Link to="/calc" className={link}>
                {tr('Calculations')}
              </Link>
              {tr(': build answers from formulas.')}
            </li>
            <li>
              <Link to="/start" className={link}>
                {tr('Learn the flowchart')}
              </Link>
              {tr(': three short problems, no account needed.')}
            </li>
            {modes.calc.includes('mechanisms') && (
              <li>
                <Link to="/calc?mode=mechanisms" className={link}>
                  {tr('Mechanisms')}
                </Link>
                {tr(': derive rate laws step by step.')}
              </li>
            )}
            {modes.reagents.length > 0 && (
              <li>
                <Link to="/reagents" className={link}>
                  {tr('Reagents')}
                </Link>
                {tr(': what each reagent does.')}
              </li>
            )}
            <li>
              <Link to="/book" className={link}>
                {tr('Book')}
              </Link>
              {tr(': quick revision pages.')}
            </li>
            <li>
              <Link to="/practice" className={link}>
                {tr('Worked examples')}
              </Link>
              {tr(': for every question type.')}
            </li>
          </ul>
        </section>

        <section aria-labelledby="competitions" className="mt-8">
          <h2 id="competitions" className="mb-3 text-lg font-semibold">
            {tr('Guides by competition')}
          </h2>
          <div className="flex flex-wrap gap-2">
            {GUIDE_LIST.map((g) => (
              <Link key={g.slug} to={guidePath(g)} className={pill}>
                {g.title.replace(/ (calculation )?practice$/, '')}
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="mistakes" className="mt-8 rounded-2xl border border-border p-4 text-sm leading-relaxed text-muted">
          <h2 id="mistakes" className="mb-1 text-lg font-semibold text-text">
            {tr('Spotted a mistake?')}
          </h2>
          <p>
            {rich(
              "Questions marked 'unreviewed' haven't been checked yet. Tap the flag on any question, or {0}.",
              <button
                type="button"
                onClick={() => useSuggest.getState().setOpen(true)}
                className="text-accent underline underline-offset-4"
              >
                {tr('send me a suggestion')}
              </button>,
            )}
          </p>
          <p className="mt-2">
            {tr('Your account keeps your progress in step across devices. No adverts, and nothing is shared.')}{' '}
            <Link to="/privacy" className="text-accent underline underline-offset-4">
              {tr('What we store')}
            </Link>
          </p>
        </section>
        <Footer />
      </div>
      <SocialLinks />
    </>
  );
}
