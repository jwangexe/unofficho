import { describe, expect, it } from 'vitest';
import { checkAnswer } from '@/engine/check';
import { evaluateGraph, type GraphNode } from '@/engine/graph';
import type { PaperProblem } from '@/engine/paper';
import { fromSI, qty, type Quantity } from '@/engine/quantity';
import { instantiate, rng, roundSig, startingValues, type CalcInstance, type CalcTemplate } from '@/engine/template';

/**
 * Tasks whose tolerance has to be tighter than the usual 2%, because a slip the task tests lands inside it. The slip must
 * be marked wrong, and right working must still pass when it is rounded to three figures or more along the way.
 */
type Slip = (step: (id: string) => GraphNode) => GraphNode[];
const drop =
  (id: string, input: string): Slip =>
  (step) => {
    const n = step(id);
    if (!('op' in n)) throw new Error(`${id} is not arithmetic`);
    const at = n.inputs.indexOf(input);
    if (at < 0) throw new Error(`${id} has no ${input}`);
    const others = n.inputs.filter((_, i) => i !== at);
    const all: number[] = 'coefs' in n ? n.coefs : n.inputs.map((_: string, i: number) => (n.op === 'sub' && i ? -1 : 1));
    const coefs = all.filter((_, i) => i !== at);
    return [{ id: n.id, op: 'sum', inputs: others, coefs }];
  };

