/** Which lessons a student sees, and the questions each deals. */
import { GCSE_LESSONS } from '@/data/learn/gcse';
import type { Example, Lesson } from '@/data/learn/types';
import { ANY_COURSE, onCourse, type Course } from '@/data/levels/courses';
import { gcseTemplates } from '@/data/templates/gcse';
import { instantiate, type CalcInstance, type CalcTemplate } from '@/engine/template';

const templates = new Map(gcseTemplates.map((t) => [t.id, t]));
export const lessonTemplate = (e: Example): CalcTemplate => templates.get(e.template)!;

/** The example for a course: the first that needs nothing else the course leaves out. */
export const exampleFor = (lesson: Lesson, course: Course = ANY_COURSE): Example | undefined =>
  lesson.examples.find((e) => lessonTemplate(e).skills!.every((s) => onCourse(course, s)));

export const lessonsFor = (course: Course = ANY_COURSE): Lesson[] =>
  GCSE_LESSONS.filter((l) => onCourse(course, l.skill) && exampleFor(l, course));

const make = (t: CalcTemplate, seed: number): CalcInstance => {
  for (let s = seed; ; s++) {
    const r = instantiate(t, s);
    if (r.ok) return r.value;
  }
};

/** The worked question, always with the same numbers. */
export const workedQuestion = (t: CalcTemplate) => make(t, 1);

/** The same type of question with other numbers, for the student to do alone. */
export function ownQuestion(t: CalcTemplate, seed: number): CalcInstance {
  const worked = workedQuestion(t);
  for (let s = seed; ; s++) {
    const inst = make(t, s);
    // Another wording of the same numbers would have the same answer.
    if (inst.expected.value !== worked.expected.value) return inst;
  }
}
