import { useState, type PointerEvent, type ReactNode } from 'react';
import type { LevelId } from '@/data/levels';
import type { GcseSkill } from '@/data/levels/courses';
import { CONSTANTS } from '@/engine/constants';
import { formulaById } from '@/engine/formulas';
import type { ArithOp } from '@/engine/graph';
import { Tex } from '@/ui/Tex';
import { ARITHMETIC_NOTE, isArithmetic, isGcseConstant } from './arithmeticOnly';
import { FLOW_ARITH } from './flow/model';
import { TOPIC_NAMES, useVisibleFormulas } from './OperationSheet';
import { tr } from '@/i18n';

/** A block in the palette: what is added to the canvas when it is dragged there or tapped. */
export type PaletteItem =
  { kind: 'formula'; id: string } | { kind: 'arith'; op: ArithOp } | { kind: 'const'; id: string } | { kind: 'number' };

/** A stable key for a palette block, to tell which one is being dragged. */
export const paletteKey = (m: PaletteItem) => (m.kind === 'number' ? m.kind : `${m.kind}:${m.kind === 'arith' ? m.op : m.id}`);

/** The name a palette block shows while it is dragged. */
export const paletteName = (m: PaletteItem) =>
  m.kind === 'formula'
    ? (formulaById.get(m.id)?.name ?? m.id)
    : m.kind === 'arith'
      ? (FLOW_ARITH.find((d) => d.op === m.op)?.name ?? m.op)
      : m.kind === 'number'
        ? tr('Constant')
        : (CONSTANTS.find((c) => c.id === m.id)?.name ?? m.id);

type DragProps = { onPointerDown: (e: PointerEvent<HTMLButtonElement>) => void };

const tile =
  'flex min-h-14 w-full select-none flex-col justify-center rounded-xl border-l-4 bg-surface-2 px-3 py-1.5 text-left [-webkit-touch-callout:none]';

/**
 * The blocks to build with: maths operations, formulas and constants. Drag one onto the canvas,
 * or tap it. Rows that scroll sideways on a phone; a column on a laptop.
 */
export function BlockPalette({
  topic,
  levels,
  skills,
  exam,
  bind,
  onAdd,
  lifted,
}: {
  topic: string;
  levels: readonly LevelId[];
  skills?: readonly GcseSkill[] | undefined;
  exam: boolean;
  bind: (m: PaletteItem) => DragProps;
  onAdd: (m: PaletteItem) => void;
  /** Key of the block being dragged. */
  lifted?: string;
}) {
  const [showOthers, setShowOthers] = useState(false);
  const [showConstants, setShowConstants] = useState(false);
  const { visible, arithmeticOnly, asWritten } = useVisibleFormulas(levels, skills, exam);
  const PINNED = 'stoich';
  const first = visible.filter((f) => f.topic === PINNED || f.topic === topic);
  const others = visible.filter((f) => f.topic !== PINNED && f.topic !== topic);

  // Named by its own text: the symbol or equation is hidden from screen readers, so what is read is the name shown.
  const block = (m: PaletteItem, body: ReactNode, colour: string) => (
    <li key={paletteKey(m)} className="w-36 shrink-0 lg:w-auto">
      <button
        type="button"
        onClick={() => onAdd(m)}
        {...bind(m)}
        className={`${tile} ${colour} ${lifted === paletteKey(m) ? 'opacity-40' : ''}`}
      >
        {body}
      </button>
    </li>
  );

  const formulaBlock = (id: string) => {
    const f = asWritten(id);
    return block(
      { kind: 'formula', id },
      <>
        {/* Equations with stacked fractions are drawn smaller on a phone, or they would make the whole row taller. */}
        <span
          aria-hidden
          className={`max-w-full overflow-hidden text-xs ${(f.latex.match(/frac/g)?.length ?? 0) > 1 ? 'max-lg:[zoom:0.65]' : ''}`}
        >
          <Tex>{f.latex}</Tex>
        </span>
        <span className="truncate text-xs leading-tight text-muted">{f.name}</span>
      </>,
      'border-l-accent',
    );
  };

  // Phone: one row that scrolls sideways, so the canvas stays in view under it. Laptop: a column of groups.
  const group = 'flex shrink-0 gap-2 lg:block';
  const heading = 'hidden lg:mb-1.5 lg:block lg:text-xs lg:font-semibold lg:text-muted';
  const list = 'flex gap-2 lg:grid lg:grid-cols-2';
  const toggle =
    'flex min-h-14 w-28 shrink-0 items-center rounded-xl border border-dashed border-border px-3 text-left text-sm text-muted lg:mt-1 lg:min-h-11 lg:w-auto lg:border-0 lg:px-0';

  return (
    <section aria-label={tr('Blocks')} className="min-w-0">
      <p className="mb-2 hidden text-xs text-muted lg:block">
        {tr('Drag a block onto the canvas, or tap it. To connect, tap a value and then a gap, or drag from its dot.')}
      </p>
      {arithmeticOnly && <p className="mb-2 text-xs text-muted">{ARITHMETIC_NOTE}</p>}
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin] lg:block lg:space-y-3 lg:overflow-visible lg:pb-0">
        <div className={group}>
          <h3 className={heading}>{tr('Maths')}</h3>
          <ul className={list}>
            {block(
              { kind: 'number' },
              <>
                <span aria-hidden className="text-base">
                  123
                </span>
                <span className="truncate text-xs leading-tight text-muted">{tr('Constant')}</span>
              </>,
              'border-l-muted',
            )}
            {(arithmeticOnly ? FLOW_ARITH.filter(isArithmetic) : FLOW_ARITH).map((d) =>
              block(
                { kind: 'arith', op: d.op },
                <>
                  <span aria-hidden className="text-base">
                    {d.symbol}
                  </span>
                  <span className="truncate text-xs leading-tight text-muted">{d.name}</span>
                </>,
                'border-l-warn',
              ),
            )}
          </ul>
        </div>
        {!arithmeticOnly && (
          <div className={group}>
            <h3 className={heading}>
              {TOPIC_NAMES[PINNED]}
              {topic !== PINNED && TOPIC_NAMES[topic] ? tr(' and {0}', TOPIC_NAMES[topic]) : ''}
            </h3>
            <ul className={list}>{first.map((f) => formulaBlock(f.id))}</ul>
            {others.length > 0 && (
              <>
                <button type="button" onClick={() => setShowOthers((x) => !x)} aria-expanded={showOthers} className={toggle}>
                  {tr('{0} Other topics', showOthers ? '▾' : '▸')}
                </button>
                {showOthers && <ul className={list}>{others.map((f) => formulaBlock(f.id))}</ul>}
              </>
            )}
          </div>
        )}
        <div className={group}>
          <button type="button" onClick={() => setShowConstants((x) => !x)} aria-expanded={showConstants} className={toggle}>
            {tr('{0} Constants', showConstants ? '▾' : '▸')}
          </button>
          {showConstants && (
            <ul className={list}>
              {CONSTANTS.filter((c) => !arithmeticOnly || isGcseConstant(c.id)).map((c) =>
                block(
                  { kind: 'const', id: c.id },
                  <>
                    <span aria-hidden className="text-base">
                      <Tex>{c.latex}</Tex>
                    </span>
                    <span className="truncate text-xs leading-tight text-muted">{c.name}</span>
                  </>,
                  'border-l-muted',
                ),
              )}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
