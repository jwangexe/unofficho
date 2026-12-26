/**
 * Learn mode's coach: the steps of a question, which blocks each needs, and which the student has reached. All of it comes
 * from the question's reference route, so the instructions cannot disagree with the blocks. Pure, so it can be tested.
 */
import { eqDim } from '@/engine/dims';
import { atomsIn, prettyFormula } from '@/engine/elements';
import { varSpec } from '@/engine/formula';
import { formulaById } from '@/engine/formulas';
import { isFormulaNode, nodeLabel, type ArithOp, type GraphNode, type OpNode } from '@/engine/graph';
import type { Quantity } from '@/engine/quantity';
import { tableQuantities } from '@/engine/table';
import { relClose, type CalcInstance, type CalcTemplate } from '@/engine/template';
import { tr } from '@/i18n';
import { arithDef, evaluateBlocks, solvableVars, type Block } from '../flow/model';
import { ARITH } from '../ArithPanel';
import { plainName } from '../arithmeticOnly';
import type { CardState } from '../store';
import type { CalcView } from '../view';

export interface CoachStep {
  /** The reference node's id, or `g.<key>` for a relative formula mass to add up. */
  id: string;
  label: string;
  /** What to do: which blocks to add and what to connect to them, or in Chips which operation to fill with what. */
  how: string;
  value: Quantity;
  /** The steps it uses. */
  uses: string[];
}

const list = (items: string[]) => items.join(', ');
/** An operation's name in the Chips view's list. */
const chipsOp = (op: ArithOp) => plainName(ARITH.find((d) => d.op === op)!).name;
const multiplyBy = (view: CalcView, what: string, n: number) =>
  view === 'chips'
    ? tr('Tap + Operation and choose “{0}” under Maths. Type {1}, and fill the slot with {2}.', chipsOp('scale'), n, what)
    : tr(
        'Add the blocks “{0}” and “{1}”. Type {2} in “{1}”, then connect it and {3} to “{0}”.',
        arithDef('mul').name,
        tr('Constant'),
        n,
        what,
      );
const weightedSum = (view: CalcView, terms: [string, number][]) => {
  const all = list(terms.map(([name, n]) => `${n} × ${name}`));
  return view === 'chips'
    ? tr('Tap + Operation and choose “{0}” under Maths. Give it these terms: {1}.', chipsOp('sum'), all)
    : tr('Add the block “{0}” and give it these terms: {1}.', arithDef('sum').name, all);
};

export function coachSteps(t: CalcTemplate, inst: CalcInstance, view: CalcView = 'blocks'): CoachStep[] {
  const masses = new Map(inst.masses.map((m) => [`g.${m.key}`, m]));
  const atoms = (ref: string) => [...atomsIn(masses.get(ref)!.formula)];
  /** A mass that has to be worked out, not just read off the table. */
  const isCompound = (ref: string) => masses.has(ref) && (atoms(ref).length > 1 || atoms(ref)[0]![1] > 1);
  const labels = new Map<string, string>(inst.givens.map((g) => [`g.${g.key}`, g.label]));
  for (const [ref, m] of masses) labels.set(ref, isCompound(ref) ? tr('Mr of {0}', prettyFormula(m.formula)) : m.formula);
  for (const n of t.reference)
    labels.set(`n.${n.id}`, (n.label ? nodeLabel(n) : n.id === t.answer.node ? t.answer.label : nodeLabel(n)).split(':')[0]!);
  const name = (ref: string) => (ref.startsWith('#') ? ref.slice(1) : (labels.get(ref) ?? ref));

  const steps: CoachStep[] = [];
  const tapped = new Set<string>();
  const push = (id: string, label: string, symbols: string[], how: string, value: Quantity, uses: string[]) => {
    const fresh = symbols.filter((s) => !tapped.has(s));
    fresh.forEach((s) => tapped.add(s));
    const table = fresh.length > 0 ? `${tr('Open the periodic table and tap {0}.', list(fresh))} ` : '';
    steps.push({ id, label, how: table + how, value, uses });
  };

  const addMass = (ref: string) => {
    const parts = atoms(ref);
    const how = parts.length > 1 ? weightedSum(view, parts) : multiplyBy(view, parts[0]![0], parts[0]![1]);
    push(
      ref,
      labels.get(ref)!,
      parts.map(([s]) => s),
      how,
      masses.get(ref)!.q,
      [],
    );
  };

  for (const node of t.reference) {
    const inputs = inputsOf(node);
    for (const ref of inputs) if (isCompound(ref) && !steps.some((s) => s.id === ref)) addMass(ref);
    const uses = inputs.flatMap((ref) => (ref.startsWith('n.') ? [ref.slice(2)] : isCompound(ref) ? [ref] : []));
    const symbols = inputs.flatMap((ref) => (masses.has(ref) && !isCompound(ref) ? [masses.get(ref)!.formula] : []));
    const how = isFormulaNode(node) ? formulaHow(node, name, view) : arithHow(node, name, view);
    push(node.id, name(`n.${node.id}`), symbols, how, inst.referenceValues[node.id]!, uses);
  }
  return steps;
}

