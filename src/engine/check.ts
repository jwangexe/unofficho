/**
 * Answer checking, route comparison and error diagnosis for calculation questions.
 */
import { D, eqDim, isDimensionless } from './dims';
import { evaluateGraph } from './graph';
import { asRelativeMass, displayValue, formatAnswer, fromSI, type Quantity } from './quantity';
import { overStandard, standardPowers } from './ops';
import { standardOf } from './standardK';
import { getUnit } from './units';
import { relClose, roundSig, startingValues, withinTolerance, type CalcInstance, type CalcTemplate } from './template';
import { locateGiven, locateSlip, type Mistake, type MistakeType } from './mistakes';
import { tr } from '@/i18n';

export { withinTolerance };

export interface CheckResult {
  correct: boolean;
  dimOk: boolean;
  expected: Quantity;
  submitted: Quantity;
  diagnoses: string[];
  /** The same messages, with the kind of slip and the step where they are known. */
  mistakes: Mistake[];
  /** Reference steps whose value you also computed (any order, any route). */
  matched: string[];
  missed: string[];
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
  type: MistakeType;
  apply: (q: Quantity) => Quantity;
  message: (label: string) => string;
  applies: (q: Quantity) => boolean;
  /** A factor of 1000. */
  prefix?: true;
}

const isTemp = (q: Quantity) => eqDim(q.dim, D.temperature);
const isTimeLike = (q: Quantity) => eqDim(q.dim, D.time) || eqDim(q.dim, D.frequency);

const PERTURBATIONS: Perturbation[] = [
  {
    type: 'units',
    applies: (q) => isTemp(q) && q.kind !== 'delta-temp',
    apply: (q) => ({ ...q, value: q.value - 273.15 }),
    message: (l) => tr('{0} looks like it was used in °C. Temperatures in these formulas must be in kelvin', l),
  },
  {
    type: 'units',
    applies: (q) => !isTemp(q) && !isDimensionless(q.dim),
    prefix: true,
    apply: (q) => ({ ...q, value: q.value * 1000 }),
    message: (l) => tr('{0} is out by a factor of 1000: check the unit prefix (kJ vs J, kPa vs Pa, dm³ vs cm³)', l),
  },
  {
    type: 'units',
    applies: (q) => !isTemp(q) && !isDimensionless(q.dim),
    prefix: true,
    apply: (q) => ({ ...q, value: q.value / 1000 }),
    message: (l) => tr('{0} is out by a factor of 1000: check the unit prefix (kJ vs J, kPa vs Pa, dm³ vs cm³)', l),
  },
  {
    type: 'units',
    applies: isTimeLike,
    apply: (q) => ({ ...q, value: eqDim(q.dim, D.time) ? q.value / 60 : q.value * 60 }),
    message: (l) => tr('{0} seems to have been used in minutes instead of seconds (or vice versa)', l),
  },
  {
    type: 'sign',
    applies: (q) => !isTemp(q) && q.value !== 0,
    apply: (q) => ({ ...q, value: -q.value }),
    message: (l) => tr('{0} seems to have been used with the wrong sign', l),
  },
];

const RATIOS: { r: number; type: MistakeType; message: string }[] = [
  { r: -1, type: 'sign', message: tr('Right size, wrong sign. Check the sign convention.') },
  { r: 1000, type: 'units', message: tr('Out by a factor of 1000: J vs kJ (or another unit prefix)?') },
  { r: 1 / 1000, type: 'units', message: tr('Out by a factor of 1000: J vs kJ (or another unit prefix)?') },
  { r: 10, type: 'arithmetic', message: tr('Out by a factor of 10: check the decimal point.') },
  { r: 1 / 10, type: 'arithmetic', message: tr('Out by a factor of 10: check the decimal point.') },
  { r: Math.LN10, type: 'formula', message: tr('Out by ln 10 ≈ 2.303: ln and log₁₀ mixed up?') },
  { r: 1 / Math.LN10, type: 'formula', message: tr('Out by ln 10 ≈ 2.303: ln and log₁₀ mixed up?') },
  ...[2, 3, 4, 6].flatMap((k) => [
    {
      r: k,
      type: 'ratio' as const,
      message: tr('Out by a factor of {0}: check stoichiometric coefficients or the number of electrons.', k),
    },
    {
      r: 1 / k,
      type: 'ratio' as const,
      message: tr('Out by a factor of {0}: check stoichiometric coefficients or the number of electrons.', k),
    },
  ]),
];

/** Is this the right answer, rounded further than the question allows? */
function isRounded(submitted: Quantity, expected: Quantity, figures: readonly number[]): boolean {
  const shown = displayValue(submitted);
  const right = fromSI(expected.value, submitted.unit, submitted.kind);
  return figures.some((n) => relClose(shown, roundSig(right, n), 1e-9));
}

