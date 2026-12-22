import { describe, expect, it } from 'vitest';
import { GCSE_FORMULAS } from '@/data/levels/courses';
import { solveFormula } from '@/engine/formula';
import { formulaById } from '@/engine/formulas';
import { displayValue, qty, type Quantity } from '@/engine/quantity';
import { getUnit, unitChoices } from '@/engine/units';

/** Solve for one variable and give the number and unit a student sees. */
function solve(id: string, unknown: string, given: Record<string, Quantity>): [number, string] {
  const r = solveFormula(formulaById.get(id)!, unknown, given);
  if (!r.ok) throw new Error(r.error.message);
  return [Number(displayValue(r.value.quantity).toPrecision(6)), getUnit(r.value.quantity.unit).symbol];
}

describe('GCSE formulas', () => {
  it('all exist', () => {
    for (const id of Object.keys(GCSE_FORMULAS)) expect(formulaById.has(id), id).toBe(true);
  });

  it('gas volume: 0.5 mol is 12 dm³ at room temperature and pressure', () => {
    expect(solve('gas-volume', 'V', { n: qty(0.5, 'mol') })).toEqual([12, 'dm³']);
    expect(solve('gas-volume', 'n', { V: qty(240, 'cm3') })).toEqual([0.01, 'mol']);
  });

  it('percentage by mass: nitrogen is 35 % of NH₄NO₃', () => {
    expect(solve('percentage-by-mass', 'P', { N: qty(2, '1'), A: qty(14, 'g/mol'), M: qty(80, 'g/mol') })).toEqual([35, '%']);
  });

  it('atom economy, purity and concentration in g/dm³', () => {
    expect(solve('atom-economy', 'AE', { want: qty(112, 'g/mol'), all: qty(244, 'g/mol') })).toEqual([45.9016, '%']);
    expect(solve('percentage-purity', 'P', { pure: qty(4, 'g'), all: qty(5, 'g') })).toEqual([80, '%']);
    expect(solve('mass-per-volume', 'c', { m: qty(5, 'g'), V: qty(250, 'cm3') })).toEqual([20, 'g dm⁻³']);
  });

  it('solubility is in g per 100 g of water', () => {
    expect(solve('solubility', 'S', { m: qty(9, 'g'), w: qty(25, 'g') })).toEqual([36, 'g per 100 g']);
    expect(solve('solubility', 'm', { S: qty(36, 'g/100g'), w: qty(50, 'g') })).toEqual([18, 'g']);
  });

  it('g per 100 g is not offered as a unit for every pure number', () => {
    expect(unitChoices(getUnit('1').dim).map((u) => u.id)).toEqual(['%']);
  });

  it('mean rate takes a mass or a gas volume, and keeps its units', () => {
    expect(solve('mean-rate', 'rate', { Q: qty(48, 'cm3'), t: qty(60, 's') })).toEqual([0.8, 'cm³ s⁻¹']);
    expect(solve('mean-rate', 'rate', { Q: qty(1.2, 'g'), t: qty(60, 's') })).toEqual([0.02, 'g s⁻¹']);
    expect(solve('mean-rate', 'rate', { Q: qty(48, 'cm3'), t: qty(2, 'min') })).toEqual([24, 'cm³ min⁻¹']);
    expect(solve('mean-rate', 'Q', { rate: qty(0.02, 'g/s'), t: qty(60, 's') })).toEqual([1.2, 'g']);
    expect(solve('mean-rate', 't', { rate: qty(0.8, 'cm3/s'), Q: qty(48, 'cm3') })).toEqual([60, 's']);
    // A rate in g/s cannot go with a volume.
    expect(solveFormula(formulaById.get('mean-rate')!, 't', { rate: qty(0.02, 'g/s'), Q: qty(48, 'cm3') }).ok).toBe(false);
  });

  it('molar enthalpy change is negative when heat is given out', () => {
    expect(solve('molar-enthalpy', 'dH', { Q: qty(2.8, 'kJ'), n: qty(0.05, 'mol') })).toEqual([-56, 'kJ mol⁻¹']);
  });

  it('rate as 1 ÷ time, and Rf', () => {
    expect(solve('rate-from-time', 'rate', { t: qty(40, 's') })).toEqual([0.025, 's⁻¹']);
    expect(solve('rf', 'Rf', { spot: qty(4.5, 'cm'), front: qty(9, 'cm') })).toEqual([0.5, '']);
    // A spot cannot run further than the solvent.
    expect(solveFormula(formulaById.get('rf')!, 'Rf', { spot: qty(9, 'cm'), front: qty(4.5, 'cm') }).ok).toBe(false);
  });
});
