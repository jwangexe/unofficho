/** What the Calculations feed deals: one feed, narrowed by a filter, with Exam as a switch on top. */
import { LEVELS, type CalcModeId, type LevelId } from '@/data/levels';
import { CALC_TEMPLATES, PROBLEMS } from '@/data/templates';
import type { CalcTemplate } from '@/engine/template';

/** The filters, in menu order. A level offers those in its `modes.calc`. */
export const FILTERS: readonly { id: CalcModeId; label: string }[] = [
  { id: 'feed', label: 'All' },
  { id: 'single', label: 'Single questions' },
  { id: 'multi', label: 'Multi-step' },
  // A stem and a few linked parts: dealt as whole cases, not from a template pool.
  { id: 'case', label: 'Case studies' },
  // Fixed problems in the paper's order, picked from a list.
  { id: 'papers', label: 'Past papers' },
  // Steady-state and pre-equilibrium derivations: their own cards.
  { id: 'mechanisms', label: 'Mechanisms' },
];

export const difficultyAt = (t: CalcTemplate, level: LevelId) => t.difficultyByLevel?.[level] ?? t.difficulty;

/** The templates a filter deals at a level. Exam leaves out the easy ones, except at a level that keeps them. */
export function filterPool(filter: 'feed' | 'single' | 'multi', level: LevelId, exam: boolean): readonly CalcTemplate[] {
  const base = filter === 'single' ? CALC_TEMPLATES : filter === 'multi' ? PROBLEMS : [...CALC_TEMPLATES, ...PROBLEMS];
  return exam && !LEVELS[level].exam.allQuestions ? base.filter((t) => difficultyAt(t, level) >= 2) : base;
}
