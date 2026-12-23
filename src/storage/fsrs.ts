/**
 * FSRS-6 for the Reagents cards (Calculations and the Book use SM-2, srs.ts). FSRS models how well each card is
 * remembered: its stability (days until recall falls to 90%) and its difficulty.
 *
 * Neither is stored. They are worked out from the card's answers each time, so answers from before FSRS, or synced from
 * another device, all count.
 */
import { FSRS6_DEFAULT_WEIGHTS, FSRS6Model } from 'ts-fsrs/models/fsrs-6';
import type { Attempt, SrsState } from './db';
import { DAY, newState, RELEARN_MS } from './srs';

/** A card comes back when the chance of remembering it has fallen to this. */
const RETENTION = 0.9;

/** Short-term steps are off: going round the feed again on the same day does not make a card count as better known. */
const model = FSRS6Model.create({ config: { weights: [...FSRS6_DEFAULT_WEIGHTS], enableShortTerm: false, numRelearningSteps: 0 } });

const AGAIN = 1;
const HARD = 2;
const GOOD = 3;

/** Answers are marked, so the student never rates themselves: right is Good, at least half right Hard, anything less Again. */
export const grade = (score: number) => (score >= 1 ? GOOD : score >= 0.5 ? HARD : AGAIN);

/** Local calendar days from one time to another. */
const daysBetween = (from: number, to: number) => Math.max(0, Math.round((new Date(to).setHours(12) - new Date(from).setHours(12)) / DAY));

/** The review schedule after these answers to one card (oldest first, at least one). */
export function scheduleFrom(answers: readonly Pick<Attempt, 'itemId' | 'section' | 'topic' | 'ts' | 'score'>[]): SrsState {
  const last = answers.at(-1)!;
  const state = newState(last.itemId, last.section, last.topic, last.ts);
  let memory: { stability: number; difficulty: number } | null = null;
  for (const a of answers) {
    const rating = grade(a.score);
    const elapsedDays: number = memory ? daysBetween(state.lastReviewed, a.ts) : 0;
    memory = model.step({ memoryState: memory, rating, elapsedDays });
    state.lastReviewed = a.ts;
    if (rating === AGAIN) {
      if (state.reps > 0) state.lapses++;
      state.reps = 0;
      state.intervalDays = 0;
      state.due = a.ts + RELEARN_MS;
    } else {
      state.reps++;
      state.intervalDays = model.nextInterval(memory, RETENTION);
      state.due = a.ts + state.intervalDays * DAY;
    }
  }
  return state;
}
