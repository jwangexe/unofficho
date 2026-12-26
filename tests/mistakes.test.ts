import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { gcseTemplates } from '@/data/templates/gcse';
import { calcTemplateById } from '@/data/templates';
import { describeNode } from '@/engine/approach';
import { checkAnswer } from '@/engine/check';
import { evaluateGraph } from '@/engine/graph';
import { displayValue, formatAnswer, qty, type Quantity } from '@/engine/quantity';
import { instantiate, startingValues, type CalcInstance, type CalcTemplate } from '@/engine/template';
import { ResultPanel } from '@/features/calc/ResultPanel';

const inst = (t: CalcTemplate, seed: number): CalcInstance => {
  const r = instantiate(t, seed);
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
};
const template = (id: string) => calcTemplateById.get(id)!;
/** The mistakes found when the answer is the one that message's wrong route gives. */
const slip = (id: string, message: RegExp, computed: (i: CalcInstance) => Quantity[] = () => []) => {
  const t = template(id);
  const i = inst(t, 3);
  const wrong = i.misconceptionValues.find((m) => message.test(m.message))!;
  return checkAnswer(t, i, wrong.q, computed(i)).mistakes;
};
const scaled = (id: string, k: number) => {
  const t = template(id);
  const i = inst(t, 5);
  return checkAnswer(t, i, { ...i.expected, value: i.expected.value * k }, []).mistakes;
};

describe('GCSE mistakes are labelled', () => {
  for (const t of gcseTemplates.filter((x) => x.misconceptions))
    it(`${t.id}: each has a type, one of the question’s skills, and the same step whatever the numbers`, () => {
      for (const m of t.misconceptions!) {
        expect(m.type, m.message).toBeDefined();
        expect(t.skills, m.message).toContain(m.skill);
        const steps = new Set<string | undefined>();
        for (let seed = 0; seed < 40; seed++) {
          const i = inst(t, seed);
          const q = i.misconceptionValues.find((x) => x.message === m.message)?.q;
          const found = q && checkAnswer(t, i, q, []).mistakes.find((x) => x.message === m.message);
          if (found) steps.add(found.step);
        }
        expect([...steps], m.message).toHaveLength(1);
        expect(t.reference.map((n) => n.id)).toContain([...steps][0]);
      }
    });
});

describe('where it went wrong', () => {
  it('names the kind, the step and the skill, and says the rest was right', () => {
    expect(slip('calc-gc-reacting-iron-oxide', /two moles of iron/)).toEqual([
      { message: expect.any(String), type: 'ratio', step: 'nF', skill: 'reacting-masses', restRight: true },
    ]);
  });
  it('skipped steps do not count as the slip', () => {
    expect(slip('calc-gc-molecular-formula', /empirical formula/)[0]).toMatchObject({ step: 'unit' });
    expect(slip('calc-gc-limiting-acid', /halve the moles/)[0]).toMatchObject({ step: 'need', restRight: true });
  });
  it('does not call the rest right when a later step is wrong too, or there is none', () => {
    // Volumes swapped: both steps use the wrong one.
    expect(slip('calc-gc-titration-one-to-one', /swapped/)[0]!.restRight).toBeUndefined();
    expect(slip('calc-gc-bond-ammonia', /other way round/)[0]).toMatchObject({ type: 'sign', step: 'dH' });
    expect(slip('calc-gc-bond-ammonia', /other way round/)[0]!.restRight).toBeUndefined();
  });
  it('names no step that the student did reach', () => {
    const [m] = slip('calc-gc-reacting-iron-oxide', /two moles of iron/, (i) => [i.referenceValues.nF!]);
    expect(m).toMatchObject({ type: 'ratio' });
    expect(m!.step).toBeUndefined();
    expect(m!.restRight).toBeUndefined();
  });
});

