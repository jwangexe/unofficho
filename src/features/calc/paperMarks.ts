/** The past-paper questions marked done, for the Past papers mode. Saved by src/storage/paperMarks.ts. */
import { create } from 'zustand';
import { db } from '@/storage/db';
import { PAPERS_KEY, readMarks, saveMark, type PaperMarks } from '@/storage/paperMarks';

interface Store {
  marks: PaperMarks;
  load: () => Promise<void>;
  mark: (id: string, done: boolean) => void;
}

export const usePaperMarks = create<Store>((set, get) => ({
  marks: {},
  load: async () => {
    const before = get().marks;
    const row = await db.settings.get(PAPERS_KEY).catch(() => undefined);
    // Marked while this was reading: what was read is out of date.
    if (get().marks !== before) return get().load();
    set({ marks: readMarks(row?.value) });
  },
  mark: (id, done) => {
    // Later than any mark it replaces, even one from a device whose clock runs fast.
    const at = Math.max(Date.now(), (get().marks[id]?.at ?? 0) + 1);
    set((s) => ({ marks: { ...s.marks, [id]: { done, at } } }));
    void saveMark(id, done, at).catch(() => {});
  },
}));

export const useDone = (id: string) => usePaperMarks((s) => !!s.marks[id]?.done);
