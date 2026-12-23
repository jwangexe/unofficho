import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ALL_TEMPLATES, calcTemplateById, CASE_PARTS, CASE_STUDIES, PAPERS, PAPER_TASKS, templateFormulas } from '@/data/templates';
import { instantiateCase, type CaseStudy } from '@/engine/caseStudy';
import { instantiate, type CalcInstance, type CalcTemplate } from '@/engine/template';
import { templateAt } from '@/engine/standardK';
import { itemId } from '@/storage/progress';
import { EmptyFocus, FocusBanner, useDueIds, useFocus, type Focus } from '../focus';
import { Feed, type FeedHandle } from '@/ui/Feed';
import { MECHANISMS } from '@/data/mechanisms';
import type { Mechanism } from '@/engine/mechanism';
import { MechanismCard, type MechanismItem } from '../mechanisms/MechanismCard';
import { QuestionCard } from './QuestionCard';
import { PaperCard, PaperFeed } from './PaperFeed';
import { useCalcStore } from './store';
import { useCalcView, useFullScreen } from './view';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { TITLES } from '@/app/seo';
import { useSavedMode } from '../useSavedMode';
import { markTutorialSeen, Tutorial, tutorialSeen } from '@/ui/Tutorial';
import { MECHANISMS_TOUR } from './tours';
import { usePaperMarks } from './paperMarks';
import { useOnboarding } from './onboarding';
import { LEVELS, type CalcModeId } from '@/data/levels';
import { inLevel, pickWeighted, weightedPool, type LevelPrefs, type Weighted } from '@/data/levels/pool';
import { LevelChip } from '../level/LevelChip';
import { useLevelPrefs, useLevelStore } from '../level/store';
import { FILTERS, filterPool } from './filters';
import { create } from 'zustand';

type Mode = CalcModeId;
/** The filters dealt from a pool of templates (Case studies, Past papers and Mechanisms deal their own cards). */
type TemplateMode = Exclude<Mode, 'case' | 'papers' | 'mechanisms'>;

/** A filter's questions at a level: core ones, plus warm-ups from easier levels if that is on. */
const levelModePool = (mode: TemplateMode, prefs: LevelPrefs, exam: boolean) => weightedPool(filterPool(mode, prefs.level, exam), prefs);

const EXAM_KEY = 'unofficho.calcExam';
/** The Exam switch, remembered on this device. */
const useExam = create<{ on: boolean; set: (on: boolean) => void }>((set) => ({
  on: (() => {
    try {
      // Someone who used the old Exam tab starts with the switch on.
      if (localStorage.getItem('unofficho.calcMode') === 'exam') localStorage.setItem(EXAM_KEY, '1');
      return localStorage.getItem(EXAM_KEY) === '1';
    } catch {
      return false;
    }
  })(),
  set: (on) => {
    try {
      if (on) localStorage.setItem(EXAM_KEY, '1');
      else localStorage.removeItem(EXAM_KEY);
    } catch {
      // Not persisted in private mode; fine.
    }
    set({ on });
  },
}));

/** Mechanisms matching a focus (only topic, item and due focuses apply). */
function focusMechanisms(focus: Focus | null, due: Set<string> | null, prefs: LevelPrefs): Mechanism[] {
  if (!focus) return MECHANISMS.filter((m) => inLevel(m.levels, prefs));
  if (focus.formula) return [];
  return MECHANISMS.filter(
    (m) =>
      (!focus.topic || m.topic === focus.topic) &&
      (!focus.ids || focus.ids.includes(itemId.mech(m.id))) &&
      (!focus.due || !!due?.has(itemId.mech(m.id))),
  );
}

let mechCounter = 0;
/** One shuffled pass over the mechanisms, each with a random challenge. */
function dealMechanisms(pool: readonly Mechanism[]): MechanismItem[] {
  return pool
    .map((mech) => ({ mech, r: Math.random() }))
    .sort((a, b) => a.r - b.r)
    .map(({ mech }) => ({
      key: `${mech.id}#${mechCounter++}`,
      mech,
      challenge: Math.floor(Math.random() * mech.challenges.length),
      seed: randomSeed(),
    }));
}

