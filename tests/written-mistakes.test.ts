/** Every mistake written for a question can be shown, and none is shown for a right answer, rounded or not. */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PAPER_TASKS, templateById } from '@/data/templates/papers';
import { checkAnswer } from '@/engine/check';
import { evaluateGraph } from '@/engine/graph';
import { displayValue, qty, type Quantity } from '@/engine/quantity';
import { templateAt } from '@/engine/standardK';
import { instantiate, roundSig, startingValues, type CalcInstance, type CalcTemplate } from '@/engine/template';
import { ResultPanel } from '@/features/calc/ResultPanel';

const inst = (t: CalcTemplate, seed: number): CalcInstance => {
  const r = instantiate(t, seed);
  if (!r.ok) throw new Error(`${t.id}: ${r.error.message}`);
  return r.value;
};
/** Each question as dealt with units on K, and without. */
const all = [...templateById.values()].flatMap((t) => [...new Set([t, templateAt(t, 'icho')])]);
const written = all.filter((t) => t.misconceptions?.length);
const PAPER = new Set(PAPER_TASKS.map((t) => t.id));
/** A paper's numbers are fixed, so one seed is every seed. */
const seeds = (t: CalcTemplate, n: number) => Array.from({ length: PAPER.has(t.id) ? 1 : n }, (_, s) => s);

const answerOf = (graph: CalcTemplate['reference'], node: string, env: Record<string, Quantity>) => {
  const r = evaluateGraph(graph, env);
  return r.ok ? r.value[`n.${node}`] : undefined;
};

/** Mistakes that cannot be told from the right answer, whatever the numbers. None at present. */
const NEVER: string[] = [];

describe('mistakes written for a question', () => {
  it('can each be shown', () => {
    const never: string[] = [];
    for (const t of written)
      for (const m of t.misconceptions!) {
        const shown = seeds(t, 60).some((seed) => {
          const i = inst(t, seed);
          const q = answerOf(m.reference, m.answer, startingValues(i));
          return q && checkAnswer(t, i, q, []).diagnoses.includes(m.message);
        });
        if (!shown) never.push(`${t.id}: ${m.message}`);
      }
    expect(never).toEqual(NEVER);
  }, 120_000);

  it('are never shown for the right answer, or for it rounded to 2 figures or more', () => {
    const wrong: string[] = [];
    for (const t of written) {
      const messages = new Set(t.misconceptions!.map((m) => m.message));
      for (const seed of seeds(t, 40)) {
        const i = inst(t, seed);
        const x = displayValue(i.expected);
        const exact = i.misconceptionValues.map((m) => m.q.value);
        for (const sig of [2, 3, 4, 5]) {
          const q = qty(roundSig(x, sig), i.expected.unit, i.expected.kind);
          // To 2 figures, a wrong route can give that very number.
          if (sig === 2 && exact.some((v) => Math.abs(v / q.value - 1) < 1e-9)) continue;
          for (const d of checkAnswer(t, i, q, []).diagnoses) if (messages.has(d)) wrong.push(`${t.id} ${seed} ${x} to ${sig}: ${d}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  }, 120_000);

  it('come before the check on units, which cannot say why', () => {
    const t = templateById.get('calc-al-kc-units')!;
    const i = inst(t, 3);
    const upsideDown = i.misconceptionValues.find((m) => /on top/.test(m.message))!;
    const r = checkAnswer(t, i, upsideDown.q, []);
    expect(r.dimOk).toBe(false);
    expect(r.diagnoses).toEqual([upsideDown.message]);
    expect(checkAnswer(t, i, qty(1, 'kJ'), []).diagnoses[0]).toMatch(/units of kJ/);
  });

  it('say what happened in 2011 task 2.1, not that T was in °C', () => {
    const t = templateById.get('icho-2011-2-1')!;
    const i = inst(t, 1);
    const q = answerOf(t.misconceptions![0]!.reference, t.misconceptions![0]!.answer, startingValues(i))!;
    expect(checkAnswer(t, i, q, []).diagnoses).toEqual([t.misconceptions![0]!.message]);
  });
});

describe('the right answer', () => {
  it('is right for every question, by the reference route and to 4 figures or more', () => {
    for (const t of all)
      for (const seed of seeds(t, 40)) {
        const i = inst(t, seed);
        const r = checkAnswer(t, i, i.expected, Object.values(i.referenceValues));
        expect(r.correct && r.mistakes.length === 0 && r.missed.length === 0, `${t.id} ${seed}`).toBe(true);
        const five = qty(roundSig(displayValue(i.expected), 5), i.expected.unit, i.expected.kind);
        expect(checkAnswer(t, i, five, []).correct, `${t.id} ${seed} to 5 figures`).toBe(true);
      }
  }, 120_000);
});

describe('a term left out', () => {
  it('is not called a wrong unit prefix: 2002 task 3.5 without the water used', () => {
    const t = templateById.get('icho-2002-3-5')!;
    const i = inst(t, 1);
    const right = startingValues(i);
    let dropped = 0;
    for (const g of i.givens) {
      const q = answerOf(t.reference, t.answer.node, { ...right, [`g.${g.key}`]: { ...g.q, value: g.q.value * 1e-12 } });
      if (!q || q.value === 0) continue;
      const r = checkAnswer(t, i, q, []);
      if (r.correct || Math.abs(q.value / i.expected.value) < 1e-3 || Math.abs(q.value / i.expected.value) > 1e3) continue;
      dropped++;
      expect(r.diagnoses.join(), g.label).not.toMatch(/unit prefix/);
    }
    expect(dropped).toBeGreaterThan(0);
  });
  it('but a prefix that does change the answer still is', () => {
    const t = templateById.get('calc-gibbs-dg')!;
    const i = inst(t, 11);
    const env = startingValues(i);
    const q = answerOf(t.reference, t.answer.node, { ...env, 'g.dS': { ...env['g.dS']!, value: env['g.dS']!.value * 1000 } })!;
    expect(checkAnswer(t, i, q, []).diagnoses.join()).toMatch(/ΔS.*1000/);
  });
});

describe('maths in a mistake message', () => {
  it('is set, not shown as LaTeX', () => {
    const withMaths = PAPER_TASKS.flatMap((t) => (t.misconceptions ?? []).filter((m) => m.message.includes('$')).map((m) => ({ t, m })));
    expect(withMaths.length).toBeGreaterThan(20);
    for (const { t, m } of withMaths) {
      const i = inst(t, 1);
      const result = { ...checkAnswer(t, i, { ...i.expected, value: i.expected.value * 1.37 }, []), mistakes: [{ message: m.message }] };
      const html = renderToStaticMarkup(createElement(ResultPanel, { result, template: t, inst: i }));
      const item = html.slice(html.indexOf('<ul'), html.indexOf('</ul>'));
      expect(item, m.message).toContain('class="katex');
      expect(item, m.message).not.toMatch(/\$/);
      expect(item, m.message).not.toContain('katex-error');
    }
  });
});
