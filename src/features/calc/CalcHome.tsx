import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ALL_TEMPLATES, CALC_TEMPLATES, calcTemplateById, CASE_PARTS, CASE_STUDIES, PROBLEMS, templateFormulas } from '@/data/templates';
import { instantiateCase, type CaseStudy } from '@/engine/caseStudy';
import { instantiate, type CalcInstance, type CalcTemplate } from '@/engine/template';
import { itemId } from '@/storage/progress';
import { EmptyFocus, FocusBanner, useDueIds, useFocus, type Focus } from '../focus';
import { Feed, type FeedHandle } from '@/ui/Feed';
import { MECHANISMS } from '@/data/mechanisms';
import type { Mechanism } from '@/engine/mechanism';
import { MechanismCard, type MechanismItem } from '../mechanisms/MechanismCard';
import { ApproachCard } from './ApproachCard';
import { QuestionCard } from './QuestionCard';
import { useCalcStore } from './store';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { TITLES } from '@/app/seo';
import { useSavedMode } from '../useSavedMode';
import { markTutorialSeen, Tutorial, tutorialSeen } from '@/ui/Tutorial';
import { MECHANISMS_TOUR } from './tours';
import { useOnboarding } from './onboarding';
import { LEVELS, type LevelId } from '@/data/levels';
import { inLevel, pickWeighted, weightedPool, type LevelPrefs, type Weighted } from '@/data/levels/pool';
import { LevelChip } from '../level/LevelChip';
import { useLevelPrefs, useLevelStore } from '../level/store';

type Mode = 'feed' | 'approach' | 'multi' | 'case' | 'exam' | 'mechanisms';

const difficultyAt = (t: CalcTemplate, level: LevelId) => t.difficultyByLevel?.[level] ?? t.difficulty;

const MODES: { id: Mode; label: string; pool: (level: LevelId) => readonly CalcTemplate[] }[] = [
  { id: 'feed', label: 'Feed', pool: () => CALC_TEMPLATES },
  // Planning only means something when there is more than one step.
  { id: 'approach', label: 'Approach', pool: () => ALL_TEMPLATES.filter((t) => t.reference.length >= 2) },
  { id: 'multi', label: 'Multi-step', pool: () => PROBLEMS },
  // A stem and a few linked parts; this mode deals whole cases, not single templates.
  { id: 'case', label: 'Case studies', pool: () => [] },
  { id: 'exam', label: 'Exam', pool: (level) => [...CALC_TEMPLATES.filter((t) => difficultyAt(t, level) >= 2), ...PROBLEMS] },
  // Steady-state and pre-equilibrium derivations; this mode deals mechanisms, not templates.
  { id: 'mechanisms', label: 'Mechanisms', pool: () => [] },
];

/** A mode's questions at a level: core ones, plus warm-ups from easier levels if that is on. */
const levelModePool = (mode: Mode, prefs: LevelPrefs) => weightedPool(MODES.find((m) => m.id === mode)!.pool(prefs.level), prefs);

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
function focusPool(mode: Mode, focus: Focus, due: Set<string> | null, prefs: LevelPrefs): Weighted<CalcTemplate>[] {
  const base = mode === 'feed' ? [...ALL_TEMPLATES, ...CASE_PARTS] : MODES.find((m) => m.id === mode)!.pool(prefs.level);
  const ownItems = !!focus.ids || focus.due;
  return (ownItems ? base.map((item) => ({ item, weight: 1 })) : weightedPool(base, prefs)).filter(
    ({ item: t }) =>
      (!focus.topic || t.topic === focus.topic) &&
      (!focus.formula || templateFormulas(t).includes(focus.formula)) &&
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

function CaseFeed({ pool }: { pool: readonly Weighted<CaseStudy>[] }) {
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
          mode="case"
          active={active}
          onNext={() => feed.current?.scrollTo(i + 1)}
          onSheetChange={setLocked}
        />
      )}
    />
  );
}