function MechanismFeed({ pool }: { pool: readonly Mechanism[] }) {
  const [items, setItems] = useState<MechanismItem[]>(() => dealMechanisms(pool));
  const feed = useRef<FeedHandle>(null);
  const onIndexChange = useCallback(
    (i: number) => setItems((cur) => (i >= cur.length - 3 ? [...cur, ...dealMechanisms(pool)] : cur)),
    [pool],
  );
  return (
    <Feed
      ref={feed}
      items={items}
      getKey={(x) => x.key}
      itemLabel="Mechanism"
      onIndexChange={onIndexChange}
      render={(x, i) => <MechanismCard item={x} onNext={() => feed.current?.scrollTo(i + 1)} />}
    />
  );
}

const MODE_KEY = 'unofficho.calcMode';

/**
 * Templates matching a focus within a mode. A focused feed draws from every template,
 * multi-step problems included, since a weak spot may be one. Topic and formula focuses stay
 * within the level; due items and specific items are the student's own, so any level.
 */
function focusPool(mode: TemplateMode, focus: Focus, due: Set<string> | null, prefs: LevelPrefs): Weighted<CalcTemplate>[] {
  const base = mode === 'feed' ? [...ALL_TEMPLATES, ...CASE_PARTS, ...PAPER_TASKS] : filterPool(mode, prefs.level, false);
  const ownItems = !!focus.ids || focus.due;
  return (ownItems ? base.map((item) => ({ item, weight: 1 })) : weightedPool(base, prefs)).filter(
    ({ item: t }) =>
      (!focus.topic || t.topic === focus.topic) &&
      (!focus.formula || [t, templateAt(t, prefs.level)].some((x) => templateFormulas(x).includes(focus.formula!))) &&
      (!focus.ids || focus.ids.includes(itemId.calc(t.id))) &&
      (!focus.due || !!due?.has(itemId.calc(t.id))),
  );
}

const randomSeed = () => {
  try {
    return crypto.getRandomValues(new Uint32Array(1))[0]!;
  } catch {
    return Math.floor(Math.random() * 2 ** 32);
  }
};

/** Generate `n` more cards from `pool` by weight, never repeating the template of the card before. */
function generate(pool: readonly Weighted<CalcTemplate>[], n: number, lastTemplate?: string): CalcInstance[] {
  const out: CalcInstance[] = [];
  let last = lastTemplate;
  while (out.length < n) {
    const t = pickWeighted(pool, Math.random, (x) => x.id === last);
    const res = instantiate(t, randomSeed());
    if (!res.ok) continue;
    useCalcStore.getState().ensure(res.value);
    out.push(res.value);
    last = t.id;
  }
  return out;
}

let caseCounter = 0;
/** Every part of one case, picked by weight, never the same case twice running. */
function dealCase(pool: readonly Weighted<CaseStudy>[], last?: string): CalcInstance[] {
  const c = pickWeighted(pool, Math.random, (x) => x.id === last);
  const insts = instantiateCase(c, randomSeed()).map((i) => ({ ...i, key: `${i.key}~${caseCounter}` }));
  caseCounter++;
  for (const i of insts) useCalcStore.getState().ensure(i);
  return insts;
}

function CaseFeed({ pool, exam, examSeconds }: { pool: readonly Weighted<CaseStudy>[]; exam: boolean; examSeconds: number }) {
  const [items, setItems] = useState<CalcInstance[]>(() => {
    const first = dealCase(pool);
    return [...first, ...dealCase(pool, calcTemplateById.get(first[0]!.templateId)?.caseStudy?.id)];
  });
  const [locked, setLocked] = useState(false);
  const feed = useRef<FeedHandle>(null);
  const onIndexChange = useCallback(
    (i: number) =>
      setItems((cur) =>
        i >= cur.length - 3 ? [...cur, ...dealCase(pool, calcTemplateById.get(cur.at(-1)!.templateId)?.caseStudy?.id)] : cur,
      ),
    [pool],
  );
  return (
    <Feed
      ref={feed}
      items={items}
      getKey={(i) => i.key}
      locked={locked}
      itemLabel="Question"
      onIndexChange={onIndexChange}
      render={(inst, i, active) => (
        <QuestionCard
          inst={inst}
          template={calcTemplateById.get(inst.templateId)!}
          mode={exam ? 'exam' : 'case'}
          exam={exam}
          examSeconds={examSeconds}
          active={active}
          onNext={() => feed.current?.scrollTo(i + 1)}
          onSheetChange={setLocked}
        />
      )}
    />
  );
}

