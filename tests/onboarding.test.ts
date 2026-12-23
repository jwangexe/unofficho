import { describe, expect, it } from 'vitest';
import { newBlock, type BlockData } from '@/features/calc/flow/model';
import { flowStage } from '@/features/calc/onboarding';

const node = (id: string, data: BlockData) => ({ id, position: { x: 0, y: 0 }, data });
const wire = (source: string, target: string, targetHandle: string) => ({ id: `${source}-${targetHandle}`, source, target, targetHandle });
const start = [node('problem', { kind: 'problem' }), node('g.m', { kind: 'given', chipId: 'g.m' }), node('answer', { kind: 'answer' })];
const divide = node('b1', newBlock('arith', 'div'));

describe('flowStage: which of Rad’s hints a canvas has reached', () => {
  it('waits for a block, then for every gap of one to be filled', () => {
    expect(flowStage({ nodes: start, edges: [] })).toBe('select');
    expect(flowStage({ nodes: [...start, divide], edges: [] })).toBe('operate');
    expect(flowStage({ nodes: [...start, divide], edges: [wire('g.m', 'b1', 'a')] })).toBe('operate');
    expect(flowStage({ nodes: [...start, divide], edges: [wire('g.m', 'b1', 'a'), wire('g.m', 'b1', 'b')] })).toBe('submit');
  });

  it('does not count a given joined straight to the answer, or a constant on its own', () => {
    expect(flowStage({ nodes: start, edges: [wire('g.m', 'answer', 'in')] })).toBe('select');
    expect(flowStage({ nodes: [...start, node('n', { kind: 'number', text: '2' })], edges: [] })).toBe('operate');
  });
});
