import { useState } from 'react';
import { tr } from '@/i18n';
import { useDone, usePaperMarks } from './paperMarks';

const btn = 'min-h-11 min-w-11 shrink-0 px-1 text-sm text-accent sm:px-2';

/** On a past-paper question that has been done: its solution, and a way to take the mark off. */
export function DoneBar({
  id,
  solution,
  onSolution,
}: {
  id: string;
  /** Whether the solution is showing, or undefined when the result shows it already. */
  solution: boolean | undefined;
  onSolution: (show: boolean) => void;
}) {
  const done = useDone(id);
  const mark = usePaperMarks((s) => s.mark);
  // Taking the mark off can be undone while the question is still on screen.
  const [removed, setRemoved] = useState(false);
  if (!done && !removed) return null;
  return (
    <div role="group" aria-label={tr('Your progress on this question')} className="flex items-center gap-2 px-4">
      <p role="status" className={`min-w-0 flex-1 truncate text-sm ${done ? 'font-semibold text-good' : 'text-muted'}`}>
        {done ? tr('✓ Done') : tr('Marked as not done')}
      </p>
      {done && solution !== undefined && (
        <button type="button" className={btn} onClick={() => onSolution(!solution)}>
          {solution ? tr('Hide solution') : tr('Show solution')}
        </button>
      )}
      <button
        type="button"
        className={btn}
        onClick={() => {
          setRemoved(done);
          mark(id, !done);
        }}
      >
        {done ? tr('Mark as not done') : tr('Undo')}
      </button>
    </div>
  );
}
