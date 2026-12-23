/** Site copy that the author rewrites by hand. Edit freely: nothing else depends on the wording. */
import type { LevelId } from '@/data/levels';
import { tr } from '@/i18n';

/** One line under each level in the level picker. TODO(yijun): replace these placeholders with your own. */
export const LEVEL_BLURBS: Record<LevelId, string> = {
  gcse: tr('GCSE and IGCSE Chemistry, by exam board'),
  alevel: tr('Year 12–13'),
  c3l6: tr('Lower Sixth and younger, for the June paper'),
  ukcho1: tr('The January paper, beyond A-Level'),
  ukcho2: tr('Selection weekend and team training'),
  icho: tr('International level'),
};
