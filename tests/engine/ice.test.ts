import { describe, expect, it } from 'vitest';
import { checkAssignment, formulaForSymbols, solveFormula } from '@/engine/formula';
import { formulaById } from '@/engine/formulas';
import { displayValue, qty, type Quantity } from '@/engine/quantity';
import * as ops from '@/engine/ops';

type Species = readonly [nu: number, start: number];
const xi = (id: string, unit: string, K: number, species: readonly Species[]) => {
  const given: Record<string, Quantity> = { K: qty(K, '1') };
  species.forEach(([nu, x0], i) => {
    given[`nu${i + 1}`] = qty(nu, '1');
    given[`X0${i + 1}`] = qty(x0, unit);
  });
  return solveFormula(formulaForSymbols(formulaById.get(id)!, Object.keys(given)), 'xi', given);
};
const conc = (K: number, species: readonly Species[]) => {
  const r = xi('ice', 'mol/dm3', K, species);
  if (!r.ok) throw new Error(r.error.message);
  expect(r.value.otherRoots).toEqual([]);
  return displayValue(r.value.quantity);
};

describe('the ICE formula', () => {
  it('precipitates: AgCl from 0.1 mol dm⁻³ of each ion', () => {
    const x = conc(1.8e-10, [
      [1, 0.1],
      [1, 0.1],
    ]);
    expect(0.1 + x).toBeCloseTo(Math.sqrt(1.8e-10), 12);
  });
  it('precipitates what there is of the ion that runs out, and less soluble salts too', () => {
    const x = conc(1.8e-10, [
      [1, 0.1],
      [1, 0.3],
    ]);
    expect((0.1 + x) / (1.8e-10 / 0.2)).toBeCloseTo(1, 5);
    expect(
      conc(1e-50, [
        [1, 0.1],
        [1, 0.3],
      ]),
    ).toBeCloseTo(-0.1, 12);
    expect(
      conc(1e-33, [
        [1, 0.01],
        [3, 0.3],
      ]),
    ).toBeCloseTo(-0.01, 12);
  });
  it('dissolves when the ions are below Ksp, or absent', () => {
    expect(
      conc(1.8e-10, [
        [1, 0],
        [1, 0],
      ]),
    ).toBeCloseTo(Math.sqrt(1.8e-10), 12);
    expect(
      conc(4, [
        [1, 1],
        [1, 1],
      ]),
    ).toBeCloseTo(1, 9);
  });
  it('works with reactants alone: a gas or ions taken up by a solid', () => {
    expect(
      conc(100, [
        [-1, 0.5],
        [-1, 0.5],
      ]),
    ).toBeCloseTo(0.4, 9);
    expect(
      conc(1, [
        [-1, 0.5],
        [-1, 0.5],
      ]),
    ).toBeCloseTo(-0.5, 9);
  });
  it('uses up the limiting reactant however large K is', () => {
    for (const K of [1e14, 1e16, 1e18, 1e25, 1e90, 1e250]) {
      expect(
        conc(K, [
          [-1, 0.1],
          [-1, 0.2],
          [1, 0],
        ]) / 0.1,
        String(K),
      ).toBeCloseTo(1, 9);
      expect(
        conc(1 / K, [
          [-1, 0],
          [-1, 0],
          [1, 0.1],
        ]) / -0.1,
        String(1 / K),
      ).toBeCloseTo(1, 5);
    }
  });
  it('and finds a tiny extent when K is tiny', () => {
    expect(
      conc(1e-60, [
        [-1, 0.1],
        [1, 0],
      ]) / 1e-61,
    ).toBeCloseTo(1, 6);
  });
  it('does the same for pressures', () => {
    const r = xi('ice-p', 'kPa', 1e25, [
      [-1, 100],
      [-1, 50],
      [1, 0],
    ]);
    expect(r.ok && displayValue(r.value.quantity)).toBeCloseTo(50, 9);
  });
  it('still says so when nothing can react', () => {
    expect(
      xi('ice', 'mol/dm3', 10, [
        [-1, 0],
        [1, 0],
      ]).ok,
    ).toBe(false);
  });
});

describe('K from a large ΔG°', () => {
  it('−474 kJ mol⁻¹ at 298 K', () => {
    const f = [...formulaById.values()].find(
      (x) =>
        x.vars
          .map((v) => v.sym)
          .sort()
          .join() === 'K,T,dG0',
    )!;
    const r = solveFormula(f, 'K', { dG0: qty(-474, 'kJ/mol'), T: qty(298, 'K') });
    if (!r.ok) throw new Error(r.error.message);
    expect(Math.log10(r.value.quantity.value)).toBeCloseTo(474000 / (8.314462618 * 298 * Math.LN10), 3);
  });
});

describe('a temperature worked out by arithmetic', () => {
  it('fits a slot for a temperature or for a change', () => {
    const t = ops.div(qty(100, 'J'), qty(10, 'J/K'));
    if (!t.ok) throw new Error();
    const cal = [...formulaById.values()].find((f) => f.vars.some((v) => v.kind === 'delta-temp'))!;
    expect(checkAssignment(cal, cal.vars.find((v) => v.kind === 'delta-temp')!.sym, t.value, {}).ok).toBe(true);
    expect(checkAssignment(formulaById.get('gibbs')!, 'T', t.value, {}).ok).toBe(true);
  });
});