function ModeFeed({
  mode,
  pool,
  level,
  exam,
  examSeconds,
}: {
  mode: TemplateMode;
  pool: readonly Weighted<CalcTemplate>[];
  level: LevelPrefs['level'];
  exam: boolean;
  examSeconds: number;
}) {
  const [items, setItems] = useState<CalcInstance[]>(() => generate(pool, 5));
  const [locked, setLocked] = useState(false);
  const feed = useRef<FeedHandle>(null);

  const onIndexChange = useCallback(
    (i: number) => {
      setItems((cur) => (i >= cur.length - 3 ? [...cur, ...generate(pool, 5, cur.at(-1)?.templateId)] : cur));
    },
    [pool],
  );

  return (
    <>
      <Feed
        ref={feed}
        items={items}
        getKey={(i) => i.key}
        locked={locked}
        itemLabel="Question"
        onIndexChange={onIndexChange}
        render={(inst, i, active) => {
          const t = templateAt(calcTemplateById.get(inst.templateId)!, level);
          const next = () => feed.current?.scrollTo(i + 1);
          return (
            // A focused feed can deal past-paper questions, which can be started again.
            <PaperCard
              inst={inst}
              template={t}
              mode={exam ? 'exam' : mode}
              exam={exam}
              examSeconds={examSeconds}
              active={active}
              onNext={next}
              onSheetChange={setLocked}
            />
          );
        }}
      />
    </>
  );
}

