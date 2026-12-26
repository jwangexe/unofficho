/**
 * Teacher worksheets (/worksheets): which GCSE questions go on a sheet, and how the choices travel in a link. Everything
 * here follows from the options alone, so the same link always gives the same sheet, and the pre-rendered page matches
 * what the app shows.
 */
import {
  ANY_COURSE,
  BOARD_IDS,
  changeBoard,
  GCSE_SKILLS,
  onCourse,
  type BoardId,
  type Course,
  type GcseSkill,
} from '@/data/levels/courses';
import { LEVELS } from '@/data/levels';
import { formulaById } from '@/engine/formulas';
import { gcseTemplates } from '@/data/templates/gcse';
import { CONSTANTS, NA } from '@/engine/constants';
import { massLabel, massTableOf } from '@/engine/elements';
import { formatNumber } from '@/engine/format';
import { isFormulaNode, nodeLabel, type GraphNode, type Ref } from '@/engine/graph';
import { displayValue, formatAnswer, formatQuantity } from '@/engine/quantity';
import { instantiate, rng, type CalcInstance, type CalcTemplate } from '@/engine/template';

export const COUNTS = [4, 6, 8, 10, 12] as const;

export interface SheetOptions {
  course: Course;
  /** The topics ticked, in table order. Ones off the course are kept (for a change back) but give no questions. */
  skills: readonly GcseSkill[];
  count: number;
  seed: number;
}

export const DEFAULT_OPTIONS: SheetOptions = {
  course: ANY_COURSE,
  skills: ['formula-mass', 'moles-mass', 'reacting-masses'],
  count: 8,
  seed: 1,
};

/** The Avogadro constant as GCSE papers give it. */
export const GCSE_NA: number = LEVELS.gcse.notation.constants.NA!;

const byId = new Map(gcseTemplates.map((t) => [t.id, t]));
export const templateOf = (i: Pick<CalcInstance, 'templateId'>): CalcTemplate => byId.get(i.templateId)!;

/** Questions a student on this course can do: every calculation type they need is on it. */
const onThisCourse = (course: Course) => gcseTemplates.filter((t) => t.skills?.every((s) => onCourse(course, s)));

/** The topics worth offering: on the course, with at least one question. */
export function skillsWithQuestions(course: Course): GcseSkill[] {
  const pool = onThisCourse(course);
  return GCSE_SKILLS.filter((s) => pool.some((t) => t.skills!.includes(s)));
}

export const needsAvogadro = (t: CalcTemplate) =>
  t.reference.some((n) => (isFormulaNode(n) ? n.formula === 'particles' : n.inputs.includes('c.NA')));

/** The answer is worked with the full Avogadro constant; it must round the same for a student using 6.02 × 10²³. */
function sameWithPaperConstant(inst: CalcInstance): boolean {
  const x = displayValue(inst.expected);
  const k = GCSE_NA / NA;
  return [x * k, x / k].every((y) => formatNumber(y, 3) === formatNumber(x, 3));
}

/** What makes two questions the same, however they are worded. */
const signature = (i: CalcInstance) =>
  [i.templateId, ...i.givens.map((g) => formatQuantity(g.q, g.sig)), ...i.masses.map((m) => m.formula)].join('|');

/** The first usable question from this seed on that the sheet does not have yet (as workedExample does, trying later seeds). */
function draw(t: CalcTemplate, seed: number, seen: ReadonlySet<string>): CalcInstance | undefined {
  for (let s = seed; s < seed + 60; s++) {
    const r = instantiate(t, s);
    if (!r.ok || seen.has(signature(r.value)) || seen.has(r.value.text)) continue;
    if (needsAvogadro(t) && !sameWithPaperConstant(r.value)) continue;
    return r.value;
  }
  return undefined;
}

/**
 * The sheet's questions. Question types used least come first, so none repeats until all have been used; among those, the
 * chosen topic with the fewest questions so far goes next. It is shorter than asked only if no new question can be made.
 */
export function buildSheet({ course, skills, count, seed }: SheetOptions): CalcInstance[] {
  const r = rng(seed);
  const below = (n: number) => Math.floor(r() * n);
  let pool = onThisCourse(course).filter((t) => t.skills!.some((s) => skills.includes(s)));
  const used = new Map<string, number>();
  const covered = new Map<GcseSkill, number>(skills.map((s) => [s, 0]));
  const seen = new Set<string>();
  const sheet: CalcInstance[] = [];

  while (sheet.length < count && pool.length > 0) {
    const least = Math.min(...pool.map((t) => used.get(t.id) ?? 0));
    const fresh = pool.filter((t) => (used.get(t.id) ?? 0) === least);
    const open = [...covered.keys()].filter((s) => fresh.some((t) => t.skills!.includes(s)));
    const fewest = Math.min(...open.map((s) => covered.get(s)!));
    const topics = open.filter((s) => covered.get(s) === fewest);
    const topic = topics[below(topics.length)]!;
    // Prefer a question that is mainly about the topic over one that only needs it on the way.
    const about = fresh.filter((t) => t.skills!.includes(topic));
    const main = about.filter((t) => t.skills![0] === topic);
    const choices = main.length > 0 ? main : about;
    const t = choices[below(choices.length)]!;

    const inst = draw(t, 1 + below(1_000_000), seen);
    if (!inst) {
      pool = pool.filter((o) => o !== t);
      continue;
    }
    sheet.push(inst);
    seen.add(signature(inst)).add(inst.text);
    used.set(t.id, least + 1);
    for (const s of t.skills!) if (covered.has(s)) covered.set(s, covered.get(s)! + 1);
  }
  return sheet;
}

