/** Which GCSE calculations build on which, so that a student can be sent to their earliest gap instead of their hardest topic. */
import { ANY_COURSE, GCSE_SKILLS, onCourse, type Course, type GcseSkill } from './courses';

/** The skills each one directly builds on. An empty list is a starting point. There must be no cycles. */
export const BUILDS_ON: Readonly<Record<GcseSkill, readonly GcseSkill[]>> = {
  'formula-mass': [],
  isotopes: [],
  'percentage-by-mass': ['formula-mass'],
  'moles-mass': ['formula-mass'],
  particles: ['moles-mass'],
  empirical: ['moles-mass'],
  molecular: ['empirical'],
  'reacting-masses': ['moles-mass'],
  limiting: ['reacting-masses'],
  balancing: ['moles-mass'],
  'conc-mass': [],
  'conc-mol': ['moles-mass', 'conc-mass'],
  titration: ['conc-mol'],
  'gas-volume': ['moles-mass'],
  yield: ['reacting-masses'],
  'atom-economy': ['formula-mass'],
  'bond-energies': [],
  'mean-rate': [],
  'rate-from-time': [],
  rf: [],
  heat: [],
  'molar-enthalpy': ['heat', 'moles-mass'],
  water: ['empirical'],
  purity: [],
  solubility: [],
};

/** What a skill directly builds on at a course. One the course leaves out is replaced by what that builds on in turn. */
export const buildsOn = (skill: GcseSkill, course: Course = ANY_COURSE): GcseSkill[] => [
  ...new Set(BUILDS_ON[skill].flatMap((s) => (onCourse(course, s) ? [s] : buildsOn(s, course)))),
];

/** Everything on the course that comes before a skill, however far back. */
export const allBefore = (skill: GcseSkill, course: Course = ANY_COURSE): Set<GcseSkill> =>
  new Set(buildsOn(skill, course).flatMap((s) => [s, ...allBefore(s, course)]));

/** The course's skills in stages: the starting points, then each skill one stage after the last of those it builds on. */
export function skillStages(course: Course = ANY_COURSE): GcseSkill[][] {
  const stage = (s: GcseSkill): number => Math.max(0, ...buildsOn(s, course).map((p) => stage(p) + 1));
  const stages: GcseSkill[][] = [];
  for (const s of GCSE_SKILLS) if (onCourse(course, s)) (stages[stage(s)] ??= []).push(s);
  return stages;
}
