import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { Lesson } from '@/data/learn/types';
import { skillName, type Course } from '@/data/levels/courses';
import { Feed, type FeedHandle } from '@/ui/Feed';
import type { CalcInstance } from '@/engine/template';
import { tr } from '@/i18n';
import { useOnboarding } from '../onboarding';
import { usePaperMarks } from '../paperMarks';
import { QuestionCard } from '../QuestionCard';
import { useCalcStore } from '../store';
import { Coach, OnYourOwn } from './Coach';
import { keptLessons } from './kept';
import { exampleFor, lessonTemplate, ownQuestion, workedQuestion } from './lessons';
import { markIds, readPlace, savePlace, solvedIn } from './place';

const savedLesson = (lessons: readonly Lesson[]) => {
  const id = readPlace();
  return Math.max(
    0,
    lessons.findIndex((l) => l.id === id),
  );
};

interface Item {
  lesson: number;
  inst: CalcInstance;
  /** The question to do alone, after the worked one. */
  own: boolean;
}

let dealt = 0;
/**
 * A lesson's two questions: one worked with Rad, then one like it. A lesson left before its second question was solved
 * comes back as it was, unless it is in the feed (`shown`) already.
 */
function dealLesson(lessons: readonly Lesson[], lesson: number, course: Course, shown: readonly Item[] = []): Item[] {
  const { id } = lessons[lesson]!;
  const t = lessonTemplate(exampleFor(lessons[lesson]!, course)!);
  const kept = keptLessons.get(id);
  const { cards } = useCalcStore.getState();
  if (
    kept?.every((inst) => inst.templateId === t.id && cards[inst.key] && !shown.some((x) => x.inst === inst)) &&
    !cards[kept[1]!.key]!.result?.correct
  )
    return kept.map((inst, i) => ({ lesson, inst, own: i === 1 }));
  dealt++;
  const items = [workedQuestion(t), ownQuestion(t, Math.floor(Math.random() * 2 ** 32))].map((made, i) => {
    const inst = { ...made, key: `${made.key}~learn${dealt}.${i}` };
    useCalcStore.getState().ensure(inst);
    return { lesson, inst, own: i === 1 };
  });
  keptLessons.set(
    id,
    items.map((x) => x.inst),
  );
  return items;
}

/** The way back to the roadmap and a list of lessons (hidden at full screen), and a feed that runs on from the one picked. */
export function LearnFeed({
  lessons,
  course,
  full,
  open,
  onLesson,
}: {
  lessons: readonly Lesson[];
  course: Course;
  full: boolean;
  /** The lesson to start at; without one, the last one opened. */
  open?: number;
  /** Told which lesson is on screen when it changes. */
  onLesson?: (id: string) => void;
}) {
  // `at` is the lesson on screen; `start` restarts the feed when one is picked.
  const [at, setAt] = useState(() => open ?? savedLesson(lessons));
  const [start, setStart] = useState(0);
  const marks = usePaperMarks((s) => s.marks);
  const show = useCallback(
    (index: number) => {
      setAt(index);
      savePlace(lessons[index]!.id);
      onLesson?.(lessons[index]!.id);
    },
    [lessons, onLesson],
  );
  const optionName = (l: Lesson, i: number) => {
    const done = solvedIn(l, marks);
    const name = `${i + 1}. ${skillName(l.skill)}`;
    return done === 0 ? name : done === 2 ? `✓ ${name}` : `${tr('{0}/{1} done', done, 2)} · ${name}`;
  };

  const picker = (
    <label className="min-w-0 flex-1">
      <span className="sr-only">{tr('Lesson')}</span>
      <select
        value={at}
        onChange={(e) => {
          show(Number(e.target.value));
          setStart((n) => n + 1);
        }}
        className="min-h-11 w-full truncate rounded-md border border-border bg-surface-2 px-2 text-base sm:max-w-xl"
      >
        {lessons.map((l, i) => (
          <option key={l.id} value={i}>
            {optionName(l, i)}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <>
      <div className={`mx-auto flex w-full max-w-(--w-app) items-center gap-2 px-4 pt-2 ${full ? 'hidden' : ''}`}>
        <Link
          to="/learn"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border border-border px-3 text-sm active:opacity-70"
        >
          <span aria-hidden>‹</span>
          {tr('Roadmap')}
        </Link>
        {picker}
      </div>
      <div className="min-h-0 flex-1">
        <Lessons key={start} lessons={lessons} course={course} first={at} onLesson={show} />
      </div>
    </>
  );
}

function Lessons({
  lessons,
  course,
  first,
  onLesson,
}: {
  lessons: readonly Lesson[];
  course: Course;
  first: number;
  onLesson: (index: number) => void;
}) {
  const after = (i: number) => (i + 1) % lessons.length;
  const [items, setItems] = useState<Item[]>(() => {
    const now = dealLesson(lessons, first, course);
    return [...now, ...dealLesson(lessons, after(first), course, now)];
  });
  const [locked, setLocked] = useState(false);
  const feed = useRef<FeedHandle>(null);
  const onIndexChange = (i: number) => {
    onLesson(items[i]!.lesson);
    if (i >= items.length - 2) setItems([...items, ...dealLesson(lessons, after(items.at(-1)!.lesson), course, items)]);
  };
  return (
    <Feed
      ref={feed}
      items={items}
      getKey={(x) => x.inst.key}
      locked={locked}
      itemLabel={tr('Question')}
      onIndexChange={onIndexChange}
      render={({ inst, lesson, own }, i, active) => {
        const l = lessons[lesson]!;
        const example = exampleFor(l, course)!;
        const t = lessonTemplate(example);
        return (
          <QuestionCard
            inst={inst}
            template={t}
            mode="learn"
            active={active}
            // Solved with the steps given, so it says nothing about what the student can do alone: not recorded.
            demo={!own}
            coach={own ? <OnYourOwn inst={inst} /> : <Coach inst={inst} template={t} idea={l.idea} say={example.say} />}
            onCorrect={() => {
              usePaperMarks.getState().mark(markIds(l)[own ? 1 : 0], true);
              // They have built and submitted a flowchart: the general tips have nothing left to say.
              useOnboarding.getState().finishHints();
            }}
            onNext={() => feed.current?.scrollTo(i + 1)}
            onSheetChange={setLocked}
          />
        );
      }}
    />
  );
}