describe('the right answer was worked out but not submitted', () => {
  const answered = (id: string, wrong: (i: CalcInstance) => Quantity) => {
    const t = template(id);
    const i = inst(t, 3);
    return checkAnswer(t, i, wrong(i), Object.values(i.referenceValues)).mistakes;
  };
  const times = (k: number) => (i: CalcInstance) => ({ ...i.expected, value: i.expected.value * k });
  const missed = [{ message: expect.stringMatching(/^You worked out the right answer, .+ g, but did not submit it\.$/) }];
  it('says so, with no type, whatever was done to it', () => {
    for (const k of [10, 1.795, 2, 1000, -1]) expect(answered('calc-gc-reacting-iron-oxide', times(k)), String(k)).toEqual(missed);
  });
  it('says so when an earlier step was submitted instead, in other units', () => {
    expect(answered('calc-gc-reacting-iron-oxide', (i) => i.referenceValues.n!)).toEqual(missed);
  });
  it('a message written for that question still comes first', () => {
    expect(answered('calc-gc-particles-from-moles', times(3))[0]!.message).toMatch(/counts atoms/);
  });
});

describe('a wrong route that lands close to the right answer', () => {
  it('is still explained when the question is marked more tightly than that', () => {
    for (const id of ['calc-gc-isotopes-two', 'calc-gc-isotopes-three']) {
      const t = template(id);
      for (let seed = 0; seed < 200; seed++) {
        const i = inst(t, seed);
        const mean = i.givens.filter((g) => g.label.startsWith('mass number')).reduce((sum, g, _, all) => sum + g.q.value / all.length, 0);
        // Closer than this, it could be the right answer rounded badly.
        if (Math.abs(mean - i.expected.value) <= 0.12) continue;
        const { correct, mistakes } = checkAnswer(t, i, { ...i.expected, value: mean }, [{ ...i.expected, value: mean }]);
        expect(correct, `${id} ${seed}`).toBe(false);
        expect(mistakes[0]!.message, `${id} ${seed}`).toMatch(/plain average|swapped/);
      }
    }
  });
});

describe('general checks have a type at every level', () => {
  it('a factor of 1000, 10 or 2, a sign, and ln for log₁₀', () => {
    expect(scaled('calc-dg0-from-k', 1000)[0]!.type).toBe('units');
    expect(scaled('calc-dg0-from-k', 10)[0]).toMatchObject({ type: 'arithmetic', message: expect.stringMatching(/decimal point/) });
    expect(scaled('calc-dg0-from-k', -1)[0]!.type).toBe('sign');
    expect(scaled('calc-dg0-from-k', 1 / Math.LN10)[0]!.type).toBe('formula');
  });
  it('a given in the wrong units is traced to the step that uses it', () => {
    const t = template('calc-al-mr-volatile-liquid');
    const i = inst(t, 5);
    const env = startingValues(i);
    const wrong = evaluateGraph(t.reference, { ...env, 'g.T': { ...env['g.T']!, value: env['g.T']!.value - 273.15 } });
    if (!wrong.ok) throw new Error();
    expect(checkAnswer(t, i, { ...i.expected, value: wrong.value['n.M']!.value }, []).mistakes[0]).toMatchObject({
      type: 'units',
      step: 'n',
      restRight: true,
    });
  });
  it('an unexplained answer has no type, and a right one no mistakes', () => {
    expect(scaled('calc-dg0-from-k', 1.37)[0]!.type).toBeUndefined();
    expect(scaled('calc-dg0-from-k', 1)).toEqual([]);
  });
  it('a message nobody has labelled yet is still shown, without a type', () => {
    const t = template('calc-weak-acid-ph');
    const i = inst(t, 7);
    const r = checkAnswer(t, i, i.misconceptionValues[0]!.q, []);
    expect(r.mistakes.map((m) => m.message)).toEqual(r.diagnoses);
    expect(r.mistakes[0]).toEqual({ message: r.diagnoses[0] });
  });
});

