/** Undo and redo for a canvas: the boards before and after the one on show. Pure, so it can be tested. */
export interface History<T> {
  past: T[];
  present: T;
  future: T[];
  /** What the last step changed and when, so that typing a number is one step and not one a letter. */
  last?: { what: string; at: number };
}

/** Enough to go back through any derivation. */
const LIMIT = 100;
/** Changes to the same thing closer together than this (ms) are one step. */
const PAUSE = 1000;

export const begin = <T>(present: T): History<T> => ({ past: [], present, future: [] });

/** Note a new board. `what` names the one thing changed, if it is of the kind made in quick small changes. */
export function record<T>(h: History<T>, board: T, at: number, what?: string): History<T> {
  const last = what ? { what, at } : undefined;
  if (what && h.last?.what === what && at - h.last.at < PAUSE && h.past.length > 0) return { ...h, present: board, future: [], last };
  return { past: [...h.past, h.present].slice(-LIMIT), present: board, future: [], last };
}

export function undo<T>(h: History<T>): History<T> {
  if (h.past.length === 0) return h;
  return { past: h.past.slice(0, -1), present: h.past.at(-1)!, future: [h.present, ...h.future] };
}

export function redo<T>(h: History<T>): History<T> {
  if (h.future.length === 0) return h;
  return { past: [...h.past, h.present], present: h.future[0]!, future: h.future.slice(1) };
}
