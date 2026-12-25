import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react';
import { PAPER_LIST } from '@/data/templates/papers/catalogue';
import { templateOf } from '@/data/templates/papers/load';
import { instantiate } from '@/engine/template';
import type { FeedHandle } from '@/ui/Feed';
import { DealtFeed, useDealt, type Batch } from './dealt';
import { QuestionCard } from './QuestionCard';
import { tr } from '@/i18n';
import { usePaperMarks } from './paperMarks';
import { useCalcStore } from './store';

const PROBLEM_KEY = 'unofficho.paperProblem';

const savedProblem = () => {
  let id: string | null = null;
  try {
    id = localStorage.getItem(PROBLEM_KEY);
  } catch {
    // Not persisted in private mode; fine.
  }
  return Math.max(
    0,
    PAPER_LIST.findIndex((p) => p.id === id),
  );
};

let dealt = 0;
/** Every task of a problem, in the paper's order. The numbers are the paper's own, so the seed does not matter. */
const dealProblem = (index: number): Batch => ({
  ids: PAPER_LIST[index]!.tasks.map((t) => t.id),
  deal: (templates) => {
    dealt++;
    return templates.flatMap((t) => {
      const r = instantiate(t, 1);
      if (!r.ok) return [];
      const inst = { ...r.value, key: `${r.value.key}~paper${dealt}` };
      useCalcStore.getState().ensure(inst);
      return [inst];
    });
  },
});

const problemByTask = new Map(PAPER_LIST.flatMap((p, i) => p.tasks.map((t) => [t.id, i] as const)));
const after = (index: number) => (index + 1) % PAPER_LIST.length;

/** A tick once every question is done, and before that how many are. In front, as a phone cuts long titles short. */
const withDone = (name: string, { done, of }: { done: number; of: number }) =>
  done === 0 ? name : done === of ? `✓ ${name}` : `${tr('{0}/{1} done', done, of)} · ${name}`;

const YEARS = [...new Set(PAPER_LIST.map((p) => p.year))];

/** Past papers: a list of problems to pick from, and a feed that runs on from the one picked. */
export function PaperFeed({ exam, examSeconds, full }: { exam: boolean; examSeconds: number; full: boolean }) {
  // `at` is the problem on screen; `start` restarts the feed when one is picked.
  const [at, setAt] = useState(savedProblem);
  const [start, setStart] = useState(0);
  const marks = usePaperMarks((s) => s.marks);
  const doneIn = (problems: typeof PAPER_LIST) => {
    const tasks = problems.flatMap((p) => p.tasks);
    return { done: tasks.filter((t) => marks[t.id]?.done).length, of: tasks.length };
  };

  const show = useCallback((index: number) => {
    setAt(index);
    try {
      localStorage.setItem(PROBLEM_KEY, PAPER_LIST[index]!.id);
    } catch {
      // Not persisted in private mode; fine.
    }
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div className={`mx-auto w-full max-w-(--w-app) px-4 pt-2 ${full ? 'hidden' : ''}`}>
        <label>
          <span className="sr-only">{tr('Problem')}</span>
          <select
            value={at}
            onChange={(e) => {
              const index = Number(e.target.value);
              show(index);
              setStart((n) => n + 1);
            }}
            className="min-h-11 w-full max-w-xl truncate rounded-md border border-border bg-surface-2 px-2 text-base"
          >
            {YEARS.map((year) => (
              <optgroup key={year} label={withDone(`IChO ${year}`, doneIn(PAPER_LIST.filter((p) => p.year === year)))}>
                {PAPER_LIST.map((p, i) => ({ p, i }))
                  .filter(({ p }) => p.year === year)
                  .map(({ p, i }) => (
                    <option key={p.id} value={i}>
                      {withDone(tr('{0} Problem {1}: {2}', p.year, p.number, p.title), doneIn([p]))}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
      </div>
      <div className="min-h-0 flex-1">
        <ProblemFeed key={`${start}|${exam}`} at={at} exam={exam} examSeconds={examSeconds} onProblem={show} />
      </div>
    </div>
  );
}

function ProblemFeed({
  at,
  exam,
  examSeconds,
  onProblem,
}: {
  at: number;
  exam: boolean;
  examSeconds: number;
  onProblem: (index: number) => void;
}) {
  // The problem picked, then each one after it. `at` moves with the feed; the start does not.
  const [first] = useState(at);
  const next = useCallback((last?: string) => dealProblem(last === undefined ? first : after(problemByTask.get(last)!)), [first]);
  const cards = useDealt(next);
  const [locked, setLocked] = useState(false);
  const feed = useRef<FeedHandle>(null);
  // The list shows the problem on screen, including one that has only just loaded.
  const task = cards.items[cards.index]?.templateId;
  useEffect(() => {
    const problem = task === undefined ? undefined : problemByTask.get(task);
    if (problem !== undefined && problem !== at) onProblem(problem);
  }, [task, at, onProblem]);
  return (
    <DealtFeed
      dealt={cards}
      feed={feed}
      locked={locked}
      render={(inst, i, active) => (
        <PaperCard
          inst={inst}
          template={templateOf(inst.templateId)!}
          mode={exam ? 'exam' : 'papers'}
          exam={exam}
          examSeconds={examSeconds}
          active={active}
          onNext={() => feed.current?.scrollTo(i + 1)}
          onSheetChange={setLocked}
        />
      )}
    />
  );
}

/** A question that remounts when it is started again, so its canvas and timer start again too. */
export function PaperCard(props: ComponentProps<typeof QuestionCard>) {
  const tries = useCalcStore((s) => s.cards[props.inst.key]?.tries ?? 0);
  return <QuestionCard key={tries} {...props} />;
}
