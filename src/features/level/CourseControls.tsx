import { useId } from 'react';
import { BOARD_IDS, BOARDS, changeBoard, hasCombined, type BoardId } from '@/data/levels/courses';
import { useLevelStore } from './store';
import { tr } from '@/i18n';

/** Two choices side by side, one of them chosen. */
function Either({
  label,
  options,
  second,
  onChange,
}: {
  label: string;
  options: readonly [string, string];
  second: boolean;
  onChange: (second: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center gap-3">
      <span id={id} className="w-14 shrink-0 text-sm text-muted">
        {label}
      </span>
      <div role="group" aria-labelledby={id} className="flex min-w-0 flex-1 gap-1">
        {options.map((o, i) => {
          const on = second === (i === 1);
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(i === 1)}
              className={`min-h-11 min-w-0 flex-1 rounded-md px-2 text-sm ${on ? 'bg-accent font-medium text-accent-ink' : 'bg-surface-2 text-muted'}`}
            >
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The GCSE course: exam board, then the tier and course where the board has them. Saved as soon as it changes. */
export function CourseControls() {
  const course = useLevelStore((s) => s.course);
  const setCourse = useLevelStore((s) => s.setCourse);
  const id = useId();
  const board = course.board && BOARDS[course.board];
  return (
    <div className="mt-1 space-y-2 rounded-2xl bg-surface p-3">
      <div className="flex items-center gap-3">
        <label htmlFor={id} className="w-14 shrink-0 text-sm text-muted">
          {tr('Exam board')}
        </label>
        <select
          id={id}
          value={course.board ?? ''}
          onChange={(e) => void setCourse(changeBoard(course, (e.target.value || null) as BoardId | null))}
          className="min-h-11 min-w-0 flex-1 rounded-md border border-border bg-surface-2 px-2 text-base"
        >
          <option value="">{tr('Not sure')}</option>
          {BOARD_IDS.map((b) => (
            <option key={b} value={b}>
              {BOARDS[b].name}
            </option>
          ))}
        </select>
      </div>
      {board?.tiers && (
        <Either
          label={tr('Tier')}
          options={[tr(board.tiers[0]), tr(board.tiers[1])]}
          second={course.higher}
          onChange={(higher) => void setCourse({ ...course, higher })}
        />
      )}
      {course.board && hasCombined(course.board) && (
        <Either
          label={tr('Course')}
          options={[tr('Combined'), tr('Chemistry')]}
          second={course.separate}
          onChange={(separate) => void setCourse({ ...course, separate })}
        />
      )}
      {!board && (
        <p className="text-sm text-muted">{tr('You’ll get every GCSE question. Pick your board to see only what’s on your course.')}</p>
      )}
    </div>
  );
}
