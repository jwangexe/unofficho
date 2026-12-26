/**
 * Parameterised question templates. A template draws chemically realistic parameters,
 * optionally derives consistent data through hidden setup steps, rounds every given to the
 * precision shown on its chip, and computes the expected answer by running the reference
 * graph on those rounded givens, so the answer always matches the numbers on screen.
 */
import { massDecimals, massLabel, massTableOf, massUnit, molarMass, spellMass } from './elements';
import { eqDim } from './dims';
import { evaluateGraph, isFormulaNode, type GraphNode, type Ref } from './graph';
import { convert, displayValue, formatQuantity, fromSI, qty, type QKind, type Quantity } from './quantity';
import { formatQuantityTex } from './quantity';
import { fail, ok, type Result } from './result';
import type { Standard } from './ops';
import type { PaperRef } from './paper';
import { getUnit } from './units';
import type { MistakeType } from './mistakes';
import type { GcseSkill } from '@/data/levels/courses';
import type { LevelId } from '@/data/levels/types';

export interface ParamSpec {
  unit: string;
  kind?: QKind;
  min?: number;
  max?: number;
  /** Draw uniformly in log space (for K, k, Ka…). */
  log?: boolean;
  /** Pick one of these values instead of a range. */
  choices?: number[];
  /** Significant figures (default 3) — or fixed decimals, which wins if set. */
  sig?: number;
  decimals?: number;
  /** Randomly show the value in one of these units (rounded in that unit). */
  displayUnits?: string[];
}

export interface GivenSpec {
  key: string;
  label: string;
  from: Ref;
  unit?: string;
  sig?: number;
  decimals?: number;
  displayUnits?: string[];
}

/** One version of a question about a named substance: a real salt, metal or fuel in place of "metal X". */
export interface Variant {
  /** What fills the wording's {word} placeholders: names, or formulas as `$\ce{…}$`. */
  words: Record<string, string>;
  /** Masses only this version needs (see CalcTemplate.masses). */
  masses?: Record<string, string>;
  /** Fixes a param's value, e.g. the charge on the ion. */
  set?: Record<string, number>;
}

export type Tolerance = number | { abs: number };

export interface Misconception {
  /** Graph run on the same givens (and constants), reproducing a typical wrong route. */
  reference: GraphNode[];
  answer: string;
  message: string;
  /** The kind of slip (see mistakes.ts). Every GCSE one has this and `skill`; the others are still to be labelled. */
  type?: MistakeType;
  /** The calculation type it shows a gap in: one of the question's own `skills`. */
  skill?: GcseSkill;
  /** The reference step it happens at. Worked out from the numbers; needed only where the wrong route skips earlier steps. */
  step?: string;
  /**
   * The slip ends so near the answer that right working, rounded, can go further: no tolerance tells them apart. It is
   * marked wrong only if the value submitted is exactly the slip's.
   */
  exact?: true;
}

export interface CalcTemplate {
  id: string;
  topic: string;
  title: string;
  difficulty: 1 | 2 | 3;
  params: Record<string, ParamSpec>;
  setup?: GraphNode[];
  given: GivenSpec[];
  /**
   * Relative masses the student looks up or adds up from the periodic table: key → formula, e.g. { M: 'CaCO3' }. The
   * question never states them. The graphs use them like any other value (g.M, and p.M in the setup).
   */
  masses?: Record<string, string>;
  /** Drawn at random, one for each instance. */
  variants?: readonly Variant[];
  /** Reject an instance (redraw) unless this holds; receives SI values keyed by given key and 'answer'. */
  constraint?: (v: Record<string, number>) => boolean;
  reference: GraphNode[];
  /** `decimals`: the decimal places the question asks for, if it says. */
  answer: { node: string; label: string; unit: string; decimals?: number };
  /** Relative tolerance (default 0.01) or an absolute one, e.g. { abs: 0.02 } for pH. */
  tolerance?: Tolerance;
  misconceptions?: Misconception[];
  /** Other routes the task gives full credit, such as a half-life where the average time was asked for. */
  accept?: { reference: GraphNode[]; answer: string }[];
  /** Question text variants; {key} is replaced by the formatted given. */
  wordings: string[];
  /** Number-free statement of the situation, for approach mode. Defaults to the title. */
  approachText?: string;
  explanation: string;
  reviewed: boolean;
  todoVerify?: string[];
  /** Levels this item belongs to (see src/data/levels). */
  levels: LevelId[];
  /** GCSE questions: the calculation types needed, which decide the courses that see it (see src/data/levels/courses.ts). */
  skills?: readonly GcseSkill[];
  /** Difficulty at particular levels, when it differs from `difficulty`. */
  difficultyByLevel?: Partial<Record<LevelId, 1 | 2 | 3>>;
  /** Private note of what inspired the item (never shown). */
  sourceNote?: string;
  /**
   * For a question whose Kc or Kp has units: what changes at the levels where K is relative to c° or p° and has none
   * (see standardK.ts, which also swaps the formulas and the answer's unit).
   */
  standardK?: {
    relativeTo: Standard;
    /** The param that gives K, if the question gives it. */
    K?: string;
    title?: string;
    wordings: string[];
    approachText?: string;
    explanation: string;
  };
  /** Set on the parts of a case study (see caseStudy.ts): the shared stem shown above this part. */
  caseStudy?: CaseStudyRef;
  /** Set on a task from a past IChO paper (see paper.ts); its stem is in `caseStudy`. */
  paper?: PaperRef;
}