export default function CalcHome() {
  useDocumentTitle(TITLES.calc);
  const [chosen, pick] = useSavedMode<Mode>(
    MODE_KEY,
    FILTERS.map((m) => m.id),
    'feed',
  );
  const prefs = useLevelPrefs();
  const scope = LEVELS[prefs.level];
  const modes = FILTERS.filter((m) => scope.modes.calc.includes(m.id));
  const examOn = useExam((s) => s.on);

  const [focus, clearFocus] = useFocus();
  // A focus (a weak spot, "Practise this") is for learning: not timed, units converted as usual.
  const exam = examOn && !focus;
  const due = useDueIds('calc', !!focus?.due);
  // A focus on mechanisms only (e.g. a weak spot) opens Mechanisms mode without changing the saved choice.
  // A mode the level does not have (saved from another level) falls back to the level's first.
  // A focus in Case studies or Past papers (e.g. one weak part) is shown as single questions in Feed.
  const levelMode = modes.some((m) => m.id === chosen) ? chosen : modes[0]!.id;
  const mode: Mode =
    focus?.ids?.length && focus.ids.every((id) => id.startsWith('mech:'))
      ? 'mechanisms'
      : focus && (levelMode === 'case' || levelMode === 'papers')
        ? 'feed'
        : levelMode;
  const waiting = !!focus?.due && !due;
  const mechPool = useMemo(
    () => (mode === 'mechanisms' && !waiting ? focusMechanisms(focus, due, prefs) : []),
    [mode, focus, due, waiting, prefs],
  );
  const casePool = useMemo(() => (mode === 'case' ? weightedPool(CASE_STUDIES, prefs) : []), [mode, prefs]);
  const pool = useMemo(
    () =>
      waiting || mode === 'mechanisms' || mode === 'case' || mode === 'papers'
        ? null
        : (focus ? focusPool(mode, focus, due, prefs) : levelModePool(mode, prefs, exam)).map(({ item, weight }) => ({
            item: templateAt(item, prefs.level),
            weight,
          })),
    [focus, due, mode, waiting, prefs, exam],
  );
  const count =
    mode === 'mechanisms' ? mechPool.length : mode === 'case' ? casePool.length : mode === 'papers' ? PAPERS.length : (pool?.length ?? 0);

  // Calculations teaches with three hints on the card itself; Mechanisms with Rad's tour on first visit. "?" replays either.
  // Neither shows while the level picker is up.
  const levelChosen = useLevelStore((s) => s.level !== null);
  const loadOnboarding = useOnboarding((s) => s.load);
  useEffect(() => void loadOnboarding(), [loadOnboarding]);
  const loadPaperMarks = usePaperMarks((s) => s.load);
  useEffect(() => void loadPaperMarks(), [loadPaperMarks]);
  const [tour, setTour] = useState(false);
  useEffect(() => {
    if (mode !== 'mechanisms' || !levelChosen || tutorialSeen('mechanisms')) return;
    // Let the first card render, so the tour can point at it.
    const t = setTimeout(() => setTour(true), 450);
    return () => clearTimeout(t);
  }, [mode, levelChosen]);

  // Blocks use the whole width of the screen, and at full screen its whole height too.
  const blocks = useCalcView((s) => s.view === 'blocks');
  const { on: full, set: setFull } = useFullScreen();
  useEffect(() => {
    if (!full) return;
    if (!blocks) setFull(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('[role="dialog"]')) setFull(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [full, blocks, setFull]);
  useEffect(() => () => setFull(false), [setFull]);

  const ready = mode === 'mechanisms' ? !waiting : mode === 'case' || mode === 'papers' || !!pool;

  return (
    <div
      className={`flex h-full flex-col ${blocks ? '[--w-app:120rem]' : ''} ${full ? 'pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]' : ''}`}
    >
      <div className={`mx-auto flex w-full max-w-(--w-app) items-center gap-1 px-4 pt-2 ${full ? 'hidden' : ''}`} data-tour="modes">
        {/* One feed: which questions it deals, and whether they are timed. */}
        <label className="min-w-0 shrink">
          <span className="sr-only">Questions</span>
          <select
            value={mode}
            onChange={(e) => pick(e.target.value as Mode)}
            className="min-h-11 max-w-full rounded-md border border-border bg-surface-2 px-2 text-base"
          >
            {/* A focus can open a filter the level does not list (a mechanism weak spot at A-Level): show it, so the label is right. */}
            {(modes.some((m) => m.id === mode) ? modes : [...modes, FILTERS.find((f) => f.id === mode)!]).map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        {mode !== 'mechanisms' && (
          <button
            type="button"
            aria-pressed={examOn}
            onClick={() => useExam.getState().set(!examOn)}
            className={`min-h-11 shrink-0 rounded-md px-2.5 text-sm ${examOn ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`}
          >
            <span aria-hidden>⏱ </span>Exam
          </button>
        )}
        <span className="flex-1" />
        <LevelChip />
        <button
          type="button"
          onClick={() => (mode === 'mechanisms' ? setTour(true) : useOnboarding.getState().replayHints())}
          aria-label={mode === 'mechanisms' ? 'How Mechanisms works' : 'How Calculations works'}
          className="grid size-9 shrink-0 place-items-center rounded-md bg-surface-2 text-sm font-semibold text-muted"
        >
          ?
        </button>
      </div>
      {tour && mode === 'mechanisms' && levelChosen && (
        <Tutorial
          steps={MECHANISMS_TOUR}
          label="Mechanisms tutorial"
          onClose={() => {
            markTutorialSeen('mechanisms');
            setTour(false);
          }}
        />
      )}
      {focus && ready && !full && <FocusBanner focus={focus} count={count} onClear={clearFocus} wide />}
      <div className="min-h-0 flex-1">
        {!ready ? null : count === 0 ? (
          <EmptyFocus
            message={
              focus?.due
                ? 'Nothing is due for review in Calculations today.'
                : 'No questions in this filter match the focus. Try another filter.'
            }
            onClear={clearFocus}
          />
        ) : mode === 'mechanisms' ? (
          <MechanismFeed key={`mech|${mechPool.map((m) => m.id).join(',')}`} pool={mechPool} />
        ) : mode === 'case' ? (
          <CaseFeed
            key={`case|${exam}|${casePool.map((x) => `${x.item.id}:${x.weight}`).join(',')}`}
            pool={casePool}
            exam={exam}
            examSeconds={scope.exam.secondsPerItem}
          />
        ) : mode === 'papers' ? (
          <PaperFeed exam={exam} examSeconds={scope.exam.secondsPerItem} full={full} />
        ) : (
          <ModeFeed
            key={`${mode}|${exam}|${!!scope.standardK}|${pool!.map((x) => `${x.item.id}:${x.weight}`).join(',')}`}
            mode={mode}
            pool={pool!}
            level={prefs.level}
            exam={exam}
            examSeconds={scope.exam.secondsPerItem}
          />
        )}
      </div>
    </div>
  );
}
