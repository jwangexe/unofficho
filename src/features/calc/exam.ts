import { create } from 'zustand';

export const EXAM_KEY = 'unofficho.calcExam';
/** Which questions Calculations deals. Exam used to be one of its choices, and is now a switch of its own. */
export const MODE_KEY = 'unofficho.calcMode';

function readExam(): boolean {
  try {
    // Someone who used the old Exam tab starts with the switch on. The old choice then goes, so that turning it off lasts.
    if (localStorage.getItem(MODE_KEY) === 'exam') {
      localStorage.setItem(EXAM_KEY, '1');
      localStorage.removeItem(MODE_KEY);
    }
    return localStorage.getItem(EXAM_KEY) === '1';
  } catch {
    return false;
  }
}

/** The Exam switch, remembered on this device. */
export const useExam = create<{ on: boolean; set: (on: boolean) => void }>((set) => ({
  on: readExam(),
  set: (on) => {
    try {
      if (on) localStorage.setItem(EXAM_KEY, '1');
      else localStorage.removeItem(EXAM_KEY);
    } catch {
      // Not persisted in private mode; fine.
    }
    set({ on });
  },
}));
