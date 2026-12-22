import { describe, expect, it } from 'vitest';
import { formulaInScope, LEVEL_IDS } from '@/data/levels';
import { ALL_TEMPLATES, calcTemplateById, CASE_PARTS, templateFormulas } from '@/data/templates';
import { checkAnswer } from '@/engine/check';
import { solveFormula, withSpecies } from '@/engine/formula';
import { formulaById } from '@/engine/formulas';
import { runOp } from '@/engine/graph';
import { displayValue, qty, type Quantity } from '@/engine/quantity';
import { templateAt } from '@/engine/standardK';
import { instantiate } from '@/engine/template';

const at = (id: string, level: 'alevel' | 'ukcho1' | 'ukcho2' | 'icho') => templateAt(calcTemplateById.get(id)!, level);
const deal = (id: string, level: 'alevel' | 'icho', seed = 3) => {
  const t = at(id, level);
  const r = instantiate(t, seed);
  if (!r.ok) throw new Error(r.error.message);
  return { t, inst: r.value };
};
const op = (...a: Parameters<typeof runOp>): Quantity => {
  const r = runOp(...a);
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
};

describe('K has no units at UKChO Round 2 and IChO', () => {
  it('every question over Kc or Kp: with units up to Round 1, without them above', () => {
    const withK = [...ALL_TEMPLATES, ...CASE_PARTS].filter((t) => templateFormulas(t).some((f) => f === 'kc' || f === 'kp'));
    expect(withK.length).toBeGreaterThanOrEqual(6);
    for (const t of withK) {
      expect(templateAt(t, 'ukcho1'), t.id).toBe(t);
      const s = templateAt(t, 'icho');
      expect(templateAt(t, 'ukcho2'), t.id).toBe(s);
      expect(templateFormulas(s), t.id).not.toContain('kc');
      expect(templateFormulas(s), t.id).not.toContain('kp');
      expect(s.wordings.join(' '), t.id).not.toMatch(/units/);
      for (let seed = 1; seed <= 20; seed++) {
        const r = instantiate(s, seed);
        if (!r.ok) throw new Error(`${t.id}: ${r.error.message}`);
        for (const [q, label] of [...r.value.givens.map((g) => [g.q, g.label] as const), [r.value.expected, s.answer.label] as const])
          if (/^K[cp]$/.test(label)) expect(q.unit, `${t.id} ${label}`).toBe('1');
      }
    }
  });

  it('offers one kind of Kc and Kp at each level', () => {
    // GCSE has neither.
    for (const l of LEVEL_IDS.filter((x) => x !== 'gcse')) {
      const standard = l === 'ukcho2' || l === 'icho';
      for (const f of ['kc', 'kp']) {
        expect(formulaInScope(l, f), `${l} ${f}`).toBe(!standard);
        expect(formulaInScope(l, `${f}-std`), `${l} ${f}-std`).toBe(standard);
      }
    }
  });

  it('Kp is relative to p° = 1 bar, whatever unit the pressures are in', () => {
    const f = withSpecies(formulaById.get('kp-std')!, 2);
    const nu = { nu1: qty(-1, '1'), nu2: qty(2, '1') };
    const k = (a: Quantity, b: Quantity) => {
      const r = solveFormula(f, 'K', { ...nu, X1: a, X2: b });
      if (!r.ok) throw new Error(r.error.message);
      return r.value.quantity;
    };
    expect(k(qty(50, 'kPa'), qty(200, 'kPa'))).toMatchObject({ unit: '1' });
    expect(k(qty(50, 'kPa'), qty(200, 'kPa')).value).toBeCloseTo(8, 9);
    expect(k(qty(0.5, 'bar'), qty(2, 'bar')).value).toBeCloseTo(8, 9);
  });

  it('the Contact process: K goes straight into the K and ICE formulas', () => {
    const { inst } = deal('calc-al-kc-find-concentration', 'icho');
    const [K, S, O] = ['K', 'cS', 'cO'].map((k) => inst.givens.find((g) => g.key === k)!.q) as [Quantity, Quantity, Quantity];
    const c = displayValue(inst.expected);
    expect(c ** 2 / (displayValue(S) ** 2 * displayValue(O))).toBeCloseTo(displayValue(K), 6);
    const ice = withSpecies(formulaById.get('ice')!, 3);
    const r = solveFormula(ice, 'xi', {
      ...{ K, nu1: qty(-2, '1'), X01: S, nu2: qty(-1, '1'), X02: O, nu3: qty(2, '1'), X03: inst.expected },
    });
    expect(r.ok && Math.abs(r.value.quantity.value)).toBeLessThan(1e-6);
  });

  it('working in plain blocks, with c° left out, is marked right', () => {
    const { t, inst } = deal('calc-al-kc-find-concentration', 'icho');
    const [K, S, O] = ['K', 'cS', 'cO'].map((k) => inst.givens.find((g) => g.key === k)!.q) as [Quantity, Quantity, Quantity];
    const root = op('pow', [op('mul', [op('mul', [K, op('pow', [S], { exponent: 2 })]), O])], { exponent: 0.5, standard: 'c°' });
    expect(root.unit).toBe('mol/dm3');
    expect(runOp('pow', [op('mul', [S, O]), O].slice(0, 1), { exponent: 0.25 }).ok).toBe(false);
    expect(checkAnswer(t, inst, root, [])).toMatchObject({ correct: true, dimOk: true });
    // A real slip in the units is still one.
    expect(checkAnswer(t, inst, qty(1, 'mol'), []).dimOk).toBe(false);
    // At A-level the units of Kc do the work, so the same must not be waved through.
    const a = deal('calc-al-kc-units', 'alevel');
    expect(checkAnswer(a.t, a.inst, qty(displayValue(a.inst.expected), '1'), []).correct).toBe(false);
  });

  it('p° left out of Kp is taken as pressures in bar', () => {
    const { t, inst } = deal('calc-al-kp-haber', 'icho');
    const [N, H, A] = ['pN', 'pH', 'pA'].map((k) => inst.givens.find((g) => g.key === k)!.q) as [Quantity, Quantity, Quantity];
    const K = op('div', [op('pow', [A], { exponent: 2 }), op('mul', [N, op('pow', [H], { exponent: 3 })])]);
    expect(checkAnswer(t, inst, K, []).correct).toBe(true);
  });
});
