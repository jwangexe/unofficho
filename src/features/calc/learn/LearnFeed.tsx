import { useCallback, useRef, useState } from 'react';
import type { Lesson } from '@/data/learn/types';
import { skillName, type Course } from '@/data/levels/courses';
import { LevelChip } from '@/features/level/LevelChip';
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

const LESSON_KEY = 'unofficho.lesson';

const savedLesson = (lessons: readonly Lesson[]) => {
  let id: string | null = null;
  try {
    id = localStorage.getItem(LESSON_KEY);
  } catch {
    // Not persisted in private mode; fine.
  }
  return Math.max(
    0,
    lessons.findIndex((l) => l.id === id),
  );
};

/** What a lesson's two questions are marked as when solved. */
const markIds = (l: Lesson) => [l.id, `${l.id}-own`] as const;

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

/** A list of lessons to pick from (hidden at full screen), and a feed that runs on from the one picked. */
export function LearnFeed({ lessons, course, full }: { lessons: readonly Lesson[]; course: Course; full: boolean }) {
  // `at` is the lesson on screen; `start` restarts the feed when one is picked.
  const [at, setAt] = useState(() => savedLesson(lessons));
  const [start, setStart] = useState(0);
  const marks = usePaperMarks((s) => s.marks);
  const show = useCallback(
    (index: number) => {
      setAt(index);
      try {
        localStorage.setItem(LESSON_KEY, lessons[index]!.id);
      } catch {
        // Not persisted in private mode; fine.
      }
    },
    [lessons],
  );
  const optionName = (l: Lesson, i: number) => {
    const done = markIds(l).filter((id) => marks[id]?.done).length;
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
        {picker}
        <LevelChip />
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