describe('the result', () => {
  const shown = (id: string) => {
    const t = template(id);
    const i = inst(t, 3);
    const result = checkAnswer(t, i, { ...i.expected, value: i.expected.value * 1.37 }, []);
    return renderToStaticMarkup(createElement(ResultPanel, { result, template: t, inst: i }));
  };
  it('calls a sum a sum: Hess’s law is not on GCSE courses', () => {
    expect(shown('calc-gc-bond-ammonia')).toMatch(/Weighted sum/);
    expect(shown('calc-gc-bond-ammonia')).not.toMatch(/Hess/);
  });
  it('counts one step as a step', () => {
    expect(shown('calc-gc-mr-nitrate')).toContain('you reached 0 of 1 step (');
    expect(shown('calc-gc-bond-ammonia')).toContain('you reached 0 of 3 steps (');
  });
});

describe('a right method, rounded as a student would', () => {
  const marked = (id: string, answer: (shown: number, g: Record<string, number>) => number) => {
    const t = template(id);
    return Array.from({ length: 300 }, (_, seed) => {
      const i = inst(t, seed);
      const g = Object.fromEntries(i.givens.map((x) => [x.key, displayValue(x.q)]));
      return checkAnswer(t, i, qty(answer(displayValue(i.expected), g), i.expected.unit, i.expected.kind), []);
    });
  };
  it('is right for Rf to 2 decimal places, and a distance to the nearest millimetre', () => {
    expect(marked('calc-gc-rf-value', (x) => Number(x.toFixed(2))).every((r) => r.correct)).toBe(true);
    expect(marked('calc-gc-rf-distance', (x) => Number(x.toFixed(1))).every((r) => r.correct)).toBe(true);
  });
  it('is right by moles where the question can be done by scaling', () => {
    expect(marked('calc-gc-scale-limestone', (_, g) => g.m2! * 0.56).every((r) => r.correct)).toBe(true);
    expect(marked('calc-gc-scale-carbon-dioxide', (_, g) => (g.m2! * 44) / 123.5).every((r) => r.correct)).toBe(true);
    expect(marked('calc-gc-scale-magnesium-needed', (_, g) => g.p2! * 0.6).every((r) => r.correct)).toBe(true);
  });
  it('is not called a wrong idea when an Ar is rounded to a whole number, or a titration to 2 figures', () => {
    const said = (rs: ReturnType<typeof marked>) => rs.flatMap((r) => r.diagnoses).join();
    expect(said(marked('calc-gc-isotopes-two', Math.round))).not.toMatch(/plain average|swapped/);
    expect(said(marked('calc-gc-isotopes-three', Math.round))).not.toMatch(/plain average/);
    expect(said(marked('calc-gc-titration-one-to-one', (x) => Number(x.toPrecision(2))))).not.toMatch(/swapped/);
  });
});

describe('a wrong answer very close to the right one', () => {
  it('is never called right but not submitted, whatever the question’s tolerance', () => {
    let near = 0;
    for (const t of calcTemplateById.values()) {
      const i = inst(t, 1);
      const wrong = { ...i.expected, value: i.expected.value * 1.0009 };
      const { correct, matched, mistakes } = checkAnswer(t, i, wrong, [wrong]);
      if (correct) continue;
      near++;
      expect(matched, t.id).not.toContain(t.answer.node);
      expect(mistakes.map((m) => m.message).join(), t.id).not.toMatch(/did not submit/);
    }
    expect(near).toBeGreaterThan(0);
  });
});

describe('the answer as shown', () => {
  it('keeps the decimal place of a relative mass, which the masses it is added from have', () => {
    const rel = (value: number) => formatAnswer(qty(value, 'rel'));
    expect([187.5, 148, 44, 140.83].map(rel)).toEqual(['187.5', '148', '44.0', '141']);
  });
});

describe('step captions', () => {
  const captions = (id: string) => template(id).reference.map((n) => describeNode(template(id), n).caption);
  it('name masses as the question does, and write a sum as a student would', () => {
    expect(captions('calc-gc-mr-nitrate')[0]).toBe('Weighted sum of the relative mass + 2 × Ar(N) + 6 × Ar(O) → Mr');
    expect(captions('calc-gc-mass-of-one-atom').join()).not.toMatch(/N_A/);
  });
});
