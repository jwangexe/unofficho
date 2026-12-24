/** Whether the student wants snow, and how they like it. Kept on this device only. */
import { create } from 'zustand';
import { prefersReducedMotion } from '@/ui/Feed';
import { NORMAL, TUNING, type Tuning } from './physics';

const KEY = 'unofficho.snow';
const CARD_KEY = 'unofficho.christmasCard';

const TUNING_KEY = 'unofficho.snowTuning';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Not persisted in private mode; fine.
  }
}

/** The saved sliders; anything missing or out of range is as normal. */
function readTuning(): Tuning {
  const tuning = { ...NORMAL };
  try {
    const saved = JSON.parse(read(TUNING_KEY) ?? '{}') as Partial<Tuning> | null;
    for (const key of Object.keys(TUNING) as (keyof Tuning)[]) {
      const v = saved?.[key];
      if (typeof v === 'number' && v >= TUNING[key].min && v <= TUNING[key].max) tuning[key] = v;
    }
  } catch {
    // Not JSON: as normal.
  }
  return tuning;
}

interface SnowState {
  /** The student's choice; until they make one, on unless their device asks for less motion. */
  on: boolean;
  set: (on: boolean) => void;
  tuning: Tuning;
  tune: (key: keyof Tuning, value: number) => void;
  reset: () => void;
  /** The year whose Christmas card was closed. */
  cardClosed: string | null;
  closeCard: () => void;
}

export const useSnow = create<SnowState>((set, get) => {
  const saved = read(KEY);
  return {
    on: saved === null ? !prefersReducedMotion() : saved === '1',
    set: (on) => {
      write(KEY, on ? '1' : '0');
      set({ on });
    },
    tuning: readTuning(),
    tune: (key, value) => {
      const tuning = { ...get().tuning, [key]: value };
      write(TUNING_KEY, JSON.stringify(tuning));
      set({ tuning });
    },
    reset: () => {
      write(TUNING_KEY, '{}');
      set({ tuning: NORMAL });
    },
    cardClosed: read(CARD_KEY),
    closeCard: () => {
      const year = String(new Date().getFullYear());
      write(CARD_KEY, year);
      set({ cardClosed: year });
    },
  };
});
