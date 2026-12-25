import { useState, type ReactNode } from 'react';
import { formulaInScope, levelRank, wrongKForLevel, LEVELS, type LevelId } from '@/data/levels';
import { ANY_COURSE, courseFormula, GCSE_ONLY, type GcseSkill } from '@/data/levels/courses';
import { massTableOf } from '@/engine/elements';
import { FORMULAS, formulaFor } from '@/engine/formulas';
import { Sheet } from '@/ui/Sheet';
import { Tex } from '@/ui/Tex';
import { ARITH, ArithPanel, type ArithDef } from './ArithPanel';
import { ARITHMETIC_NOTE, isArithmetic, plainName } from './arithmeticOnly';
import { FormulaPanel, type ComputeOutput } from './FormulaPanel';
import { TablePanel } from './TablePanel';
import type { QuestionSpecies } from '@/engine/species';
import type { CalcTable } from '@/engine/table';
import type { Chip } from './store';
import { useLevelPrefs, useLevelStore } from '../level/store';
import { tr } from '@/i18n';

export type SheetMode =
  { kind: 'pick' } | { kind: 'formula'; id: string } | { kind: 'arith'; def: ArithDef; initial?: Chip } | { kind: 'table' };

const TABS = ['formulas', 'maths', 'table'] as const;
const TAB_NAMES = { formulas: tr('Formulas'), maths: tr('Maths'), table: tr('Table') } as const;

export const TOPIC_NAMES: Record<string, string> = {
  stoich: tr('Stoichiometry'),
  thermo: tr('Thermodynamics'),
  kinetics: tr('Kinetics'),
  equilibrium: tr('Equilibrium & acids'),
  electro: tr('Electrochemistry'),
  other: tr('Spectroscopy & other'),
};

/** The level whose formulas the sheet lists: the student's, or the question's own when it is above it (opened from a link). */
function sheetLevel(level: LevelId, itemLevels: readonly LevelId[]): LevelId {
  if (itemLevels.length === 0 || itemLevels.some((l) => levelRank(l) <= levelRank(level))) return level;
  return [...itemLevels].sort((a, b) => levelRank(a) - levelRank(b))[0]!;
}

/**
 * The formulas to offer for a question: those within the level, or all of them when the setting is on. None in Exam at
 * GCSE (`arithmeticOnly`).
 */
export function useVisibleFormulas(levels: readonly LevelId[], skills?: readonly GcseSkill[] | undefined, exam = false) {
  const { level, course } = useLevelPrefs();
  const scope = sheetLevel(level, levels);
  // A GCSE question brings its own formulas with it, as a warm-up at A-Level or from outside the student's course.
  const isGcse = !!skills;
  const allFormulas = useLevelStore((s) => s.allFormulas);
  const setAllFormulas = useLevelStore((s) => s.setAllFormulas);
  // Never the other convention's Kc and Kp: two of each would only confuse.
  const offered = FORMULAS.filter((f) => !wrongKForLevel(scope, f.id) && (scope === 'gcse' || isGcse || !GCSE_ONLY.has(f.id)));
  const inScope = (id: string) =>
    scope === 'gcse' && course ? courseFormula(course, id, skills) : formulaInScope(scope, id) || (isGcse && courseFormula(ANY_COURSE, id));
  const arithmeticOnly = exam && scope === 'gcse';
  const visible = arithmeticOnly ? [] : allFormulas ? offered : offered.filter((f) => inScope(f.id));
  const hidden = offered.filter((f) => !inScope(f.id)).length;
  // Written as the question writes them: with Mr at GCSE.
  const asWritten = (id: string) => formulaFor(id, massTableOf(levels))!;
  return { scope, arithmeticOnly, allFormulas, setAllFormulas, visible: visible.map((f) => asWritten(f.id)), hidden, asWritten };
}

