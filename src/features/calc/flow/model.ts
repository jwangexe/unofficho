/**
 * The Blocks view's working: blocks joined by wires from one block's output to a gap of another.
 * Pure (no React), so the values can be tested. A block's value is worked out from whatever is wired
 * into its gaps, so changing anything upstream changes everything downstream.
 */
import { checkAssignment, fitZero, formulaForSymbols, solveFormula, varSpec, withNames, type Formula } from '@/engine/formula';
import { formulaById, formulaFor } from '@/engine/formulas';
import { atomicMass, massUnit, type MassTable } from '@/engine/elements';
import { runOp, type ArithOp } from '@/engine/graph';
import { qty, type Quantity } from '@/engine/quantity';
import { nameSpecies, speciesIn, type Place, type QuestionSpecies, type SpeciesName } from '@/engine/species';
import { eqDim } from '@/engine/dims';
import { getUnit } from '@/engine/units';
import { ARITH, resultLabel } from '../ArithPanel';
import { CONSTANT_CHIPS } from '../ChipTray';
import type { Chip } from '../store';
import { tr } from '@/i18n';

export type BlockData =
  /** The question itself: fixed arrows run from its numbers to the givens. */
  | { kind: 'problem' }
  | { kind: 'given'; chipId: string }
  | { kind: 'const'; constId: string }
  /** An element from the periodic table: its relative atomic mass, as that table gives it. */
  | { kind: 'element'; symbol: string; table: MassTable }
  /** A number the student types, kept as typed. */
  | { kind: 'number'; text: string }
  /**
   * `steps`: the small whole numbers set with −/+ (e.g. the a and b of a mole ratio). For a formula over any
   * number of species (Kc, Kp, ICE), the coefficients ν₁, ν₂…, one for each species on the block.
   */
  | { kind: 'formula'; formula: string; solveFor: string; steps: Record<string, number> }
  /** `param`: the exponent of xⁿ; `unit`: the target of a conversion; `coefs`: a weighted sum's numbers, as typed, one a term. */
  | { kind: 'arith'; op: ArithOp; param: number; unit?: string; coefs?: string[] }
  | { kind: 'answer' };

export type FormulaData = Extract<BlockData, { kind: 'formula' }>;
export type ArithData = Extract<BlockData, { kind: 'arith' }>;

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
  /** Everything it needs is there, but the step cannot be done (units that do not go together, a value out of range). */
  broken?: boolean;
  warnings: string[];
  /** On a formula over any number of species: what each is called, as far as its wires tell. */
  names?: (SpeciesName | undefined)[];
}

/** Maths blocks offered on the canvas. Multiplying by a coefficient is a constant block wired into Multiply. */
export const FLOW_ARITH = ARITH.filter((d) => d.op !== 'scale').map((d) =>
  // Short enough for a block, and without Hess's law, which GCSE students have not met.
  d.op === 'sum' ? { ...d, symbol: 'Σ', name: tr('Weighted sum') } : d,
);

/** The number typed in a box; NaN if it is not one. */
const typedNumber = (text: string) => {
  const t = text.trim().replace('−', '-');
  return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) && Number.isFinite(Number(t)) ? Number(t) : NaN;
};

/** One more term on a weighted sum. */
export const addTerm = (d: ArithData): ArithData => ({ ...d, coefs: [...(d.coefs ?? []), '1'] });

/** Take term i (from 1) off a weighted sum. Later terms move down one: `gap` says where each gap went, null if it is gone. */
export function removeTerm(d: ArithData, i: number): { data: ArithData; gap: (id: string) => string | null } {
  return {
    data: { ...d, coefs: (d.coefs ?? []).filter((_, j) => j !== i - 1) },
    gap: (id) => {
      const n = Number(id.slice(1));
      return n === i ? null : n > i ? `t${n - 1}` : id;
    },
  };
}

export const arithDef = (op: ArithOp) => FLOW_ARITH.find((d) => d.op === op)!;

/** A block's formula, with the variables of each of its species, written as `table`'s level writes it (formulaFor). */
export const flowFormula = (d: Pick<FormulaData, 'formula' | 'steps'>, table: MassTable = 'school'): Formula | undefined => {
  const f = formulaFor(d.formula, table);
  return f && formulaForSymbols(f, Object.keys(d.steps));
};

