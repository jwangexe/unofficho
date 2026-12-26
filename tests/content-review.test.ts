import { describe, expect, it } from 'vitest';
import { bookPages } from '@/data/book';
import { reagents } from '@/data';
import { GCSE_LESSONS } from '@/data/learn/gcse';
import { CASE_STUDIES, calcTemplateById, CALC_TEMPLATES } from '@/data/templates';
import { instantiateCase } from '@/engine/caseStudy';
import { checkAnswer, diagnose } from '@/engine/check';
import { displayValue, type Quantity } from '@/engine/quantity';
import { instantiate, type CalcInstance } from '@/engine/template';

const template = (id: string) => calcTemplateById.get(id)!;
const deal = (id: string, n = 400): CalcInstance[] =>
  Array.from({ length: n }, (_, seed) => {
    const r = instantiate(template(id), seed);
    if (!r.ok) throw new Error(`${id} seed ${seed}: ${r.error.message}`);
    return r.value;
  });
/** SI value of a given or a mass. */
const si = (i: CalcInstance, key: string) => [...i.givens, ...i.masses].find((g) => g.key === key)!.q.value;
const cm3 = (v: number) => v * 1e6;

describe('reagent cards', () => {
  it('no name or alias says the role the student is asked for', () => {
    const giveaway = /oxidation|oxidant|oxidis|reduction|reductant|reducing/i;
    const found = reagents.flatMap((r) => [r.name, ...r.aliases].filter((n) => giveaway.test(n)).map((n) => `${r.id}: ${n}`));
    expect(found).toEqual([]);
  });

  it('the named reactions are still in the notes shown after answering', () => {
    const named = {
      swern: 'Swern oxidation',
      jones: 'Jones oxidation',
      'tempo-bleach': 'Anelli oxidation',
      seo2: 'Riley oxidation',
      'na-nh3': 'issolving metal reduction',
      clemmensen: 'Clemmensen reduction',
      'wolff-kishner': 'Wolff–Kishner reduction',
    };
    for (const [id, name] of Object.entries(named)) expect(reagents.find((r) => r.id === id)!.typicalUses.join(' '), id).toContain(name);
  });

  it('concentrated H₂SO₄ needs heat to oxidise copper, but not solid bromides and iodides', () => {
    const r = reagents.find((x) => x.id === 'h2so4-conc')!;
    expect(r.context).not.toMatch(/\bhot\b/);
    const pitfall = r.pitfalls.find((p) => p.includes('Cu'))!;
    expect(pitfall).toMatch(/bromides.*iodides.*without heating/);
    expect(pitfall).toMatch(/Cu.*only when hot/);
  });
});

it('the Book gives N₂O₄ ⇌ 2NO₂ a Kp near its real value at 298 K', () => {
  const check = bookPages.find((p) => p.id === 'kc-kp-activities')!.quickChecks.find((q) => q.id === 'kp-to-k')!;
  if (check.type !== 'mcq') throw new Error('not multiple choice');
  const kPa = Number(/= (\d+)\$ kPa/.exec(check.prompt)![1]);
  // ΔfG° = 51.3 (NO₂) and 97.9 (N₂O₄) kJ/mol: ΔG° ≈ 4.7, K ≈ 0.15.
  expect(kPa / 100).toBeCloseTo(Math.exp(-(2 * 51.3 - 97.9) / (8.314e-3 * 298)), 2);
  expect(check.options).toEqual([String(kPa), String(kPa / 100), String(kPa / 1000), '1.5 × 10⁴']);
  expect(check.options[check.answer]).toBe('0.15');
});

it('half the enthalpy of neutralisation: the message covers both slips that give it', () => {
  const t = template('calc-al-neutralisation');
  for (const i of deal(t.id)) {
    const half: Quantity = { ...i.expected, value: i.expected.value / 2 };
    // q = mcΔT with one solution's mass, or q ÷ (n(HCl) + n(NaOH)): the same number either way.
    const [m, ...rest] = diagnose(t, i, half);
    expect(rest).toEqual([]);
    expect(m!.message).toMatch(/both solutions/i);
    expect(m!.message).toMatch(/moles of HCl and NaOH/);
  }
});

