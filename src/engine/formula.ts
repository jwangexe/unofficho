import { type Dim, eqDim } from './dims';
import { getUnit, unitForDim } from './units';
import { asRelativeMass, type QKind, type Quantity } from './quantity';
import { fail, ok, type Result } from './result';
import { findRoots } from './solver';
import type { SpeciesName } from './species';
import { tr } from '@/i18n';

export type Topic = 'stoich' | 'thermo' | 'kinetics' | 'equilibrium' | 'electro' | 'other';

export interface VarSpec {
  /** Key used in relations and data files, e.g. "dG". */
  sym: string;
  /** Unicode label for chips, e.g. "ΔG". */
  label: string;
  latex: string;
  name: string;
  /**
   * Fixed dimension, or `{ any: group }`: any dimension, but every variable in the same
   * group must share it (e.g. [A] and [A]₀ in a first-order decay can be concentrations,
   * pressures or counts).
   */
  dim: Dim | { any: string };
  /**
   * The variable may also be given in an alternative extensive/molar form (e.g. ΔH in kJ
   * or kJ mol⁻¹). All flex variables in one formula must use the same form.
   */
  flexUnit?: string;
  kind?: QKind;
  /** Default display unit (and the unit of `examples`). */
  unit: string;
  /** 'positive' (default), 'nonneg', or 'signed'. */
  sign?: 'positive' | 'nonneg' | 'signed';
  integer?: boolean;
  /** False for fixed parameters such as stoichiometric coefficients. Default true. */
  solvable?: boolean;
  /** Typical SI value, used to choose between multiple roots. */
  typical?: number;
  /**
   * A small whole number set with −/+ in the app (e.g. a stoichiometric coefficient) instead of
   * a chip. Such variables are never solved for.
   */
  stepper?: { min: number; max: number; initial: number };
}

/**
 * A repeating group of variables, one set per chemical species, for formulas such as
 * K = Π([X]₀ + νξ)^ν that take any number of species. Species are numbered from 1.
 */
export interface SpeciesGroup {
  min: number;
  max: number;
  /** Variables species i adds, e.g. its coefficient ν_i and initial concentration [X_i]₀. */
  vars: (i: number, name?: SpeciesName) => VarSpec[];
  /** Symbol of species i's stoichiometric coefficient: chosen with a stepper, never solved for. */
  coefficient: (i: number) => string;
  /** The relation written out for particular coefficients (negative = reactant), with the species' names where known. */
  latexFor: (coefficients: readonly number[], names?: readonly (SpeciesName | undefined)[]) => string;
}

export interface Formula {
  id: string;
  name: string;
  topic: Topic;
  /** Main display form. */
  latex: string;
  vars: VarSpec[];
  /** The relation as [lhs, rhs] in SI values. Return NaN outside the domain. */
  relation: (v: Record<string, number>) => readonly [number, number];
  /** Hand-written rearrangement for each solvable variable. */
  rearranged: Record<string, string>;
  /** Optional search interval for an unknown, given the other values (SI). */
  bracket?: (unknown: string, v: Record<string, number>) => readonly [number, number] | undefined;
  /**
   * The unknown when the search finds nothing because the root is closer to an end of the bracket than a double can tell
   * (SI), such as the extent of a reaction that uses up its limiting reactant.
   */
  atLimit?: (unknown: string, v: Record<string, number>) => number | undefined;
  /** Physical constraint on a full solution; return a message if violated. */
  constraint?: (v: Record<string, number>) => string | null;
  /** Advisory warnings on a full solution (e.g. "approximation not valid"). */
  warnings?: (v: Record<string, number>) => string[];
  notes?: string;
  /**
   * Worked values in each variable's display unit with exactly one solvable variable
   * omitted. Tests solve for the missing one, then round-trip every other variable.
   */
  examples: Record<string, number>[];
  reviewed: boolean;
  todoVerify?: string[];
  /** Per-species variables; `vars` then holds only the shared ones until species are added. */
  species?: SpeciesGroup;
  /**
   * For `{ any }` variables whose dimension follows from the others, e.g. Kc in
   * (mol dm⁻³)^Δn: the expected dimension and display unit, given the other variables.
   */
  anyDim?: (sym: string, others: Record<string, Quantity>) => { dim: Dim; unit: string } | undefined;
  /** Set on a formula built for a particular number of species. */
  speciesCount?: number;
}

export const defineFormula = (f: Formula): Formula => f;

const withSpeciesCache = new Map<string, Formula>();

/** The formula with n species' variables added (cached). Formulas without species are returned as is. */
export function withSpecies(f: Formula, n: number): Formula {
  if (!f.species) return f;
  const key = `${f.id}#${n}`;
  let out = withSpeciesCache.get(key);
  if (!out) {
    const extra = Array.from({ length: n }, (_, i) => f.species!.vars(i + 1)).flat();
    out = { ...f, vars: [...f.vars, ...extra], speciesCount: n };
    withSpeciesCache.set(key, out);
  }
  return out;
}