const TASKS: Record<string, Record<string, Slip>> = {
  'icho-1990-1-3': { 'the silica left out': drop('m', 'n.mq') },
  'icho-1991-5-1a': { 'the hydrogen left out': drop('m', 'n.mH') },
  'icho-1994-2-2c': {
    'the volume of alkali left out': () => [{ id: 'c', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.n', V: 'g.Va' } }],
  },
  'icho-1994-2-2d': { 'the NH₄⁺ that reacted not taken away': () => [{ id: 'nA', op: 'sub', inputs: ['n.n1', 'n.nE'] }] },
  'icho-1997-4-5a': {
    'the absorbance of In⁻ left out': drop('A', 'n.A2'),
    'x left out of c − x': () => [{ id: 'i', formula: 'weak-acid-approx', solveFor: 'H', inputs: { Ka: 'g.Ka', c: 'g.c' } }],
  },
  'icho-2001-3-8': { 'the entropy of graphite left out': drop('S', 'g.S3') },
  'icho-2002-2-5': { 'no blank correction': drop('k', 'g.A0'), 'the intercept left out': drop('d', 'g.b') },
  'icho-2002-10-4a': { 'the empty tank left out': drop('x', 'g.mt') },
  'icho-2003-34-4a': {
    'one mole of aluminium melted': () => [
      { id: 'H', op: 'sum', inputs: ['g.H1', 'g.H3', 'g.F2', 'g.H2', 'g.F1'], coefs: [3, 1, 1, -3, -1] },
    ],
  },
  'icho-2004-1-2b': {
    'the enthalpy for two moles of ethane used for one': () => [{ id: 'q', op: 'sum', inputs: ['n.q1', 'n.q2'], coefs: [-1, -1] }],
    'the ethane left out': drop('q', 'n.q2'),
  },
  'icho-2007-8-7c': { 'the CH₃ end left out': drop('M', 'g.ME') },
  'icho-2007-8-7d': { 'the CH₃ end left out': drop('M', 'g.ME') },
  'icho-2012-4-3': { 'δ left out': drop('M', 'n.mO') },
  'icho-2013-1-5': { 'the air pressure left out': drop('p', 'g.pa') },
  'icho-2019-6-2': { 'signal c not taken away': drop('A', 'g.Ac') },
};
/** Steps a slip needs that the right route does not have. */
const EXTRA: Record<string, GraphNode[]> = {
  'icho-1994-2-2d': [{ id: 'nE', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cb', V: 'g.Ve' } }],
};

/**
 * Slips no tolerance can catch: right working, rounded as the paper does or by another route the task allows, ends as far
 * from the answer as the slip or further on the same side. `right` is that answer, in the answer's unit. The slip is
 * caught by its own exact value instead (`exact` on the misconception).
 */
const HIDDEN: Record<string, { slip: Slip; right: number; how: string }> = {
  'icho-2019-6-5': { slip: drop('Mn', 'g.Mend'), right: 9.159, how: 'signal α in place of β, with the end groups' },
  'icho-2020-9-4': {
    slip: () => [{ id: 'Q', op: 'scale', inputs: ['n.c2'], coef: 1 }],
    right: 0.22,
    how: 'the official answer, to 2 figures',
  },
  'icho-2021-1-5': {
    slip: () => [{ id: 'k3', op: 'scale', inputs: ['n.r3'], coef: 1 }],
    right: 0.11 * 1.01,
    how: 'r₃ rounded to 0.11, as the data are to 2 figures',
  },
};

const files = import.meta.glob<{ default: PaperProblem[] }>('../src/data/templates/papers/icho-*.ts');
const years = new Set([...Object.keys(TASKS), ...Object.keys(HIDDEN)].map((id) => id.slice(0, 9)));
const loaded = await Promise.all(
  Object.entries(files)
    .filter(([path]) => [...years].some((y) => path.endsWith(`${y}.ts`)))
    .map(([, load]) => load()),
);
const problems = loaded.flatMap((m) => m.default);

function deal(id: string, seed: number): { t: CalcTemplate; inst: CalcInstance; official: number } {
  const p = problems.find((x) => id in x.official)!;
  const t = p.tasks.find((x) => x.id === id)!;
  const r = instantiate(t, seed);
  if (!r.ok) throw new Error(`${id}: ${r.error.message}`);
  return { t, inst: r.value, official: p.official[id]!.value };
}

/** The answer a route gives, with each step rounded as `round` says, in the step's own unit. */
function follow(t: CalcTemplate, inst: CalcInstance, nodes: GraphNode[], round: (x: number) => number = (x) => x): Quantity {
  const env = startingValues(inst);
  for (const n of nodes) {
    const r = evaluateGraph([n], env);
    if (!r.ok) throw new Error(`${t.id} ${n.id}: ${r.error.message}`);
    const q = r.value[`n.${n.id}`]!;
    env[`n.${n.id}`] = { ...q, value: qty(round(fromSI(q.value, q.unit, q.kind)), q.unit, q.kind).value };
  }
  return env[`n.${t.answer.node}`]!;
}

describe('past-paper tolerances tell the slip from the answer', () => {
  for (const [id, slips] of Object.entries(TASKS)) {
    it(`${id}: ${Object.keys(slips).join(', ')}`, () => {
      // A past paper's numbers are fixed, so one deal does for every way of rounding.
      const { t, inst, official } = deal(id, 0);
      const wrong = Object.values(slips).map((slip) => {
        const changed = slip((s) => t.reference.find((n) => n.id === s)!);
        return [...(EXTRA[id] ?? []), ...t.reference.map((n) => changed.find((c) => c.id === n.id) ?? n)];
      });
      const right = (q: Quantity) => checkAnswer(t, inst, q, []).correct;
      expect(right(inst.expected), 'the reference answer').toBe(true);
      expect(right(qty(official, t.answer.unit, inst.expected.kind)), 'the official answer').toBe(true);
      for (const nodes of wrong) expect(right(follow(t, inst, nodes)), 'the slip').toBe(false);
      for (let seed = 0; seed < 300; seed++) {
        // Each step rounded to 3 figures, 4, or not at all.
        const r = rng(seed);
        const round = (x: number) => [roundSig(x, 3), roundSig(x, 4), x][seed ? Math.floor(r() * 3) : 0]!;
        // A pH counts its decimal places: 8.94, not 8.9.
        const steps = t.answer.label === 'pH' ? (x: number) => (x > 1 && x < 14 ? Number(x.toFixed(2)) : round(x)) : round;
        const q = follow(t, inst, t.reference, steps);
        expect(right(q), `rounded working gives ${fromSI(q.value, t.answer.unit, q.kind)}`).toBe(true);
      }
    });
  }
});

describe('a slip inside the tolerance is caught by its exact value, and right working near it still passes', () => {
  for (const [id, { slip, right, how }] of Object.entries(HIDDEN))
    it(`${id}: ${how}`, () => {
      const { t, inst } = deal(id, 0);
      const changed = slip((s) => t.reference.find((n) => n.id === s)!);
      const wrong = follow(
        t,
        inst,
        t.reference.map((n) => changed.find((c) => c.id === n.id) ?? n),
      );
      const x = fromSI(wrong.value, t.answer.unit, wrong.kind);
      const answer = fromSI(inst.expected.value, t.answer.unit, inst.expected.kind);
      expect(x).toBeGreaterThan(right);
      expect(x).toBeLessThan(answer);
      expect(checkAnswer(t, inst, qty(right, t.answer.unit, inst.expected.kind), []).correct).toBe(true);

      const marked = checkAnswer(t, inst, wrong, [wrong]);
      expect(marked.correct).toBe(false);
      expect(marked.missed).toContain(t.answer.node);
      expect(marked.diagnoses).toEqual([t.misconceptions!.find((m) => m.exact)!.message]);
      for (let seed = 0; seed < 300; seed++) {
        const r = rng(seed);
        const round = (v: number) => [roundSig(v, 3), roundSig(v, 4), v][seed ? Math.floor(r() * 3) : 0]!;
        const q = follow(t, inst, t.reference, round);
        expect(checkAnswer(t, inst, q, []).correct, `rounded working gives ${fromSI(q.value, t.answer.unit, q.kind)}`).toBe(true);
      }
    });
});