export interface CaseStudyRef {
  id: string;
  title: string;
  /** The stem; {key} placeholders are filled from the givens like a wording. */
  intro: string;
  /** 1-based position of this part, and how many parts the case has. */
  part: number;
  parts: number;
}

export interface GivenChip {
  key: string;
  label: string;
  q: Quantity;
  sig: number;
}

/** A relative mass left for the student to work out. */
export interface MassChip extends GivenChip {
  formula: string;
  /** How it adds up, "40 + 12 + 3 × 16"; for one element, just its mass. */
  sum: string;
}

export interface CalcInstance {
  key: string;
  templateId: string;
  seed: number;
  text: string;
  givens: GivenChip[];
  /** From the periodic table, not told to the student. */
  masses: MassChip[];
  expected: Quantity;
  /** Value of every reference node, for path comparison. */
  referenceValues: Record<string, Quantity>;
  /** Values the template's misconceptions would produce. */
  misconceptionValues: { message: string; q: Quantity; exact?: true }[];
  /** Other answers marked right (`accept` on the template). */
  acceptedValues: Quantity[];
  /** Case-study parts: the stem with this instance's numbers. */
  intro?: string;
  /** The text and stem again, each given's number tagged with its key (data-given), for the Blocks view's arrows. */
  tagged: {
    text: string;
    intro?: string;
    /** Givens whose numbers the text leaves out (a case study's "the amount from (a)"), each as "name = value". */
    untold: string[];
  };
}

/** Small, fast, seedable PRNG (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;

export const roundSig = (x: number, sig: number) => (x === 0 ? 0 : Number(x.toPrecision(sig)));
export const roundDecimals = (x: number, d: number) => Number(x.toFixed(d));

/** Significant figures needed to show `x` with `d` decimals (at least 1). */
export const sigForDecimals = (x: number, d: number) => Math.max(1, (x === 0 ? 1 : Math.floor(Math.log10(Math.abs(x))) + 1) + d);

/** Round a quantity in a display unit, returning the rounded quantity and its s.f. */
function roundIn(q: Quantity, unit: string, sig?: number, decimals?: number): { q: Quantity; sig: number } {
  const disp = fromSI(q.value, unit, q.kind);
  let rounded: number;
  let s: number;
  if (decimals !== undefined) {
    rounded = roundDecimals(disp, decimals);
    s = sigForDecimals(rounded, decimals);
  } else {
    s = sig ?? 3;
    rounded = roundSig(disp, s);
  }
  return { q: qty(rounded, unit, q.kind), sig: s };
}

function drawParam(r: () => number, p: ParamSpec): { q: Quantity; sig: number } {
  let x: number;
  if (p.choices) x = pick(r, p.choices);
  else if (p.log) x = Math.exp(Math.log(p.min!) + r() * (Math.log(p.max!) - Math.log(p.min!)));
  else x = p.min! + r() * (p.max! - p.min!);
  const base = qty(x, p.unit, p.kind);
  const unit = p.displayUnits ? pick(r, p.displayUnits) : p.unit;
  return roundIn(base, unit, p.sig, p.decimals);
}

