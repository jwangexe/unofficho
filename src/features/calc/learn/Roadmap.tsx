import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { GCSE_SECTIONS } from '@/data/learn/gcse';
import type { Lesson } from '@/data/learn/types';
import { skillName } from '@/data/levels/courses';
import { LevelChip } from '@/features/level/LevelChip';
import { tr } from '@/i18n';
import { usePaperMarks } from '../paperMarks';
import { nextStop, readPlace, solvedIn } from './place';

/** The road's measurements, in px at the usual text size; drawn in rem, so that it grows with the text. */
const ROW = 88;
const SIGN = 56;
const STOP = 52;
const LANE = 28;
const rem = (px: number) => `${px / 16}rem`;
/** How far right each stop is, so that the road winds. */
const lane = (i: number) => [0, 1, 2, 1][i % 4]! * LANE;

/** The road from one stop down to the next, past a section's sign if there is one between them. */
function Road({ from, to, sign, done }: { from: number; to: number; sign: boolean; done: boolean }) {
  const height = ROW + (sign ? SIGN : 0);
  const width = STOP + 2 * LANE;
  const [a, b] = [from + STOP / 2, to + STOP / 2];
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: rem(width), height: rem(height) }}
      className={`pointer-events-none absolute top-1/2 left-0 -z-10 ${done ? 'text-accent' : 'text-border'}`}
    >
      <path
        d={`M${a} 0C${a} ${height / 2} ${b} ${height / 2} ${b} ${height}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={8}
        strokeDasharray={done ? undefined : '2 14'}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Every lesson on the student's course, in order down a winding road, with what is done and where to go on. */
export function Roadmap({ lessons }: { lessons: readonly Lesson[] }) {
  const marks = usePaperMarks((s) => s.marks);
  const load = usePaperMarks((s) => s.load);
  const [ready, setReady] = useState(false);
  useEffect(() => void load().finally(() => setReady(true)), [load]);
  const [place] = useState(readPlace);
  const solved = lessons.map((l) => solvedIn(l, marks));
  const done = solved.filter((n) => n === 2).length;
  const next = nextStop(lessons, marks, place);

  // Far down the road, open at the next stop rather than at the top.
  const nextRef = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const stop = nextRef.current;
    const page = stop?.closest('main');
    if (!ready || !stop || !page) return;
    if (stop.getBoundingClientRect().bottom > page.getBoundingClientRect().bottom) stop.scrollIntoView({ block: 'center' });
  }, [ready]);

  const sections = GCSE_SECTIONS.map(({ name, skills }) => ({
    name,
    stops: lessons.flatMap((lesson, i) => (skills.includes(lesson.skill) ? [{ lesson, i }] : [])),
  })).filter((s) => s.stops.length > 0);

  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-2 pb-8">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">{tr('Learn')}</h1>
        <LevelChip />
      </div>
      <p className="mt-1 text-sm text-muted">{tr('Later lessons build on earlier ones, but you can start anywhere.')}</p>
      <p className="mt-3 text-sm font-medium">{tr('{0} of {1} lessons done', done, lessons.length)}</p>
      <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-accent" style={{ width: `${(100 * done) / lessons.length}%` }} />
      </div>
      <div className="isolate mt-5">
        {sections.map(({ name, stops }) => (
          <section key={name} aria-label={name}>
            <div className="flex items-center" style={{ height: rem(SIGN) }}>
              <h2 className="rounded-lg border border-border bg-surface px-3 py-1.5 font-semibold">{name}</h2>
            </div>
            <ol>
              {stops.map(({ lesson, i }) => {
                const finished = solved[i] === 2;
                const isNext = ready && i === next;
                return (
                  <li key={lesson.id} className="relative" style={{ height: rem(ROW) }}>
                    {i < lessons.length - 1 && (
                      <Road from={lane(i)} to={lane(i + 1)} sign={lesson === stops.at(-1)!.lesson} done={finished} />
                    )}
                    <Link
                      ref={isNext ? nextRef : undefined}
                      to={`/learn?lesson=${lesson.id}`}
                      aria-current={isNext ? 'step' : undefined}
                      className="flex h-full items-center gap-3 rounded-2xl active:opacity-70"
                      style={{ paddingLeft: rem(lane(i)) }}
                    >
                      <span
                        className={`flex shrink-0 items-center justify-center rounded-full border-2 text-lg font-semibold ${
                          isNext
                            ? 'border-accent bg-accent text-accent-ink ring-4 ring-accent/25'
                            : finished
                              ? 'border-accent bg-surface text-accent'
                              : 'border-border bg-surface text-muted'
                        }`}
                        style={{ width: rem(STOP), height: rem(STOP) }}
                      >
                        {finished ? <span aria-hidden>✓</span> : i + 1}
                      </span>
                      <span className="min-w-0 flex-1 leading-snug">
                        <span className="block font-medium">{skillName(lesson.skill)}</span>
                        {isNext && (
                          <span className="block text-sm font-semibold text-accent">
                            {done === 0 && solved[i] === 0 ? tr('Start here') : tr('Continue')}
                          </span>
                        )}
                        {solved[i]! > 0 && !isNext && (
                          <span className={`block text-sm ${finished ? 'text-accent' : 'text-muted'}`}>
                            {finished ? tr('Done') : tr('{0}/{1} done', solved[i]!, 2)}
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