/** Choosing an operation. The operation itself opens under the question (WorkPanel), not in this sheet. */
export function OperationSheet({
  mode,
  setMode,
  onClose,
  topic,
  levels,
  skills,
  exam,
  table,
}: {
  mode: SheetMode | null;
  setMode: (m: SheetMode) => void;
  onClose: () => void;
  topic: string;
  /** The question's levels, so a question above the student's level still lists its formulas. */
  levels: readonly LevelId[];
  skills?: readonly GcseSkill[] | undefined;
  exam: boolean;
  table: CalcTable | undefined;
}) {
  const [tab, setTab] = useState<'formulas' | 'maths' | 'table'>('formulas');
  const [showAll, setShowAll] = useState(false);
  // Formulas beyond the level are hidden unless "Show all formulas" is on.
  const { scope, arithmeticOnly, allFormulas, setAllFormulas, visible, hidden, asWritten } = useVisibleFormulas(levels, skills, exam);
  const onCourse = useLevelPrefs().course?.board && scope === 'gcse';
  const beyond = onCourse ? tr('not on your course') : tr('beyond {0}', LEVELS[scope].name);

  // Stoichiometry (n = m/M, c = n/V…) is pinned first for every question; then the question's topic.
  const PINNED = 'stoich';
  const pinnedFormulas = visible.filter((f) => f.topic === PINNED);
  const topicFormulas = topic === PINNED ? [] : visible.filter((f) => f.topic === topic);
  const otherTopics = [...new Set(visible.map((f) => f.topic))].filter((t) => t !== topic && t !== PINNED);

  /** Compact tile for the pinned basics: the equation first, its name underneath. */
  const formulaTile = (id: string) => {
    const f = asWritten(id);
    return (
      <li key={id}>
        <button
          type="button"
          onClick={() => setMode({ kind: 'formula', id })}
          aria-label={f.name}
          className="flex min-h-16 w-full flex-col items-start justify-center gap-0.5 rounded-xl bg-surface-2 px-3 py-2 text-left"
        >
          <span className="max-w-full overflow-hidden">
            <Tex>{f.latex}</Tex>
          </span>
          <span className="text-xs leading-tight text-muted">{f.name}</span>
        </button>
      </li>
    );
  };

  const formulaButton = (id: string) => {
    const f = asWritten(id);
    return (
      <li key={id}>
        <button
          type="button"
          onClick={() => setMode({ kind: 'formula', id })}
          className="flex min-h-14 w-full flex-col items-start gap-1 rounded-xl bg-surface-2 px-3 py-2 text-left"
        >
          <span className="text-sm">{f.name}</span>
          <span className="max-w-full overflow-hidden text-sm text-muted">
            <Tex>{f.latex}</Tex>
          </span>
        </button>
      </li>
    );
  };

  const sections: Record<(typeof TABS)[number], ReactNode> = {
    formulas: (
      <>
        <h3 className="mb-2 text-xs font-semibold text-muted">{TOPIC_NAMES[PINNED]}</h3>
        <ul className="grid grid-cols-2 gap-2" aria-label={TOPIC_NAMES[PINNED]}>
          {pinnedFormulas.map((f) => formulaTile(f.id))}
        </ul>
        {topicFormulas.length > 0 && (
          <>
            <h3 className="mt-4 mb-2 text-xs font-semibold text-muted">{TOPIC_NAMES[topic] ?? topic}</h3>
            <ul className="space-y-2">{topicFormulas.map((f) => formulaButton(f.id))}</ul>
          </>
        )}
        <button type="button" onClick={() => setShowAll((x) => !x)} aria-expanded={showAll} className="mt-3 min-h-11 text-sm text-muted">
          {tr('{0} Other topics', showAll ? '▾' : '▸')}
        </button>
        {showAll &&
          otherTopics.map((t) => (
            <div key={t} className="mt-2">
              <h3 className="mb-2 text-xs font-semibold text-muted">{TOPIC_NAMES[t] ?? t}</h3>
              <ul className="space-y-2">{visible.filter((f) => f.topic === t).map((f) => formulaButton(f.id))}</ul>
            </div>
          ))}
        {hidden > 0 && (
          <p className="mt-4 rounded-xl border border-border p-3 text-sm text-muted">
            {allFormulas
              ? tr('Showing every formula, including {0} {1}. ', hidden, beyond)
              : tr('{0} formulas {1} are hidden. ', hidden, beyond)}
            <button type="button" onClick={() => void setAllFormulas(!allFormulas)} className="text-accent underline underline-offset-4">
              {allFormulas ? tr('Show only {0}', onCourse ? tr('my course') : LEVELS[scope].name) : tr('Show all formulas')}
            </button>
          </p>
        )}
      </>
    ),
    maths: (
      <ul className="grid grid-cols-3 gap-2">
        {(arithmeticOnly ? ARITH.filter(isArithmetic).map(plainName) : ARITH).map((d) => (
          <li key={d.op}>
            <button
              type="button"
              onClick={() => setMode({ kind: 'arith', def: d })}
              className="flex min-h-16 w-full flex-col items-center justify-center rounded-xl bg-surface-2 px-1"
            >
              <span aria-hidden className="text-lg">
                {d.symbol}
              </span>
              <span className="text-xs leading-tight text-muted">{d.name}</span>
            </button>
          </li>
        ))}
      </ul>
    ),
    table: (
      <div className="space-y-3">
        <p className="text-sm leading-relaxed text-muted">
          {tr(
            'Work on several values at once: put the masses of each element (or each titre) in a row, then apply a formula or a step to make the next row, such as mass → moles → ÷ smallest. Send any value back as a chip.',
          )}
        </p>
        <button
          type="button"
          onClick={() => setMode({ kind: 'table' })}
          className="min-h-12 w-full rounded-xl bg-accent font-semibold text-accent-ink"
        >
          {table
            ? table.rows.length === 1
              ? tr('Continue the table (1 row)')
              : tr('Continue the table ({0} rows)', table.rows.length)
            : tr('Start a table')}
        </button>
      </div>
    ),
  };

  if (arithmeticOnly)
    return (
      <Sheet open={mode?.kind === 'pick'} onClose={onClose} title={tr('Choose an operation')}>
        <p className="mb-3 text-sm text-muted">{ARITHMETIC_NOTE}</p>
        {sections.maths}
      </Sheet>
    );

  // On a phone, one section at a time behind tabs. On a wide screen, all three side by side, so nothing hides behind a tab.
  return (
    <Sheet open={mode?.kind === 'pick'} onClose={onClose} title={tr('Choose an operation')} wide>
      {mode?.kind === 'pick' && (
        <>
          <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-surface-2 p-1 lg:hidden" role="tablist">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`min-h-11 rounded-lg text-sm capitalize ${tab === t ? 'bg-surface font-semibold' : 'text-muted'}`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="lg:grid lg:grid-cols-[2fr_1fr_1fr] lg:gap-6">
            {TABS.map((t) => (
              <section key={t} aria-label={TAB_NAMES[t]} className={`${tab === t ? '' : 'hidden'} min-w-0 lg:block`}>
                <h2 className="mb-2 hidden text-sm font-semibold lg:block">{TAB_NAMES[t]}</h2>
                {sections[t]}
              </section>
            ))}
          </div>
        </>
      )}
    </Sheet>
  );
}