const inputsOf = (n: GraphNode): string[] => (isFormulaNode(n) ? Object.values(n.inputs) : [...n.inputs]);

function formulaHow(node: Extract<GraphNode, { formula: string }>, name: (ref: string) => string, view: CalcView): string {
  const f = formulaById.get(node.formula)!;
  const vars = Object.entries(node.inputs).map(([sym, ref]) => ({ v: varSpec(f, sym), ref }));
  const steppers = vars.filter(({ v }) => v.stepper).map(({ v, ref }) => tr('Set {0} to {1}.', v.label, name(ref)));
  const wires = vars.filter(({ v }) => !v.stepper).map(({ v, ref }) => tr('{0} to {1} ({2})', name(ref), v.label, v.name));
  if (view === 'chips')
    return [
      tr('Tap + Operation and choose “{0}” under Formulas. Solve for {1}.', f.name, varSpec(f, node.solveFor).name),
      ...steppers,
      tr('Fill its slots: {0}.', wires.join('; ')),
    ].join(' ');
  return [
    solvableVars(f)[0]!.sym === node.solveFor
      ? tr('Add the block “{0}”.', f.name)
      : tr('Add the block “{0}” and set it to find {1}.', f.name, varSpec(f, node.solveFor).name),
    ...steppers,
    tr('Connect {0}.', wires.join('; ')),
  ].join(' ');
}

function arithHow(node: OpNode, name: (ref: string) => string, view: CalcView): string {
  const [a, b] = node.inputs.map(name);
  switch (node.op) {
    case 'sum':
      return weightedSum(
        view,
        node.inputs.map((ref, i) => [name(ref), node.coefs?.[i] ?? 1]),
      );
    case 'scale':
      return multiplyBy(view, a!, node.coef ?? 1);
    case 'add':
    case 'mul':
    case 'sub':
    case 'div':
      if (view === 'chips')
        return tr(
          'Tap + Operation and choose “{0}” under Maths. Put {1} in the first slot and {2} in the second.',
          chipsOp(node.op),
          a!,
          b!,
        );
      if (node.op === 'add' || node.op === 'mul')
        return tr('Add the block “{0}”. Connect {1} and {2} to it.', arithDef(node.op).name, a!, b!);
      return tr('Add the block “{0}”. Connect {1} to its first gap and {2} to its second.', arithDef(node.op).name, a!, b!);
    default:
      // No GCSE question needs the others; tests/learn.test.ts would catch one that did.
      throw new Error(`No instructions for ${node.op}`);
  }
}

/** Every value the student's canvas works out. */
export function canvasValues(card: Pick<CardState, 'flow' | 'chips'>): Quantity[] {
  if (!card.flow) return [];
  const blocks: Block[] = card.flow.nodes.map(({ id, data }) => ({ id, data }));
  const values = evaluateBlocks(blocks, card.flow.edges, card.chips);
  return blocks.flatMap(({ id, data }) => (data.kind === 'formula' || data.kind === 'arith' ? (values[id]?.value ?? []) : []));
}

/** Every value the student has worked out in the view they are in. */
export const workedValues = (card: Pick<CardState, 'flow' | 'chips' | 'table'>, view: CalcView): Quantity[] =>
  view === 'blocks' ? canvasValues(card) : [...card.chips.flatMap((c) => (c.source === 'step' ? c.q : [])), ...tableQuantities(card.table)];

const same = (a: Quantity, b: Quantity) => eqDim(a.dim, b.dim) && relClose(a.value, b.value, 1e-3);

/** The steps reached: their value has been worked out, or that of a later step that uses them. */
export function stepsDone(steps: readonly CoachStep[], values: readonly Quantity[]): Set<string> {
  const done = new Set(steps.filter((s) => values.some((v) => same(v, s.value))).map((s) => s.id));
  for (const s of [...steps].reverse()) if (done.has(s.id)) s.uses.forEach((id) => done.add(id));
  return done;
}

/** What a common slip in the working means, if there is one and it is not also a right step. */
export function slipOn(inst: CalcInstance, steps: readonly CoachStep[], values: readonly Quantity[]): string | undefined {
  const wrong = values.filter((v) => !steps.some((s) => same(v, s.value)));
  return inst.misconceptionValues.find((m) => wrong.some((v) => same(v, m.q)))?.message;
}
