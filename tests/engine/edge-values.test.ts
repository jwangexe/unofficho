/** Values at the edge of what a formula allows, and units and answers as they are shown. */
import { describe, expect, it } from 'vitest';
import { ALL_TEMPLATES, CASE_PARTS } from '@/data/templates';
import { PAPER_TASKS, templateById } from '@/data/templates/papers';
import { checkAnswer } from '@/engine/check';
import { formulaForSymbols, solveFormula } from '@/engine/formula';
import { formulaById } from '@/engine/formulas';
import { displayValue, formatAnswer, formatQuantity, qty, type Quantity } from '@/engine/quantity';
import { instantiate } from '@/engine/template';

const solve = (id: string, unknown: string, given: Record<string, Quantity>) => {
  const r = solveFormula(formulaForSymbols(formulaById.get(id)!, Object.keys(given)), unknown, given);
  return r.ok ? r.value.quantity : undefined;
};

describe('a number of electrons', () => {
  it('is never 0: too little charge for one electron each has no solution', () => {
    expect(solve('faraday', 'z', { n: qty(1, 'mol'), Q: qty(5000, 'C') })).toBeUndefined();
    expect(solve('faraday', 'z', { n: qty(1, 'mol'), Q: qty(96500, 'C') })!.value).toBe(1);
  });
});

describe('the spin-only moment', () => {
  it('is 0 with no unpaired electrons, both ways round', () => {
    expect(solve('spin-only', 'mu', { n: qty(0, '1') })?.value).toBe(0);
    expect(solve('spin-only', 'n', { mu: qty(0, '1') })?.value).toBe(0);
  });
  it('is still positive with some', () => {
    expect(solve('spin-only', 'mu', { n: qty(3, '1') })!.value).toBeCloseTo(Math.sqrt(15), 9);
    expect(solve('spin-only', 'n', { mu: qty(Math.sqrt(15), '1') })!.value).toBeCloseTo(3, 9);
  });
});

describe('the unit of K', () => {
  const K = (id: string, unit: string, nus: readonly number[]) => {
    const given: Record<string, Quantity> = {};
    nus.forEach((nu, i) => {
      given[`nu${i + 1}`] = qty(nu, '1');
      given[`X${i + 1}`] = qty(2, unit);
    });
    return formatQuantity(solve(id, 'K', given)!);
  };
  it('follows Δn, however large', () => {
    const shown = (id: string, unit: string, n: number) => K(id, unit, n > 0 ? [n + 1, -1] : [n - 1, 1]);
    expect(shown('kp', 'kPa', 3)).toBe('8.00 kPa³');
    expect(shown('kp', 'kPa', -3)).toBe('0.125 kPa⁻³');
    expect(shown('kp', 'Pa', 3)).toBe('8.00 Pa³');
    expect(shown('kp', 'Pa', -3)).toBe('0.125 Pa⁻³');
    expect(shown('kp', 'kPa', 4)).toBe('16.0 kPa⁴');
    expect(shown('kp', 'kPa', -2)).toBe('0.250 kPa⁻²');
    expect(shown('kp', 'kPa', 1)).toBe('2.00 kPa');
    expect(shown('kc', 'mol/dm3', -1)).toBe('0.500 mol⁻¹ dm³');
    expect(shown('kc', 'mol/dm3', 3)).toBe('8.00 mol³ dm⁻⁹');
    expect(shown('kc', 'mol/dm3', 4)).toBe('16.0 mol⁴ dm⁻¹²');
    expect(K('kp', 'kPa', [1, -1])).toBe('1.00');
  });
});

describe('the answer as it is shown', () => {
  /** "−1.80 × 10⁻⁵ kJ" → −1.8e-5 */
  const read = (s: string) => {
    const [, m, e = ''] = /^([−\d.]+)(?: × 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?/.exec(s)!;
    const power = [...e].map((c) => (c === '⁻' ? '-' : '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))).join('');
    return Number(`${m!.replace('−', '-')}e${power || 0}`);
  };
  it('is right when typed in', () => {
    const wrong: string[] = [];
    for (const t of [...ALL_TEMPLATES, ...CASE_PARTS, ...PAPER_TASKS])
      for (let seed = 0; seed < (t.paper ? 1 : 40); seed++) {
        const r = instantiate(t, seed);
        if (!r.ok) throw new Error(`${t.id}: ${r.error.message}`);
        const { expected } = r.value;
        const typed = qty(read(formatAnswer(expected)), expected.unit, expected.kind);
        if (!checkAnswer(t, r.value, typed, []).correct) {
          wrong.push(`${t.id} ${seed}: ${formatAnswer(expected)}, not ${displayValue(expected)}`);
        }
      }
    expect(wrong).toEqual([]);
  }, 60_000);

  it('has the decimal places the question asks for', () => {
    const shown = (id: string) => {
      const r = instantiate(templateById.get(id)!, 1);
      if (!r.ok) throw new Error(r.error.message);
      return formatAnswer(r.value.expected);
    };
    expect(shown('icho-2019-2-4')).toBe('1.229 V');
    expect(shown('icho-2010-8-2')).toMatch(/^48\.\d\d$/);
    expect(shown('icho-2010-8-3')).toBe('0.97938');
    expect(shown('icho-2022-4-11')).toBe('−3.016 V');
  });
});
