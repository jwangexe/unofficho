/**
 * Answer checking, route comparison and error diagnosis for calculation questions.
 */
import { D, eqDim, isDimensionless } from './dims';
import { evaluateGraph } from './graph';
import { asRelativeMass, type Quantity } from './quantity';
import { overStandard, standardPowers } from './ops';
import { standardOf } from './standardK';
import { getUnit } from './units';
import { relClose, startingValues, type CalcInstance, type CalcTemplate, type Tolerance } from './template';
import { tr } from '@/i18n';

export interface CheckResult {
  correct: boolean;
  dimOk: boolean;
  expected: Quantity;
  submitted: Quantity;
  diagnoses: string[];
  /** Reference steps whose value you also computed (any order, any route). */
  matched: string[];
  missed: string[];
}

export function withinTolerance(submitted: number, expected: number, tol: Tolerance = 0.01): boolean {
  if (typeof tol === 'number') return relClose(submitted, expected, tol);
  return Math.abs(submitted - expected) <= tol.abs;
}

const unitName = (q: Quantity) => getUnit(q.unit).symbol || tr('no units');

/**
 * Compare the user's computed chips with the reference graph by value, not by order:
 * a reference step counts as reached if any computed chip has the same dimension and value.
 */
export function compareRoute(inst: CalcInstance, computed: readonly Quantity[]) {
  const matched: string[] = [];
  const missed: string[] = [];
  for (const [id, ref] of Object.entries(inst.referenceValues)) {
    const hit = computed.some((c) => {
      const q = asRelativeMass(c, ref.unit);
      return eqDim(q.dim, ref.dim) && relClose(q.value, ref.value, 1e-3);
    });
    (hit ? matched : missed).push(id);
  }
  return { matched, missed };
}

interface Perturbation {
  apply: (q: Quantity) => Quantity;
  message: (label: string) => string;
  applies: (q: Quantity) => boolean;
}

const isTemp = (q: Quantity) => eqDim(q.dim, D.temperature);
const isTimeLike = (q: Quantity) => eqDim(q.dim, D.time) || eqDim(q.dim, D.frequency);

const PERTURBATIONS: Perturbation[] = [
  {
    applies: (q) => isTemp(q) && q.kind !== 'delta-temp',
    apply: (q) => ({ ...q, value: q.value - 273.15 }),
    message: (l) => tr('{0} looks like it was used in °C. Temperatures in these formulas must be in kelvin', l),
  },
  {
    applies: (q) => !isTemp(q) && !isDimensionless(q.dim),
    apply: (q) => ({ ...q, value: q.value * 1000 }),
    message: (l) => tr('{0} is out by a factor of 1000: check the unit prefix (kJ vs J, kPa vs Pa, dm³ vs cm³)', l),
  },
  {
    applies: (q) => !isTemp(q) && !isDimensionless(q.dim),
    apply: (q) => ({ ...q, value: q.value / 1000 }),
    message: (l) => tr('{0} is out by a factor of 1000: check the unit prefix (kJ vs J, kPa vs Pa, dm³ vs cm³)', l),
  },
  {
    applies: isTimeLike,
    apply: (q) => ({ ...q, value: eqDim(q.dim, D.time) ? q.value / 60 : q.value * 60 }),
    message: (l) => tr('{0} seems to have been used in minutes instead of seconds (or vice versa)', l),
  },
  {
    applies: (q) => !isTemp(q) && q.value !== 0,
    apply: (q) => ({ ...q, value: -q.value }),
    message: (l) => tr('{0} seems to have been used with the wrong sign', l),
  },
];

const RATIOS: { r: number; message: string }[] = [
  { r: -1, message: tr('Right size, wrong sign. Check the sign convention.') },
  { r: 1000, message: tr('Out by a factor of 1000: J vs kJ (or another unit prefix)?') },
  { r: 1 / 1000, message: tr('Out by a factor of 1000: J vs kJ (or another unit prefix)?') },
  { r: Math.LN10, message: tr('Out by ln 10 ≈ 2.303: ln and log₁₀ mixed up?') },
  { r: 1 / Math.LN10, message: tr('Out by ln 10 ≈ 2.303: ln and log₁₀ mixed up?') },
  ...[2, 3, 4, 6].flatMap((k) => [
    { r: k, message: tr('Out by a factor of {0}: check stoichiometric coefficients or the number of electrons.', k) },
    { r: 1 / k, message: tr('Out by a factor of {0}: check stoichiometric coefficients or the number of electrons.', k) },
  ]),
];

