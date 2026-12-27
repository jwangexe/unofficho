import { EXAM_KEY, MODE_KEY, useExam } from './exam';
import { MECH_STYLE_KEY, useMechStyle } from '@/features/mechanisms/style';
import { keptLessons } from './learn/kept';
import { CALC_VIEW_KEY, LEARN_VIEW_KEY, useCalcView, useLearnView } from './view';

/** Everything Calculations and Learn remember on the device about how a student likes to work, apart from their account. */
export const CALC_CHOICE_KEYS = [MODE_KEY, EXAM_KEY, CALC_VIEW_KEY, LEARN_VIEW_KEY, MECH_STYLE_KEY] as const;

/** Back to a new student's choices, for signing out on a shared device. Lessons part way through go too. */
export function resetCalcChoices() {
  try {
    for (const key of CALC_CHOICE_KEYS) localStorage.removeItem(key);
  } catch {
    // Nothing stored.
  }
  useExam.setState({ on: false });
  useCalcView.setState({ view: 'blocks' });
  useLearnView.setState({ view: 'blocks' });
  useMechStyle.setState({ style: 'derive' });
  keptLessons.clear();
}