describe('gas syringes hold about 100 cm³', () => {
  for (const t of CALC_TEMPLATES.filter((x) => x.wordings.some((w) => /syringe/.test(w))))
    it(t.id, () => {
      for (const i of deal(t.id)) if (i.text.includes('syringe')) expect(cm3(si(i, 'V')), i.text).toBeLessThanOrEqual(100);
    });

  it('the volatile liquid still has a sensible mass and Mr', () => {
    for (const i of deal('calc-al-mr-volatile-liquid')) {
      expect(displayValue(i.expected)).toBeGreaterThan(44);
      expect(displayValue(i.expected)).toBeLessThan(153);
      expect(si(i, 'm') * 1000).toBeGreaterThan(0.05);
    }
  });
});

it('the feasibility explanation is true of every instance', () => {
  const t = template('calc-al-feasibility-temperature');
  expect(t.explanation).not.toMatch(/178|161/);
  for (const i of deal(t.id)) expect((displayValue(i.expected) / 1000).toFixed(1), i.text).toBe('1.1');
});

describe('an answer from one wrong route gets one message', () => {
  for (const id of ['calc-ssa-keff', 'calc-lindemann', 'calc-al-back-titration', 'calc-gc-percent-water'])
    it(id, () => {
      const t = template(id);
      for (const i of deal(id, 600))
        for (const m of i.misconceptionValues)
          expect(
            diagnose(t, i, m.q).map((x) => x.message),
            i.text,
          ).toEqual([m.message]);
    });
});

it('benzoic acid dissolves: at most 0.025 mol dm⁻³, under its solubility of 0.028', () => {
  const t = template('ms-benzoic-ph');
  for (const i of deal(t.id)) {
    const c = si(i, 'm') / si(i, 'M') / si(i, 'V');
    expect(c, i.text).toBeLessThanOrEqual(25);
    expect(c, i.text).toBeGreaterThan(1);
    // The shortcut is still wrong by more than the tolerance, so the message about it can be shown.
    expect(i.misconceptionValues).toHaveLength(1);
    expect(i.expected.value).toBeGreaterThan(2.9);
    expect(i.expected.value).toBeLessThan(3.7);
  }
});

it('the ester mixtures fit their volume, and experiment 2 converts far more of the acid', () => {
  const c = CASE_STUDIES.find((x) => x.id === 'case-ester-equilibrium')!;
  // Molar volumes of liquid ethanoic acid and ethanol, cm³/mol.
  const litres = (acid: number, ethanol: number) => 57.2 * acid + 58.4 * ethanol;
  for (let seed = 1; seed <= 400; seed++) {
    const [a, , last] = instantiateCase(c, seed);
    const V = cm3(si(a!, 'V'));
    const start = (k: string) => si(a!, k) + si(a!, 'ne'); // amounts before any ester formed
    expect(litres(start('na'), start('nb')), a!.intro).toBeLessThan(V);
    expect(litres(si(a!, 'a2'), si(a!, 'b2')), a!.intro).toBeLessThan(V);
    expect(a!.expected.value).toBeGreaterThan(3.3);
    expect(a!.expected.value).toBeLessThan(4.7);
    const first = si(a!, 'ne') / start('na');
    expect(last!.expected.value - first, a!.intro).toBeGreaterThan(0.1);
    expect(last!.expected.value).toBeLessThan(1);
  }
});

it('the heat lesson does not say the app changes J to kJ', () => {
  const say = GCSE_LESSONS.find((l) => l.id === 'learn-heat')!.examples[0]!.say.q!;
  expect(say).not.toMatch(/does that for you/);
  expect(say).toMatch(/joules/);
  // What the lesson says instead: the canvas gives J, and that is marked right.
  const t = template('calc-gc-heat-water');
  for (const i of deal(t.id, 50)) {
    const q = i.referenceValues.q!;
    expect(q.unit).toBe('J');
    expect(checkAnswer(t, i, q, [q]).correct).toBe(true);
  }
});