/** The chosen operation, open under the question so the question stays in view while it is filled in. */
export function WorkPanel({
  mode,
  setMode,
  onClose,
  chips,
  levels,
  skills,
  strictUnits,
  species,
  table,
  onTableChange,
  onCompute,
}: {
  mode: Exclude<SheetMode, { kind: 'pick' }>;
  setMode: (m: SheetMode) => void;
  onClose: () => void;
  chips: Chip[];
  levels: readonly LevelId[];
  skills?: readonly GcseSkill[] | undefined;
  strictUnits?: boolean;
  species: QuestionSpecies;
  table: CalcTable | undefined;
  onTableChange: (table: CalcTable | undefined) => void;
  onCompute: (out: ComputeOutput) => void;
}) {
  const { visible, arithmeticOnly, asWritten } = useVisibleFormulas(levels, skills, strictUnits);
  const title = mode.kind === 'formula' ? asWritten(mode.id).name : mode.kind === 'arith' ? mode.def.name : tr('Table');

  return (
    <section aria-label={title} className="rounded-2xl border border-accent/40 bg-surface p-3">
      <div className="mb-2 flex items-center">
        <button
          type="button"
          onClick={() => setMode({ kind: 'pick' })}
          className="mr-1 min-h-11 px-1 text-muted"
          aria-label={tr('Back to operations')}
        >
          ‹
        </button>
        <h2 className="min-w-0 flex-1 truncate font-semibold">{title}</h2>
        <button type="button" onClick={onClose} className="min-h-11 min-w-11 text-muted" aria-label={tr('Close')}>
          ✕
        </button>
      </div>
      {mode.kind === 'formula' && (
        <FormulaPanel
          key={mode.id}
          formula={asWritten(mode.id)}
          chips={chips}
          strictUnits={strictUnits}
          species={species}
          onCompute={onCompute}
        />
      )}
      {mode.kind === 'table' && (
        <TablePanel
          table={table}
          onChange={onTableChange}
          chips={chips}
          formulas={visible.filter((f) => !f.species)}
          onCompute={onCompute}
        />
      )}
      {mode.kind === 'arith' && (
        <ArithPanel
          key={mode.def.op + (mode.initial?.id ?? '')}
          def={mode.def}
          chips={chips}
          initial={mode.initial}
          strictUnits={strictUnits}
          arithmeticOnly={arithmeticOnly}
          {...(species.standard && { standard: species.standard })}
          onCompute={onCompute}
        />
      )}
    </section>
  );
}
