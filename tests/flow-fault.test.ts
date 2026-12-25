import { describe, expect, it } from 'vitest';
import { ALL_TEMPLATES } from '@/data/templates';
import { checkAnswer } from '@/engine/check';
import { flowSignature } from '@/features/calc/flow/fault';
import { newBlock, type Block, type Wire } from '@/features/calc/flow/model';
import { everything, fault, slips } from './flow-slips';

it('builds almost every question as a flowchart that is right', () => {
  const right = everything.filter((b) => {
    const q = b.answerOf(b.blocks, b.wires);
    return q && checkAnswer(b.template, b.inst, q, []).correct;
  });
  expect(everything.length).toBeGreaterThan(ALL_TEMPLATES.length * 0.9);
  expect(everything.filter((b) => !right.includes(b)).map((b) => b.template.id)).toEqual([]);
});

describe('what it says', () => {
  const of = (id: string) => everything.find((b) => b.template.id === id)!;
  const start = of('start-2');
  /** start-2 by another route: the two masses are added first. */
  const other = (firstMass: string): [Block[], Wire[]] => [
    [
      ...start.blocks.filter((x) => x.data.kind === 'given'),
      { id: 'total', data: newBlock('arith', 'add') },
      { id: 'moles', data: { kind: 'formula', formula: 'moles-mass', solveFor: 'n', steps: {} } },
      { id: 'answer', data: { kind: 'answer' } },
    ],
    [
      { source: firstMass, target: 'total', targetHandle: 'a' },
      { source: 'g.m2', target: 'total', targetHandle: 'b' },
      { source: 'total', target: 'moles', targetHandle: 'm' },
      { source: 'g.Mr', target: 'moles', targetHandle: 'M' },
      { source: 'moles', target: 'answer', targetHandle: 'in' },
    ],
  ];

  it('takes another valid route, and places a slip in it', () => {
    expect(checkAnswer(start.template, start.inst, start.answerOf(...other('g.m1'))!, []).correct).toBe(true);
    expect(fault(start, ...other('g.m2'))).toMatchObject({ block: 'total', sure: true });
  });

  it('a wrong operation', () => {
    // The heavier mass first, so that taking away still gives an amount.
    const [blocks, wires] = other('g.m1');
    const heavier = start.chips.find((c) => c.id === 'g.m1')!.q.value > start.chips.find((c) => c.id === 'g.m2')!.q.value;
    const wrong = blocks.map((x) => (x.id === 'total' ? { ...x, data: newBlock('arith', 'sub') } : x));
    const turned = wires.map((w) => (w.target === 'total' ? { ...w, targetHandle: w.targetHandle === 'a' ? 'b' : 'a' } : w));
    expect(fault(start, wrong, heavier ? wires : turned)).toMatchObject({ block: 'total', sure: true, kind: 'operation' });
  });

  it('a typed conversion that is out by 1000', () => {
    const [blocks, wires] = other('g.m1');
    // × 1000 for grams that did not need it.
    const more: Block[] = [...blocks, { id: 'k', data: { kind: 'number', text: '1000' } }, { id: 'by', data: newBlock('arith', 'mul') }];
    const into: Wire[] = [
      ...wires.filter((w) => w.target !== 'moles' || w.targetHandle !== 'm'),
      { source: 'total', target: 'by', targetHandle: 'a' },
      { source: 'k', target: 'by', targetHandle: 'b' },
      { source: 'by', target: 'moles', targetHandle: 'm' },
    ];
    const f = fault(start, more, into)!;
    expect(f.kind).toBe('conversion');
    expect(f.message).toMatch(/unit conversion/);
  });

  it('two slips at once are not explained, only where to start', () => {
    // The second mass twice, and then times a number that is not in the question.
    const [blocks, wires] = other('g.m2');
    const more: Block[] = [...blocks, { id: 'k', data: { kind: 'number', text: '37' } }, { id: 'by', data: newBlock('arith', 'mul') }];
    const into: Wire[] = [
      ...wires.filter((w) => w.target !== 'answer'),
      { source: 'moles', target: 'by', targetHandle: 'a' },
      { source: 'k', target: 'by', targetHandle: 'b' },
      { source: 'by', target: 'answer', targetHandle: 'in' },
    ];
    expect(fault(start, more, into)).toMatchObject({ block: 'total', sure: false, kind: 'unknown' });
  });

  it('nothing connected to Answer, or a given straight into it', () => {
    expect(fault(start, start.blocks, [])).toBeNull();
    const straight = start.wires.map((w) => (w.target === 'answer' ? { ...w, source: 'g.m1' } : w));
    expect(fault(start, start.blocks, straight)).toMatchObject({ block: 'answer', kind: 'unfinished' });
  });

  it('never gives the answer, or the quantity to use instead', () => {
    for (const s of slips(start)) {
      const f = fault(start, s.blocks, s.wires);
      if (!f || f.kind === 'unfinished') continue;
      expect(f.message).not.toMatch(/0\.2|0\.200/);
    }
  });

  it('a mark stays while blocks are only moved', () => {
    expect(flowSignature(start.blocks, start.wires)).toBe(flowSignature(structuredClone(start.blocks), structuredClone(start.wires)));
    expect(flowSignature(start.blocks, start.wires)).not.toBe(flowSignature(start.blocks, start.wires.slice(1)));
  });
});
