import { describe, expect, it } from 'vitest';
import { ALL_TEMPLATES } from '@/data/templates';
import { checkAnswer } from '@/engine/check';
import { molarMass } from '@/engine/elements';
import { displayValue, qty } from '@/engine/quantity';
import { evaluateBlocks, newBlock, type BlockData } from '@/features/calc/flow/model';
import { STARTERS, starterHint, starterQuestion } from '@/features/calc/starter/starter';
import type { Chip, FlowState } from '@/features/calc/store';

const make = (i: number) => {
  const s = STARTERS[i]!;
  const inst = starterQuestion(s);
  const chips: Chip[] = inst.givens.map((g) => ({ id: `g.${g.key}`, label: g.label, q: g.q, sig: g.sig, source: 'given' }));
  const at = { x: 0, y: 0 };
  const flow: FlowState = {
    nodes: [
      ...chips.map((c) => ({ id: c.id, position: at, data: { kind: 'given', chipId: c.id } as BlockData })),
      { id: 'answer', position: at, data: { kind: 'answer' } },
      ...s.prefill.nodes.map((n) => ({ id: n.id, position: at, data: n.data })),
    ],
    edges: [...s.prefill.edges],
  };
  return {
    s,
    inst,
    add: (id: string, data: BlockData) => void flow.nodes.push({ id, position: at, data }),
    wire: (source: string, target: string, targetHandle: string) =>
      void flow.edges.push({ id: `${target}${targetHandle}`, source, target, targetHandle }),
    hint: () => starterHint(s.template.id, inst, { chips, flow }),
    value: (id: string) => evaluateBlocks(flow.nodes, flow.edges, chips, false, { reaction: [] }, 'gcse')[id]?.value,
  };
};
const moles = () => newBlock('formula', 'moles-mass');
const times = () => newBlock('arith', 'mul');
const plus = () => newBlock('arith', 'add');

describe('the starter problems', () => {
  it('have the answers listed for review, and the Mr the periodic table gives', () => {
    expect(STARTERS.map((s) => Number(displayValue(starterQuestion(s).expected).toPrecision(6)))).toEqual([0.02, 0.2, 5]);
    expect(
      STARTERS.map((s) => starterQuestion(s).givens.find((g) => g.key === 'Mr')!.q).map((q) => Math.round(displayValue(q) * 1e6) / 1e6),
    ).toEqual(['CaCO3', 'NaOH', 'H2O'].map((f) => molarMass(f, 'gcse')));
  });

  it('start with one block missing, then two, then a blank canvas', () => {
    expect(STARTERS.map((s) => s.template.reference.length - s.prefill.nodes.length)).toEqual([1, 2, 1]);
    expect(STARTERS[2]!.prefill).toMatchObject({ nodes: [], edges: [] });
    // What is there already is worked out and right.
    expect(make(0).value('one')).toMatchObject({ value: expect.closeTo(0.005, 9) });
    expect(make(1).value('first')).toMatchObject({ value: expect.closeTo(0.05, 9) });
  });

  it('are unreviewed, and dealt nowhere else', () => {
    for (const { template } of STARTERS) {
      expect(template.reviewed).toBe(false);
      expect(ALL_TEMPLATES).not.toContain(template);
    }
  });

  it('say so when only part of the amount is given', () => {
    const { inst, s } = make(0);
    expect(checkAnswer(s.template, inst, qty(0.005, 'mol'), []).diagnoses.join()).toContain('one tablet');
    const two = make(1);
    for (const n of [0.05, 0.15]) expect(checkAnswer(two.s.template, two.inst, qty(n, 'mol'), []).diagnoses.join()).toContain('bag only');
  });
});

describe('starterHint: one hint, for the canvas as it stands', () => {
  it('leads through problem 1 one action at a time', () => {
    const c = make(0);
    expect(c.hint()).toContain('“Multiply”');
    c.add('x', times());
    expect(c.hint()).toContain('Now connect “Multiply”');
    c.wire('one', 'x', 'a');
    expect(c.hint()).toContain('other gap');
    c.wire('g.count', 'x', 'b');
    expect(c.hint()).toContain('then the Answer block');
    c.wire('x', 'answer', 'in');
    expect(c.hint()).toContain('Submit');
  });

  it('follows another route: the masses first, then the moles', () => {
    const one = make(0);
    one.add('x', times());
    one.wire('g.m', 'x', 'a');
    one.wire('g.count', 'x', 'b');
    expect(one.hint()).toContain('mass of all the tablets');

    const two = make(1);
    expect(two.hint()).toContain('second');
    two.add('sum', plus());
    two.wire('g.m1', 'sum', 'a');
    two.wire('g.m2', 'sum', 'b');
    expect(two.hint()).toContain('total mass');
    two.add('n', moles());
    two.wire('sum', 'n', 'm');
    two.wire('g.Mr', 'n', 'M');
    expect(two.hint()).toContain('Answer block');
  });

  it('asks for the sum once both bags are in moles', () => {
    const c = make(1);
    c.add('n', moles());
    c.wire('g.m2', 'n', 'm');
    c.wire('g.Mr', 'n', 'M');
    expect(c.hint()).toContain('“Add”');
  });

  it('points at a block that does not fit, without guessing at the reason', () => {
    const c = make(2);
    expect(c.hint()).toContain('“Moles from mass”');
    c.add('n', moles());
    c.wire('g.Mr', 'n', 'm');
    expect(c.hint()).toContain('doesn’t fit');
    const odd = make(0);
    odd.add('x', times());
    odd.wire('g.count', 'x', 'a');
    odd.wire('g.count', 'x', 'b');
    expect(odd.hint()).toContain('Not sure about “Multiply”');
  });
});
