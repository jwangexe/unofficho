import { D, type Dim, eqDim } from './dims';
import { fail, ok, type Result } from './result';
import { getUnit } from './units';
import { formatNumber, formatNumberTex } from './format';
import { tr } from '@/i18n';

/** Temperatures need a kind: absolute (T) and differences (ΔT) convert differently from °C. */
export type QKind = 'abs-temp' | 'delta-temp';

export interface Quantity {
  /** Value in SI base units. */
  value: number;
  dim: Dim;
  /** Display unit id (see units.ts). */
  unit: string;
  kind?: QKind;
  /** On a question's answer: the significant figures to show it to, where 3 are too few. */
  figures?: number;
}

const isTemp = (d: Dim) => eqDim(d, D.temperature);

export function toSI(display: number, unitId: string, kind?: QKind): number {
  const unit = getUnit(unitId);
  const offset = kind === 'delta-temp' ? 0 : (unit.offset ?? 0);
  return display * unit.factor + offset;
}

export function fromSI(si: number, unitId: string, kind?: QKind): number {
  const unit = getUnit(unitId);
  const offset = kind === 'delta-temp' ? 0 : (unit.offset ?? 0);
  return (si - offset) / unit.factor;
}

/** Build a quantity from a display value. Temperatures default to absolute. */
export function qty(display: number, unitId: string, kind?: QKind): Quantity {
  const unit = getUnit(unitId);
  const k = kind ?? (isTemp(unit.dim) ? 'abs-temp' : undefined);
  return { value: toSI(display, unitId, k), dim: unit.dim, unit: unitId, ...(k && { kind: k }) };
}

/** A quantity's value in its own display unit. */
export const displayValue = (q: Quantity): number => fromSI(q.value, q.unit, q.kind);

/** Change display unit. The SI value is unchanged; only the presentation moves. */
export function convert(q: Quantity, unitId: string): Result<Quantity> {
  const unit = getUnit(unitId);
  if (!eqDim(unit.dim, q.dim)) {
    return fail(
      'dimension',
      tr('Cannot express {0} in {1}', getUnit(q.unit).symbol || tr('a dimensionless number'), unit.symbol || tr('dimensionless form')),
    );
  }
  return ok({ ...q, unit: unitId });
}

/**
 * A plain number beside a relative mass (Ar or Mr, unit 'rel') is one too: neither shows units, so a student cannot tell
 * them apart. Anything else is returned as it is.
 */
export const asRelativeMass = (q: Quantity, besideUnit: string): Quantity =>
  besideUnit === 'rel' && q.unit === '1' ? qty(q.value, 'rel') : q;

export function formatQuantity(q: Quantity, sig = 3): string {
  const sym = getUnit(q.unit).symbol;
  const num = formatNumber(displayValue(q), sig);
  return sym ? `${num} ${sym}` : num;
}

/**
 * An answer to 3 significant figures, or as many as the question needs (`figures`). A relative mass worked out exactly to
 * 1 decimal place keeps it (187.5, not 188).
 */
export function formatAnswer(q: Quantity): string {
  const shown = displayValue(q);
  const tenths = shown * 10;
  const exact = q.unit === 'rel' && Math.abs(tenths - Math.round(tenths)) < 1e-6 && Math.round(tenths) % 10 !== 0;
  return formatQuantity(q, q.figures ?? (exact && shown >= 100 ? 4 : 3));
}

/** The same as formatQuantity, as LaTeX for KaTeX: "-92.4\,\mathrm{kJ\,mol^{-1}}". */
export function formatQuantityTex(q: Quantity, sig = 3): string {
  const { latex } = getUnit(q.unit);
  const num = formatNumberTex(displayValue(q), sig);
  return latex ? `${num}\\,${latex}` : num;
}
