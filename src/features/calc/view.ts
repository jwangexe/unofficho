import { useEffect } from 'react';
import { create } from 'zustand';

/** How a question is worked: chips and a sheet of operations, or blocks dragged onto a workspace and wired up with arrows. */
export type CalcView = 'chips' | 'blocks';

export const CALC_VIEW_KEY = 'unofficho.calcView';
export const LEARN_VIEW_KEY = 'unofficho.learnView';

/** The saved choice; otherwise blocks, on every screen. */
const readView = (key: string): CalcView => {
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'chips' || saved === 'blocks') return saved;
  } catch {
    // Not readable in private mode; fine.
  }
  return 'blocks';
};

const viewStore = (key: string) =>
  create<{ view: CalcView; setView: (v: CalcView) => void }>((set) => ({
    view: readView(key),
    setView: (view) => {
      try {
        localStorage.setItem(key, view);
      } catch {
        // Not persisted in private mode; fine.
      }
      set({ view });
    },
  }));

export const useCalcView = viewStore(CALC_VIEW_KEY);
/** Learn's own choice: lessons are written for Blocks, so they start there whatever is used in Calculations. */
export const useLearnView = viewStore(LEARN_VIEW_KEY);

/** Blocks at full screen: the app's own bars are hidden, so the question and canvas have it all. Not remembered. */
export const useFullScreen = create<{ on: boolean; set: (on: boolean) => void }>((set) => ({
  on: false,
  set: (on) => set({ on }),
}));

/** For the page around the canvas: whether it is at full screen, which ends with Esc, the Blocks view or the page. */
export function useFullScreenPage(blocks: boolean): boolean {
  const { on, set } = useFullScreen();
  useEffect(() => {
    if (!on) return;
    if (!blocks) set(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('[role="dialog"]')) set(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [on, blocks, set]);
  useEffect(() => () => set(false), [set]);
  return on;
}
