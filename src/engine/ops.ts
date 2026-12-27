/**
 * Arithmetic and conversion operations on quantities. Each checks dimensions and keeps
 * track of temperature kinds (absolute T vs ΔT), so e.g. T₂ − T₁ gives a ΔT chip.
 * A temperature made from other quantities has no kind, because its units cannot say: ΔH/ΔS is absolute, q/C is a
 * change. It fits either use, and is refused only where neither would make sense.
 */
import { D, type Dim, divDim, eqDim, isDimensionless, isIntegral, mulDim, powDim } from './dims';
import { C_STD, P_STD } from './constants';
import { asRelativeMass, convert as convertQ, type QKind, type Quantity } from './quantity';
import { fail, ok, type Result } from './result';
import { combinedUnit, getUnit, isComfortable, powUnit, unitForDim } from './units';
import { tr } from '@/i18n';

export type OpId = 'add' | 'sub' | 'mul' | 'div' | 'pow' | 'ln' | 'log10' | 'exp' | 'pow10' | 'sum' | 'scale' | 'convert';

const isTemp = (d: Dim) => eqDim(d, D.temperature);
const unitLabel = (q: Quantity) => getUnit(q.unit).symbol || tr('dimensionless');

/** Build a result, choosing a display unit for its dimension. */
function make(value: number, dim: Dim, preferUnit?: string, kind?: QKind): Result<Quantity> {
  if (!Number.isFinite(value)) return fail('domain', tr('The result is not a finite number'));
  if (!isIntegral(dim)) return fail('dimension', tr('That gives fractional units; check the operation'));
  const unit =
    preferUnit && eqDim(getUnit(preferUnit).dim, dim) && getUnit(preferUnit).offset === undefined ? preferUnit : unitForDim(dim, value).id;
  return ok({ value, dim, unit, ...(kind && { kind }) });
}

/** Kept unit for add/sub: the first operand's, unless it is °C (an offset scale) — then K. */
const addUnit = (q: Quantity) => (getUnit(q.unit).offset !== undefined ? 'K' : q.unit);

/** A plain 0 is 0 in any unit: next to a quantity with units, it takes them. So does any number next to an Ar or Mr. */
const numberLike = (q: Quantity, other: Quantity): Quantity =>
  q.value === 0 && q.unit === '1' && !isDimensionless(other.dim) && !isTemp(other.dim)
    ? { ...other, value: 0 }
    : asRelativeMass(q, other.unit);

export function add(x: Quantity, y: Quantity): Result<Quantity> {
  const [a, b] = [numberLike(x, y), numberLike(y, x)];
  if (!eqDim(a.dim, b.dim)) return fail('dimension', tr('Cannot add {0} and {1}', unitLabel(a), unitLabel(b)));
  if (a.kind === 'abs-temp' && b.kind === 'abs-temp') {
    return fail('kind', tr('Adding two absolute temperatures is meaningless. Did you mean to subtract?'));
  }
  // An unknown (ΔH/ΔS, say) plus a change may be either.
  const kind = a.kind === 'abs-temp' || b.kind === 'abs-temp' ? 'abs-temp' : a.kind && b.kind;
  return make(a.value + b.value, a.dim, addUnit(a), kind);
}

export function sub(x: Quantity, y: Quantity): Result<Quantity> {
  const [a, b] = [numberLike(x, y), numberLike(y, x)];
  if (!eqDim(a.dim, b.dim)) return fail('dimension', tr('Cannot subtract {0} from {1}', unitLabel(b), unitLabel(a)));
  let kind: QKind | undefined;
  if (isTemp(a.dim)) {
    if (a.kind === 'delta-temp' && b.kind === 'abs-temp') {
      return fail('kind', tr('Subtracting an absolute temperature from a temperature change is meaningless'));
    }
    // Anything less an absolute temperature is a change, as is a change less anything. T less an unknown may be either.
    if (b.kind === 'abs-temp' || a.kind === 'delta-temp') kind = 'delta-temp';
    else kind = b.kind && a.kind;
  }
  return make(a.value - b.value, a.dim, addUnit(a), kind);
}

/** Kind for products: scaling a ΔT by a pure number keeps it a ΔT. */
function scaledKind(q: Quantity, other: Quantity): QKind | undefined {
  return isDimensionless(other.dim) ? q.kind : undefined;
}

/** A volume stays in the unit it came in: g ÷ cm³ is g cm⁻³, not g dm⁻³ (unless the number would be unwieldy). */
function volumeUnit(a: Quantity, b: Quantity, sign: 1 | -1, value: number): string | undefined {
  if (!eqDim(a.dim, D.volume) && !eqDim(b.dim, D.volume)) return undefined;
  const unit = combinedUnit(a.unit, b.unit, sign);
  return unit && isComfortable(value, unit) ? unit.id : undefined;
}