/** The whole sheet as a query string, without the "?". */
export function serialiseOptions({ course, skills, count, seed }: SheetOptions): string {
  const q = new URLSearchParams();
  if (course.board) {
    q.set('board', course.board);
    q.set('tier', course.higher ? 'higher' : 'foundation');
    q.set('course', course.separate ? 'chemistry' : 'combined');
  }
  q.set('topics', skills.join(','));
  q.set('n', String(count));
  q.set('seed', String(seed));
  // Commas are safe in a query, and read better in a link a teacher sends on.
  return q.toString().replace(/%2C/g, ',');
}

/** Options from a link. Anything missing or broken takes its default. */
export function parseOptions(q: URLSearchParams): SheetOptions {
  const board = BOARD_IDS.find((b): b is BoardId => b === q.get('board')) ?? null;
  const course = changeBoard({ board, higher: q.get('tier') !== 'foundation', separate: q.get('course') !== 'combined' }, board);

  const topics = q.get('topics');
  const named = topics?.split(',') ?? [];
  const known = GCSE_SKILLS.filter((s) => named.includes(s));
  // "topics=" means none ticked; a list with nothing we know is a broken link.
  const skills = topics === '' || known.length > 0 ? known : DEFAULT_OPTIONS.skills;

  const count = COUNTS.find((n) => String(n) === q.get('n')) ?? DEFAULT_OPTIONS.count;
  const seed = /^[1-9]\d{0,8}$/.test(q.get('seed') ?? '') ? Number(q.get('seed')) : DEFAULT_OPTIONS.seed;
  return { course, skills, count, seed };
}

/**
 * Questions whose answer is a number of atoms, molecules or waters. The data are rounded as a balance would read them, so
 * the working comes out near it (8.01); the key gives the number itself.
 */
const WHOLE_ANSWERS = new Set([
  'calc-gc-empirical-chloride',
  'calc-gc-empirical-hydrocarbon',
  'calc-gc-molecular-formula',
  'calc-gc-balance-combustion',
  'calc-gc-water-of-crystallisation',
]);

/** The answer as the key prints it. */
export const answerText = (i: CalcInstance) =>
  WHOLE_ANSWERS.has(i.templateId) ? String(Math.round(i.expected.value)) : formatAnswer(i.expected);

/**
 * A short code for what a sheet says: its questions and answers, in order. A link carries it, so that a sheet which has
 * since come out differently (questions added or edited) can be told apart from the one the teacher printed.
 */
export function sheetVersion(sheet: readonly CalcInstance[]): string {
  const said = JSON.stringify(sheet.map((i) => [i.text, i.tagged.untold, i.masses.map((m) => m.sum), answerText(i)]));
  // FNV-1a, 32 bits.
  let hash = 0x811c9dc5;
  for (let i = 0; i < said.length; i++) hash = Math.imul(hash ^ said.charCodeAt(i), 0x01000193) >>> 0;
  return hash.toString(36);
}

const VERB: Partial<Record<string, string>> = { add: 'Add', sub: 'Subtract', mul: 'Multiply', div: 'Divide' };

/**
 * A step's caption for the answer key, which is in English like the questions: describeNode (engine/approach.ts) captions
 * in the interface's language. Covers the steps GCSE questions use; tests/worksheet-language.test.ts holds the two together.
 */
export function englishCaption(t: CalcTemplate, n: GraphNode): string {
  if (isFormulaNode(n)) return `${formulaById.get(n.formula)!.name}: solve for ${nodeLabel(n)}`;
  const label = (ref: Ref) => {
    if (ref.startsWith('g.')) {
      const key = ref.slice(2);
      const formula = t.masses?.[key];
      // A mass only some versions of the question have is named as describeNode names it.
      return t.given.find((g) => g.key === key)?.label ?? (formula ? massLabel(formula, massTableOf(t.levels)) : 'the relative mass');
    }
    if (ref.startsWith('c.')) {
      const c = CONSTANTS.find((x) => `c.${x.id}` === ref)!;
      return /_[AB]$/.test(c.label) ? `the ${c.name}` : c.label;
    }
    if (ref.startsWith('#')) return ref.slice(1);
    const step = [...t.reference, ...(t.misconceptions ?? []).flatMap((m) => m.reference)].find((x) => x.id === ref.slice(2));
    return step ? nodeLabel(step) : ref.slice(2);
  };
  // Bracket compound labels, so "(a + b) ÷ c" reads correctly.
  const labels = n.inputs.map((r) => (n.op !== 'add' && /[+−×÷·]/.test(label(r)) ? `(${label(r)})` : label(r)));
  let detail = labels[0]!;
  let verb = VERB[n.op];
  if (n.op === 'scale') {
    verb = 'Multiply by a coefficient:';
    detail = `${n.coef} × ${labels[0]}`;
  } else if (n.op === 'sum') {
    verb = 'Weighted sum of';
    detail = n.coefs
      .map((c, i) => `${c < 0 ? (i ? ' − ' : '−') : i ? ' + ' : ''}${Math.abs(c) === 1 ? '' : `${Math.abs(c)} × `}${labels[i]}`)
      .join('');
  } else if (verb) detail = `${labels[0]} ${{ add: '+', sub: '−', mul: '×', div: '÷' }[n.op as 'add']} ${labels[1]}`;
  const result = n.label && n.label.replace(/\s/g, '') !== detail.replace(/\s/g, '') ? ` → ${n.label}` : '';
  return `${verb} ${detail}${result}`;
}
