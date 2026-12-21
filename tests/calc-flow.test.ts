import { describe, expect, it } from 'vitest';
import { qty } from '@/engine/quantity';
import { evaluateBlocks, gapsOf, makesLoop, newBlock, type Block, type Wire } from '@/features/calc/flow/model';
import type { Chip } from '@/features/calc/store';

const chip = (id: string, label: string, value: number, unit: string): Chip => ({
  id,
  label,
  q: qty(value, unit),
  sig: 3,
  source: 'given',
});
const chips = [
  chip('g.k1', 'k₁', 0.37, '1/s'),
  chip('g.km1', 'k₋₁', 2100, '1/s'),
  chip('g.k2', 'k₂', 760, '1/s'),
  chip('g.m', 'm', 5.85, 'g'),
  chip('g.M', 'M', 58.44, 'g/mol'),
];
const given = (id: string, chipId: string): Block => ({ id, data: { kind: 'given', chipId } });
const wire = (source: string, target: string, targetHandle: string): Wire => ({ source, target, targetHandle });

describe('Blocks view: evaluating blocks and wires', () => {
  it('works out the steady-state k_eff from three maths blocks, and the answer takes the last value', () => {
    const blocks: Block[] = [
      given('k1', 'g.k1'),
      given('km1', 'g.km1'),
      given('k2', 'g.k2'),
      { id: 'top', data: newBlock('arith', 'mul') },
      { id: 'bottom', data: newBlock('arith', 'add') },
      { id: 'frac', data: newBlock('arith', 'div') },
      { id: 'answer', data: { kind: 'answer' } },
    ];
    const wires = [
      wire('k1', 'top', 'a'),
      wire('k2', 'top', 'b'),
      wire('km1', 'bottom', 'a'),
      wire('k2', 'bottom', 'b'),
      wire('top', 'frac', 'a'),
      wire('bottom', 'frac', 'b'),
      wire('frac', 'answer', 'in'),
    ];
    const v = evaluateBlocks(blocks, wires, chips);
    expect(v.frac!.value!.value).toBeCloseTo((0.37 * 760) / (2100 + 760), 10);
    expect(v.answer!.value!.value).toBe(v.frac!.value!.value);
  });

  it('solves a formula for the unknown chosen, from whatever is wired into its gaps', () => {
    const blocks: Block[] = [given('m', 'g.m'), given('M', 'g.M'), { id: 'f', data: newBlock('formula', 'moles-mass') }];
    expect(gapsOf(blocks[2]!.data).map((g) => g.id)).toEqual(['m', 'M']);
    const v = evaluateBlocks(blocks, [wire('m', 'f', 'm'), wire('M', 'f', 'M')], chips);
    expect(v.f!.label).toBe('n');
    expect(v.f!.value!.value).toBeCloseTo(5.85 / 58.44, 10);
  });

  it('waits for every gap, and says why a quantity does not fit a gap', () => {
    const blocks: Block[] = [given('m', 'g.m'), given('k1', 'g.k1'), { id: 'f', data: newBlock('formula', 'moles-mass') }];
    const half = evaluateBlocks(blocks, [wire('m', 'f', 'm')], chips);
    expect(half.f!.value).toBeUndefined();
    expect(half.f!.error).toBeUndefined();
    const wrong = evaluateBlocks(blocks, [wire('m', 'f', 'm'), wire('k1', 'f', 'M')], chips);
    expect(wrong.f!.value).toBeUndefined();
    expect(wrong.f!.gapErrors.M).toMatch(/needs/);
  });

  it('converts units for you, except in exam mode', () => {
    const blocks: Block[] = [
      { id: 'p', data: { kind: 'given', chipId: 'g.p' } },
      { id: 'n', data: { kind: 'given', chipId: 'g.n' } },
      { id: 'T', data: { kind: 'given', chipId: 'g.T' } },
      { id: 'gas', data: { ...newBlock('formula', 'ideal-gas'), solveFor: 'V' } as never },
    ];
    const gas = [chip('g.p', 'p', 101325, 'Pa'), chip('g.n', 'n', 1, 'mol'), chip('g.T', 'T', 298.15, 'K')];
    const w = [wire('p', 'gas', 'p'), wire('n', 'gas', 'n'), wire('T', 'gas', 'T')];
    const easy = evaluateBlocks(blocks, w, gas);
    expect(easy.gas!.value!.value).toBeCloseTo(0.02446, 4);
    expect(easy.gas!.gapNotes.p).toMatch(/converted for you/);
    const exam = evaluateBlocks(blocks, w, gas, true);
    expect(exam.gas!.value).toBeUndefined();
    expect(exam.gas!.gapErrors.p).toMatch(/must be in kPa/);
  });

  it('refuses a wire that would make a loop', () => {
    const wires = [wire('a', 'b', 'a'), wire('b', 'c', 'a')];
    expect(makesLoop(wires, 'c', 'a')).toBe(true);
    expect(makesLoop(wires, 'a', 'c')).toBe(false);
    expect(makesLoop(wires, 'a', 'a')).toBe(true);
  });
});
