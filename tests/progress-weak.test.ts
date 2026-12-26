// @vitest-environment jsdom
/** A weak formula is hidden only when its one question is already listed, never by an unrelated question. */
import 'fake-indexeddb/auto';
import { act, createElement } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { CALC_TEMPLATES } from '@/data/templates';
import { questionFormulas } from '@/data/templates/papers/catalogue';
import { formulaName } from '@/features/progress/labels';
import ProgressHome from '@/features/progress/ProgressHome';
import { db } from '@/storage/db';
import { clear, draw } from './dom';

// Two questions on one formula, and a third that shares nothing with them.
const single = CALC_TEMPLATES.filter((t) => questionFormulas(t).length === 1);
const first = single.find((t) => single.some((o) => o !== t && questionFormulas(o)[0] === questionFormulas(t)[0]))!;
const formula = questionFormulas(first)[0]!;
const second = single.find((t) => t !== first && questionFormulas(t)[0] === formula)!;
const other = CALC_TEMPLATES.find((t) => !questionFormulas(t).includes(formula) && t.topic !== first.topic)!;

async function wrong(ids: string[]) {
  await db.attempts.bulkAdd(
    ids.map((id, i) => ({ itemId: `calc:${id}`, section: 'calc' as const, topic: 't', mode: 'feed', score: 0, ts: Date.now() - i })),
  );
}
async function weakSpots() {
  draw(createElement(MemoryRouter, null, createElement(ProgressHome)));
  for (let i = 0; i < 50; i++) {
    const card = document.querySelector('section[aria-label="Weak spots"]');
    if (card?.querySelector('li'))
      return [...card.querySelectorAll('li a > span:first-child > span:first-child')].map((s) => s.textContent);
    await act(() => new Promise((r) => setTimeout(r, 10)));
  }
  throw new Error('no weak spots');
}

beforeEach(async () => {
  await db.attempts.clear();
});
afterEach(clear);

it('keeps a formula practised on two questions, though another question has the same score', async () => {
  await wrong([first.id, first.id, second.id, other.id, other.id, other.id]);
  expect(await weakSpots()).toContain(formulaName(formula));
});

it('does not repeat a formula whose one question is already listed', async () => {
  await wrong([first.id, first.id, first.id]);
  const rows = await weakSpots();
  expect(rows).toContain(first.title);
  expect(rows).not.toContain(formulaName(formula));
});
