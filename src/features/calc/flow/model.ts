/**
 * The Blocks view's working: blocks joined by wires from one block's output to a gap of another.
 * Pure (no React), so the values can be tested. A block's value is worked out from whatever is wired
 * into its gaps, so changing anything upstream changes everything downstream.
 */
import { checkAssignment, solveFormula, varSpec, type Formula } from '@/engine/formula';
import { formulaById } from '@/engine/formulas';
import { runOp, type ArithOp } from '@/engine/graph';
import { qty, type Quantity } from '@/engine/quantity';
import { getUnit } from '@/engine/units';
import { ARITH, resultLabel } from '../ArithPanel';
import { CONSTANT_CHIPS } from '../ChipTray';
import type { Chip } from '../store';

export type BlockData =
  | { kind: 'given'; chipId: string }
  | { kind: 'const'; constId: string }
  /** `steps`: the small whole numbers set with −/+ (e.g. the a and b of a mole ratio). */
  | { kind: 'formula'; formula: string; solveFor: string; steps: Record<string, number> }
  /** `param`: the exponent of xⁿ or the coefficient of ×ν; `unit`: the target of a conversion. */
  | { kind: 'arith'; op: ArithOp; param: number; unit?: string }
  | { kind: 'answer' };

export interface Block {
  id: string;
  data: BlockData;
}

export interface Wire {
  source: string;
  target: string;
  /** The gap: a formula's variable symbol, 'a'/'b' for a maths block, 'in' for the answer. */
  targetHandle: string;
}

export interface Gap {
  id: string;
  label: string;
  /** LaTeX for the gap's symbol (formula variables). */
  latex?: string;
}

export interface BlockValue {
  value?: Quantity;
  /** Short name of the value, for the diagnosis and the answer, e.g. "p" or "k₁/k₋₁". */
  label: string;
  /** Why there is no value (beyond gaps still waiting for a wire). */
  error?: string;
  /** Why the quantity in a gap does not fit it. */
  gapErrors: Record<string, string>;
  /** "kPa → Pa, converted for you". */
  gapNotes: Record<string, string>;
  warnings: string[];
}

/** Maths blocks offered on the canvas: the weighted sum needs per-term coefficients, so it stays in the Chips view. */
export const FLOW_ARITH = ARITH.filter((d) => d.op !== 'sum');

export const arithDef = (op: ArithOp) => ARITH.find((d) => d.op === op)!;

/** Formulas that fit on one block: not those over any number of species. */
export const flowFormula = (id: string): Formula | undefined => {
  const f = formulaById.get(id);
  return f && !f.species ? f : undefined;
};

/** The unknowns a formula block can be set to solve for. */
export const solvableVars = (f: Formula) => f.vars.filter((v) => v.solvable !== false && !v.stepper);

/** A new block's data, with sensible defaults. */
export function newBlock(kind: 'formula', id: string): BlockData;
export function newBlock(kind: 'arith', op: ArithOp): BlockData;
export function newBlock(kind: 'formula' | 'arith', x: string): BlockData {
  if (kind === 'arith') return { kind: 'arith', op: x as ArithOp, param: x === 'pow' ? 2 : 1 };
  const f = flowFormula(x)!;
  return {
    kind: 'formula',
    formula: x,
    solveFor: solvableVars(f)[0]!.sym,
    steps: Object.fromEntries(f.vars.filter((v) => v.stepper).map((v) => [v.sym, v.stepper!.initial])),
  };
}

/** The gaps a block takes wires into, in the order they are drawn. */
export function gapsOf(d: BlockData): Gap[] {
  switch (d.kind) {
    case 'given':
    case 'const':
      return [];
    case 'answer':
      return [{ id: 'in', label: 'Answer' }];
    case 'arith':
      return arithDef(d.op).arity === 2
        ? [
            { id: 'a', label: 'Input 1' },
            { id: 'b', label: 'Input 2' },
          ]
        : [{ id: 'a', label: 'Input' }];
    case 'formula': {
      const f = flowFormula(d.formula);
      if (!f) return [];
      return f.vars.filter((v) => v.sym !== d.solveFor && !v.stepper).map((v) => ({ id: v.sym, label: v.name, latex: v.latex }));
    }
  }
}

/** Whether a block has an output that can be wired on. */
export const hasOutput = (d: BlockData) => d.kind !== 'answer';

/** Would wiring `source` into `target` make a loop? */
export function makesLoop(wires: readonly Wire[], source: string, target: string): boolean {
  if (source === target) return true;
  // A loop exists if target already feeds (directly or not) into source.
  const seen = new Set<string>();
  const stack = [target];
  while (stack.length) {
    const n = stack.pop()!;
    if (n === source) return true;
    if (seen.has(n)) continue;
    seen.add(n);
    for (const w of wires) if (w.source === n) stack.push(w.target);
  }
  return false;
}

