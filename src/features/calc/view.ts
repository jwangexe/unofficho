import { create } from 'zustand';

/** How a question is worked: chips and a sheet of operations, or blocks dragged onto a workspace and wired up with arrows. */
export type CalcView = 'chips' | 'blocks';

const KEY = 'unofficho.calcView';

/** The saved choice; otherwise blocks on a laptop-sized screen and chips on a phone. */
const readView = (): CalcView => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'chips' || saved === 'blocks') return saved;
    return window.matchMedia?.('(width >= 64rem)').matches ? 'blocks' : 'chips';
  } catch {
    return 'chips';
  }
};

export const useCalcView = create<{ view: CalcView; setView: (v: CalcView) => void }>((set) => ({
  view: readView(),
  setView: (view) => {
    try {
      localStorage.setItem(KEY, view);
    } catch {
      // Not persisted in private mode; fine.
    }
    set({ view });
  },
}));

/** Blocks at full screen: the app's own bars are hidden, so the question and canvas have it all. Not remembered. */
export const useFullScreen = create<{ on: boolean; set: (on: boolean) => void }>((set) => ({
  on: false,
  set: (on) => set({ on }),
}));