/** The coefficients on a block over any number of species, in order. */
export const coefficientsOf = (d: FormulaData): number[] => {
  const group = formulaById.get(d.formula)?.species;
  const n = flowFormula(d)?.speciesCount ?? 0;
  return group ? Array.from({ length: n }, (_, i) => d.steps[group.coefficient(i + 1)]!) : [];
};

/** Which species (from 0) a variable belongs to; undefined for K and ξ. */
export function placeOf(f: Formula, count: number, sym: string): number | undefined {
  for (let i = 0; i < count; i++) if (f.species!.vars(i + 1).some((v) => v.sym === sym)) return i;
  return undefined;
}

/** One more species, a product to start with. */
export function addSpecies(d: FormulaData): FormulaData {
  const group = formulaById.get(d.formula)!.species!;
  return { ...d, steps: { ...d.steps, [group.coefficient(coefficientsOf(d).length + 1)]: 1 } };
}

/** Take species i (from 1) off a block. Later species move down one: `gap` says where each gap went, null if it is gone. */
export function removeSpecies(d: FormulaData, i: number): { data: FormulaData; gap: (sym: string) => string | null } {
  const group = formulaById.get(d.formula)!.species!;
  const nus = coefficientsOf(d);
  const moved = new Map<string, string | null>();
  for (let j = i; j <= nus.length; j++) group.vars(j).forEach((v, at) => moved.set(v.sym, j === i ? null : group.vars(j - 1)[at]!.sym));
  const gap = (sym: string) => (moved.has(sym) ? moved.get(sym)! : sym);
  const left = nus.filter((_, j) => j !== i - 1);
  return {
    data: {
      ...d,
      solveFor: gap(d.solveFor) ?? solvableVars(formulaById.get(d.formula)!)[0]!.sym,
      steps: Object.fromEntries(left.map((nu, j) => [group.coefficient(j + 1), nu])),
    },
    gap,
  };
}

/** The unknowns a formula block can be set to solve for. */
export const solvableVars = (f: Formula) => f.vars.filter((v) => v.solvable !== false && !v.stepper);

/** A new block's data, with sensible defaults. */
export function newBlock(kind: 'formula', id: string): BlockData;
export function newBlock(kind: 'arith', op: ArithOp): BlockData;
export function newBlock(kind: 'formula' | 'arith', x: string): BlockData {
  if (kind === 'arith') return { kind: 'arith', op: x as ArithOp, param: x === 'pow' ? 2 : 1, ...(x === 'sum' && { coefs: ['1', '1'] }) };
  const f = formulaById.get(x)!;
  return {
    kind: 'formula',
    formula: x,
    solveFor: solvableVars(f)[0]!.sym,
    steps: f.species
      ? { [f.species.coefficient(1)]: -1, [f.species.coefficient(2)]: 1 }
      : Object.fromEntries(f.vars.filter((v) => v.stepper).map((v) => [v.sym, v.stepper!.initial])),
  };
}

/** The gaps a block takes wires into, in the order they are drawn. */
export function gapsOf(d: BlockData, table: MassTable = 'school'): Gap[] {
  switch (d.kind) {
    case 'problem':
    case 'given':
    case 'const':
    case 'element':
    case 'number':
      return [];
    case 'answer':
      return [{ id: 'in', label: tr('Answer') }];
    case 'arith':
      if (d.op === 'sum') return (d.coefs ?? []).map((_, i) => ({ id: `t${i + 1}`, label: tr('Term {0}', i + 1) }));
      return arithDef(d.op).arity === 2
        ? [
            { id: 'a', label: tr('Input 1') },
            { id: 'b', label: tr('Input 2') },
          ]
        : [{ id: 'a', label: tr('Input') }];
    case 'formula': {
      const f = flowFormula(d, table);
      if (!f) return [];
      return f.vars.filter((v) => v.sym !== d.solveFor && !(v.sym in d.steps)).map((v) => ({ id: v.sym, label: v.name, latex: v.latex }));
    }
  }
}

/** Whether a block has an output that can be wired on. */
export const hasOutput = (d: BlockData) => d.kind !== 'answer' && d.kind !== 'problem';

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

/** The first two quantities whose units differ, by name; undefined if either is a plain number. */
function unitsOf(qs: readonly (Quantity | undefined)[], labels: readonly string[]) {
  const named = qs.map((q, i) => ({ label: labels[i]!, unit: getUnit(q!.unit).symbol, dim: q!.dim }));
  const [a] = named;
  const b = named.find((x) => !eqDim(x.dim, a!.dim)) ?? named.find((x) => x.unit !== a!.unit);
  return a!.unit && b?.unit ? [a!, b] : undefined;
}

