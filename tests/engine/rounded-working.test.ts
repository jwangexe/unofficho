/** Right working rounded along the way must pass, and a wrong method must not give the right answer by chance. */
import { describe, expect, it } from 'vitest';
import { CALC_TEMPLATES, calcTemplateById, CASE_PARTS, PROBLEMS } from '@/data/templates';
import { PAPER_TASKS } from '@/data/templates/papers';
import { checkAnswer } from '@/engine/check';
import { evaluateGraph, type GraphNode } from '@/engine/graph';
import { add, weightedSum } from '@/engine/ops';
import { fromSI, qty, type Quantity } from '@/engine/quantity';
import { parseAnswer, referenceText } from '@/features/review/reviewLogic';
import {
  instantiate,
  relClose,
  roundSig,
  startingValues,
  type CalcInstance,
  type CalcTemplate,
  type Misconception,
} from '@/engine/template';

const deal = (t: CalcTemplate, seed: number) => {
  const r = instantiate(t, seed);
  if (!r.ok) throw new Error(`${t.id} ${seed}: ${r.error.message}`);
  return r.value;
};
function follow(inst: CalcInstance, nodes: GraphNode[], answer: string, round = (x: number) => x): Quantity {
  const env = startingValues(inst);
  for (const n of nodes) {
    const r = evaluateGraph([n], env);
    if (!r.ok) throw new Error(r.error.message);
    const q = r.value[`n.${n.id}`]!;
    env[`n.${n.id}`] = { ...q, value: qty(round(fromSI(q.value, q.unit, q.kind)), q.unit, q.kind).value };
  }
  return env[`n.${answer}`]!;
}
const right = (t: CalcTemplate, inst: CalcInstance, q: Quantity) => checkAnswer(t, inst, q, []).correct;
/** A wrong route that has no answer at all with these numbers cannot pass. */
const slipPasses = (t: CalcTemplate, inst: CalcInstance, m: Misconception) => {
  const r = evaluateGraph(m.reference, startingValues(inst));
  const q = r.ok && r.value[`n.${m.answer}`];
  // With n = 1, leaving n out is not a slip: the working is the same.
  return !!q && !relClose(q.value, inst.expected.value, 1e-9) && right(t, inst, q);
};
const SEEDS = Array.from({ length: 200 }, (_, i) => i);

const TEMPLATES = new Map([...CALC_TEMPLATES, ...PROBLEMS, ...CASE_PARTS].map((t) => [t.id, t]));
/** Rounding totals of exact data, or a correction of a few kJ in thousands, is the mistake these questions are about. */
const NEEDS_MORE_FIGURES = new Set(['calc-dh-du', 'calc-gc-bond-ammonia', 'calc-gc-isotopes-two', 'calc-gc-isotopes-three']);

describe('every question, over 40 deals', () => {
  it('takes right working with every step rounded to 3 figures', () => {
    const refused: string[] = [];
    for (const t of TEMPLATES.values()) {
      if (NEEDS_MORE_FIGURES.has(t.id)) continue;
      // A pH counts its decimal places: 8.94, not 8.9.
      const ph = /^p[HKO]/.test(t.answer.label);
      const round = (x: number) => (ph && x > 1 && x < 14 ? Number(x.toFixed(2)) : roundSig(x, 3));
      for (const s of SEEDS.slice(0, 40)) {
        const inst = deal(t, s);
        if (!right(t, inst, follow(inst, t.reference, t.answer.node, round))) refused.push(`${t.id} ${s}`);
      }
    }
    expect(refused).toEqual([]);
  }, 60_000);

  it('never lets a wrong method give the right answer by chance', () => {
    const passed: string[] = [];
    for (const t of TEMPLATES.values())
      for (const s of SEEDS.slice(0, 40)) {
        const inst = deal(t, s);
        if (t.misconceptions?.some((m) => slipPasses(t, inst, m))) passed.push(`${t.id} ${s}`);
      }
    expect(passed).toEqual([]);
  }, 60_000);
});

