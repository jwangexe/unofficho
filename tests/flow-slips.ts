/** Every question's worked route as a flowchart, and every single slip in it: for the tests of flow/fault.ts. */
import { expect } from 'vitest';
import { STARTER_TEMPLATES } from '@/data/starter';
import { ALL_TEMPLATES } from '@/data/templates';
import { checkAnswer } from '@/engine/check';
import { massTableOf } from '@/engine/elements';
import { constantQuantity, isFormulaNode, type Ref } from '@/engine/graph';
import { formulaById } from '@/engine/formulas';
import { qty } from '@/engine/quantity';
import { instantiate, type CalcTemplate } from '@/engine/template';
import { findFault, type FaultKind } from '@/features/calc/flow/fault';
import { evaluateBlocks, gapsOf, newBlock, type Block, type Wire } from '@/features/calc/flow/model';
import type { Chip } from '@/features/calc/store';

/** A question's worked route as a student would build it. Null for the few with a step that has no block. */
export function built(t: CalcTemplate, seed = 1) {
  const made = instantiate(t, seed);
  if (!made.ok) return null;
  const inst = made.value;
  const table = massTableOf(t.levels);
  const chips: Chip[] = [...inst.givens, ...inst.masses].map((g) => ({
    id: `g.${g.key}`,
    label: g.label,
    q: g.q,
    sig: g.sig,
    source: 'given',
  }));
  const blocks: Block[] = chips.map((c) => ({ id: c.id, data: { kind: 'given', chipId: c.id } }));
  const wires: Wire[] = [];
  const wireIn = (ref: Ref, target: string, targetHandle: string) => {
    let source = ref.startsWith('n.') || ref.startsWith('g.') ? ref : `${target}.${targetHandle}`;
    if (ref.startsWith('#')) {
      const [value, unit] = ref.slice(1).split('@');
      if (unit) {
        chips.push({ id: source, label: value!, q: qty(Number(value), unit), sig: 3, source: 'given' });
        blocks.push({ id: source, data: { kind: 'given', chipId: source } });
      } else blocks.push({ id: source, data: { kind: 'number', text: value! } });
    } else if (ref.startsWith('c.')) {
      source = ref;
      if (!blocks.some((b) => b.id === ref)) {
        chips.push({ id: ref, label: ref.slice(2), q: constantQuantity(ref.slice(2)), sig: 4, source: 'const' });
        blocks.push({ id: ref, data: { kind: 'given', chipId: ref } });
      }
    }
    wires.push({ source, target, targetHandle });
  };
  for (const n of t.reference) {
    const id = `n.${n.id}`;
    if (isFormulaNode(n)) {
      const f = formulaById.get(n.formula)!;
      const isStep = (sym: string) => f.vars.some((v) => v.sym === sym && v.stepper) || (!!f.species && /^nu\d+$/.test(sym));
      const steps: Record<string, number> = {};
      for (const [sym, ref] of Object.entries(n.inputs)) {
        if (!isStep(sym)) wireIn(ref, id, sym);
        else if (ref.startsWith('#')) steps[sym] = Number(ref.slice(1));
        else return null;
      }
      blocks.push({ id, data: { kind: 'formula', formula: n.formula, solveFor: n.solveFor, steps } });
    } else if (n.op === 'scale') {
      blocks.push({ id, data: { ...newBlock('arith', 'sum'), coefs: [String(n.coef)] } as Block['data'] });
      wireIn(n.inputs[0], id, 't1');
    } else {
      const d = newBlock('arith', n.op) as Extract<Block['data'], { kind: 'arith' }>;
      if (n.op === 'pow') d.param = n.exponent;
      if (n.op === 'convert') d.unit = n.unit;
      if (n.op === 'sum') d.coefs = n.coefs.map(String);
      blocks.push({ id, data: d });
      gapsOf(d).forEach((g, i) => wireIn(n.inputs[i]!, id, g.id));
    }
  }
  blocks.push({ id: 'answer', data: { kind: 'answer' } });
  wires.push({ source: `n.${t.answer.node}`, target: 'answer', targetHandle: 'in' });
  const flow = { template: t, inst, chips, species: { reaction: [] }, table };
  const answerOf = (b: Block[], w: Wire[]) => evaluateBlocks(b, w, chips, false, { reaction: [] }, table).answer?.value;
  return { ...flow, blocks, wires, answerOf };
}
export type Built = NonNullable<ReturnType<typeof built>>;

