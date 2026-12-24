/**
 * Which past-paper questions and Learn lessons a student has done. One row in the `settings` table, so it travels with progress export
 * and sync; a mark that is taken off is kept as "not done", so that taking it off reaches the student's other devices.
 */
import { db as defaultDb, type UnoffIChODB } from './db';

export const PAPERS_KEY = 'paperMarks';

export interface PaperMark {
  done: boolean;
  /** Epoch ms when it was marked: the latest mark wins. */
  at: number;
}
/** By question (template) id, or by lesson id: `learn-…`, and `learn-…-own` for the question done alone. */
export type PaperMarks = Record<string, PaperMark>;

const isMark = (x: unknown): x is PaperMark =>
  typeof x === 'object' && x !== null && typeof (x as PaperMark).done === 'boolean' && typeof (x as PaperMark).at === 'number';

/** The marks in a stored value, leaving out anything malformed. */
export function readMarks(value: unknown): PaperMarks {
  if (typeof value !== 'object' || value === null) return {};
  return Object.fromEntries(Object.entries(value).filter((e): e is [string, PaperMark] => isMark(e[1])));
}

/** Both sets of marks, with the later of two for the same question ("done" if they were made at the same moment). */
export function mergeMarks(a: PaperMarks, b: PaperMarks): PaperMarks {
  const out = { ...a };
  for (const [id, mark] of Object.entries(b)) {
    const cur = out[id];
    if (!cur || mark.at > cur.at || (mark.at === cur.at && mark.done)) out[id] = mark;
  }
  return out;
}

export async function saveMark(id: string, done: boolean, at: number, db: UnoffIChODB = defaultDb) {
  await db.transaction('rw', db.settings, async () => {
    const marks = readMarks((await db.settings.get(PAPERS_KEY))?.value);
    await db.settings.put({ key: PAPERS_KEY, value: { ...marks, [id]: { done, at } } });
  });
}