it('Kc from an equilibrium amount: right working rounded to 3 figures passes in every deal', () => {
  const t = calcTemplateById.get('calc-al-kc-from-initial')!;
  const refused = SEEDS.filter((s) => {
    const inst = deal(t, s);
    return !right(
      t,
      inst,
      follow(inst, t.reference, t.answer.node, (x) => roundSig(x, 3)),
    );
  });
  expect(refused).toEqual([]);
});

describe('the questions where a slip used to give the right answer, over 200 deals', () => {
  for (const id of [
    'calc-al-kc-from-initial',
    'calc-al-back-titration',
    'calc-gc-yield',
    'calc-first-order-remaining',
    'calc-al-empirical-formula',
    'calc-r2-edta-back-titration',
    'ms-lindemann-pressure',
  ])
    it(id, () => {
      const t = TEMPLATES.get(id)!;
      const passed = SEEDS.filter((s) => {
        const inst = deal(t, s);
        return t.misconceptions!.some((m) => slipPasses(t, inst, m));
      });
      expect(passed).toEqual([]);
    });
});

it('steady state is only asked for where the intermediate stays scarce', () => {
  const t = calcTemplateById.get('calc-ssa-keff')!;
  for (const s of SEEDS) {
    const v = Object.fromEntries(deal(t, s).givens.map((g) => [g.key, g.q.value]));
    expect(v.k1! / (v.km1! + v.k2!), `${s}`).toBeLessThan(0.1);
  }
});

it('1992 task 5.6 takes the answer to two figures that its explanation gives', () => {
  const t = PAPER_TASKS.find((x) => x.id === 'icho-1992-5-6')!;
  const inst = deal(t, 1);
  expect(right(t, inst, qty(180, 'dm3/mol'))).toBe(true);
  expect(right(t, inst, qty(175, 'dm3/mol'))).toBe(false);
});

it('2019 task 6.5 catches the missing end groups when m is rounded to 17 too', () => {
  const t = PAPER_TASKS.find((x) => x.id === 'icho-2019-6-5')!;
  const inst = deal(t, 1);
  for (const m of t.misconceptions!) {
    expect(right(t, inst, follow(inst, m.reference, m.answer))).toBe(false);
  }
  const whole = t.reference.map((n): GraphNode => (n.id === 'M2' ? { id: 'M2', op: 'mul', inputs: ['#17', 'g.MLys'] } : n));
  expect(right(t, inst, follow(inst, whole, 'Mn'))).toBe(true);
});

it('a temperature of unknown kind plus a change is not called a change', () => {
  const unknown: Quantity = { ...qty(300, 'K'), kind: undefined };
  const change = qty(5, 'K', 'delta-temp');
  const kind = (r: ReturnType<typeof add>) => (r.ok ? r.value.kind : r.error.message);
  expect(kind(add(unknown, change))).toBeUndefined();
  expect(kind(add(change, unknown))).toBeUndefined();
  expect(kind(add(change, change))).toBe('delta-temp');
  expect(kind(add(qty(300, 'K', 'abs-temp'), change))).toBe('abs-temp');
  const sum = (...qs: Quantity[]) => weightedSum(qs.map((q) => ({ coef: 1, q })));
  expect(kind(sum(unknown, change))).toBeUndefined();
  expect(kind(sum(change, change))).toBe('delta-temp');
});

it('ΔH and ΔU: the answer the review page shows passes', () => {
  const t = calcTemplateById.get('calc-dh-du')!;
  const refused = SEEDS.filter((s) => {
    const inst = deal(t, s);
    const typed = parseAnswer(referenceText(inst.expected), t.answer.unit, inst.expected.kind);
    if (!typed.ok) throw new Error(typed.error);
    return !right(t, inst, typed.q);
  });
  expect(refused).toEqual([]);
});