export const fault = (b: Built, blocks: Block[], wires: Wire[]) => findFault({ ...b, blocks, wires });

/** Every single slip of each kind that still gives an answer, and a wrong one. */
export function* slips(b: Built): Generator<{ kind: FaultKind; at: string; blocks: Block[]; wires: Wire[] }> {
  const change = (id: string, data: Block['data']) => b.blocks.map((x) => (x.id === id ? { id, data } : x));
  for (const n of b.template.reference)
    if (n.id !== b.template.answer.node)
      yield {
        kind: 'unfinished',
        at: 'answer',
        // Only what leads to it has been built.
        blocks: b.blocks.slice(0, b.blocks.findIndex((x) => x.id === `n.${n.id}`) + 1).concat({ id: 'answer', data: { kind: 'answer' } }),
        wires: b.wires.map((w) => (w.target === 'answer' ? { ...w, source: `n.${n.id}` } : w)),
      };
  for (const { id, data: d } of b.blocks) {
    if (d.kind === 'number' && Number(d.text) !== 0) {
      yield { kind: 'sign', at: id, blocks: change(id, { kind: 'number', text: String(-Number(d.text)) }), wires: b.wires };
      yield { kind: 'conversion', at: id, blocks: change(id, { kind: 'number', text: String(Number(d.text) * 1000) }), wires: b.wires };
    }
    if (d.kind !== 'arith' && d.kind !== 'formula') continue;
    const into = b.wires.filter((w) => w.target === id);
    for (const [i, x] of into.entries())
      for (const y of into.slice(i + 1))
        yield {
          kind: 'swapped',
          at: id,
          blocks: b.blocks,
          wires: b.wires.map((w) => (w === x ? { ...w, source: y.source } : w === y ? { ...w, source: x.source } : w)),
        };
    for (const x of into)
      for (const other of b.blocks.filter((o) => o.data.kind === 'given' && o.id !== x.source))
        yield { kind: 'wrong-quantity', at: id, blocks: b.blocks, wires: b.wires.map((w) => (w === x ? { ...w, source: other.id } : w)) };
    if (d.kind === 'arith' && d.coefs)
      for (const i of d.coefs.keys())
        yield {
          kind: 'sign',
          at: id,
          blocks: change(id, { ...d, coefs: d.coefs.map((c, j) => (j === i ? String(-Number(c)) : c)) }),
          wires: b.wires,
        };
    if (d.kind === 'formula')
      for (const [k, nu] of Object.entries(d.steps))
        if (/^nu\d+$/.test(k))
          yield { kind: 'sign', at: id, blocks: change(id, { ...d, steps: { ...d.steps, [k]: -nu } }), wires: b.wires };
  }
}

export const everything = [...ALL_TEMPLATES, ...STARTER_TEMPLATES].flatMap((t) => built(t) ?? []);

export const PARTS = 3;
/** A slip is never blamed on the wrong block, or for the wrong reason, when the message is certain. One part of the questions, as there
 * are over a thousand slips: the parts are in files of their own, which run side by side. */
export function checkSlips(part: number) {
  const count: Record<string, { all: number; sure: number }> = {};
  const wrong: string[] = [];
  for (const b of everything.filter((_, i) => i % PARTS === part))
    for (const s of slips(b)) {
      const q = b.answerOf(s.blocks, s.wires);
      if (!q || checkAnswer(b.template, b.inst, q, []).correct) continue;
      const f = fault(b, s.blocks, s.wires)!;
      const c = (count[s.kind] ??= { all: 0, sure: 0 });
      c.all++;
      if (!f.sure) continue;
      c.sure++;
      // `step` says only that the slip is in that block.
      if (f.block !== s.at || (f.kind !== s.kind && f.kind !== 'step'))
        wrong.push(`${b.template.id}: ${s.kind} at ${s.at}, said ${f.kind} at ${f.block}`);
    }
  expect(wrong).toEqual([]);
  // Most slips can be placed; the rest say which step to check first.
  for (const kind of ['unfinished', 'wrong-quantity', 'swapped', 'sign'])
    expect(count[kind]!.sure / count[kind]!.all, kind).toBeGreaterThan(0.8);
}
