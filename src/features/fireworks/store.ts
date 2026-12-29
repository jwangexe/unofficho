/** Whether the visitor wants the New Year fireworks, and whether they closed the banner. Kept on this device only. */
import { create } from 'zustand';
import { prefersReducedMotion } from '@/ui/Feed';
import { yearComing } from './season';

const KEY = 'unofficho.fireworks';
const BANNER_KEY = 'unofficho.newYearBanner';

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

interface FireworksState {
  /** The visitor's choice; until they make one, on unless their device asks for less motion. */
  on: boolean;
  set: (on: boolean) => void;
  /** The new year whose banner was closed. */
  bannerClosed: string | null;
  closeBanner: () => void;
}

export const useFireworks = create<FireworksState>((set) => {
  const choice = read(KEY);
  return {
    on: choice === null ? !prefersReducedMotion() : choice === '1',
    set: (on) => {
      write(KEY, on ? '1' : '0');
      set({ on });
    },
    bannerClosed: read(BANNER_KEY),
    closeBanner: () => {
      const year = String(yearComing());
      write(BANNER_KEY, year);
      set({ bannerClosed: year });
    },
  };
});
