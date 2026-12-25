/**
 * What the starter problems have on their canvas to begin with, and the one hint that fits where the student has got to.
 * Pure, so it can be tested. Hints go by the values on the canvas, not by one stored route.
 */
import { flowSignature } from '../flow/fault';
import { STARTER_TEMPLATES } from '@/data/starter';
import { massTableOf } from '@/engine/elements';
import { formulaFor } from '@/engine/formulas';
import { qty, type Quantity } from '@/engine/quantity';
import { eqDim } from '@/engine/dims';
import { instantiate, relClose, type CalcInstance } from '@/engine/template';
import { getUnit } from '@/engine/units';
import { tr } from '@/i18n';
import { arithDef, evaluateBlocks, gapsOf, type BlockData } from '../flow/model';
import type { Prefill } from '../flow/prefill';
import type { CardState } from '../store';

const MOLES: BlockData = { kind: 'formula', formula: 'moles-mass', solveFor: 'n', steps: {} };
const wire = (source: string, target: string, targetHandle: string) => ({
  id: `start-${target}-${targetHandle}`,
  source,
  target,
  targetHandle,
});

/** On a phone the blocks stack to the right of the givens; on a laptop they run on towards the Answer block. */
const BESIDE = { wide: { x: 610, y: 0 }, narrow: { x: 610, y: 0 } };
const BELOW = { wide: { x: 610, y: 190 }, narrow: { x: 610, y: 190 } };

/** By problem: complete but for one block, then but for two; the third starts blank. */
const PREFILL: Record<string, Prefill> = {
  'start-1': {
    nodes: [{ id: 'one', data: MOLES, ...BESIDE }],
    edges: [wire('g.m', 'one', 'm'), wire('g.Mr', 'one', 'M')],
    room: [{ wide: { x: 870, y: 60 }, narrow: BELOW.narrow }],
    answer: { x: 1130, y: 60 },
  },
  'start-2': {
    nodes: [{ id: 'first', data: MOLES, ...BESIDE }],
    edges: [wire('g.m1', 'first', 'm'), wire('g.Mr', 'first', 'M')],
    room: [BELOW, { wide: { x: 950, y: 90 }, narrow: { x: 850, y: 90 } }],
    answer: { x: 1210, y: 90 },
  },
  'start-3': { nodes: [], edges: [], room: [BESIDE], answer: { x: 960, y: 0 } },
};

export const STARTERS = STARTER_TEMPLATES.map((template) => ({ template, prefill: PREFILL[template.id]! }));
export type Starter = (typeof STARTERS)[number];

/** A problem's one instance: its numbers are fixed. */
export function starterQuestion(s: Starter): CalcInstance {
  const made = instantiate(s.template, 1);
  if (!made.ok) throw new Error(made.error.message);
  return made.value;
}

const same = (a: Quantity, b: Quantity) => eqDim(getUnit(a.unit).dim, getUnit(b.unit).dim) && relClose(a.value, b.value, 0.001);

/** The next block to add, going by the values already worked out. */
function nextBlock(id: string, has: (q: Quantity) => boolean, inst: CalcInstance): string {
  const moles = formulaFor('moles-mass', 'gcse')!.name;
  if (id === 'start-1')
    return has(qty(2, 'g'))
      ? tr('That is the mass of all the tablets. Turn it into moles with another “{0}” block.', moles)
      : tr('The moles in one tablet are done. One block is missing: find “{0}” among the blocks and tap it.', arithDef('mul').name);
  if (id === 'start-2') {
    if (has(qty(8, 'g'))) return tr('That is the total mass. Turn it into moles with a “{0}” block.', moles);
    return has(inst.referenceValues.second!)
      ? tr('Both bags are in moles. Tap “{0}” to put them together.', arithDef('add').name)
      : tr('The first bag is done. Tap “{0}” to do the same for the second.', moles);
  }
  return tr('Tap “{0}”: it turns a mass into moles.', moles);
}

/** One short hint for the canvas as it stands. */
export function starterHint(id: string, inst: CalcInstance, card: Pick<CardState, 'chips' | 'flow' | 'fault'>): string {
  const { nodes, edges } = card.flow ?? { nodes: [], edges: [] };
  // This very flowchart has just been marked wrong: the canvas says where to look.
  if (card.fault && card.fault.on === flowSignature(nodes, edges)) return tr('Change your flowchart, then submit again.');
  const table = massTableOf(STARTER_TEMPLATES[0]!.levels);
  const values = evaluateBlocks(nodes, edges, card.chips, false, { reaction: [] }, table);
  const name = (d: BlockData) =>
    d.kind === 'arith' ? arithDef(d.op).name : d.kind === 'formula' ? formulaFor(d.formula, table)!.name : '';
  const built = nodes.filter((n) => n.data.kind === 'arith' || n.data.kind === 'formula');

  if (values.answer?.value) return tr('Your result is in the Answer block. Tap Submit.');
  if (built.some((n) => Object.keys(values[n.id]!.gapErrors).length > 0 || values[n.id]!.error))
    return tr('Something doesn’t fit. The message on the block says why.');
  for (const n of built) {
    const gaps = gapsOf(n.data);
    const filled = gaps.filter((g) => edges.some((e) => e.target === n.id && e.targetHandle === g.id)).length;
    if (filled === 0) return tr('Now connect “{0}”: tap a value, then a gap.', name(n.data));
    if (filled < gaps.length) return tr('Fill the other gap in “{0}” the same way.', name(n.data));
  }
  const has = (q: Quantity) => built.some((n) => values[n.id]!.value && same(values[n.id]!.value!, q));
  if (has(inst.expected)) return tr('You have a result. Tap it, then the Answer block.');
  // A finished block that leads nowhere known may still be the start of a good route, so this only asks for a look.
  const known = [...Object.values(inst.referenceValues), qty(2, 'g'), qty(8, 'g')];
  const odd = built.find((n) => values[n.id]!.value && !known.some((q) => same(values[n.id]!.value!, q)));
  if (odd) return tr('Not sure about “{0}”? Check which value goes into each gap.', name(odd.data));
  return nextBlock(id, has, inst);
}
