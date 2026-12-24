import type { GcseSkill } from '../levels/courses';

/** A question worked with the student: why each step is done. Which block to use comes from the question's own reference. */
export interface Example {
  /** A template in src/data/templates. */
  template: string;
  /**
   * What to do at each step and why, keyed by the step's id in the template's `reference`. A relative formula mass the
   * student has to add up is a step too: its key is the mass's, e.g. `g.Mr`.
   */
  say: Readonly<Record<string, string>>;
}

export interface Lesson {
  id: string;
  /** The type of calculation it teaches; students whose course leaves it out do not see it. */
  skill: GcseSkill;
  /** What this type of question is about, before the first step. */
  idea: string;
  /** The first whose own skills are all on the student's course is used. */
  examples: readonly Example[];
  reviewed: boolean;
}
