import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { checkAnswer } from '@/engine/check';
import { massTableOf } from '@/engine/elements';
import { getUnit } from '@/engine/units';
import { usesMasses, type CalcInstance, type CalcTemplate } from '@/engine/template';
import { itemId } from '@/storage/progress';
import { answer } from '../answer';
import { FlagButton } from '@/ui/FlagButton';
import { Tex } from '@/ui/Tex';
import { ARITH } from './ArithPanel';
import { ChipButton } from './ChipButton';
import type { ComputeOutput } from './FormulaPanel';
import { OperationSheet, WorkPanel, type SheetMode } from './OperationSheet';
import { PeriodicTable } from './PeriodicTable';
import { PickContext, type PickRouter } from './pick';
import { RouteList } from './RouteList';
import { ResultPanel } from './ResultPanel';
import { DoneBar } from './DoneBar';
import { useDone, usePaperMarks } from './paperMarks';
import { DerivationLinks } from '../book/DerivationLink';
import { templateFormulas } from '@/data/templates';
import { paperCredit, stemHeading } from '@/engine/paper';
import { elementChip, useCalcStore, type Chip, type FlowState } from './store';
import { findFault, flowSignature } from './flow/fault';
import { flowStage, HINT_TEXT, LAST_STARTER, useOnboarding } from './onboarding';
import { useLevelStore } from '../level/store';
import { Rad } from '@/ui/Rad';
import { reactionIn, speciesIn, type QuestionSpecies } from '@/engine/species';
import { standardOf } from '@/engine/standardK';
import { tableQuantities } from '@/engine/table';

import { TOPIC_TAG } from './topics';
import { useDrag } from './useDrag';
import { MathText } from '@/ui/MathText';
import { BlockPalette, paletteKey, paletteName, type PaletteItem } from './BlockPalette';
import { FlowWorkspace, type FlowApi } from './flow/FlowWorkspace';
import type { Quantity } from '@/engine/quantity';
import type { Prefill } from './flow/prefill';
import { Workspace } from './flow/Workspace';
import { useCalcView } from './view';
import { rich, tr } from '@/i18n';

/** What can be dragged: a chip (to the answer zone) or a block from the palette (onto the Blocks canvas). */
type DragItem = { kind: 'chip'; chip: Chip } | { kind: 'block'; item: PaletteItem };
type DropTarget = { kind: 'answer' } | { kind: 'canvas'; x: number; y: number };

const mmss = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Elapsed time since the card first became active; stops once answered. */
function useCardTimer(active: boolean, stopped: boolean) {
  const start = useRef<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  if (active && start.current === null) start.current = Date.now();
  useEffect(() => {
    if (!active || stopped) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active, stopped]);
  return start.current === null ? 0 : Math.max(0, now - start.current);
}

/** Height of the pinned chip strip: a 44 px chip, 8 px padding above and below, and a 1 px border. */
const STRIP_HEIGHT = 61;

const barBtn = 'min-h-12 rounded-xl px-4 font-medium active:opacity-70 disabled:opacity-40';