/** Explain a wrong answer, most specific first. `solved`: the right answer is in the student's working. */
export function diagnose(t: CalcTemplate, inst: CalcInstance, submitted: Quantity, solved = false): Mistake[] {
  // Not a gap in what they know, so it has no type.
  const unsubmitted = { message: tr('You worked out the right answer, {0}, but did not submit it.', formatAnswer(inst.expected)) };
  const dimOk = eqDim(submitted.dim, inst.expected.dim);
  const tol = t.tolerance ?? 0.01;
  const rounded = dimOk && isRounded(submitted, inst.expected, [3, 4, 5, 6]);
  const roughly = dimOk && isRounded(submitted, inst.expected, [2]);
  /**
   * Does a wrong route that gives `v` explain the answer? Not if the answer is as likely to be the right one, rounded:
   * a wrong route may end closer to it than 1%.
   */
  const near = (v: number) => {
    if (rounded) return false;
    if (relClose(v, submitted.value, 1e-9)) return true;
    if (roughly || !withinTolerance(v, submitted.value, typeof tol === 'number' ? Math.max(tol, 0.01) : tol)) return false;
    return !dimOk || 3 * Math.abs(v - submitted.value) < Math.abs(inst.expected.value - submitted.value);
  };
  const genv = startingValues(inst);

  // Keyed by message: two routes to the same message are one mistake.
  const out = new Map<string, Mistake>();
  /** With two explanations, neither proves the rest of the working right. */
  const found = () => (out.size === 1 ? [...out.values()] : [...out.values()].map(({ restRight: _, ...m }) => m));

  for (const v of inst.misconceptionValues) {
    // A wrong route may end in the wrong units too.
    const q = eqDim(v.q.dim, submitted.dim) ? v.q : withStandard(t, v.q, inst.expected);
    if (!eqDim(q.dim, submitted.dim) || !(v.exact ? relClose(q.value, submitted.value, 1e-6) : near(q.value))) continue;
    const m = t.misconceptions?.find((x) => x.message === v.message);
    const labels = m?.type && { type: m.type, ...(m.skill && { skill: m.skill }), ...locateSlip(m, t.reference, t.answer.node, genv) };
    out.set(v.message, { message: v.message, ...labels });
  }
  if (out.size) return found();
  if (!dimOk) {
    if (solved) return [unsubmitted];
    const message = tr('Your answer has units of {0}, but the question asks for {1}.', unitName(submitted), unitName(inst.expected));
    return [{ message, type: 'units' }];
  }
  // From here on the checks only guess from the size of the answer.
  if (solved) return [unsubmitted];

  /** What the size of the answer suggests, nearest first: a slip with one of the givens. */
  const guesses: { p: Perturbation; label: string; ref: string; off: number }[] = [];
  for (const g of inst.givens) {
    for (const p of PERTURBATIONS) {
      if (!p.applies(g.q)) continue;
      const ref = `g.${g.key}`;
      const answerWith = (q: Quantity) => {
        const res = evaluateGraph(t.reference, { ...genv, [ref]: q });
        return res.ok ? res.value[`n.${t.answer.node}`]?.value : undefined;
      };
      const v = answerWith(p.apply(g.q));
      if (v !== undefined && !withinTolerance(v, inst.expected.value, tol) && near(v)) {
        // Going 1000 times further changes nothing: the value drops out of the sum, so it was more likely left out.
        const further = p.prefix && answerWith(p.apply(p.apply(g.q)));
        if (typeof further === 'number' && near(further)) continue;
        guesses.push({ p, label: g.label, ref, off: Math.abs(v - submitted.value) });
      }
    }
  }
  if (guesses.length) {
    const { p } = guesses.reduce((a, b) => (b.off < a.off ? b : a));
    // ΔH 1000 times too big and ΔS 1000 times too small give the same answer: one message, that it is one or the other.
    const alike = guesses.filter((g) => g.p.message(g.label) === p.message(g.label));
    const labels = [...new Set(alike.map((g) => g.label))];
    const last = labels.pop()!;
    const label = labels.length ? tr('{0} or {1}', labels.join(', '), last) : last;
    return [{ message: p.message(label), type: p.type, ...(alike.length === 1 && locateGiven(alike[0]!.ref, t.reference)) }];
  }

  if (typeof tol === 'number' && inst.expected.value !== 0) {
    const ratio = submitted.value / inst.expected.value;
    const hit = RATIOS.find((x) => relClose(ratio, x.r, 0.02));
    if (hit) return [{ message: hit.message, type: hit.type }];
  }
  return [{ message: tr('No common slip detected. Compare your steps with the reference route.') }];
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

export function checkAnswer(t: CalcTemplate, inst: CalcInstance, given: Quantity, computed: readonly Quantity[]): CheckResult {
  const submitted = asRelative(asPercent(t, inst, withStandard(t, given, inst.expected)), inst.expected);
  const dimOk = eqDim(submitted.dim, inst.expected.dim);
  const accepted = (q: Quantity) => inst.acceptedValues.some((a) => eqDim(a.dim, q.dim) && withinTolerance(q.value, a.value, t.tolerance));
  const isExpected = (q: Quantity) =>
    eqDim(q.dim, inst.expected.dim) &&
    withinTolerance(q.value, inst.expected.value, t.tolerance) &&
    !inst.misconceptionValues.some((m) => m.exact && eqDim(m.q.dim, q.dim) && relClose(m.q.value, q.value, 1e-6));
  const isRight = (q: Quantity) => isExpected(q) || accepted(q);
  const correct = isRight(submitted);
  const route = compareRoute(inst, submitted === given ? computed : [...computed, submitted]);
  if (correct && route.missed.includes(t.answer.node) && accepted(submitted)) {
    route.missed = route.missed.filter((id) => id !== t.answer.node);
    route.matched.push(t.answer.node);
  }
  // The answer step is marked as tightly as the answer: a wrong one may be closer than the route's own 0.1%.
  if (!correct && !computed.some((q) => isRight(asRelativeMass(q, inst.expected.unit)))) {
    route.matched = route.matched.filter((id) => id !== t.answer.node);
    if (!route.missed.includes(t.answer.node)) route.missed.push(t.answer.node);
  }
  // A step that the student did reach is not where it went wrong, whatever the answer looks like.
  const mistakes = (correct ? [] : diagnose(t, inst, submitted, route.matched.includes(t.answer.node))).map(
    ({ step, restRight, ...m }): Mistake => (step && !route.matched.includes(step) ? { ...m, step, ...(restRight && { restRight }) } : m),
  );
  return {
    correct,
    dimOk,
    expected: inst.expected,
    submitted,
    diagnoses: mistakes.map((m) => m.message),
    mistakes,
    ...route,
  };
}
