/**
 * Where a wrong answer's flowchart goes wrong. There is no stored route to compare with: one thing at a time is changed in the
 * student's own flowchart (another quantity in a gap, two inputs swapped, a sign, a coefficient, a power of ten), and the change
 * that makes the answer exactly right says what is wrong. If changes in different places would, or none does, the cause is not
 * known, and this only says which step to check first. Pure, so it can be tested.
 */
import { readAnswer } from '@/engine/check';
import { eqDim } from '@/engine/dims';
import { varSpec } from '@/engine/formula';
import type { ArithOp } from '@/engine/graph';
import type { Quantity } from '@/engine/quantity';
import type { QuestionSpecies } from '@/engine/species';
import { relClose, type CalcInstance, type CalcTemplate } from '@/engine/template';
import { getUnit } from '@/engine/units';
import type { MassTable } from '@/engine/elements';
import { tr } from '@/i18n';
import type { Chip } from '../store';
import { arithDef, coefficientsOf, evaluateBlocks, flowFormula, gapsOf, makesLoop, type Block, type BlockData, type Wire } from './model';
import { formulaById } from '@/engine/formulas';

export type FaultKind = 'unfinished' | 'wrong-quantity' | 'swapped' | 'sign' | 'conversion' | 'number' | 'operation' | 'step' | 'unknown';

export interface Fault {
  /** The block to look at. */
  block: string;
  gap?: string;
  /** False if this is only where to start looking. */
  sure: boolean;
  kind: FaultKind;
  message: string;
}

/** One change that would make the answer right. */
interface Hit {
  block: string;
  gap?: string;
  kind: FaultKind;
  /** A change to the value arriving in a gap, not to anything the student set: it is the same slip seen further along. */
  passive?: boolean;
  message: string;
}

const ANSWER = 'answer';
const OTHER_OP: Partial<Record<ArithOp, ArithOp>> = {
  add: 'sub',
  sub: 'add',
  mul: 'div',
  div: 'mul',
  ln: 'log10',
  log10: 'ln',
  exp: 'pow10',
  pow10: 'exp',
};
const POWERS = [-3, -2, -1, -0.5, 1 / 3, 0.5, 1, 2, 3, 4];
const SMALL = [1, 2, 3, 4, 5, 6];
/** What a slip in converting units is out by. */
const FACTORS = [1e3, 1e-3, 1e6, 1e-6, 100, 0.01, 60, 1 / 60];

const plain = (text: string) => Number(text.trim().replace('−', '-'));
const isRaw = (d: BlockData) => ['given', 'const', 'element', 'number'].includes(d.kind);