/**
 * A {key} placeholder. Braces right after a letter, "\", "^" or "_" belong to LaTeX
 * (\mathrm{K}, 10^{3}, \ce{H2O}) and are never placeholders.
 */
export const PLACEHOLDER = /(?<![\w\\^_])\{(\w+)\}/g;

/**
 * Fill a wording's placeholders with the givens. Wordings put their maths in $…$; a value
 * inside $…$ goes in as LaTeX, and one in the prose becomes its own $…$, so every number
 * and unit is set by KaTeX (see MathText). `tag` marks each value with its given's key.
 */
export function fillText(text: string, givens: GivenChip[], tag = false): string {
  return text
    .split('$')
    .map((part, i) =>
      part.replace(PLACEHOLDER, (m, key: string) => {
        const g = givens.find((x) => x.key === key);
        if (!g) return m;
        const value = formatQuantityTex(g.q, g.sig);
        const tex = tag ? `\\htmlData{given=${key}}{${value}}` : value;
        return i % 2 ? tex : `$${tex}$`;
      }),
    )
    .join('$');
}

export function relClose(a: number, b: number, rel: number) {
  return Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b));
}

export function withinTolerance(submitted: number, expected: number, tol: Tolerance = 0.01): boolean {
  if (typeof tol === 'number') return relClose(submitted, expected, tol);
  return Math.abs(submitted - expected) <= tol.abs;
}

/** The figures to show an answer to: what the question asks for, or enough to be marked right when typed in. */
function answerFigures(t: CalcTemplate, q: Quantity): number | undefined {
  const shown = displayValue(q);
  if (t.answer.decimals !== undefined) return sigForDecimals(shown, t.answer.decimals);
  const enough = [3, 4, 5, 6].find((n) => withinTolerance(qty(roundSig(shown, n), q.unit, q.kind).value, q.value, t.tolerance));
  return enough === 3 ? undefined : enough;
}

/** The values a question's graphs start from: its givens, and the masses from the periodic table. */
export const startingValues = (i: Pick<CalcInstance, 'givens' | 'masses'>): Record<Ref, Quantity> =>
  Object.fromEntries([...i.givens, ...i.masses].map((g) => [`g.${g.key}`, g.q]));

/** Has a mass to find from the periodic table. */
export const usesMasses = (t: CalcTemplate) => !!(t.masses ?? t.variants?.[0]?.masses);

/** The masses the worked route takes from the periodic table: "Mr(CaCO₃) = 40 + 12 + 3 × 16 = 100". */
export function massesUsed(t: CalcTemplate, i: CalcInstance): string[] {
  const refs = new Set(t.reference.flatMap((n) => (isFormulaNode(n) ? Object.values(n.inputs) : n.inputs)));
  return i.masses
    .filter((m) => refs.has(`g.${m.key}`))
    .map((m) => `${m.label} = ${m.sum.includes(' ') ? `${m.sum} = ` : ''}${formatQuantity(m.q, m.sig)}`);
}

const fillWords = (text: string, words: Record<string, string>) => text.replace(PLACEHOLDER, (m, key: string) => words[key] ?? m);

function massChips(t: CalcTemplate, variant?: Variant): MassChip[] {
  const table = massTableOf(t.levels);
  return Object.entries({ ...t.masses, ...variant?.masses }).map(([key, formula]) => {
    const value = molarMass(formula, table);
    return {
      key,
      label: massLabel(formula, table),
      formula,
      sum: spellMass(formula, table),
      q: qty(value, massUnit(table)),
      sig: sigForDecimals(value, massDecimals(formula, table)),
    };
  });
}

