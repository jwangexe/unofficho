import { create } from 'zustand';

/** How a student likes to answer a mechanism. Apart from the card, so that signing out can reset it without loading one. */
export type MechStyle = 'pick' | 'derive';
export const MECH_STYLE_KEY = 'unofficho.mechStyle';
const read = (): MechStyle => {
  try {
    return localStorage.getItem(MECH_STYLE_KEY) === 'pick' ? 'pick' : 'derive';
  } catch {
    return 'derive';
  }
};

export const useMechStyle = create<{ style: MechStyle; setStyle: (s: MechStyle) => void }>((set) => ({
  style: read(),
  setStyle: (style) => {
    try {
      localStorage.setItem(MECH_STYLE_KEY, style);
    } catch {
      // Not persisted in private mode; fine.
    }
    set({ style });
  },
}));