/** Explain a wrong answer, most specific first. */
export function diagnose(t: CalcTemplate, inst: CalcInstance, submitted: Quantity): string[] {
  if (!eqDim(submitted.dim, inst.expected.dim)) {
    return [tr('Your answer has units of {0}, but the question asks for {1}.', unitName(submitted), unitName(inst.expected))];
  }
  const tol = t.tolerance ?? 0.01;
  const near = (v: number) => withinTolerance(v, submitted.value, typeof tol === 'number' ? Math.max(tol, 0.01) : tol);

  const out = new Set<string>();
  for (const m of inst.misconceptionValues) if (near(m.q.value)) out.add(m.message);
  if (out.size) return [...out];

  const genv = startingValues(inst);
  for (const g of inst.givens) {
    for (const p of PERTURBATIONS) {
      if (!p.applies(g.q)) continue;
      const res = evaluateGraph(t.reference, { ...genv, [`g.${g.key}`]: p.apply(g.q) });
      const v = res.ok ? res.value[`n.${t.answer.node}`]?.value : undefined;
      if (v !== undefined && !withinTolerance(v, inst.expected.value, tol) && near(v)) out.add(p.message(g.label));
    }
  }
  if (out.size) return [...out];

  if (typeof tol === 'number' && inst.expected.value !== 0) {
    const ratio = submitted.value / inst.expected.value;
    const hit = RATIOS.find((x) => relClose(ratio, x.r, 0.02));
    if (hit) return [hit.message];
  }
  return [tr('No common slip detected. Compare your steps with the reference route.')];
}

/**
 * Where K is relative to c° or p°, working that leaves the c° or p° out ends in the wrong units by some power of it, as it
 * would on paper, where concentrations are just numbers in mol dm⁻³. Put that power back.
 */
function withStandard(t: CalcTemplate, q: Quantity, like: Quantity): Quantity {
  const to = standardOf(t);
  const n = to && standardPowers(q.dim, like.dim, to);
  return n ? { ...like, value: overStandard(q.value, n, to) } : q;
}

const PERCENT = new Set(['%', 'g/100g']);

/**
 * At GCSE a percentage is worked out with an explicit × 100, and one that is used is divided by 100. Here 45 % is already
 * 0.45, so either step leaves the answer 100 times out: read it whichever way comes closest.
 */
function asPercent(t: CalcTemplate, inst: CalcInstance, q: Quantity): Quantity {
  const like = inst.expected;
  if (!t.skills || !eqDim(q.dim, like.dim) || q.value * like.value <= 0) return q;
  const readings = [q.value];
  if (PERCENT.has(like.unit) && q.unit === '1') readings.push(q.value / 100);
  if (inst.givens.some((g) => PERCENT.has(g.q.unit))) readings.push(q.value * 100);
  const off = (v: number) => Math.abs(Math.log(v / like.value));
  const best = readings.reduce((a, b) => (off(b) < off(a) ? b : a));
  return best === q.value ? q : { ...like, value: best };
}

/** An Ar or Mr has no units, so a plain number will do, and so will a molar mass: the number is the same. */
function asRelative(q: Quantity, like: Quantity): Quantity {
  if (like.unit !== 'rel') return q;
  return eqDim(q.dim, like.dim) ? { ...q, unit: 'rel' } : asRelativeMass(q, 'rel');
}

/** A submitted value as it is marked: with a missing c° or p°, a percentage or a relative mass read as the question means it. */
export const readAnswer = (t: CalcTemplate, inst: CalcInstance, given: Quantity): Quantity =>
  asRelative(asPercent(t, inst, withStandard(t, given, inst.expected)), inst.expected);

export function checkAnswer(t: CalcTemplate, inst: CalcInstance, given: Quantity, computed: readonly Quantity[]): CheckResult {
  const submitted = readAnswer(t, inst, given);
  const dimOk = eqDim(submitted.dim, inst.expected.dim);
  const correct = dimOk && withinTolerance(submitted.value, inst.expected.value, t.tolerance);
  return {
    correct,
    dimOk,
    expected: inst.expected,
    submitted,
    diagnoses: correct ? [] : diagnose(t, inst, submitted),
    ...compareRoute(inst, submitted === given ? computed : [...computed, submitted]),
  };
}
