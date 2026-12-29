/** The fireworks' first and last days, both included, by the device's clock. The last may be in the new year. Months count from 1. */
const FIRST = { month: 12, day: 31 };
const LAST = { month: 1, day: 2 };

export const newYear = (d = new Date()) => {
  const today = (d.getMonth() + 1) * 100 + d.getDate();
  return today >= FIRST.month * 100 + FIRST.day || today <= LAST.month * 100 + LAST.day;
};

/** The year being welcomed: next year's on New Year's Eve, this year's after it. */
export const yearComing = (d = new Date()) => d.getFullYear() + (d.getMonth() === 11 ? 1 : 0);

/** Fireworks are for the homepage only. */
export const fireworksAt = (path: string, d = new Date()) => path === '/' && newYear(d);
