import { create } from 'zustand';
import type { LocalMark, ReviewNote } from './reviewLogic';

const KEY = 'unofficho.review';

interface Saved {
  notes: ReviewNote[];
  /** Marked reviewed on a device that cannot edit the source (the live site), for the export. */
  marks: LocalMark[];
}

/** What is stored now, by this tab or another; null if the browser will not say. */
function load(): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    return { notes: s?.notes ?? [], marks: s?.marks ?? [] };
  } catch {
    return null;
  }
}

function save(s: Saved): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    return true;
  } catch {
    // Storage full or blocked: notes stay for this visit only.
    return false;
  }
}

/**
 * Review notes and marks, kept in this browser. `written` holds items marked reviewed in the
 * source files this session (dev server), so they leave the queue before the reload lands.
 */
export const useReview = create<
  Saved & {
    written: string[];
    addNote: (n: ReviewNote) => void;
    removeNote: (createdAt: number) => void;
    mark: (m: LocalMark) => void;
    unmark: (key: string) => void;
    markWritten: (key: string) => void;
    clear: () => void;
  }
>((set, get) => {
  let unsaved = false;
  /** Change what is stored, not this tab's copy of it, so that another tab's work is kept. */
  const update = (change: (s: Saved) => Partial<Saved>) => {
    const now = (!unsaved && load()) || { notes: get().notes, marks: get().marks };
    const next = { ...now, ...change(now) };
    unsaved = !save(next);
    set(next);
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      const s = e.key === KEY && load();
      if (s) set(s);
    });
  }
  return {
    ...(load() ?? { notes: [], marks: [] }),
    written: [],
    addNote: (n) => update((s) => ({ notes: [...s.notes, n] })),
    removeNote: (createdAt) => update((s) => ({ notes: s.notes.filter((n) => n.createdAt !== createdAt) })),
    mark: (m) => update((s) => ({ marks: [...s.marks.filter((x) => x.key !== m.key), m] })),
    unmark: (key) => update((s) => ({ marks: s.marks.filter((x) => x.key !== key) })),
    markWritten: (key) => set((s) => ({ written: [...s.written, key] })),
    clear: () => update(() => ({ notes: [], marks: [] })),
  };
});