export function findFault({
  template: t,
  inst,
  blocks,
  wires,
  chips,
  species,
  table,
}: {
  template: CalcTemplate;
  inst: CalcInstance;
  blocks: readonly Block[];
  wires: readonly Wire[];
  chips: readonly Chip[];
  species: QuestionSpecies;
  table: MassTable;
}): Fault | null {
  const values = evaluateBlocks(blocks, wires, chips, false, species, table);
  const submitted = values[ANSWER]?.value;
  if (!submitted) return null;
  const byId = new Map(blocks.map((b) => [b.id, b.data]));
  const sourceOf = (id: string, gap: string) => wires.find((w) => w.target === id && w.targetHandle === gap)?.source;
  const nameOf = (id: string) => values[id]?.label || tr('this value');

  // The blocks that lead to the answer, each after the ones it takes values from.
  const path: string[] = [];
  const visit = (id: string) => {
    if (path.includes(id)) return;
    const d = byId.get(id);
    if (!d) return;
    for (const g of gapsOf(d, table)) {
      const from = sourceOf(id, g.id);
      if (from) visit(from);
    }
    path.push(id);
  };
  visit(ANSWER);
  const steps = path.filter((id) => !isRaw(byId.get(id)!) && id !== ANSWER);
  const feeds = (id: string, into: string) => {
    const seen = [into];
    for (const x of seen) for (const w of wires) if (w.target === x && !seen.includes(w.source)) seen.push(w.source);
    return seen.includes(id);
  };

  // A typed decimal may be a rounded constant, which no change makes exactly right.
  const rounded = path.some((id) => {
    const d = byId.get(id)!;
    return d.kind === 'number' && !Number.isInteger(plain(d.text));
  });
  const like = inst.expected;
  const isRight = (q: Quantity | undefined, within = 1e-6) => {
    if (!q) return false;
    const read = readAnswer(t, inst, q);
    return eqDim(read.dim, like.dim) && (like.value === 0 ? Math.abs(read.value) < 1e-12 : relClose(read.value, like.value, within));
  };
  const near = (q: Quantity | undefined) => isRight(q, rounded ? 2e-3 : 1e-6);
  const same = (a: Quantity, b: Quantity) => eqDim(a.dim, b.dim) && relClose(a.value, b.value, 1e-6);

  const goingIn = (id: string, gap: string) => {
    const from = sourceOf(id, gap);
    return from === undefined ? undefined : values[from]?.value;
  };

  // The value that arrives at the Answer block may itself be the slip: a step on the way, or another block has the answer.
  const last = sourceOf(ANSWER, 'in')!;
  const onTheWay = Object.entries(inst.referenceValues).some(([id, q]) => id !== t.answer.node && same(submitted, q) && !same(q, like));
  const unfinished: Fault = {
    block: ANSWER,
    gap: 'in',
    sure: true,
    kind: 'unfinished',
    message: tr('{0} is a step on the way, not what the question asks for. There is more to do.', nameOf(last)),
  };
  if (isRaw(byId.get(last)!)) return unfinished;
  if (blocks.some((b) => b.id !== ANSWER && !isRaw(b.data) && isRight(values[b.id]?.value)))
    return {
      block: ANSWER,
      gap: 'in',
      sure: true,
      kind: 'wrong-quantity',
      message: tr('{0} isn’t what the question asks for. Look at what your other blocks work out.', nameOf(last)),
    };

  /** The answer if a block were changed: only the blocks after it are worked out again. */
  function tryOut(id: string, data: BlockData, inputs: Record<string, Quantity> = {}): Quantity | undefined {
    const after = path.filter((x) => feeds(id, x));
    const extra: Chip[] = [];
    const extraBlocks: Block[] = [];
    const joined: Wire[] = [];
    for (const x of after)
      for (const g of gapsOf(x === id ? data : byId.get(x)!, table)) {
        const from = sourceOf(x, g.id);
        if (x !== id && from && after.includes(from)) {
          joined.push({ source: from, target: x, targetHandle: g.id });
          continue;
        }
        const q = (x === id && inputs[g.id]) || goingIn(x, g.id);
        if (!q) return undefined;
        const chip = `x.${extra.length}`;
        extra.push({ id: chip, label: '', q, sig: 4, source: 'given' });
        extraBlocks.push({ id: chip, data: { kind: 'given', chipId: chip } });
        joined.push({ source: chip, target: x, targetHandle: g.id });
      }
    const own = after.map((x) => ({ id: x, data: x === id ? data : byId.get(x)! }));
    const chipsHere = byId.get(id)!.kind === 'given' ? [...chips, ...extra] : extra;
    return evaluateBlocks([...own, ...extraBlocks], joined, chipsHere, false, species, table)[ANSWER]?.value;
  }

  const hits: Hit[] = [];
  const attempt = (hit: Hit, data: BlockData, inputs?: Record<string, Quantity>) => {
    if (hits.some((h) => h.block === hit.block && h.gap === hit.gap && h.kind === hit.kind)) return;
    if (near(tryOut(hit.block, data, inputs))) hits.push(hit);
  };

  // Every quantity there is to choose from: the question's own, those on the canvas, and what the steps should give.
  const quantities: { id?: string; q: Quantity; made?: boolean }[] = [
    ...chips.map((c) => ({ q: c.q })),
    ...inst.masses.map((m) => ({ q: m.q })),
    ...blocks.flatMap((b) => (values[b.id]?.value ? [{ id: b.id, q: values[b.id]!.value! }] : [])),
    ...Object.entries(inst.referenceValues).flatMap(([id, q]) => (id === t.answer.node ? [] : [{ q, made: true }])),
  ];
  // The same number twice need not be tried twice (one worked out on the canvas may be barred by a loop, so all of those stay).
  const onHand = quantities.filter((x, i) => x.id || !quantities.slice(0, i).some((y) => !y.id && !!y.made === !!x.made && same(x.q, y.q)));
  const typed = path.some((id) => byId.get(id)!.kind === 'number');
  const scaled = (q: Quantity, by: number): Quantity => ({ ...q, value: q.value * by });
  const numberSlip = tr('A number in this step is wrong. Check any coefficients, ratios or powers.');

  for (const id of path) {
    const d = byId.get(id)!;
    if (d.kind === 'number') {
      const x = plain(d.text);
      const text = (n: number): BlockData => ({ kind: 'number', text: String(n) });
      if (x !== 0) attempt({ block: id, kind: 'sign', message: tr('The sign of this number is wrong.') }, text(-x));
      for (const f of FACTORS)
        attempt(
          { block: id, kind: 'conversion', message: tr('The size of this number is wrong: check the unit conversion it is for.') },
          text(x * f),
        );
      if (Number.isInteger(x) && Math.abs(x) <= 12)
        for (const n of SMALL)
          if (n !== x) attempt({ block: id, kind: 'number', message: tr('This number is wrong. Check it against the question.') }, text(n));
      continue;
    }
    if (d.kind !== 'arith' && d.kind !== 'formula') continue;
    const gaps = gapsOf(d, table);
    const inputs = Object.fromEntries(gaps.flatMap((g) => (goingIn(id, g.id) ? [[g.id, goingIn(id, g.id)!]] : [])));
    const label = (gap: string) => nameOf(sourceOf(id, gap) ?? '');

    // Two inputs in each other's places.
    if (d.kind === 'formula' || ['sub', 'div', 'sum'].includes(d.op))
      gaps.forEach((a, i) =>
        gaps.slice(i + 1).forEach((b) => {
          const [p, q] = [inputs[a.id]!, inputs[b.id]!];
          if (same(p, q)) return;
          attempt(
            {
              block: id,
              kind: 'swapped',
              message:
                d.kind === 'arith'
                  ? tr('The two inputs of this step are the wrong way round.')
                  : tr('{0} and {1} are in each other’s places.', label(a.id), label(b.id)),
            },
            d,
            { ...inputs, [a.id]: q, [b.id]: p },
          );
        }),
      );

    // The wrong quantity in a gap. A value worked out on the canvas is not compared with the steps' own: if it is wrong, so is
    // something before it.
    for (const g of gaps) {
      const from = sourceOf(id, g.id)!;
      const now = inputs[g.id]!;
      for (const other of onHand) {
        if (same(other.q, now) || (other.made && !isRaw(byId.get(from)!)) || (other.id && makesLoop(wires, other.id, id))) continue;
        // Right without a step that only changes its size: that step is a conversion that was not needed.
        const factor = !!other.id && feeds(other.id, from) && FACTORS.some((f) => same(scaled(now, f), other.q));
        attempt(
          factor
            ? { block: id, gap: g.id, kind: 'conversion', passive: true, message: sizeSlip(label(g.id)) }
            : {
                block: id,
                gap: g.id,
                kind: 'wrong-quantity',
                message:
                  d.kind === 'arith'
                    ? tr('{0} isn’t the right quantity for this step.', label(g.id))
                    : tr('{0} isn’t the right quantity for “{1}”.', label(g.id), g.label),
              },
          d,
          { ...inputs, [g.id]: other.q },
        );
      }
    }

    // What the student set on the block itself.
    if (d.kind === 'arith') {
      const op = OTHER_OP[d.op];
      if (op)
        attempt(
          { block: id, kind: 'operation', message: tr('“{0}” isn’t the right operation for this step.', arithDef(d.op).name) },
          { ...d, op },
          inputs,
        );
      if (d.op === 'pow') for (const p of POWERS) attempt({ block: id, kind: 'number', message: numberSlip }, { ...d, param: p }, inputs);
      d.coefs?.forEach((c, i) => {
        const set = (n: number): BlockData => ({ ...d, coefs: d.coefs!.map((x, j) => (j === i ? String(n) : x)) });
        const x = plain(c);
        attempt({ block: id, gap: `t${i + 1}`, kind: 'sign', message: signSlip(label(`t${i + 1}`)) }, set(-x), inputs);
        for (const n of SMALL)
          if (n !== Math.abs(x)) attempt({ block: id, kind: 'number', message: numberSlip }, set(x < 0 ? -n : n), inputs);
      });
    } else {
      const f = flowFormula(d, table)!;
      const set = (changes: Record<string, number>): BlockData => ({ ...d, steps: { ...d.steps, ...changes } });
      const group = formulaById.get(d.formula)!.species;
      if (group)
        coefficientsOf(d).forEach((nu, i) => {
          const key = group.coefficient(i + 1);
          attempt(
            {
              block: id,
              kind: 'sign',
              message: tr('A coefficient in this step has the wrong sign: reactants are negative and products are positive.'),
            },
            set({ [key]: -nu }),
            inputs,
          );
          for (const n of SMALL)
            if (n !== Math.abs(nu)) attempt({ block: id, kind: 'number', message: numberSlip }, set({ [key]: nu < 0 ? -n : n }), inputs);
        });
      else {
        const keys = Object.keys(d.steps);
        for (const k of keys) {
          const { min, max } = varSpec(f, k).stepper!;
          for (const n of SMALL)
            if (n !== d.steps[k] && n >= min && n <= max)
              attempt({ block: id, kind: 'number', message: numberSlip }, set({ [k]: n }), inputs);
        }
        // A ratio the wrong way up.
        if (keys.length === 2)
          attempt(
            { block: id, kind: 'number', message: numberSlip },
            set({ [keys[0]!]: d.steps[keys[1]!]!, [keys[1]!]: d.steps[keys[0]!]! }),
            inputs,
          );
      }
    }

    // The value going in is right but for its sign, or (only where a number was typed, as units are kept track of) its size.
    for (const g of gaps) {
      const now = inputs[g.id]!;
      const hit = { block: id, gap: g.id, passive: true };
      if (now.value !== 0 && now.kind !== 'abs-temp')
        attempt({ ...hit, kind: 'sign', message: signSlip(label(g.id)) }, d, { ...inputs, [g.id]: scaled(now, -1) });
      if (typed && now.kind !== 'abs-temp')
        for (const f of FACTORS)
          attempt({ ...hit, kind: 'conversion', message: sizeSlip(label(g.id)) }, d, { ...inputs, [g.id]: scaled(now, f) });
    }
  }

  // A slip may also happen to give an earlier step's value: only without one is the route just unfinished.
  if (onTheWay && hits.length === 0) return unfinished;

  // The same slip shows again in every gap after it.
  // So does one on the block itself: a quantity from the question is not what is wrong with it.
  const causes = hits.filter((h) => {
    const from = h.passive && h.gap ? sourceOf(h.block, h.gap) : undefined;
    if (!from) return true;
    if (hits.some((x) => x !== h && feeds(x.block, from))) return false;
    return !isRaw(byId.get(from)!) || !hits.some((x) => x.block === h.block && !x.passive);
  });
  const [first] = causes;
  const firstMade = causes.find((h) => !h.passive) ?? first;
  if (first && firstMade) {
    // A step's result that is only out by its sign or size may have gone wrong inside that step.
    const from = causes.length === 1 && first.passive ? sourceOf(first.block, first.gap!) : undefined;
    if (from && !isRaw(byId.get(from)!)) return { block: from, sure: false, kind: first.kind, message: startHere(first.kind) };
    const oneBlock = causes.every((h) => h.block === first.block);
    const oneKind = causes.every((h) => h.kind === first.kind);
    if (causes.length === 1 && !rounded && !onTheWay)
      return { block: first.block, ...(first.gap && { gap: first.gap }), sure: true, kind: first.kind, message: first.message };
    if (oneKind && first.kind === 'sign') return { block: firstMade.block, sure: false, kind: 'sign', message: startHere('sign') };
    if (oneKind && first.kind === 'conversion')
      return {
        block: firstMade.block,
        sure: false,
        kind: 'conversion',
        message: startHere('conversion'),
      };
    if (oneBlock && !rounded && !onTheWay)
      return {
        block: first.block,
        sure: true,
        kind: 'step',
        message: tr('This step is where it goes wrong. Check what goes into it and how it is combined.'),
      };
    return { block: firstMade.block, sure: false, kind: 'unknown', message: unsure(submitted, like) };
  }

  // Nothing single explains it: start at the first step that gives something the worked route does not.
  const known = Object.values(inst.referenceValues);
  const odd = steps.find((id) => values[id]?.value && !known.some((q) => same(values[id]!.value!, q)));
  return { block: odd ?? last, sure: false, kind: 'unknown', message: unsure(submitted, like) };
}

const sizeSlip = (label: string) => tr('The size of {0} is wrong in this step: a unit conversion is missing, or was done twice.', label);
const signSlip = (label: string) => tr('The sign of {0} is wrong in this step.', label);

const startHere = (kind: FaultKind) =>
  kind === 'sign'
    ? tr('A sign is wrong in your route. Check this step first.')
    : tr('A unit conversion is missing or was done twice. Check this step first.');

function unsure(submitted: Quantity, asked: Quantity) {
  const name = (q: Quantity) => getUnit(q.unit).symbol || tr('no units');
  return eqDim(submitted.dim, asked.dim) || submitted.unit === asked.unit
    ? tr('We can’t tell for certain what went wrong. Check this step first.')
    : tr('Your answer has units of {0}, but the question asks for {1}. Check this step first.', name(submitted), name(asked));
}

/** What a flowchart says, apart from where its blocks are: a fault stays marked until this changes. */
export const flowSignature = (blocks: readonly Block[], wires: readonly Wire[]) =>
  JSON.stringify([blocks.map((b) => [b.id, b.data]), wires.map((w) => [w.source, w.target, w.targetHandle])]);
