// @vitest-environment jsdom
/** Two /review tabs share one browser store, and each must keep what the other saved. */
import { beforeEach, expect, it, vi } from 'vitest';

const note = (n: number) => ({ key: `book:p${n}`, kind: 'book' as const, id: `p${n}`, title: `P${n}`, note: 'wrong', createdAt: n });
const mark = (n: number) => ({ key: `book:p${n}`, kind: 'book' as const, id: `p${n}`, title: `P${n}`, at: n });

/** A tab: its own copy of the store, reading the same localStorage. */
async function tab() {
  vi.resetModules();
  return (await import('@/features/review/store')).useReview;
}
const stored = () => JSON.parse(localStorage.getItem('unofficho.review')!) as { notes: { id: string }[]; marks: { id: string }[] };

beforeEach(() => localStorage.clear());

it('keeps the notes and marks another tab saved', async () => {
  const a = await tab();
  const b = await tab();
  a.getState().addNote(note(1));
  a.getState().mark(mark(2));
  b.getState().addNote(note(3));
  b.getState().mark(mark(4));
  expect(stored().notes.map((n) => n.id)).toEqual(['p1', 'p3']);
  expect(stored().marks.map((m) => m.id)).toEqual(['p2', 'p4']);
});

it('takes back one mark and leaves the rest', async () => {
  const a = await tab();
  a.getState().mark(mark(1));
  a.getState().mark(mark(2));
  a.getState().unmark('book:p1');
  expect(a.getState().marks.map((m) => m.id)).toEqual(['p2']);
  expect(stored().marks.map((m) => m.id)).toEqual(['p2']);
});

it('keeps this visit’s notes when the browser will not save', async () => {
  const a = await tab();
  const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('quota');
  });
  a.getState().addNote(note(1));
  a.getState().addNote(note(2));
  expect(a.getState().notes.map((n) => n.id)).toEqual(['p1', 'p2']);
  full.mockRestore();
});