export function instantiate(t: CalcTemplate, seed: number): Result<CalcInstance> {
  let lastError = 'constraint never satisfied';
  for (let attempt = 0; attempt < 60; attempt++) {
    const r = rng(seed * 7919 + attempt);
    const variant = t.variants && pick(r, t.variants);
    const masses = massChips(t, variant);
    const env: Record<Ref, Quantity> = Object.fromEntries(masses.map((m) => [`p.${m.key}`, m.q]));
    const paramSig: Record<string, number> = {};
    for (const [k, spec] of Object.entries(t.params)) {
      const fixed = variant?.set?.[k];
      const d = drawParam(r, fixed === undefined ? spec : { ...spec, choices: [fixed] });
      env[`p.${k}`] = d.q;
      paramSig[k] = d.sig;
    }

    const setup = evaluateGraph(t.setup ?? [], env);
    if (!setup.ok) {
      lastError = setup.error.message;
      continue;
    }

    const givens: GivenChip[] = [];
    for (const g of t.given) {
      const src = setup.value[g.from];
      if (!src) return fail('missing', `Template ${t.id}: unresolved ${g.from}`);
      let chip: { q: Quantity; sig: number };
      if (g.from.startsWith('p.') && !g.unit && !g.displayUnits && g.sig === undefined && g.decimals === undefined) {
        chip = { q: src, sig: paramSig[g.from.slice(2)] ?? 3 };
      } else {
        const unit = g.displayUnits ? pick(r, g.displayUnits) : (g.unit ?? src.unit);
        chip = roundIn(src, unit, g.sig, g.decimals);
      }
      givens.push({ key: g.key, label: g.label, ...chip });
    }

    const genv = startingValues({ givens, masses });
    const ref = evaluateGraph(t.reference, genv);
    if (!ref.ok) {
      lastError = ref.error.message;
      continue;
    }
    const raw = ref.value[`n.${t.answer.node}`]!;
    const conv = convert(raw, t.answer.unit);
    if (!conv.ok) return fail('dimension', `Template ${t.id}: answer unit mismatch`);
    const figures = answerFigures(t, conv.value);
    const expected: Quantity = figures ? { ...conv.value, figures } : conv.value;
    if (!Number.isFinite(displayValue(expected))) continue;

    if (t.constraint) {
      const v = Object.fromEntries([...givens, ...masses].map((g) => [g.key, g.q.value]));
      if (!t.constraint({ ...v, answer: expected.value })) continue;
    }

    const referenceValues: Record<string, Quantity> = {};
    for (const n of t.reference) {
      // A step named as the answer is shown as the answer is: Mr = 44.0, not 44.0 g mol⁻¹.
      const isAnswer = n.id === t.answer.node && n.label === t.answer.label && expected.unit === 'rel';
      referenceValues[n.id] = isAnswer ? expected : ref.value[`n.${n.id}`]!;
    }

    const misconceptionValues: CalcInstance['misconceptionValues'] = [];
    for (const m of t.misconceptions ?? []) {
      const res = evaluateGraph(m.reference, genv);
      const q = res.ok ? res.value[`n.${m.answer}`] : undefined;
      // A misconception that happens to give an answer marked right for this instance is not useful.
      const same = q && eqDim(q.dim, expected.dim) && withinTolerance(q.value, expected.value, t.tolerance);
      if (q && (!same || m.exact)) misconceptionValues.push({ message: m.message, q, ...(m.exact && { exact: m.exact }) });
    }

    const acceptedValues = (t.accept ?? []).flatMap((a) => {
      const res = evaluateGraph(a.reference, genv);
      const q = res.ok ? res.value[`n.${a.answer}`] : undefined;
      return q ? [q] : [];
    });

    const words = variant?.words ?? {};
    const wording = fillWords(pick(r, t.wordings), words);
    const intro = t.caseStudy && fillWords(t.caseStudy.intro, words);
    return ok({
      key: `${t.id}#${seed}`,
      templateId: t.id,
      seed,
      text: fillText(wording, givens),
      givens,
      masses,
      expected,
      referenceValues,
      misconceptionValues,
      acceptedValues,
      ...(intro !== undefined && { intro: fillText(intro, givens) }),
      tagged: {
        text: fillText(wording, givens, true),
        ...(intro !== undefined && { intro: fillText(intro, givens, true) }),
        untold: givens
          .filter((g) => !`${wording} ${intro ?? ''}`.includes(`{${g.key}}`))
          .map((g) => `${g.label} = ${fillText(`{${g.key}}`, givens, true)}`),
      },
    });
  }
  return fail('no-solution', `Template ${t.id}: could not generate an instance (${lastError})`);
}

/** Exposed for the UI: the unit symbol of the asked quantity. */
export const answerUnitSymbol = (t: CalcTemplate) => getUnit(t.answer.unit).symbol;