export function QuestionCard({
  inst,
  template: t,
  mode = 'feed',
  exam = false,
  examSeconds,
  active = true,
  demo = false,
  coach,
  prefill,
  bar,
  onCorrect,
  onNext,
  onSheetChange,
}: {
  inst: CalcInstance;
  template: CalcTemplate;
  mode?: string;
  /** Exam mode: strict units, no explanation before answering, timer shown. */
  exam?: boolean;
  /** Exam mode: the target time per question at the student's level. */
  examSeconds?: number;
  active?: boolean;
  /** On /demo: nothing is saved to the student's progress, and Rad's hints stay out of the way. */
  demo?: boolean;
  /** Learn mode: Rad's guide, under the canvas in place of the general tips. The question is then always in Blocks. */
  coach?: ReactNode;
  /** Blocks already on the canvas (the starter problems). */
  prefill?: Prefill | undefined;
  /** The starter problems: their own bar, in place of the topic, Explain (Rad has the hints) and the skip button. */
  bar?: { start: ReactNode; end: ReactNode };
  /** `flow`: the canvas it was answered from. */
  onCorrect?: (flow?: FlowState) => void;
  onNext: () => void;
  onSheetChange: (open: boolean) => void;
}) {
  const card = useCalcStore((s) => s.cards[inst.key]);
  // The question's reaction and unknown, so that K is written with its own species.
  const species = useMemo((): QuestionSpecies => {
    const reaction = reactionIn(inst.text);
    const answer = speciesIn(t.answer.label);
    const standard = standardOf(t);
    return {
      reaction: reaction.length ? reaction : reactionIn(inst.intro ?? ''),
      ...(answer && { answer }),
      ...(standard && { standard }),
    };
  }, [inst, t]);
  const { addStep, undo, setResult, markRecorded, reveal, restart, setTable, setFlow, toggleElement } = useCalcStore.getState();
  const done = useDone(t.id) && !!t.paper;
  const [selected, setSelected] = useState<string | null>(null);
  /** The answer and worked route were asked for after a wrong answer in Blocks. */
  const [shown, setShown] = useState(false);
  const onboarding = useOnboarding();
  // Rad's hints: on the card in view, never while the level picker is up.
  const level = useLevelStore((s) => s.level);
  const levelChosen = level !== null;
  const chosenView = useCalcView((s) => s.view);
  const view = coach ? 'blocks' : chosenView;
  const setView = useCalcView((s) => s.setView);
  const blocks = view === 'blocks';
  const starterDone = useDone(LAST_STARTER);
  const inviting = blocks && onboarding.invite && !starterDone;
  const showHints = onboarding.hints && active && levelChosen && !exam && !demo && !coach;
  const [sheet, setSheetState] = useState<SheetMode | null>(null);
  const elapsed = useCardTimer(exam && active, !!card?.result);
  const elapsedAtSubmit = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const working = sheet !== null && sheet.kind !== 'pick';
  const solutionRef = useRef<HTMLElement>(null);
  const showSolution = (show: boolean) => {
    reveal(inst.key, show);
    // It opens below the question or the canvas, which on a phone is off the screen.
    if (show) setTimeout(() => solutionRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 50);
  };
  // A panel opens under the question: scroll it up to just below the pinned strip, so the chips and the panel are both on screen.
  useEffect(() => {
    if (!working) return;
    const id = setTimeout(() => panelRef.current?.scrollIntoView?.({ block: 'start' }), 50);
    return () => clearTimeout(id);
  }, [working]);
  // Once the chips scroll out of view, a one-row copy floats over the top of the card. It sits on top rather than in the
  // page, so showing it never moves anything: a bar that resized in place made the scroll jump and the bar flicker. It
  // appears once what is left of the chips would sit under it, so no chip shows twice.
  const chipsRef = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    const block = chipsRef.current;
    if (!block || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setPinned(!!e!.rootBounds && e!.boundingClientRect.bottom <= e!.rootBounds.top), {
      root: block.closest('.overflow-y-auto'),
      rootMargin: `-${STRIP_HEIGHT}px 0px 0px 0px`,
      threshold: [0, 1],
    });
    io.observe(block);
    return () => io.disconnect();
  }, [card === undefined, blocks]);
  // A new result goes at the end of the strip: slide it along to show it.
  const stripRef = useRef<HTMLDivElement>(null);
  const results = card?.chips.filter((c) => c.source === 'step').length ?? 0;
  useEffect(() => {
    stripRef.current?.scrollTo?.({ left: stripRef.current.scrollWidth, behavior: 'smooth' });
  }, [results, pinned]);
  // An open panel waiting for a chip takes taps on the question's chips; the latest one to ask wins.
  const pickers = useRef<{ id: symbol; pick: (chip: Chip) => void }[]>([]);
  const [picking, setPicking] = useState(false);
  const router = useMemo<PickRouter>(
    () => ({
      add: (id, pick) => {
        pickers.current.push({ id, pick });
        setPicking(true);
      },
      remove: (id) => {
        pickers.current = pickers.current.filter((p) => p.id !== id);
        setPicking(pickers.current.length > 0);
      },
    }),
    [],
  );

  // A chip dragged onto the answer zone is submitted, as if tapped and then Submit pressed. In the Blocks view, a block
  // dragged from the palette onto the canvas is added where it is dropped.
  const articleRef = useRef<HTMLElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const flowApi = useRef<FlowApi>(null);
  const dropRef = useRef<(item: DragItem, target: DropTarget) => void>(() => {});
  const resolve = (x: number, y: number, item: DragItem): DropTarget | null => {
    if (item.kind === 'block') return document.elementFromPoint(x, y)?.closest('[data-flow-pane]') ? { kind: 'canvas', x, y } : null;
    // While a panel waits for a chip, chips fill its slots: no answering mid-operation.
    if (picking) return null;
    const r = zoneRef.current?.getBoundingClientRect();
    return r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom ? { kind: 'answer' } : null;
  };
  const { drag, bind } = useDrag<DragItem, DropTarget>({
    resolve,
    scopeRef: articleRef,
    onDrop: (item, target) => dropRef.current(item, target),
    enabled: !!card && !card.result,
  });
  const liftedChip = drag?.item.kind === 'chip' ? drag.item.chip.id : null;

  if (!card) return null;

  const setSheet = (m: SheetMode | null) => {
    setSheetState(m);
    onSheetChange(m !== null);
  };

  const tapChip = (chip: Chip) => {
    const picker = pickers.current.at(-1);
    if (picker) picker.pick(chip);
    else {
      setSelected(selected === chip.id ? null : chip.id);
      onboarding.reach('operate');
    }
  };

  // A question's masses match its own table; otherwise the table is the student's level's.
  const massTable = massTableOf(usesMasses(t) || !level ? t.levels : [level]);
  /** An element tapped in the periodic table: its chip goes on the question, and into the slot if a panel is waiting for one. */
  const tapElement = (symbol: string) => {
    const chip = elementChip(symbol, massTable);
    const there = card.chips.some((c) => c.id === chip.id);
    const picker = pickers.current.at(-1);
    if (!there || !picker) toggleElement(inst.key, chip);
    if (picker) picker.pick(chip);
    else if (there && selected === chip.id) setSelected(null);
    return !there || !!picker;
  };

  const selectedChip = card.chips.find((c) => c.id === selected);
  const computed = card.chips.filter((c) => c.source === 'step');

  const onCompute = (out: ComputeOutput) => {
    addStep(inst.key, out.step, out.chip);
    onboarding.markFirstOp();
    onboarding.reach('submit');
    // A table stays open: several of its values may be wanted.
    if (sheet?.kind !== 'table') setSheet(null);
    setSelected(null);
  };

  /** `flowComputed`: from the Blocks view, every value on the canvas, in place of the Chips view's results. */
  const submit = (answerChip: Chip | undefined = selectedChip, flowComputed?: Quantity[]) => {
    if (!answerChip) return;
    const result = checkAnswer(t, inst, answerChip.q, flowComputed ?? [...computed.map((c) => c.q), ...tableQuantities(card.table)]);
    const { nodes, edges } = card.flow ?? { nodes: [], edges: [] };
    const fault =
      flowComputed && !result.correct
        ? findFault({ template: t, inst, blocks: nodes, wires: edges, chips: card.chips, species, table: massTableOf(t.levels) })
        : null;
    setResult(inst.key, result, !!flowComputed, fault ? { ...fault, on: flowSignature(nodes, edges) } : undefined);
    setShown(false);
    setSelected(null);
    setSheet(null);
    if (onboarding.hints && !demo) onboarding.finishHints();
    if (t.paper && !demo && result.correct) usePaperMarks.getState().mark(t.id, true);
    if (result.correct) onCorrect?.(flowComputed && card.flow);
    elapsedAtSubmit.current ??= elapsed;
    if (!card.recorded && !demo) {
      markRecorded(inst.key);
      void answer({
        itemId: itemId.calc(t.id),
        section: 'calc',
        topic: t.topic,
        score: result.correct ? 1 : 0,
        mode,
        meta: {
          seed: inst.seed,
          steps: flowComputed ? flowComputed.length : card.steps.length,
          revealed: card.revealed,
          diagnoses: result.diagnoses,
          ...(exam && { timeMs: elapsed }),
        },
      });
    }
  };
  dropRef.current = (item, target) => {
    if (item.kind === 'block') {
      if (target.kind === 'canvas') flowApi.current?.add(item.item, { x: target.x, y: target.y });
    } else if (target.kind === 'answer') submit(item.chip);
  };

  /** A chip that can be tapped and dragged to the answer zone. */
  const chipButton = (c: Chip) => (
    <ChipButton
      key={c.id}
      chip={c}
      selected={selected === c.id}
      onClick={() => tapChip(c)}
      dragProps={bind({ kind: 'chip', chip: c })}
      lifted={liftedChip === c.id}
    />
  );

  // Givens and any elements looked up, then your results after a divider: shown in the question and in the pinned strip.
  const givens = card.chips.filter((c) => c.source === 'given' || c.source === 'element');
  const chipButtons = (
    <>
      {givens.map(chipButton)}
      {computed.length > 0 && <span aria-hidden className="w-px self-stretch bg-border" />}
      {computed.map(chipButton)}
    </>
  );

  const convertDef = ARITH.find((d) => d.op === 'convert')!;
  const twoColumns = working || !!card.result || card.revealed;

  const ask = (
    <>
      {rich(
        'Find {0}{1}.',
        <span className="font-semibold text-text">{t.answer.label}</span>,
        getUnit(t.answer.unit).symbol && <> ({getUnit(t.answer.unit).symbol})</>,
      )}
    </>
  );
  const question = (
    <>
      {inst.intro && t.caseStudy && (
        // The stem: open on the first part, folded away (but a tap from re-reading) on later ones.
        <details open={t.caseStudy.part === 1} className="group rounded-xl border border-border bg-surface p-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold text-accent [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1">{stemHeading(t)}</span>
            <span aria-hidden className="text-muted transition-transform group-open:rotate-90">
              ›
            </span>
          </summary>
          <p className="mt-2 text-[15px] leading-relaxed">
            <MathText>{inst.intro}</MathText>
          </p>
        </details>
      )}
      <p className={`max-w-prose text-[17px] ${blocks ? 'leading-snug lg:leading-relaxed' : 'leading-relaxed'}`} data-tour="question">
        <MathText>{inst.text}</MathText>
      </p>
      {t.paper && <p className="text-xs text-muted">{paperCredit(t.paper.year)}</p>}
      <p className="text-sm text-muted">
        {ask}{' '}
        {picking
          ? tr('Tap a chip to put it in the empty slot.')
          : exam
            ? tr('Exam mode: units are not converted for you.')
            : blocks
              ? card.result
                ? ''
                : tr('Tap a value, then a gap, to connect them.')
              : onboarding.firstOpDone
                ? ''
                : tr('Tap a chip to select it, or start an operation.')}
      </p>
    </>
  );

  const workPanel = working && (
    <PickContext.Provider value={router}>
      <WorkPanel
        mode={sheet}
        setMode={setSheet}
        onClose={() => setSheet(null)}
        chips={card.chips}
        levels={t.levels}
        skills={t.skills}
        strictUnits={exam}
        species={species}
        table={card.table}
        onTableChange={(table) => setTable(inst.key, table)}
        onCompute={onCompute}
      />
    </PickContext.Provider>
  );

  // A wrong answer in Blocks points to the step first, so that the student can put it right; the answer is there on asking.
  const canRetry = !!card.result && !card.result.correct && !!card.flowAnswered && !exam && !card.revealed && !shown;
  const after = (
    <>
      {card.result && (
        <ResultPanel
          result={card.result}
          template={t}
          inst={inst}
          fault={card.flowAnswered ? card.fault : undefined}
          onShow={canRetry ? () => setShown(true) : undefined}
        />
      )}

      {card.revealed && !card.result && (
        <section ref={solutionRef} className="scroll-mt-16 rounded-2xl bg-surface p-4" aria-label={tr('Explanation')}>
          <p className="mb-3 text-sm leading-relaxed">
            <MathText>{t.explanation}</MathText>
          </p>
          <RouteList template={t} inst={inst} />
        </section>
      )}

      {/* After answering (or asking for the explanation): where the formulas used come from. */}
      {(card.result || card.revealed) && !canRetry && <DerivationLinks formulas={templateFormulas(t)} />}
    </>
  );

  const palette = (
    <BlockPalette
      topic={t.topic}
      levels={t.levels}
      skills={t.skills}
      exam={exam}
      bind={(item) => bind({ kind: 'block', item })}
      onAdd={(item) => flowApi.current?.add(item)}
      lifted={drag?.item.kind === 'block' ? paletteKey(drag.item.item) : undefined}
    />
  );

  return (
    <article ref={articleRef} className="mx-auto flex h-full w-full max-w-(--w-app) flex-col" aria-label={t.title}>
      <header className="flex items-center gap-1 px-4 pt-2 sm:gap-2">
        {bar?.start ?? (
          <span className="min-w-0 truncate rounded-md bg-surface-2 px-2.5 py-1 text-xs text-muted">{TOPIC_TAG[t.topic] ?? t.topic}</span>
        )}
        {!t.reviewed && (
          <span className="text-xs whitespace-nowrap text-muted" title={tr('Not yet checked for accuracy')}>
            {tr('unreviewed')}
          </span>
        )}
        <span className="flex-1" />
        {!coach && (
          <button
            type="button"
            aria-pressed={blocks}
            onClick={() => setView(blocks ? 'chips' : 'blocks')}
            className={`min-h-11 shrink-0 px-1 text-sm sm:px-2 ${blocks ? 'font-semibold text-accent' : 'text-muted'}`}
          >
            {tr('Blocks')}
          </button>
        )}
        {exam ? (
          <span
            className={`shrink-0 whitespace-nowrap tabular-nums text-sm ${examSeconds && elapsed > examSeconds * 1000 && !card.result ? 'text-warn' : 'text-muted'}`}
            aria-label={examSeconds ? tr('Time on this question, target {0}', mmss(examSeconds * 1000)) : tr('Time on this question')}
            role="timer"
          >
            ⏱ {mmss(card.result ? (elapsedAtSubmit.current ?? elapsed) : elapsed)}
            {examSeconds ? ` / ${mmss(examSeconds * 1000)}` : ''}
          </span>
        ) : done || bar ? null : (
          <button
            type="button"
            onClick={() => reveal(inst.key)}
            disabled={card.revealed}
            data-tour="explain"
            className="min-h-11 px-1 text-sm text-muted disabled:opacity-50 sm:px-2"
          >
            {tr('Explain')}
          </button>
        )}
        <FlagButton itemId={itemId.calc(t.id)} section="calc" context={`seed ${inst.seed}: ${inst.text}`} />
        {bar?.end}
        {blocks && !bar && !card.result && (
          <button
            type="button"
            className="min-h-11 min-w-11 rounded-xl bg-surface-2"
            onClick={onNext}
            aria-label={tr('Skip to next question')}
          >
            ↓
          </button>
        )}
      </header>
      {/* In exam mode the solution waits for an answer, like Explain. */}
      {t.paper && (
        <DoneBar id={t.id} solution={card.result || (exam && !card.revealed) ? undefined : card.revealed} onSolution={showSolution} />
      )}

      {blocks ? (
        <Workspace
          question={question}
          ask={ask}
          onCanvas
          tools={!card.result && palette}
          canvas={
            <FlowWorkspace
              chips={card.chips}
              initial={card.flow}
              prefill={prefill}
              onChange={(flow) => {
                setFlow(inst.key, flow);
                if (active && !demo) onboarding.reach(flowStage(flow));
              }}
              strictUnits={exam}
              table={massTable}
              notation={massTableOf(t.levels)}
              species={species}
              locked={!!card.result}
              solved={!!card.result?.correct && !!card.flowAnswered}
              fault={card.fault}
              title={t.title}
              problem={
                <div className="space-y-2 px-3 py-2">
                  {inst.tagged.intro && t.caseStudy && (
                    <div data-problem-stem className="text-[13px] leading-loose">
                      <p className="text-xs font-semibold text-accent">{stemHeading(t)}</p>
                      <p>
                        <MathText>{inst.tagged.intro}</MathText>
                      </p>
                    </div>
                  )}
                  <p data-problem-text className="text-[15px] leading-loose">
                    <MathText>{inst.tagged.text}</MathText>
                  </p>
                  {inst.tagged.untold.map((line) => (
                    <p key={line} data-problem-text className="text-[13px] leading-loose">
                      <MathText>{line}</MathText>
                    </p>
                  ))}
                  {t.paper && <p className="text-xs text-muted">{paperCredit(t.paper.year)}</p>}
                  <p className="text-sm text-muted">
                    {ask}
                    {exam && !card.result && tr(' Exam mode: units are not converted for you.')}
                  </p>
                </div>
              }
              answer={{ label: t.answer.label, unit: t.answer.unit }}
              onSubmit={(q, label, computed) => submit({ id: 'flow', label, q, sig: 4, source: 'step' }, computed)}
              apiRef={flowApi}
            />
          }
          rest={(card.result || card.revealed) && after}
        />
      ) : (
        <div className="relative flex min-h-0 flex-1 flex-col">
          {pinned && (
            <div
              ref={stripRef}
              className="absolute inset-x-0 top-0 z-10 flex gap-2 overflow-x-auto border-b border-border bg-bg px-4 py-2 [scrollbar-width:none] [&>*]:shrink-0"
              aria-label={tr('Pinned chips')}
            >
              {chipButtons}
            </div>
          )}
          <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 ${card.result ? 'pb-4' : 'pb-24'}`}>
            {/* On a laptop the question and chips sit on the left, and the working, result and explanation on the right. */}
            <div className={`space-y-4 lg:grid lg:items-start lg:gap-6 lg:space-y-0 ${twoColumns ? 'lg:grid-cols-2' : ''}`}>
              <div className="min-w-0 space-y-4">
                {question}
                <div ref={chipsRef} role="group" className="flex flex-wrap gap-2" aria-label={tr('Givens and results')} data-tour="givens">
                  {chipButtons}
                </div>

                {card.steps.length > 0 && (
                  <ol className="space-y-2" aria-label={tr('Your steps')}>
                    {card.steps.map((s) => {
                      const chip = card.chips.find((c) => c.id === s.output)!;
                      return (
                        <li key={s.id} className="rounded-xl border border-border p-3">
                          <p className="text-xs text-muted">{s.title}</p>
                          {s.latex && (
                            <div className="my-1 overflow-x-auto overflow-y-hidden text-sm">
                              <Tex>{s.latex}</Tex>
                            </div>
                          )}
                          {chipButton(chip)}
                          {s.warnings.map((w) => (
                            <p key={w} className="mt-1 text-xs text-warn">
                              {w}
                            </p>
                          ))}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
              {twoColumns && (
                <div className="min-w-0 space-y-4">
                  {working && (
                    <div ref={panelRef} className="scroll-mt-16">
                      {workPanel}
                    </div>
                  )}
                  {after}
                </div>
              )}
            </div>
          </div>
          {!card.result && (
            <PeriodicTable
              table={massTable}
              used={new Set(card.chips.filter((c) => c.source === 'element').map((c) => c.label))}
              onTap={tapElement}
              className="bottom-2"
            />
          )}
        </div>
      )}

      {coach}
      {/* A first visit: the starter sequence is offered first, in the place of the hints. */}
      {showHints && inviting && !card.result && (
        <aside aria-label={tr('Tip from Rad')} className="flex items-center gap-2 border-t border-border bg-surface px-3 py-2">
          <Rad pose="pointing" size={44} className="shrink-0" />
          <p className="min-w-0 flex-1 text-sm leading-snug">
            <span className="block text-xs font-semibold text-accent">{tr('New to flowcharts?')}</span>
            {tr('Learn how they work in three short problems.')}
          </p>
          <Link to="/start" className="flex min-h-11 shrink-0 items-center rounded-xl bg-accent px-3 text-sm font-semibold text-accent-ink">
            {tr('Start')}
          </Link>
          <button type="button" onClick={onboarding.dismissInvite} className="min-h-11 min-w-11 shrink-0 px-1 text-sm text-muted">
            {tr('Skip')}
          </button>
        </aside>
      )}
      {showHints && !inviting && !card.result && (
        <aside
          aria-label={tr('Tip from Rad')}
          aria-live="polite"
          className="flex items-center gap-2 border-t border-border bg-surface px-3 py-2"
        >
          <Rad pose="pointing" size={44} className="shrink-0" />
          <p className="min-w-0 flex-1 text-sm leading-snug">
            <span className="block text-xs font-semibold text-accent">{HINT_TEXT[view][onboarding.stage].title}</span>
            {HINT_TEXT[view][onboarding.stage].text}
          </p>
          <button
            type="button"
            onClick={onboarding.finishHints}
            aria-label={tr('Hide tips')}
            className="grid size-11 shrink-0 place-items-center text-muted"
          >
            ✕
          </button>
        </aside>
      )}
      {/* In the Blocks view the answer is the canvas's Answer block. */}
      {!card.result && !blocks && (
        <div className="border-t border-border bg-bg px-4 pt-2">
          <div
            ref={zoneRef}
            data-tour="answer"
            className={`flex min-h-12 items-center justify-center rounded-xl border-2 border-dashed transition-colors ${
              drag?.target?.kind === 'answer'
                ? 'border-accent bg-accent/15'
                : drag?.item.kind === 'chip'
                  ? 'border-accent'
                  : selectedChip
                    ? 'border-transparent'
                    : 'border-border'
            }`}
          >
            {selectedChip && drag?.item.kind !== 'chip' ? (
              // 44 px inside the zone's 2 px borders keeps the zone 48 px, so selecting a chip does not move the bar.
              <button
                type="button"
                className="min-h-11 w-full rounded-xl bg-accent px-4 font-medium text-accent-ink active:opacity-70"
                onClick={() => submit()}
              >
                {tr('Submit {0}', selectedChip.label)}
              </button>
            ) : (
              <p className="px-3 text-center text-sm text-muted">
                {drag?.item.kind === 'chip'
                  ? tr('Drop to submit {0}', drag.item.chip.label)
                  : picking
                    ? tr('Finish the operation first, then answer here')
                    : tr('Answer: drag a chip here, or tap one')}
              </p>
            )}
          </div>
        </div>
      )}
      {/* In the Blocks view there is nothing to press here until it is answered: the canvas has the room. */}
      <div className={`flex gap-2 bg-bg px-4 py-2 ${card.result ? 'border-t border-border' : blocks ? 'hidden' : ''}`} data-tour="actions">
        {card.result ? (
          <>
            {(!card.result.correct || t.paper) && (
              // A wrong answer goes back to the working; a past question that was right starts again from nothing.
              <button
                type="button"
                className={`${barBtn} bg-surface-2`}
                onClick={() => (card.result?.correct ? restart(inst) : setResult(inst.key, undefined))}
              >
                {tr('Try again')}
              </button>
            )}
            <button
              type="button"
              className={`${barBtn} flex-1 bg-accent text-accent-ink ${blocks ? 'lg:max-w-[22rem]' : ''}`}
              onClick={onNext}
            >
              {tr('Next ↓')}
            </button>
          </>
        ) : selectedChip ? (
          <>
            <button
              type="button"
              className={`${barBtn} flex-1 bg-surface-2`}
              onClick={() =>
                setSheet({
                  kind: 'arith',
                  def: convertDef,
                  initial: selectedChip,
                })
              }
            >
              {tr('Convert')}
            </button>
            <button type="button" className={`${barBtn} bg-surface-2`} aria-label={tr('Deselect')} onClick={() => setSelected(null)}>
              ✕
            </button>
          </>
        ) : (
          <>
            <button type="button" className={`${barBtn} bg-surface-2`} disabled={card.steps.length === 0} onClick={() => undo(inst.key)}>
              {tr('Undo')}
            </button>
            <button
              type="button"
              className={`${barBtn} flex-1 bg-accent whitespace-nowrap text-accent-ink max-[359px]:px-2`}
              onClick={() => setSheet({ kind: 'pick' })}
            >
              {tr('+ Operation')}
            </button>
            <button type="button" className={`${barBtn} bg-surface-2`} onClick={onNext} aria-label={tr('Skip to next question')}>
              ↓
            </button>
          </>
        )}
      </div>

      {drag &&
        createPortal(
          <div
            aria-hidden
            className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[120%] drop-shadow-lg"
            style={{ left: drag.x, top: drag.y }}
          >
            {drag.item.kind === 'chip' ? (
              <ChipButton chip={drag.item.chip} selected />
            ) : (
              <span className="block rounded-xl border-l-4 border-l-accent bg-surface-2 px-3 py-2 text-sm font-medium">
                {paletteName(drag.item.item)}
              </span>
            )}
          </div>,
          document.body,
        )}

      <OperationSheet
        mode={sheet}
        setMode={setSheet}
        onClose={() => setSheet(null)}
        topic={t.topic}
        levels={t.levels}
        skills={t.skills}
        exam={exam}
        table={card.table}
      />
    </article>
  );
}
