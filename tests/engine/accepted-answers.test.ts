/** Answers a task gives full credit besides its own, and what "rate" means where the equation has a 2 in it. */
import { describe, expect, it } from 'vitest';
import { calcTemplateById } from '@/data/templates';
import { PAPER_TASKS } from '@/data/templates/papers';
import { checkAnswer } from '@/engine/check';
import { qty } from '@/engine/quantity';
import { instantiate } from '@/engine/template';

describe('2006 task 3.1', () => {
  const t = PAPER_TASKS.find((x) => x.id === 'icho-2006-3-1')!;
  const r = instantiate(t, 1);
  if (!r.ok) throw new Error(r.error.message);
  const mark = (seconds: number) => checkAnswer(t, r.value, qty(seconds, 's'), []);
  const mean = r.value.expected.value;

  it('takes the average time or the half-life, as the paper did', () => {
    expect(mark(mean).correct).toBe(true);
    const half = mark(mean * Math.LN2);
    expect(half).toMatchObject({ correct: true, diagnoses: [] });
    expect(half.missed).not.toContain('t');
  });

  it('takes nothing between the two, or further out', () => {
    for (const by of [0.85, 0.5, 1.2, 1 / Math.LN2]) expect(mark(mean * by).correct, `${by}`).toBe(false);
  });
});

it('a question with 2A → products says what its rate constant is defined by', () => {
  for (const id of ['calc-second-order-half-life', 'calc-r1-second-order-time', 'calc-r1-n2o5-pressure'])
    for (const w of calcTemplateById.get(id)!.wordings) if (/ce\{2/.test(w) || /NO2/.test(w)) expect(w, id).toMatch(/-\\mathrm\{d\}/);
});
