import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { nextCards } from '@/features/reagents/queue';
import { UnoffIChODB } from '@/storage/db';
import { grade, scheduleFrom } from '@/storage/fsrs';
import { recordAttempt } from '@/storage/progress';
import { DAY, RELEARN_MS } from '@/storage/srs';

const t0 = new Date(2026, 9, 1, 12).getTime();
const card = (...answers: [day: number, score: number][]) =>
  scheduleFrom(answers.map(([day, score]) => ({ itemId: 'reagent:x', section: 'reagents', topic: 't', ts: t0 + day * DAY, score })));

describe('FSRS schedule', () => {
  it('grades from the mark', () => {
    expect([1, 0.99, 0.5, 0.49, 0].map(grade)).toEqual([3, 2, 2, 1, 1]);
  });

  it('spaces correct answers further and further apart', () => {
    // First interval: FSRS-6's default stability after Good, 2.3 days.
    const days = [card([0, 1]).intervalDays];
    const answers: [number, number][] = [[0, 1]];
    for (let i = 0; i < 3; i++) {
      answers.push([answers.at(-1)![0] + days.at(-1)!, 1]);
      days.push(card(...answers).intervalDays);
    }
    expect(days[0]).toBe(2);
    for (let i = 1; i < days.length; i++) expect(days[i]).toBeGreaterThan(days[i - 1]! * 1.5);
  });

  it('brings a partly right card back sooner than a right one', () => {
    expect(card([0, 0.5]).intervalDays).toBeLessThan(card([0, 1]).intervalDays);
    expect(card([0, 1], [2, 0.5]).intervalDays).toBeLessThan(card([0, 1], [2, 1]).intervalDays);
  });

  it('brings a missed card back in ten minutes, then soon', () => {
    const missed = card([0, 1], [2, 1], [12, 0]);
    expect(missed).toMatchObject({ reps: 0, lapses: 1, intervalDays: 0, due: t0 + 12 * DAY + RELEARN_MS });
    const again = card([0, 1], [2, 1], [12, 0], [12.01, 1]);
    expect(again.intervalDays).toBeGreaterThanOrEqual(1);
    expect(again.intervalDays).toBeLessThan(card([0, 1], [2, 1], [12, 1]).intervalDays);
  });

  it('does not grow when a card is answered again the same day', () => {
    expect(card([0, 1], [0.01, 1], [0.02, 1]).intervalDays).toBe(card([0, 1]).intervalDays);
  });

  it('gives an overdue card that is still remembered a longer interval', () => {
    expect(card([0, 1], [20, 1]).intervalDays).toBeGreaterThan(card([0, 1], [2, 1]).intervalDays);
  });
});

describe('recording a reagent answer', () => {
  let db: UnoffIChODB;
  beforeEach(() => {
    db = new UnoffIChODB(`fsrs-${Math.random()}`);
  });
  afterEach(() => db.delete());

  it('counts answers from before FSRS, whatever order they were stored in', async () => {
    const a = { itemId: 'reagent:x', section: 'reagents' as const, topic: 't', score: 1 };
    await db.attempts.bulkAdd([
      { ...a, ts: t0 + 2 * DAY },
      { ...a, ts: t0 },
      { ...a, itemId: 'reagent:y', ts: t0, score: 0 },
    ]);
    await recordAttempt({ ...a, ts: t0 + 12 * DAY }, db);
    expect(await db.srs.get('reagent:x')).toEqual(card([0, 1], [2, 1], [12, 1]));
  });
});

describe('the Reagents feed', () => {
  const pool = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((item) => ({ item, weight: 1 }));
  const deal = (schedule: Record<string, [due: number, lastReviewed: number]>, dealt: Record<string, number> = {}) =>
    nextCards(
      pool,
      (x) => x,
      new Map(Object.entries(schedule).map(([id, [due, lastReviewed]]) => [id, { due, lastReviewed }])),
      new Map(Object.entries(dealt)),
      t0,
    );

  it('shows due cards first, the longest overdue leading, then new ones', () => {
    const cards = deal({ c: [t0 - DAY, t0 - 3 * DAY], f: [t0 - 5 * DAY, t0 - 9 * DAY], a: [t0 + 4 * DAY, t0 - DAY] });
    expect(cards.slice(0, 2)).toEqual(['f', 'c']);
    expect(cards).toHaveLength(5);
    expect(cards).not.toContain('a');
  });

  it('holds a card just missed until its ten minutes are up', () => {
    const at = (ago: number): [number, number] => [t0 - ago + RELEARN_MS, t0 - ago];
    expect(deal({ a: at(60_000) })).not.toContain('a');
    expect(deal({ a: at(RELEARN_MS) }, { a: t0 - RELEARN_MS - 1 })[0]).toBe('a');
  });

  it('always includes due warm-ups, and carries on when nothing is due or new', () => {
    const warm = [{ item: 'w', weight: 0.001 }, ...pool];
    const schedule = new Map([['w', { due: t0 - DAY, lastReviewed: t0 - 2 * DAY }]]);
    expect(nextCards(warm, (x) => x, schedule, new Map(), t0)[0]).toBe('w');
    const all = Object.fromEntries(pool.map(({ item }, i) => [item, [t0 + (9 - i) * DAY, t0 - DAY] as [number, number]]));
    expect(deal(all)).toEqual(['g', 'f', 'e', 'd', 'c']);
  });

  it('puts cards scrolled past at the back', () => {
    expect(deal({}, { a: 1, b: 2, c: 3 }).slice(4)).toEqual(['a']);
  });
});
