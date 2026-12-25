/** What a student's answers say about each GCSE skill, and which one to work on next. */
import { GCSE_SKILLS, onCourse, skillName, type Course, type GcseSkill } from '@/data/levels/courses';
import { allBefore, skillStages } from '@/data/levels/skillMap';
import { gcseTemplates } from '@/data/templates/gcse';
import type { CalcTemplate } from '@/engine/template';
import type { Attempt } from '@/storage/db';
import { itemId, parseItemId } from '@/storage/itemIds';
import { focusQuery } from '../focus';

export interface Evidence {
  right: boolean;
  /** The template it came from. */
  question: string;
}

export type SkillStatus = 'gap' | 'middle' | 'secure' | 'unknown';

export interface SkillState {
  status: SkillStatus;
  right: number;
  of: number;
  /** How many different questions the evidence comes from. */
  questions: number;
}

/** Only the latest evidence counts, so that an old gap can close. */
const LATEST = 10;
const ENOUGH = 4;

const templates = new Map(gcseTemplates.map((t) => [t.id, t]));
const isSkill = (x: unknown): x is GcseSkill => GCSE_SKILLS.includes(x as GcseSkill);

/** The skills an answer is evidence about. Meta may come from an older version or an imported file, so nothing in it is certain. */
function readAttempt({ score, meta }: Attempt, skills: readonly GcseSkill[]): { right: boolean; skills: readonly GcseSkill[] } {
  if (score >= 1) return { right: true, skills: meta?.revealed ? [] : skills };
  const saved = Array.isArray(meta?.mistakes) ? (meta.mistakes as ({ type?: unknown; skill?: unknown } | null)[]) : [];
  const typed = saved.filter((m) => m?.type);
  // An arithmetic slip is not a gap in the skill.
  const gaps = typed.filter((m) => m!.type !== 'arithmetic');
  if (typed.length && !gaps.length) return { right: false, skills: [] };
  const named = [...new Set(gaps.map((m) => m!.skill))].filter(isSkill);
  if (named.length) return { right: false, skills: named };
  // When no skill is named, only a question with one skill says which is to blame.
  return { right: false, skills: skills.length === 1 && meta?.solved !== true ? skills : [] };
}

/** The evidence for each skill, oldest first. */
export function evidenceFrom(attempts: readonly Attempt[]): Map<GcseSkill, Evidence[]> {
  const out = new Map<GcseSkill, Evidence[]>();
  for (const a of [...attempts].sort((x, y) => x.ts - y.ts)) {
    const p = parseItemId(a.itemId);
    const t = p?.kind === 'calc' ? templates.get(p.id) : undefined;
    if (!t?.skills) continue;
    const { right, skills } = readAttempt(a, t.skills);
    for (const s of skills) out.set(s, [...(out.get(s) ?? []), { right, question: t.id }]);
  }
  return out;
}

/** The questions on a course that use a skill, the ones with fewest skills first. */
export const questionsFor = (skill: GcseSkill, course: Course): CalcTemplate[] =>
  gcseTemplates
    .filter((t) => t.skills?.includes(skill) && t.skills.every((s) => onCourse(course, s)))
    .sort((a, b) => a.skills!.length - b.skills!.length);

function judge(evidence: readonly Evidence[], available: number): SkillState {
  const latest = evidence.slice(-LATEST);
  const of = latest.length;
  const right = latest.filter((e) => e.right).length;
  const questions = new Set(latest.map((e) => e.question)).size;
  const enough = of >= ENOUGH && questions >= Math.min(2, available);
  const status = !enough ? 'unknown' : right / of < 0.5 ? 'gap' : right / of < 0.8 ? 'middle' : 'secure';
  return { status, right, of, questions };
}

/** Every skill on the course, in the order of the map. */
export function judgeSkills(attempts: readonly Attempt[], course: Course): Map<GcseSkill, SkillState> {
  const evidence = evidenceFrom(attempts);
  return new Map(
    skillStages(course)
      .flat()
      .map((s) => [s, judge(evidence.get(s) ?? [], questionsFor(s, course).length)]),
  );
}

type States = ReadonlyMap<GcseSkill, SkillState>;

/** The first gap with no gap anywhere before it. */
export const nextSkill = (states: States, course: Course): GcseSkill | undefined =>
  [...states.keys()].find(
    (s) => states.get(s)!.status === 'gap' && ![...allBefore(s, course)].some((p) => states.get(p)?.status === 'gap'),
  );

/** The skills on the course that build on this one, directly or not, and are not yet secure. */
export const heldBack = (skill: GcseSkill, states: States, course: Course): GcseSkill[] =>
  [...states.keys()].filter((s) => states.get(s)!.status !== 'secure' && allBefore(s, course).has(skill));

/** Into Calculations, with only the questions that use a skill. Feed mode, because the others leave some questions out. */
export const practiseSkillHref = (skill: GcseSkill, course: Course) =>
  `/calc${focusQuery({ ids: questionsFor(skill, course).map((t) => itemId.calc(t.id)), label: skillName(skill) })}&mode=feed`;