/** The formula with its species called by name: [SO₂] for [X₁]. */
export function withNames(f: Formula, names: readonly (SpeciesName | undefined)[]): Formula {
  if (!f.species || !names.some(Boolean)) return f;
  const named = new Map(names.flatMap((n, i) => (n ? f.species!.vars(i + 1, n) : [])).map((v) => [v.sym, v]));
  return { ...f, vars: f.vars.map((v) => named.get(v.sym) ?? v) };
}

/** The concrete formula for a set of variable symbols (counts species by their coefficients). */
export function formulaForSymbols(f: Formula, syms: Iterable<string>): Formula {
  if (!f.species) return f;
  const set = new Set(syms);
  let n = 0;
  while (set.has(f.species.coefficient(n + 1))) n++;
  return withSpecies(f, n);
}

export const varSpec = (f: Formula, sym: string): VarSpec => {
  const v = f.vars.find((x) => x.sym === sym);
  if (!v) throw new Error(`Formula ${f.id} has no variable "${sym}"`);
  return v;
};

const isAny = (d: VarSpec['dim']): d is { any: string } => !Array.isArray(d);

type Form = 'base' | 'flex';

/** Which form (base or flex) a quantity matches for a variable, or null if neither. */
function matchForm(spec: VarSpec, q: Quantity): Form | null {
  if (isAny(spec.dim)) return 'base';
  if (eqDim(spec.dim, q.dim)) return 'base';
  if (spec.flexUnit && eqDim(getUnit(spec.flexUnit).dim, q.dim)) return 'flex';
  return null;
}

const describeUnit = (spec: VarSpec) =>
  [spec.unit, spec.flexUnit]
    .filter((x): x is string => !!x)
    .map((u) => getUnit(u).symbol || tr('a dimensionless number'))
    .join(' or ');

/**
 * Check one quantity against a slot, given the slots already filled.
 * This is the drop-time check for the chip UI.
 */
export function checkAssignment(f: Formula, sym: string, given: Quantity, assigned: Record<string, Quantity>): Result<{ form: Form }> {
  const spec = varSpec(f, sym);
  const q = asRelativeMass(given, spec.unit);

  const form = matchForm(spec, q);
  if (!form) {
    return fail(
      'dimension',
      tr('{0} needs {1}, not {2}', spec.label, describeUnit(spec), getUnit(q.unit).symbol || tr('a dimensionless number')),
    );
  }

  if (spec.kind === 'abs-temp' && q.kind === 'delta-temp') {
    return fail('kind', tr('{0} needs an absolute temperature, not a temperature change', spec.label));
  }
  if (spec.kind === 'delta-temp' && q.kind === 'abs-temp') {
    return fail('kind', tr('{0} is a temperature change: subtract two temperatures first', spec.label));
  }

  const sign = spec.sign ?? 'positive';
  if (sign === 'positive' && !(q.value > 0)) return fail('domain', tr('{0} must be positive', spec.label));
  if (sign === 'nonneg' && !(q.value >= 0)) return fail('domain', tr('{0} cannot be negative', spec.label));

  for (const [otherSym, other] of Object.entries(assigned)) {
    if (otherSym === sym) continue;
    const o = varSpec(f, otherSym);
    if (isAny(spec.dim) && isAny(o.dim) && spec.dim.any === o.dim.any && !eqDim(q.dim, other.dim)) {
      return fail('dimension', tr('{0} must have the same units as {1}', spec.label, o.label));
    }
    if (spec.flexUnit && o.flexUnit && matchForm(o, other) !== form) {
      return fail('molar-mix', tr('{0} and {1} must both be per mole, or both be totals', spec.label, o.label));
    }
  }
  return ok({ form });
}

export interface Solution {
  quantity: Quantity;
  warnings: string[];
  /** Other mathematically valid roots, if any (SI). */
  otherRoots: number[];
}

/**
 * A plain 0 is 0 in any unit, so it fits any variable: this gives it the variable's own. For one whose dimension is set
 * by its group (see VarSpec.dim), that is the unit of a member already filled. Anything else is returned as it is.
 */
export function fitZero(f: Formula, sym: string, q: Quantity, assigned: Record<string, Quantity>): Quantity {
  if (q.value !== 0 || q.unit !== '1') return q;
  const spec = varSpec(f, sym);
  const same = Object.entries(assigned).find(([k]) => {
    const other = varSpec(f, k);
    if (k === sym) return false;
    if (isAny(spec.dim)) return isAny(other.dim) && other.dim.any === spec.dim.any;
    // Per mole or a total: whichever form the others are in.
    return !!spec.flexUnit && !!other.flexUnit && matchForm(other, assigned[k]!) === 'flex';
  });
  const unit = !same ? spec.unit : isAny(spec.dim) ? same[1].unit : spec.flexUnit!;
  return { value: 0, dim: getUnit(unit).dim, unit, ...(spec.kind && { kind: spec.kind }) };
}

