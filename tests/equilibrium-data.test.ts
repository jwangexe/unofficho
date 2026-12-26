import { describe, expect, it } from 'vitest';
import { calcTemplateById } from '@/data/templates';
import { checkAnswer } from '@/engine/check';
import { runOp } from '@/engine/graph';
import { displayValue, qty, type Quantity } from '@/engine/quantity';
import { instantiate, type CalcInstance } from '@/engine/template';

const op = (...a: Parameters<typeof runOp>): Quantity => {
  const r = runOp(...a);
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
};
const template = (id: string) => calcTemplateById.get(id)!;
const deal = (id: string, n = 400): CalcInstance[] =>
  Array.from({ length: n }, (_, seed) => {
    const r = instantiate(template(id), seed);
    if (!r.ok) throw new Error(`seed ${seed}: ${r.error.message}`);
    return r.value;
  });
const given = (i: CalcInstance, key: string) => [...i.givens, ...i.masses].find((g) => g.key === key)!.q;

describe('Ksp by arithmetic, with c° left out, is marked right', () => {
  it('s × (2s)² for an MX₂ salt', () => {
    const id = 'calc-r1-ksp-from-mass-solubility';
    for (const i of deal(id)) {
      const s = op('div', [given(i, 'rho'), given(i, 'M')]);
      const X = op('scale', [s], { coef: 2 });
      expect(checkAnswer(template(id), i, op('mul', [s, op('pow', [X], { exponent: 2 })]), [s, X]).correct).toBe(true);
      // Only the units are repaired: s² is still wrong.
      expect(checkAnswer(template(id), i, op('pow', [s], { exponent: 2 }), [s]).correct).toBe(false);
    }
  });

  it('Ksp ÷ [Cl⁻], also rounded to three figures', () => {
    const id = 'calc-r1-common-ion';
    for (const i of deal(id)) {
      const s = op('div', [given(i, 'Ksp'), given(i, 'cCl')]);
      expect(checkAnswer(template(id), i, s, []).correct).toBe(true);
      const rounded = qty(Number((displayValue(given(i, 'Ksp')) / displayValue(given(i, 'cCl'))).toPrecision(3)), 'mol/dm3');
      expect(checkAnswer(template(id), i, rounded, []).correct, i.text).toBe(true);
    }
  });

  it('the root of Ksp ÷ xˣyʸ', () => {
    const id = 'calc-ksp';
    for (const i of deal(id)) {
      const [x, y] = [given(i, 'x').value, given(i, 'y').value] as [number, number];
      const s = op('pow', [op('scale', [given(i, 'Ksp')], { coef: 1 / (x ** x * y ** y) })], { exponent: 1 / (x + y) });
      expect(checkAnswer(template(id), i, s, []).correct).toBe(true);
    }
  });
});

it('calc-ksp has no M₂X₂ salt', () => {
  const salts = new Set(deal('calc-ksp').map((i) => `${given(i, 'x').value}:${given(i, 'y').value}`));
  expect([...salts].sort()).toEqual(['1:1', '1:2', '1:3', '2:1', '2:3']);
});

it('H₂ + I₂ ⇌ 2HI has a Kc near 50, and the usual slip is still explained', () => {
  const id = 'calc-al-kc-from-initial';
  let explained = 0;
  for (const i of deal(id)) {
    expect(i.expected.value).toBeGreaterThan(30);
    expect(i.expected.value).toBeLessThan(70);
    for (const m of i.misconceptionValues) if (checkAnswer(template(id), i, m.q, []).diagnoses[0] === m.message) explained++;
  }
  expect(explained).toBeGreaterThan(300);
});

it('combustion questions describe a compound that can exist: H ≤ 2C + 2, and even', () => {
  for (const i of deal('calc-r1-combustion-analysis')) {
    const n = (m: string, M: string) => given(i, m).value / given(i, M).value;
    const ratio = (2 * n('mH2O', 'MH2O')) / n('mCO2', 'MCO2');
    const possible = [2, 3, 4, 5, 6].some((c) => {
      const h = Math.round(ratio * c);
      return Math.abs(ratio * c - h) < 0.02 && h % 2 === 0 && h <= 2 * c + 2;
    });
    expect(possible, i.text).toBe(true);
    expect(i.misconceptionValues).toHaveLength(1);
  }
});
