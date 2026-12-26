import { formatAnswer } from '@/engine/quantity';
import type { CalcInstance } from '@/engine/template';

/**
 * Questions whose answer is a number of atoms, molecules or waters. The data are rounded as a balance would read them, so
 * the working comes out near it (8.01); the answer given is the number itself.
 */
const WHOLE_ANSWERS = new Set([
  'calc-gc-empirical-chloride',
  'calc-gc-empirical-hydrocarbon',
  'calc-gc-molecular-formula',
  'calc-gc-balance-combustion',
  'calc-gc-water-of-crystallisation',
  'calc-al-water-of-crystallisation',
  'calc-al-empirical-formula',
]);

/** The answer as it is given to a student or printed in an answer key. */
export const answerText = (i: CalcInstance) =>
  WHOLE_ANSWERS.has(i.templateId) ? String(Math.round(i.expected.value)) : formatAnswer(i.expected);
