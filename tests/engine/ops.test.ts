import { describe, expect, it } from 'vitest';
import * as op from '@/engine/ops';
import { displayValue, formatQuantity, qty, type Quantity } from '@/engine/quantity';
import type { Result } from '@/engine/result';
import { getUnit, unitChoices } from '@/engine/units';

const v = (r: Result<Quantity>) => {
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
};

describe('operations', () => {
  it('T₂ − T₁ gives a temperature change', () => {
    const d = v(op.sub(qty(350, 'K'), qty(25, 'degC')));
    expect(d.kind).toBe('delta-temp');
    expect(displayValue(d)).toBeCloseTo(51.85, 10);
  });

  it('T + ΔT is a temperature; T + T is an error', () => {
    expect(v(op.add(qty(298, 'K'), qty(10, 'K', 'delta-temp'))).kind).toBe('abs-temp');
    const bad = op.add(qty(298, 'K'), qty(300, 'K'));
    expect(!bad.ok && bad.error.code).toBe('kind');
  });

  it('a temperature worked out by arithmetic can be a rise: 20 °C + q/(mc)', () => {
    const rise = v(op.div(qty(2000, 'J'), v(op.mul(qty(100, 'g'), qty(4.18, 'J/(g K)')))));
    expect(displayValue(rise)).toBeCloseTo(4.785, 3);
    for (const sum of [op.add(qty(20, 'degC'), rise), op.add(rise, qty(20, 'degC'))]) {
      expect(v(sum).kind).toBe('abs-temp');
      expect(v(sum).value).toBeCloseTo(297.935, 3);
    }
    const start = v(op.sub(qty(300, 'K'), rise));
    expect(start.value).toBeCloseTo(295.215, 3);
    expect(v(op.add(v(op.add(rise, rise)), qty(20, 'degC'))).kind).toBe('abs-temp');
    expect(v(op.add(qty(20, 'degC'), v(op.scale(rise, 2)))).value).toBeCloseTo(302.72, 2);
    expect(op.weightedSum([{ coef: 0.5, q: rise }, { coef: 0.5, q: rise }]).ok).toBe(true);
  });

  it('a temperature known to be absolute, or a change, stays one', () => {
    expect(v(op.mul(qty(300, 'K'), qty(2, '1'))).kind).toBe('abs-temp');
    expect(v(op.pow(qty(300, 'K'), 1)).kind).toBe('abs-temp');
    expect(v(op.div(qty(10, 'K', 'delta-temp'), qty(2, '1'))).kind).toBe('delta-temp');
  });

  it('adds kJ mol⁻¹ and J mol⁻¹ correctly, keeping the first unit', () => {
    const r = v(op.add(qty(-92.4, 'kJ/mol'), qty(59093, 'J/mol')));
    expect(r.unit).toBe('kJ/mol');
    expect(displayValue(r)).toBeCloseTo(-33.307, 10);
  });

  it('refuses to add incompatible dimensions', () => {
    expect(op.add(qty(1, 'kJ/mol'), qty(1, 'K')).ok).toBe(false);
  });

  it('ΔH / ΔS gives a temperature in K', () => {
    const T = v(op.div(qty(178, 'kJ/mol'), qty(161, 'J/(K mol)')));
    expect(T.unit).toBe('K');
    expect(v(op.sub(T, qty(298, 'K'))).kind).toBe('delta-temp');
    expect(displayValue(T)).toBeCloseTo(178000 / 161, 9);
  });

  it('T × ΔS gives molar energy in kJ mol⁻¹', () => {
    const r = v(op.mul(qty(298, 'K'), qty(-198.3, 'J/(K mol)')));
    expect(r.unit).toBe('kJ/mol');
    expect(displayValue(r)).toBeCloseTo(-59.0934, 9);
  });

  it('ln and log need dimensionless arguments', () => {
    const bad = op.ln(qty(2e-3, '1/s'));
    expect(!bad.ok && bad.error.code).toBe('dimension');
    const ratio = v(op.div(qty(2e-3, '1/s'), qty(1e-3, '1/s')));
    expect(displayValue(v(op.ln(ratio)))).toBeCloseTo(Math.LN2, 12);
    expect(displayValue(v(op.log10(qty(1e-7, '1'))))).toBeCloseTo(-7, 12);
    expect(displayValue(v(op.pow10(qty(-4.76, '1'))))).toBeCloseTo(10 ** -4.76, 15);
    expect(op.ln(qty(-1, '1')).ok).toBe(false);
  });

  it("Hess's law as a weighted sum: CH₄ + 2O₂ → CO₂ + 2H₂O(l)", () => {
    const fH = { CO2: qty(-393.5, 'kJ/mol'), H2O: qty(-285.8, 'kJ/mol'), CH4: qty(-74.8, 'kJ/mol') };
    const r = v(op.weightedSum([
      { coef: 1, q: fH.CO2 },
      { coef: 2, q: fH.H2O },
      { coef: -1, q: fH.CH4 },
    ]));
    expect(displayValue(r)).toBeCloseTo(-393.5 - 2 * 285.8 + 74.8, 10);
  });

  it('scaling by a stoichiometric coefficient', () => {
    expect(displayValue(v(op.scale(qty(-285.8, 'kJ/mol'), 2)))).toBeCloseTo(-571.6, 10);
    expect(op.scale(qty(298, 'K'), 2).ok).toBe(false);
  });

  it('powers and roots carry dimensions', () => {
    const area = v(op.pow(qty(2, 'cm'), 2));
    expect(area.value).toBeCloseTo(4e-4, 15);
    const root = v(op.pow(qty(4e-6, '1'), 0.5));
    expect(displayValue(root)).toBeCloseTo(2e-3, 15);
    expect(op.pow(qty(2, 'mol/dm3'), 0.5).ok).toBe(false); // fractional units
  });

  it.each([
    ['cm', 3, 'cm³'],
    ['pm', 3, 'pm³'],
    ['nm', 2, 'nm²'],
    ['m', 3, 'm³'],
    ['s', -1, 's⁻¹'],
    ['cm', -1, 'cm⁻¹'],
    ['kJ', 2, 'kJ²'],
    ['mmol/dm3', 2, 'mmol² dm⁻⁶'],
    ['mol/dm3', -1, 'mol⁻¹ dm³'],
    ['cm3', 1 / 3, 'cm'],
    ['mol2/dm6', 0.5, 'mol dm⁻³'],
    ['degC', 2, 'K²'],
    ['cm', 0, ''],
  ])('a power or root keeps its unit: (%s)^%s is in %s', (unit, p, symbol) => {
    const q = qty(5.571, unit);
    const r = v(op.pow(q, p));
    expect(getUnit(r.unit).symbol).toBe(symbol);
    expect(r.value / q.value ** p).toBeCloseTo(1, 9);
    if (unit !== 'degC') expect(displayValue(r)).toBeCloseTo(5.571 ** p, 6);
  });

  it('a power of a power, and its root, come back to the same unit', () => {
    const fourth = v(op.pow(v(op.pow(qty(3, 'pm'), 2)), 2));
    expect(formatQuantity(fourth)).toBe('81.0 pm⁴');
    expect(fourth.unit).toBe(v(op.pow(qty(3, 'pm'), 4)).unit);
    expect(v(op.pow(fourth, 0.25)).unit).toBe('pm');
  });

  it('density from a cell edge in cm stays in g cm⁻³ all the way', () => {
    const volume = v(op.pow(v(op.convert(qty(557.1, 'pm'), 'cm')), 3));
    expect(formatQuantity(volume, 4)).toBe('1.729 × 10⁻²² cm³');
    expect(formatQuantity(v(op.div(qty(3.882e-22, 'g'), volume)), 4)).toBe('2.245 g cm⁻³');
  });

  it('an area can be converted between units, though none is in the table', () => {
    const area = v(op.pow(qty(200, 'pm'), 2));
    const nm2 = unitChoices(area.dim).find((u) => u.symbol === 'nm²')!;
    expect(formatQuantity(v(op.convert(area, nm2.id)), 3)).toBe('0.0400 nm²');
    expect(unitChoices(qty(1, 'dm3').dim).map((u) => u.id)).toEqual(['dm3', 'cm3', 'm3']);
  });

  it('divides by zero safely', () => {
    expect(op.div(qty(1, 'J'), qty(0, 'K')).ok).toBe(false);
  });
});