function ModeFeed({ mode, pool, examSeconds }: { mode: Mode; pool: readonly Weighted<CalcTemplate>[]; examSeconds: number }) {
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
          const t = calcTemplateById.get(inst.templateId)!;
          const next = () => feed.current?.scrollTo(i + 1);
          return mode === 'approach' ? (
            <ApproachCard inst={inst} template={t} onNext={next} />
          ) : (
            <QuestionCard
              inst={inst}
              template={t}
              mode={mode}
              exam={mode === 'exam'}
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
    MODES.map((m) => m.id),
    'feed',
  );
  const prefs = useLevelPrefs();
  const scope = LEVELS[prefs.level];
  const modes = MODES.filter((m) => scope.modes.calc.includes(m.id));

  const [focus, clearFocus] = useFocus();
  const due = useDueIds('calc', !!focus?.due);
  // A focus on mechanisms only (e.g. a weak spot) opens Mechanisms mode without changing the saved choice.
  // A mode the level does not have (saved from another level) falls back to the level's first.
  // A focus in Case studies (e.g. one weak part) is shown as single questions in Feed.
  const levelMode = modes.some((m) => m.id === chosen) ? chosen : modes[0]!.id;
  const mode: Mode =
    focus?.ids?.length && focus.ids.every((id) => id.startsWith('mech:'))
      ? 'mechanisms'
      : focus && levelMode === 'case'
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
      waiting || mode === 'mechanisms' || mode === 'case' ? null : focus ? focusPool(mode, focus, due, prefs) : levelModePool(mode, prefs),
    [focus, due, mode, waiting, prefs],
  );
  const count = mode === 'mechanisms' ? mechPool.length : mode === 'case' ? casePool.length : (pool?.length ?? 0);

  // Calculations teaches with three hints on the card itself; Mechanisms with Rad's tour on first visit. "?" replays either.
  // Neither shows while the level picker is up.
  const levelChosen = useLevelStore((s) => s.level !== null);
  const loadOnboarding = useOnboarding((s) => s.load);
  useEffect(() => void loadOnboarding(), [loadOnboarding]);
  const [tour, setTour] = useState(false);
  useEffect(() => {
    if (mode !== 'mechanisms' || !levelChosen || tutorialSeen('mechanisms')) return;
    // Let the first card render, so the tour can point at it.
    const t = setTimeout(() => setTour(true), 450);
    return () => clearTimeout(t);
  }, [mode, levelChosen]);

  // Five modes overflow a phone's width: keep the active one in view.
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    nav.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [mode]);
  const ready = mode === 'mechanisms' ? !waiting : mode === 'case' || !!pool;

  return (
    <div className="flex h-full flex-col">
      <div className="mx-auto flex w-full max-w-(--w-app) items-center gap-1 px-4 pt-2" data-tour="modes">
        <nav ref={nav} aria-label="Calculation modes" className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => pick(m.id)}
              aria-current={m.id === mode ? 'page' : undefined}
              className={`min-h-9 shrink-0 rounded-md px-3 text-sm ${m.id === mode ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`}
            >
              {m.label}
            </button>
          ))}
        </nav>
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
      {focus && ready && <FocusBanner focus={focus} count={count} onClear={clearFocus} wide />}
      <div className="min-h-0 flex-1">
        {!ready ? null : count === 0 ? (
          <EmptyFocus
            message={
              focus?.due
                ? 'Nothing is due for review in Calculations today.'
                : 'No questions in this mode match the focus. Try another mode.'
            }
            onClear={clearFocus}
          />
        ) : mode === 'mechanisms' ? (
          <MechanismFeed key={`mech|${mechPool.map((m) => m.id).join(',')}`} pool={mechPool} />
        ) : mode === 'case' ? (
          <CaseFeed key={`case|${casePool.map((x) => `${x.item.id}:${x.weight}`).join(',')}`} pool={casePool} />
        ) : (
          <ModeFeed
            key={`${mode}|${pool!.map((x) => `${x.item.id}:${x.weight}`).join(',')}`}
            mode={mode as Exclude<Mode, 'mechanisms' | 'case'>}
            pool={pool!}
            examSeconds={scope.exam.secondsPerItem}
          />
        )}
      </div>
    </div>
  );
}
