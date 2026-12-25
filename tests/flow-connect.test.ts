import { describe, expect, it } from 'vitest';
import { openGaps, openSources, tap, type Pick } from '@/features/calc/flow/connect';
import { newBlock, type Block, type Wire } from '@/features/calc/flow/model';

const blocks: Block[] = [
  { id: 'problem', data: { kind: 'problem' } },
  { id: 'm', data: { kind: 'given', chipId: 'g.m' } },
  { id: 'Mr', data: { kind: 'given', chipId: 'g.Mr' } },
  { id: 'n', data: newBlock('formula', 'moles-mass') },
  { id: 'x', data: newBlock('arith', 'mul') },
  { id: 'answer', data: { kind: 'answer' } },
];
const wire = (source: string, target: string, targetHandle: string): Wire => ({ source, target, targetHandle });
const out = (id: string, at?: string): Pick => ({ end: 'out', id, ...(at && { at }) });
const into = (id: string, gap: string): Pick => ({ end: 'in', id, gap });

describe('which ends are open', () => {
  it('offers every gap the canvas allows, right or wrong for the question', () => {
    const all = ['n.m', 'n.M', 'x.a', 'x.b', 'answer.in'];
    const names = (id: string, wires: Wire[] = []) => openGaps(blocks, wires, id).map((g) => `${g.id}.${g.gap}`);
    expect(names('m')).toEqual(all);
    expect(names('Mr')).toEqual(all);
    // Not its own, nor one that feeds it.
    expect(names('x', [wire('n', 'x', 'a')])).toEqual(['answer.in']);
    expect(names('answer')).toEqual([]);
    expect(names('problem')).toEqual([]);
  });

  it('offers a gap every value that does not come from it', () => {
    expect(openSources(blocks, [], 'n')).toEqual(['m', 'Mr', 'x']);
    expect(openSources(blocks, [wire('n', 'x', 'a')], 'n')).toEqual(['m', 'Mr']);
  });
});

describe('tap', () => {
  const t = (pick: Pick | null, id: string, part: 'out' | 'body', wires: Wire[] = []) => tap(blocks, wires, pick, { id, part });
  const gap = (pick: Pick | null, id: string, g: string, small = false) => tap(blocks, [], pick, { id, part: 'gap', gap: g, small });

  it('connects a value and then a gap, or a gap and then a value', () => {
    expect(t(null, 'm', 'body')).toEqual({ pick: out('m') });
    expect(gap(out('m'), 'n', 'M')).toEqual({ connect: wire('m', 'n', 'M') });
    expect(gap(null, 'n', 'm')).toEqual({ pick: into('n', 'm') });
    expect(t(into('n', 'm'), 'Mr', 'body')).toEqual({ connect: wire('Mr', 'n', 'm') });
  });

  it('lets go of what is tapped twice, and moves on to another value', () => {
    expect(t(out('m'), 'm', 'out')).toEqual({ pick: null });
    expect(gap(into('n', 'm'), 'n', 'm')).toEqual({ pick: null });
    expect(t(out('m'), 'Mr', 'body')).toEqual({ pick: out('Mr') });
    expect(gap(into('n', 'm'), 'n', 'M')).toEqual({ pick: into('n', 'M') });
    expect(t(out('m'), 'problem', 'body')).toEqual({ pick: null });
  });

  it('takes a tap on a whole block: one place to go is used, several are asked about', () => {
    expect(t(out('m'), 'answer', 'body')).toEqual({ connect: wire('m', 'answer', 'in') });
    expect(t(out('m'), 'n', 'body')).toEqual({ pick: out('m', 'n') });
    expect(t(out('Mr'), 'n', 'body', [wire('m', 'n', 'm')])).toEqual({ connect: wire('Mr', 'n', 'M') });
    // A full block is not changed without asking which.
    expect(t(out('Mr'), 'n', 'body', [wire('m', 'n', 'm'), wire('m', 'n', 'M')])).toEqual({ pick: out('Mr', 'n') });
  });

  it('asks when the gaps are too small on screen to be sure of', () => {
    expect(gap(out('m'), 'n', 'M', true)).toEqual({ pick: out('m', 'n') });
    expect(gap(out('m'), 'answer', 'in', true)).toEqual({ connect: wire('m', 'answer', 'in') });
  });

  it('starts on a block’s next empty gap until it has a value to give', () => {
    expect(t(null, 'n', 'body', [wire('m', 'n', 'm')])).toEqual({ pick: into('n', 'M') });
    expect(t(null, 'n', 'body', [wire('m', 'n', 'm'), wire('Mr', 'n', 'M')])).toEqual({ pick: out('n') });
    expect(t(null, 'n', 'out')).toEqual({ pick: out('n') });
  });

  it('never makes a loop', () => {
    const wires = [wire('n', 'x', 'a')];
    expect(tap(blocks, wires, out('x'), { id: 'n', part: 'gap', gap: 'm' })).toEqual({ pick: into('n', 'm') });
    expect(t(into('n', 'm'), 'x', 'out', wires)).toEqual({ pick: out('x') });
  });
});
