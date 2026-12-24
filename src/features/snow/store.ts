/** When it snows, and whether the student wants it. Kept on this device only. */
import { create } from 'zustand';
import { prefersReducedMotion } from '@/ui/Feed';

const KEY = 'unofficho.snow';
const CARD_KEY = 'unofficho.christmasCard';

/** 1 December to 6 January, by the device's clock. */
export const snowSeason = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
/** 18 to 26 December. */
export const christmas = (d = new Date()) => d.getMonth() === 11 && d.getDate() >= 18 && d.getDate() <= 26;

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

interface SnowState {
  /** The student's choice; until they make one, on unless their device asks for less motion. */
  on: boolean;
  set: (on: boolean) => void;
  /** The year whose Christmas card was closed. */
  cardClosed: string | null;
  closeCard: () => void;
}

export const useSnow = create<SnowState>((set) => {
  const saved = read(KEY);
  return {
    on: saved === null ? !prefersReducedMotion() : saved === '1',
    set: (on) => {
      write(KEY, on ? '1' : '0');
      set({ on });
    },
    cardClosed: read(CARD_KEY),
    closeCard: () => {
      const year = String(new Date().getFullYear());
      write(CARD_KEY, year);
      set({ cardClosed: year });
    },
  };
});
