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
import { gcseTemplates } from '@/data/templates/gcse';
import { NA } from '@/engine/constants';
import { formatNumber } from '@/engine/format';
import { isFormulaNode } from '@/engine/graph';
import { displayValue, formatQuantity } from '@/engine/quantity';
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
