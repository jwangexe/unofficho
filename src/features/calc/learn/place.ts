/** The lesson a student was last on, kept on the device (and cleared at sign-out: see PLACES in account/sync.ts). */
import type { Lesson } from '@/data/learn/types';
import type { PaperMarks } from '@/storage/paperMarks';

const LESSON_KEY = 'unofficho.lesson';

export function readPlace(): string | null {
  try {
    return localStorage.getItem(LESSON_KEY);
  } catch {
    // Not persisted in private mode; fine.
    return null;
  }
}
export function savePlace(id: string) {
  try {
    localStorage.setItem(LESSON_KEY, id);
  } catch {
    // Not persisted in private mode; fine.
  }
}

/** What a lesson's two questions are marked as when solved. */
export const markIds = (l: Lesson) => [l.id, `${l.id}-own`] as const;
/** How many of a lesson's two questions are solved. */
export const solvedIn = (l: Lesson, marks: PaperMarks) => markIds(l).filter((id) => marks[id]?.done).length;

/** Where to go on: the lesson last opened, or the first after it (going round) that is not finished. -1 once all are. */
export function nextStop(lessons: readonly Lesson[], marks: PaperMarks, place: string | null): number {
  const from = Math.max(
    0,
    lessons.findIndex((l) => l.id === place),
  );
  const order = lessons.map((_, i) => (from + i) % lessons.length);
  return order.find((i) => solvedIn(lessons[i]!, marks) < 2) ?? -1;
}
