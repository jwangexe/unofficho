import { describe, expect, it } from 'vitest';
import { ALL_TEMPLATES, CASE_PARTS } from '@/data/templates';
import { checkAnswer } from '@/engine/check';
import { solveFormula } from '@/engine/formula';
import { formulaById } from '@/engine/formulas';
import { add, div, mul, sub, weightedSum } from '@/engine/ops';
import { displayValue, formatQuantity, qty, type Quantity } from '@/engine/quantity';
import { instantiate, massesUsed } from '@/engine/template';
import { unitChoices, unitForDim } from '@/engine/units';
import { D } from '@/engine/dims';
import { elementChip } from '@/features/calc/store';
import type { Result } from '@/engine/result';
import { renderPages } from '@/prerender';

const unwrap = <T>(r: Result<T>): T => {
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
};
const text = (r: Result<Quantity>) => formatQuantity(unwrap(r));
const all = [...ALL_TEMPLATES, ...CASE_PARTS];
const template = (id: string) => all.find((t) => t.id === id)!;

describe('relative masses have no units', () => {
  // "Mr", "Mr(CaCO₃)", "Ar(X)", "Mr of the carbonate"
  const relative = /^[AM]r\b/;
  for (const t of all)
    it(`${t.id} shows no units on an Ar or Mr`, () => {
      const i = unwrap(instantiate(t, 5));
      const shown: [string, Quantity][] = [
        ...[...i.givens, ...i.masses].map((g): [string, Quantity] => [g.label, g.q]),
        ...t.reference.map((n): [string, Quantity] => [n.label ?? n.id, i.referenceValues[n.id]!]),
        [t.answer.label, i.expected],
      ];
      for (const [label, q] of shown) if (relative.test(label)) expect(formatQuantity(q), label).not.toMatch(/mol/);
      for (const line of massesUsed(t, i)) if (relative.test(line)) expect(line).not.toMatch(/mol/);
    });

  it('no worked-example page gives an Ar or Mr answer units', () => {
    const answers = renderPages().flatMap((p) => p.html.replace(/<[^>]+>/g, '').match(/Answer: [AM]r\b[^=]*= .{12}/g) ?? []);
    expect(answers.length).toBeGreaterThan(5);
    expect(answers.filter((a) => /mol/.test(a))).toEqual([]);
  });

  it('a molar mass keeps its units', () => {
    const t = all.find((x) => x.levels.includes('alevel') && x.masses)!;
    expect(massesUsed(t, unwrap(instantiate(t, 5))).join()).toMatch(/^M\(.*g mol⁻¹/);
    expect(formatQuantity(elementChip('Ca', 'gcse').q)).toBe('40.0');
    expect(formatQuantity(elementChip('Ca', 'school').q)).toBe('40.1 g mol⁻¹');
    expect(unitForDim(D.molarMass, 0.1).id).toBe('g/mol');
    expect(unitChoices(D.molarMass).map((u) => u.id)).not.toContain('rel');
  });
});

describe('working with relative masses', () => {
  const Mr = qty(100, 'rel');
  it('sums, multiples and differences stay relative, and a ratio is a plain number', () => {
    expect(
      text(
        weightedSum([
          { coef: 1, q: qty(40, 'rel') },
          { coef: 3, q: qty(16, 'rel') },
        ]),
      ),
    ).toBe('88.0');
    expect(unwrap(mul(Mr, qty(2, '1'))).unit).toBe('rel');
    expect(text(div(qty(40, 'rel'), Mr))).toBe('0.400');
  });
  it('a typed number can be added to one, since neither shows units', () => {
    expect(text(add(Mr, qty(18, '1')))).toBe('118');
    expect(text(add(qty(18, '1'), Mr))).toBe('118');
    expect(text(sub(Mr, qty(60, '1')))).toBe('40.0');
    expect(
      text(
        weightedSum([
          { coef: 1, q: qty(40, '1') },
          { coef: 1, q: qty(16, 'rel') },
        ]),
      ),
    ).toBe('56.0');
    expect(add(Mr, qty(1, 'g')).ok).toBe(false);
  });
  it('mass over relative mass is still moles', () => {
    expect(text(div(qty(25, 'g'), Mr))).toBe('0.250 mol');
    const f = formulaById.get('moles-mass')!;
    expect(formatQuantity(unwrap(solveFormula(f, 'n', { m: qty(25, 'g'), M: Mr })).quantity)).toBe('0.250 mol');
  });
  it('a typed number fits an Mr slot', () => {
    const f = formulaById.get('percentage-by-mass')!;
    const r = unwrap(solveFormula(f, 'P', { N: qty(2, '1'), A: qty(14, '1'), M: qty(80, 'rel') }));
    expect(displayValue(r.quantity)).toBeCloseTo(35, 6);
  });
  it('an Mr answer is right as a plain number or a molar mass, and shown without units', () => {
    const t = template('calc-gc-mr-nitrate');
    const i = unwrap(instantiate(t, 5));
    const n = displayValue(i.expected);
    for (const unit of ['rel', '1', 'g/mol']) {
      const r = checkAnswer(t, i, qty(n, unit), []);
      expect(r.correct, unit).toBe(true);
      expect(formatQuantity(r.submitted, 4)).not.toMatch(/mol/);
    }
    expect(checkAnswer(t, i, qty(n + 20, '1'), []).correct).toBe(false);
    expect(checkAnswer(t, i, qty(n, 'g'), []).correct).toBe(false);
  });
});
