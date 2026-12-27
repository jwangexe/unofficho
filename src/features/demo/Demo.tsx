/**
 * /demo: for showing people how the app works (not linked anywhere). Four steps: an easy GCSE calculation, a reagent, a
 * Book page and the site's totals. No account needed, and nothing done here is saved to anyone's progress. The totals are
 * the owner's (see Privacy.tsx), so that step is there only on a device where /stats has been unlocked.
 */
import { readOwnerPassword } from '@/features/account/ownerPassword';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { reagentById } from '@/data';
import { bookPageById } from '@/data/book';
import { calcTemplateById } from '@/data/templates';
import { instantiate } from '@/engine/template';
import { localeTag, tr } from '@/i18n';
import { mdxComponents } from '@/features/book/mdx';
import { QuickChecks } from '@/features/book/QuickChecks';
import { QuestionCard } from '@/features/calc/QuestionCard';
import { useCalcStore } from '@/features/calc/store';
import { useCalcView, useFullScreenPage } from '@/features/calc/view';
import { ClassifyCard } from '@/features/reagents/ClassifyCard';
import { Tile } from '@/features/stats/Tile';
import { fetchStats, hours, n, readLast, type Stats } from '@/features/stats/totals';
import { useDocumentTitle } from '@/ui/useDocumentTitle';

/** The question is always this one: 14.0 g of salt in 400 cm³, so 35 g dm⁻³. */
export const DEMO_QUESTION = { template: 'calc-gc-concentration-mass', seed: 1 };
export const DEMO_REAGENT = 'kmno4';
export const DEMO_PAGE = 'choosing-a-hydride';

type StepId = 'calculations' | 'reagents' | 'book' | 'stats';
const STEPS: { id: StepId; name: string; about: string }[] = [
  { id: 'calculations', name: tr('Calculations'), about: tr('Build the answer from blocks.') },
  { id: 'reagents', name: tr('Reagents'), about: tr('Learn what each reagent does.') },
  { id: 'book', name: tr('Book'), about: tr('Short pages to revise from.') },
  { id: 'stats', name: tr('Stats'), about: tr('UnoffIChO so far.') },
];

const nextButton =
  'flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-4 font-semibold text-accent-ink active:opacity-80';

export default function Demo() {
  useDocumentTitle('Demo');
  const stats = useTotals();
  const steps = STEPS.filter((s) => s.id !== 'stats' || stats);
  const [params, setParams] = useSearchParams();
  const at = Math.max(
    0,
    steps.findIndex((s) => s.id === params.get('step')),
  );
  const step = steps[at]!;
  const after = steps[at + 1];
  const go = (id: StepId) => setParams({ step: id });
  /** Each run has fresh cards, so the demo can be given again. */
  const [run, setRun] = useState(1);
  const restart = () => {
    setRun((r) => r + 1);
    go('calculations');
  };
  const full = useFullScreenPage(useCalcView((s) => s.view) === 'blocks');
  const next = after ? () => go(after.id) : restart;

  return (
    <div className="flex h-full flex-col [--w-app:120rem]">
      <div className={`mx-auto w-full max-w-(--w-app) px-4 pt-2 ${full ? 'hidden' : ''}`}>
        <h1 className="sr-only">{tr('Demo')}</h1>
        <nav aria-label={tr('Demo')} className="flex gap-1 overflow-x-auto">
          {steps.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => go(s.id)}
              aria-current={s === step ? 'step' : undefined}
              className={`min-h-11 shrink-0 rounded-md px-2 text-sm font-medium min-[360px]:px-3 ${s === step ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`}
            >
              {s.name}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 text-sm text-muted">{step.about}</p>
          <button type="button" onClick={restart} className="min-h-11 shrink-0 text-sm font-medium text-accent">
            {tr('Start again')}
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1">
        {step.id === 'calculations' && <Calculation key={run} run={run} onNext={next} />}
        {step.id === 'reagents' && <ClassifyCard cardKey={`demo~${run}`} r={reagentById.get(DEMO_REAGENT)!} demo onNext={next} />}
        {step.id === 'book' && (
          <Scroll foot={after && <NextStep name={after.name} onClick={next} />}>
            <BookPage key={run} />
          </Scroll>
        )}
        {step.id === 'stats' && stats && (
          <Scroll>
            <Totals stats={stats} />
          </Scroll>
        )}
      </div>
    </div>
  );
}

function Calculation({ run, onNext }: { run: number; onNext: () => void }) {
  const template = calcTemplateById.get(DEMO_QUESTION.template)!;
  const inst = useMemo(() => {
    const made = instantiate(template, DEMO_QUESTION.seed);
    if (!made.ok) throw new Error('The demo question could not be made.');
    return { ...made.value, key: `demo~${run}` };
  }, [template, run]);
  useEffect(() => useCalcStore.getState().ensure(inst), [inst]);
  return <QuestionCard inst={inst} template={template} demo onNext={onNext} onSheetChange={() => {}} />;
}

function BookPage() {
  const page = bookPageById.get(DEMO_PAGE)!;
  const { Content } = page;
  return (
    <>
      <h2 className="text-2xl leading-tight font-semibold">{page.title}</h2>
      <p className="mt-1.5 text-xs text-muted">
        {tr('{0} min read', page.minutes)} {!page.reviewed && tr('· unreviewed')}
      </p>
      <article className="book-prose mt-2 text-[1.0625rem]">
        <Content components={mdxComponents} />
      </article>
      <QuickChecks page={page} demo />
    </>
  );
}

function Scroll({ children, foot }: { children: ReactNode; foot?: ReactNode }) {
  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" tabIndex={0}>
        <div className="mx-auto max-w-xl px-4 pt-2 pb-6">{children}</div>
      </div>
      {foot && (
        <div className="border-t border-border bg-bg px-4 py-2">
          <div className="mx-auto max-w-xl">{foot}</div>
        </div>
      )}
    </div>
  );
}

const NextStep = ({ name, onClick }: { name: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className={nextButton}>
    {tr('Next: {0}', name)}
  </button>
);

/** The last totals seen on this device at once, then up-to-date ones. Null unless /stats has been unlocked here. */
function useTotals(): Stats | null {
  const [stats, setStats] = useState(() => (readOwnerPassword() ? readLast() : null));
  useEffect(() => {
    const token = readOwnerPassword();
    if (!token) return;
    let gone = false;
    void fetchStats(token).then((got) => {
      if (gone) return;
      if (got.ok) setStats(got.stats);
      else if (got.status === 401) setStats(null);
    });
    return () => {
      gone = true;
    };
  }, []);
  return stats;
}

function Totals({ stats: s }: { stats: Stats }) {
  const countries = s.countries.filter((c) => c.country && c.users > 0).length;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Tile label={tr('Students')} value={n(s.users.total)} note={tr('{0} new this month', n(s.users.new30))} />
        <Tile label={tr('Countries')} value={n(countries)} />
        <Tile label={tr('Active this week')} value={n(s.active.day7)} note={tr('{0} this month', n(s.active.day30))} />
        <Tile label={tr('Questions answered')} value={n(s.practice.answers)} />
        <div className="col-span-2">
          <Tile label={tr('Time practising')} value={hours(s.time.totalMinutes)} note={tr('{0} this month', hours(s.time.minutes30))} />
        </div>
      </div>
      <p className="text-xs text-muted">
        {tr('Counted on {0}.', new Date(s.generatedAt).toLocaleString(localeTag(), { dateStyle: 'medium', timeStyle: 'short' }))}
      </p>
      <Link to="/calc" className={nextButton}>
        {tr('Start practising')}
      </Link>
    </div>
  );
}