/** Work out every block's value. `strictUnits` (exam mode) refuses quantities in the wrong units instead of converting them. */
export function evaluateBlocks(
  blocks: readonly Block[],
  wires: readonly Wire[],
  chips: readonly Chip[],
  strictUnits = false,
  question: QuestionSpecies = { reaction: [] },
  table: MassTable = 'school',
): Record<string, BlockValue> {
  const byId = new Map(blocks.map((b) => [b.id, b]));
  const out: Record<string, BlockValue> = {};
  const visiting = new Set<string>();

  const inputOf = (id: string, gap: string): Quantity | undefined => {
    const w = wires.find((x) => x.target === id && x.targetHandle === gap);
    return w ? valueOf(w.source).value : undefined;
  };

  const sourceOf = (id: string, gap: string) => wires.find((w) => w.target === id && w.targetHandle === gap)?.source;

  /** The one species a block's value is about: from its label, or traced back to a given through the blocks between. */
  function speciesOf(id: string | undefined, seen: readonly string[] = []): SpeciesName | undefined {
    const d = id === undefined ? undefined : byId.get(id)?.data;
    if (!id || !d || seen.includes(id)) return undefined;
    const from = (gap: string) => speciesOf(sourceOf(id, gap), [...seen, id]);
    const only = (gaps: Gap[]) => {
      const found = gaps.flatMap((g) => from(g.id) ?? []);
      return new Set(found.map((s) => s.text)).size === 1 ? found[0] : undefined;
    };
    switch (d.kind) {
      case 'given':
        return speciesIn(chips.find((c) => c.id === d.chipId)?.label ?? '');
      case 'arith':
        // What is left of H₂ after some reacts is still H₂; a mole fraction belongs to the amount on top.
        return d.op === 'add' || d.op === 'mul' || d.op === 'sum' ? only(gapsOf(d)) : from('a');
      case 'formula': {
        const f = formulaById.get(d.formula);
        if (!f?.species) return only(gapsOf(d));
        const i = placeOf(f, coefficientsOf(d).length, d.solveFor);
        return i === undefined ? undefined : namesOf(id, d, [...seen, id])[i];
      }
      default:
        return undefined;
    }
  }

  function namesOf(id: string, d: FormulaData, seen: readonly string[] = []) {
    const f = formulaById.get(d.formula)!;
    const nus = coefficientsOf(d);
    const unknown = placeOf(f, nus.length, d.solveFor);
    const places = nus.map((nu, i): Place => {
      if (i === unknown) return { nu, state: 'bare' };
      const gap = gapsOf(d).find((g) => placeOf(f, nus.length, g.id) === i);
      const source = gap && sourceOf(id, gap.id);
      if (!source) return { nu, state: 'empty' };
      const species = speciesOf(source, seen);
      return { nu, state: byId.get(source)?.data.kind === 'number' ? 'bare' : 'filled', ...(species && { species }) };
    });
    return nameSpecies(places, { ...question, ...(unknown !== undefined && { unknown }) });
  }

  function valueOf(id: string): BlockValue {
    if (out[id]) return out[id];
    const block = byId.get(id);
    const base: BlockValue = { label: '', gapErrors: {}, gapNotes: {}, warnings: [] };
    if (!block || visiting.has(id)) return { ...base, error: tr('This block feeds into itself') };
    visiting.add(id);
    const res = compute(block.data, id, base);
    visiting.delete(id);
    out[id] = res;
    return res;
  }

  function compute(d: BlockData, id: string, v: BlockValue): BlockValue {
    switch (d.kind) {
      case 'problem':
        return v;
      case 'given': {
        const chip = chips.find((c) => c.id === d.chipId);
        return chip ? { ...v, value: chip.q, label: chip.label } : { ...v, error: tr('Unknown value') };
      }
      case 'const': {
        const chip = CONSTANT_CHIPS.find((c) => c.id === `c.${d.constId}`);
        return chip ? { ...v, value: chip.q, label: chip.label } : { ...v, error: tr('Unknown constant') };
      }
      case 'element':
        return { ...v, value: qty(atomicMass(d.symbol, d.table), massUnit(d.table)), label: d.symbol };
      case 'number': {
        if (!d.text.trim()) return v;
        const x = typedNumber(d.text);
        return Number.isFinite(x) ? { ...v, value: qty(x, '1'), label: d.text.trim() } : { ...v, error: tr('Type a number') };
      }
      case 'answer': {
        const q = inputOf(id, 'in');
        const src = wires.find((w) => w.target === id);
        return { ...v, value: q, label: src ? valueOf(src.source).label : tr('Answer') };
      }
      case 'arith': {
        const gaps = gapsOf(d);
        const qs = gaps.map((g) => inputOf(id, g.id));
        const labels = gaps.map((g) => {
          const src = wires.find((w) => w.target === id && w.targetHandle === g.id);
          return src ? valueOf(src.source).label : '?';
        });
        const label = resultLabel(d.op, labels, String(d.param));
        const coefs = d.coefs?.map(typedNumber) ?? [];
        if (coefs.some(Number.isNaN)) return { ...v, label, error: tr('Type a number for each term') };
        if (qs.some((q) => !q)) return { ...v, label };
        if (d.op === 'convert' && !d.unit) return { ...v, label, error: tr('Choose a unit to convert to') };
        // A plain 0 has no unit of its own.
        const isZero = (q: Quantity | undefined) => q!.value === 0 && q!.unit === '1';
        const units = new Set(qs.filter((q) => !isZero(q)).map((q) => q!.unit));
        if (strictUnits && ['add', 'sub', 'sum'].includes(d.op) && units.size > 1) {
          const [a, b] = unitsOf(qs, labels) ?? [];
          return {
            ...v,
            label,
            broken: true,
            error:
              a && b
                ? tr('Exam mode: {0} is in {1} but {2} is in {3}. Convert one of them first.', a.label, a.unit, b.label, b.unit)
                : tr('Exam mode: convert these to the same units first'),
          };
        }
        const terms = qs.map((_, i) => i).filter((i) => d.op !== 'sum' || units.size === 0 || !isZero(qs[i]));
        const res = runOp(
          d.op,
          terms.map((i) => qs[i]!),
          {
            coefs: terms.map((i) => coefs[i] ?? 1),
            exponent: d.param,
            coef: d.param,
            ...(d.unit && { unit: d.unit }),
            ...(question.standard && { standard: question.standard }),
          },
        );
        if (res.ok) return { ...v, label, value: res.value };
        const [a, b] = (res.error.code === 'dimension' && ['add', 'sub', 'sum'].includes(d.op) && unitsOf(qs, labels)) || [];
        return {
          ...v,
          label,
          broken: true,
          error:
            a && b
              ? tr('{0} is in {1} but {2} is in {3}, so they can’t be added or subtracted.', a.label, a.unit, b.label, b.unit)
              : res.error.message,
        };
      }
      case 'formula': {
        const plain = flowFormula(d, table);
        if (!plain) return { ...v, error: tr('Unknown formula') };
        const names = plain.species && namesOf(id, d);
        const f = names ? withNames(plain, names) : plain;
        const label = varSpec(f, d.solveFor).label;
        const assigned: Record<string, Quantity> = {};
        const gapErrors: Record<string, string> = {};
        const gapNotes: Record<string, string> = {};
        // A plain 0 goes last, as it takes its unit from the others.
        const isZero = (g: Gap) => inputOf(id, g.id)?.value === 0;
        for (const g of gapsOf(d).sort((a, b) => Number(isZero(a)) - Number(isZero(b)))) {
          let q = inputOf(id, g.id);
          if (!q) continue;
          q = fitZero(f, g.id, q, assigned);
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
            gapErrors[g.id] = tr('{0} must be in {1}. Convert it first.', varSpec(f, g.id).label, to.symbol);
            continue;
          }
          if (converts) gapNotes[g.id] = tr('{0} → {1}, converted for you', from.symbol, to.symbol);
          assigned[g.id] = q;
        }
        const next = {
          ...v,
          label,
          gapErrors,
          gapNotes,
          ...(Object.keys(gapErrors).length > 0 && { broken: true }),
          ...(names && { names }),
        };
        if (Object.keys(gapErrors).length > 0 || gapsOf(d).some((g) => !assigned[g.id])) return next;
        const coefficients = Object.fromEntries(Object.entries(d.steps).map(([k, n]) => [k, qty(n, '1')]));
        const res = solveFormula(f, d.solveFor, { ...assigned, ...coefficients });
        return res.ok
          ? { ...next, value: res.value.quantity, warnings: res.value.warnings }
          : { ...next, broken: true, error: res.error.message };
      }
    }
  }

  for (const b of blocks) valueOf(b.id);
  return out;
}