export function mul(a: Quantity, b: Quantity): Result<Quantity> {
  const dim = mulDim(a.dim, b.dim);
  const kind = isTemp(dim) ? (scaledKind(a, b) ?? scaledKind(b, a)) : undefined;
  return make(
    a.value * b.value,
    dim,
    isDimensionless(b.dim) ? a.unit : isDimensionless(a.dim) ? b.unit : volumeUnit(a, b, 1, a.value * b.value),
    kind,
  );
}

export function div(a: Quantity, b: Quantity): Result<Quantity> {
  if (b.value === 0) return fail('domain', tr('Division by zero'));
  const dim = divDim(a.dim, b.dim);
  const kind = isTemp(dim) && isDimensionless(b.dim) ? a.kind : undefined;
  return make(a.value / b.value, dim, isDimensionless(b.dim) ? a.unit : volumeUnit(a, b, -1, a.value / b.value), kind);
}

/** The standard that K is relative to, so that it has no units: 1 mol dm⁻³ or 1 bar. */
export type Standard = 'c°' | 'p°';

/** How many powers of the standard's unit a dimension is off by, or undefined if it differs in some other way. */
export function standardPowers(dim: Dim, like: Dim, to: Standard): number | undefined {
  const base = to === 'c°' ? D.concentration : D.pressure;
  const at = base.findIndex((x) => x !== 0);
  const n = (dim[at]! - like[at]!) / base[at]!;
  return eqDim(dim, mulDim(like, powDim(base, n))) ? n : undefined;
}

/** A value with `n` powers of the standard divided out. */
export const overStandard = (value: number, n: number, to: Standard) => value / (to === 'c°' ? C_STD : P_STD) ** n;

/**
 * `standard`: K is relative to c° or p°, so a root such as √(K[SO₂]²[O₂]) is a concentration (or pressure), not a
 * quantity with fractional units.
 */
export function pow(a: Quantity, p: number, standard?: Standard): Result<Quantity> {
  if (a.value < 0 && !Number.isInteger(p)) return fail('domain', tr('A negative number cannot be raised to a fractional power'));
  if (standard && !isIntegral(powDim(a.dim, p))) {
    const like = standard === 'c°' ? D.concentration : D.pressure;
    const n = standardPowers(powDim(a.dim, p), like, standard);
    if (n !== undefined) return make(overStandard(a.value ** p, n, standard), like, standard === 'c°' ? 'mol/dm3' : 'kPa');
  }
  return make(a.value ** p, powDim(a.dim, p), powUnit(a.unit, p), p === 1 ? a.kind : undefined);
}

const needsDimensionless = (name: string, a: Quantity) =>
  fail<Quantity>('dimension', tr('{0} needs a pure number, but this has units of {1}. Take a ratio first.', name, unitLabel(a)));

export function ln(a: Quantity): Result<Quantity> {
  if (!isDimensionless(a.dim)) return needsDimensionless('ln', a);
  if (a.value <= 0) return fail('domain', tr('ln is only defined for positive numbers'));
  return make(Math.log(a.value), D.none);
}

export function log10(a: Quantity): Result<Quantity> {
  if (!isDimensionless(a.dim)) return needsDimensionless('log₁₀', a);
  if (a.value <= 0) return fail('domain', tr('log₁₀ is only defined for positive numbers'));
  return make(Math.log10(a.value), D.none);
}

export function exp(a: Quantity): Result<Quantity> {
  if (!isDimensionless(a.dim)) return needsDimensionless('exp', a);
  return make(Math.exp(a.value), D.none);
}

export function pow10(a: Quantity): Result<Quantity> {
  if (!isDimensionless(a.dim)) return needsDimensionless('10ˣ', a);
  return make(10 ** a.value, D.none);
}

/** Σ νᵢ·qᵢ, e.g. Hess's law: ΔrH = Σ ν ΔfH(products) − Σ ν ΔfH(reactants) with signed ν. */
export function weightedSum(given: readonly { coef: number; q: Quantity }[]): Result<Quantity> {
  const relative = given.some((t) => t.q.unit === 'rel');
  const terms = relative ? given.map((t) => ({ ...t, q: asRelativeMass(t.q, 'rel') })) : given;
  const first = terms[0];
  if (!first) return fail('missing', tr('Add at least one term'));
  for (const t of terms) {
    if (!eqDim(t.q.dim, first.q.dim)) {
      return fail('dimension', tr('All terms must have the same units ({0} vs {1})', unitLabel(first.q), unitLabel(t.q)));
    }
    if (t.q.kind === 'abs-temp') return fail('kind', tr('Absolute temperatures cannot be summed'));
  }
  const value = terms.reduce((s, t) => s + t.coef * t.q.value, 0);
  const kind = terms.every((t) => t.q.kind === 'delta-temp') ? 'delta-temp' : undefined;
  return make(value, first.q.dim, addUnit(first.q), kind);
}

/** Multiply by a stoichiometric coefficient (or any pure number). */
export function scale(a: Quantity, coef: number): Result<Quantity> {
  if (a.kind === 'abs-temp' && coef !== 1) return fail('kind', tr('Scaling an absolute temperature is meaningless'));
  return make(a.value * coef, a.dim, addUnit(a), a.kind);
}

export const convert = convertQ;
