/** Site copy that the author rewrites by hand. Edit freely: nothing else depends on the wording. */
import type { LevelId } from '@/data/levels';

/** One line under each level in the level picker. TODO(yijun): replace these placeholders with your own. */
export const LEVEL_BLURBS: Record<LevelId, string> = {
  gcse: 'GCSE and IGCSE Chemistry, by exam board',
  alevel: 'Year 12–13',
  c3l6: 'Lower Sixth and younger, for the June paper',
  ukcho1: 'The January paper, beyond A-Level',
  ukcho2: 'Selection weekend and team training',
  icho: 'International level',
};
