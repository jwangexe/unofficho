import { describe, expect, it } from 'vitest';
import { begin, record, redo, undo } from '@/features/calc/flow/history';

describe('undo and redo on a canvas', () => {
  it('steps back and forward, and stops at the ends', () => {
    let h = record(record(begin('a'), 'b', 0), 'c', 10);
    h = undo(h);
    expect(h.present).toBe('b');
    h = undo(undo(h));
    expect(h.present).toBe('a');
    h = redo(redo(redo(h)));
    expect(h.present).toBe('c');
  });

  it('a new change after an undo drops what was undone', () => {
    const h = record(undo(record(begin('a'), 'b', 0)), 'c', 10);
    expect(redo(h).present).toBe('c');
    expect(undo(h).present).toBe('a');
  });

  it('typing is one step, until a pause or another change', () => {
    let h = record(begin(''), '1', 0, 'type x');
    h = record(h, '12', 300, 'type x');
    h = record(h, '123', 600, 'type x');
    expect(undo(h).present).toBe('');
    h = record(h, '1234', 5000, 'type x');
    expect(undo(h).present).toBe('123');
    h = record(h, 'other', 5100, 'type y');
    expect(undo(h).present).toBe('1234');
  });

  it('typing after an undo is a step of its own', () => {
    let h = record(record(begin('a'), 'b', 0), 'b1', 100, 'type x');
    h = record(undo(h), 'b2', 200, 'type x');
    expect(undo(h).present).toBe('b');
  });
});