/** Solve formula `f` for `unknown`, given quantities for every other variable. */
export function solveFormula(f: Formula, unknown: string, assigned: Record<string, Quantity>): Result<Solution> {
  const target = varSpec(f, unknown);
  if (target.solvable === false) {
    return fail('not-solvable', tr('{0} is a fixed parameter of this formula', target.label));
  }

  const known: Record<string, number> = {};
  let form: Form | undefined;
  const checked: Record<string, Quantity> = {};
  for (const spec of f.vars) {
    if (spec.sym === unknown) continue;
    const given = assigned[spec.sym];
    if (!given) return fail('missing', tr('Fill {0} first', spec.label));
    const q = asRelativeMass(given, spec.unit);
    const res = checkAssignment(f, spec.sym, q, checked);
    if (!res.ok) return res;
    if (spec.flexUnit) form = res.value.form;
    checked[spec.sym] = q;
    known[spec.sym] = q.value;
  }

  // Variables whose dimension depends on the others (Kc, Kp) must match it.
  if (f.anyDim) {
    for (const [sym, q] of Object.entries(checked)) {
      const spec = varSpec(f, sym);
      if (!isAny(spec.dim)) continue;
      const want = f.anyDim(sym, { ...checked, [sym]: q });
      if (want && !eqDim(want.dim, q.dim)) {
        return fail(
          'dimension',
          tr('{0} needs units of {1} for these coefficients', spec.label, getUnit(want.unit).symbol || tr('a dimensionless number')),
        );
      }
    }
  }

  // Output dimension and display unit.
  let outDim: Dim;
  let outUnit: string;
  const derived = isAny(target.dim) ? f.anyDim?.(unknown, checked) : undefined;
  if (derived) {
    outDim = derived.dim;
    outUnit = derived.unit;
  } else if (isAny(target.dim)) {
    const group = target.dim.any;
    const partner = f.vars.find((s) => s.sym !== unknown && isAny(s.dim) && s.dim.any === group);
    const pq = partner && checked[partner.sym];
    outDim = pq ? pq.dim : getUnit(target.unit).dim;
    outUnit = pq ? pq.unit : target.unit;
  } else if (target.flexUnit && form === 'flex') {
    outDim = getUnit(target.flexUnit).dim;
    outUnit = target.flexUnit;
  } else {
    outDim = target.dim;
    outUnit = target.unit;
  }

  const sign = target.sign ?? 'positive';
  const sides = (x: number) => f.relation({ ...known, [unknown]: x });
  const bracket = f.bracket?.(unknown, known);
  let roots = findRoots(sides, { positive: sign === 'positive', ...(bracket && { bracket }) });

  const limit = roots.length === 0 ? f.atLimit?.(unknown, known) : undefined;
  if (limit !== undefined) roots = [limit];

  if (sign === 'nonneg') roots = roots.filter((r) => r >= 0);
  // Whole-number unknowns (electron counts): data given to 3–4 s.f. never lands exactly on an
  // integer, so round anything within 0.1 and say so if the rounding was noticeable.
  const roundingNotes: string[] = [];
  if (target.integer) {
    roots = roots
      .filter((r) => Math.abs(r - Math.round(r)) < 0.1)
      .map((r) => {
        if (Math.abs(r - Math.round(r)) > 1e-3) {
          roundingNotes.push(tr('{0} = {1}, rounded to {2}', target.label, r.toFixed(3), Math.round(r)));
        }
        return Math.round(r);
      })
      // Rounding may bring one down to 0.
      .filter((r) => sign !== 'positive' || r > 0);
  }
  let violation: string | null = null;
  if (f.constraint) {
    roots = roots.filter((r) => {
      const msg = f.constraint!({ ...known, [unknown]: r });
      if (msg) violation = msg;
      return !msg;
    });
  }

  if (roots.length === 0) {
    const why = violation ? tr(' ({0})', violation) : target.integer ? tr(' (no whole-number solution)') : '';
    return fail('no-solution', tr('No real solution for {0} with these values{1}', target.label, why));
  }

  // Several roots: prefer the one nearest the typical value (in log terms when positive).
  let value = roots[0]!;
  if (roots.length > 1 && target.typical !== undefined) {
    const t = target.typical;
    const dist = (r: number) => (r > 0 && t > 0 ? Math.abs(Math.log(r / t)) : Math.abs(r - t));
    value = roots.reduce((best, r) => (dist(r) < dist(best) ? r : best));
  }

  const full = { ...known, [unknown]: value };
  // Keep the unit's dimension and the computed dimension in step for flex/any outputs.
  const unit = eqDim(getUnit(outUnit).dim, outDim) ? outUnit : unitForDim(outDim, value).id;
  return ok({
    quantity: { value, dim: outDim, unit, ...(target.kind && { kind: target.kind }) },
    warnings: [...roundingNotes, ...(f.warnings?.(full) ?? [])],
    otherRoots: roots.filter((r) => r !== value),
  });
}
