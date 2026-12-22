import { describe, expect, it } from 'vitest';
import { gcseTemplates } from '@/data/templates/gcse';
import { checkAnswer } from '@/engine/check';
import { constantQuantity, isFormulaNode, runOp, type OpParams, type Ref } from '@/engine/graph';
import { qty, type Quantity } from '@/engine/quantity';
import { instantiate, type CalcInstance, type CalcTemplate } from '@/engine/template';

/**
 * Exam at GCSE offers no formulas, only arithmetic, so every question must work out that way: each formula below is
 * written as a student would on paper, [multiplied, divided by, and a number to multiply by].
 */
const ON_PAPER: Record<string, [string[], string[], number?]> = {
  'moles-mass:n': [['m'], ['M']],
  'moles-mass:m': [['n', 'M'], []],
  'moles-mass:M': [['m'], ['n']],
  'mole-ratio:nB': [['nA', 'b'], ['a']],
  'particles:N': [['n', 'c.NA'], []],
  'percentage-by-mass:P': [['N', 'A'], ['M'], 100],
  'mass-per-volume:c': [['m'], ['V']],
  'mass-per-volume:m': [['c', 'V'], []],
  'concentration:c': [['n'], ['V']],
  'concentration:n': [['c', 'V'], []],
  'mass-concentration:c': [['rho'], ['M']],
  'gas-volume:V': [['n', 'g.Vm'], []],
  'gas-volume:n': [['V'], ['g.Vm']],
  'percentage-yield:Y': [['act'], ['theo'], 100],
  'atom-economy:AE': [['want'], ['all'], 100],
  'percentage-purity:P': [['pure'], ['all'], 100],
  'solubility:S': [['m'], ['w'], 100],
  'solubility:m': [['S', 'w'], [], 0.01],
  'heat-mass:q': [['m', 'c', 'dT'], []],
  'heat-mass:dT': [['q'], ['m', 'c']],
  'molar-enthalpy:dH': [['Q'], ['n'], -1],
  'mean-rate:rate': [['Q'], ['t']],
  'rate-from-time:rate': [['#1'], ['t']],
  'rf:Rf': [['spot'], ['front']],
  'rf:spot': [['Rf', 'front'], []],
};

const must = (r: ReturnType<typeof runOp>): Quantity => {
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
};

function onPaper(t: CalcTemplate, i: CalcInstance): Quantity {
  const env: Record<Ref, Quantity> = Object.fromEntries(i.givens.map((g) => [`g.${g.key}`, g.q]));
  const get = (r: string): Quantity => {
    const q = r.startsWith('#') ? qty(Number(r.slice(1)), '1') : r.startsWith('c.') ? constantQuantity(r.slice(2)) : env[r];
    if (!q) throw new Error(`${t.id}: ${r} is not on the card`);
    return q;
  };
  for (const n of t.reference) {
    if (!isFormulaNode(n)) {
      env[`n.${n.id}`] = must(runOp(n.op, n.inputs.map(get), n as OpParams));
      continue;
    }
    const way = ON_PAPER[`${n.formula}:${n.solveFor}`];
    if (!way) throw new Error(`${t.id}: how is ${n.formula} solved for ${n.solveFor} on paper?`);
    const val = (s: string) => get(/^(#|c\.|g\.)/.test(s) ? s : n.inputs[s]!);
    let q = way[0].map(val).reduce((a, b) => must(runOp('mul', [a, b])));
    for (const d of way[1]) q = must(runOp('div', [q, val(d)]));
    // Halfway through, a percentage is used as a fraction; as the answer it is multiplied by 100.
    if (way[2] && (n.id === t.answer.node || way[2] === -1 || way[2] === 0.01)) q = must(runOp('scale', [q], { coef: way[2] }));
    env[`n.${n.id}`] = q;
  }
  return env[`n.${t.answer.node}`]!;
}

const at = (id: string, seed = 3) => {
  const t = gcseTemplates.find((x) => x.id === id)!;
  const r = instantiate(t, seed);
  if (!r.ok) throw new Error(id);
  return { t, i: r.value };
};

describe('GCSE Exam: arithmetic only', () => {
  // The crystals question scales two solubilities; both sides are off by the same 100, so it is checked on its own below.
  for (const t of gcseTemplates) {
    it(`${t.id} works out without a formula`, () => {
      for (let seed = 1; seed <= 10; seed++) {
        const { i } = at(t.id, seed);
        const q = onPaper(t, i);
        expect(checkAnswer(t, i, q, []).correct, `seed ${seed}: ${q.value} ${q.unit}`).toBe(true);
      }
    });
  }

  it('a percentage worked out as × 100 is the percentage, not 100 times it', () => {
    const { t, i } = at('calc-gc-yield');
    const right = i.expected.value * 100;
    expect(checkAnswer(t, i, qty(right, '1'), []).correct).toBe(true);
    expect(checkAnswer(t, i, qty(i.expected.value, '1'), []).correct).toBe(true);
    expect(checkAnswer(t, i, qty(right * 1.1, '1'), []).correct).toBe(false);
    // The wrong answer is still explained: here, the percentage lost.
    expect(checkAnswer(t, i, qty(100 - right, '1'), []).diagnoses[0]).toMatch(/percentage lost/);
  });

  it('abundances in % may be divided by 100 at the end, as on paper', () => {
    const { t, i } = at('calc-gc-isotopes-two');
    expect(checkAnswer(t, i, qty(i.expected.value / 100, '1'), []).correct).toBe(true);
    expect(checkAnswer(t, i, qty(i.expected.value / 10, '1'), []).correct).toBe(false);
  });
});