/** The unit a formula gap expects for a quantity, in the form (base or per mole) it matched. */
function slotUnit(f: Formula, sym: string, form: 'base' | 'flex') {
  const spec = varSpec(f, sym);
  return form === 'flex' && spec.flexUnit ? spec.flexUnit : spec.unit;
}

/** Work out every block's value. `strictUnits` (exam mode) refuses quantities in the wrong units instead of converting them. */
export function evaluateBlocks(
  blocks: readonly Block[],
  wires: readonly Wire[],
  chips: readonly Chip[],
  strictUnits = false,
): Record<string, BlockValue> {
  const byId = new Map(blocks.map((b) => [b.id, b]));
  const out: Record<string, BlockValue> = {};
  const visiting = new Set<string>();

  const inputOf = (id: string, gap: string): Quantity | undefined => {
    const w = wires.find((x) => x.target === id && x.targetHandle === gap);
    return w ? valueOf(w.source).value : undefined;
  };

  function valueOf(id: string): BlockValue {
    if (out[id]) return out[id];
    const block = byId.get(id);
    const base: BlockValue = { label: '', gapErrors: {}, gapNotes: {}, warnings: [] };
    if (!block || visiting.has(id)) return { ...base, error: 'This block feeds into itself' };
    visiting.add(id);
    const res = compute(block.data, id, base);
    visiting.delete(id);
    out[id] = res;
    return res;
  }

  function compute(d: BlockData, id: string, v: BlockValue): BlockValue {
    switch (d.kind) {
      case 'given': {
        const chip = chips.find((c) => c.id === d.chipId);
        return chip ? { ...v, value: chip.q, label: chip.label } : { ...v, error: 'Unknown value' };
      }
      case 'const': {
        const chip = CONSTANT_CHIPS.find((c) => c.id === `c.${d.constId}`);
        return chip ? { ...v, value: chip.q, label: chip.label } : { ...v, error: 'Unknown constant' };
      }
      case 'answer': {
        const q = inputOf(id, 'in');
        const src = wires.find((w) => w.target === id);
        return { ...v, value: q, label: src ? valueOf(src.source).label : 'Answer' };
      }
      case 'arith': {
        const gaps = gapsOf(d);
        const qs = gaps.map((g) => inputOf(id, g.id));
        const labels = gaps.map((g) => {
          const src = wires.find((w) => w.target === id && w.targetHandle === g.id);
          return src ? valueOf(src.source).label : '?';
        });
        const label = resultLabel(d.op, labels, String(d.param));
        if (qs.some((q) => !q)) return { ...v, label };
        if (d.op === 'convert' && !d.unit) return { ...v, label, error: 'Choose a unit to convert to' };
        if (strictUnits && (d.op === 'add' || d.op === 'sub') && qs[0]!.unit !== qs[1]!.unit) {
          return { ...v, label, error: 'Exam mode: convert these to the same units first' };
        }
        const res = runOp(d.op, qs as Quantity[], { exponent: d.param, coef: d.param, ...(d.unit && { unit: d.unit }) });
        return res.ok ? { ...v, label, value: res.value } : { ...v, label, error: res.error.message };
      }
      case 'formula': {
        const f = flowFormula(d.formula);
        if (!f) return { ...v, error: 'Unknown formula' };
        const label = varSpec(f, d.solveFor).label;
        const assigned: Record<string, Quantity> = {};
        const gapErrors: Record<string, string> = {};
        const gapNotes: Record<string, string> = {};
        for (const g of gapsOf(d)) {
          const q = inputOf(id, g.id);
          if (!q) continue;
          const res = checkAssignment(f, g.id, q, assigned);
          if (!res.ok) {
            gapErrors[g.id] = res.error.message;
            continue;
          }
          const want = slotUnit(f, g.id, res.value.form);
          const from = getUnit(q.unit);
          const to = getUnit(want);
          const converts =
            Array.isArray(varSpec(f, g.id).dim) &&
            q.unit !== want &&
            !!from.symbol &&
            !!to.symbol &&
            (from.factor !== to.factor || !!from.offset);
          if (converts && strictUnits) {
            gapErrors[g.id] = `${varSpec(f, g.id).label} must be in ${to.symbol}. Convert it first.`;
            continue;
          }
          if (converts) gapNotes[g.id] = `${from.symbol} → ${to.symbol}, converted for you`;
          assigned[g.id] = q;
        }
        const next = { ...v, label, gapErrors, gapNotes };
        if (Object.keys(gapErrors).length > 0 || gapsOf(d).some((g) => !assigned[g.id])) return next;
        const coefficients = Object.fromEntries(Object.entries(d.steps).map(([k, n]) => [k, qty(n, '1')]));
        const res = solveFormula(f, d.solveFor, { ...assigned, ...coefficients });
        return res.ok ? { ...next, value: res.value.quantity, warnings: res.value.warnings } : { ...next, error: res.error.message };
      }
    }
  }

  for (const b of blocks) valueOf(b.id);
  return out;
}
