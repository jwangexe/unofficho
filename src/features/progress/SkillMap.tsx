/** The GCSE knowledge map: what to work on next, and how each skill on the student's course is going. */
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { skillName, type Course, type GcseSkill } from '@/data/levels/courses';
import { buildsOn, skillStages } from '@/data/levels/skillMap';
import { tr } from '@/i18n';
import type { Attempt } from '@/storage/db';
import { useLevelStore } from '../level/store';
import { heldBack, judgeSkills, nextSkill, practiseSkillHref, type SkillState, type SkillStatus } from './skills';

const STATUS_COLOUR: Record<SkillStatus, string> = { gap: 'text-bad', middle: 'text-warn', secure: 'text-good', unknown: 'text-muted' };

function statusName(status: SkillStatus): string {
  switch (status) {
    case 'gap':
      return tr('Gap');
    case 'middle':
      return tr('Getting there');
    case 'secure':
      return tr('Secure');
    case 'unknown':
      return tr('Not enough yet');
  }
}

/** Some names have a comma in them. */
const list = (skills: readonly GcseSkill[]) => skills.map(skillName).join('; ');

const practise = 'inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold active:opacity-70';

function Next({ states, course }: { states: ReadonlyMap<GcseSkill, SkillState>; course: Course }) {
  const next = nextSkill(states, course);
  if (!next) {
    const judged = [...states.values()].some((s) => s.status !== 'unknown');
    return (
      <>
        <h3 className="font-semibold">{judged ? tr('No clear gaps') : tr('Nothing to show yet')}</h3>
        <p className="mt-1 text-sm">
          {judged ? tr('Keep going with mixed questions.') : tr('Answer some GCSE calculations and this map fills in.')}
        </p>
      </>
    );
  }
  const later = heldBack(next, states, course);
  return (
    <>
      <h3 className="font-semibold">{tr('Work on {0} next', skillName(next))}</h3>
      <p className="mt-1 text-sm">
        {later.length > 4
          ? tr('These build on it and are not secure yet: {0}, and {1} more.', list(later.slice(0, 3)), later.length - 3)
          : later.length
            ? tr('These build on it and are not secure yet: {0}.', list(later))
            : tr('It is the earliest gap on your map.')}
      </p>
      <Link to={practiseSkillHref(next, course)} className={`${practise} mt-3 bg-accent text-accent-ink`}>
        {tr('Practise it')}
      </Link>
    </>
  );
}

function Skill({ skill, state, course }: { skill: GcseSkill; state: SkillState; course: Course }) {
  const [open, setOpen] = useState(false);
  const { status, right, of, questions, unclear } = state;
  const before = buildsOn(skill, course);
  const id = `skill-${skill}`;
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center gap-3 py-2 text-left active:opacity-70"
      >
        <span className="min-w-0 flex-1">{skillName(skill)}</span>
        <span className={`max-w-[45%] text-right text-sm font-medium ${STATUS_COLOUR[status]}`}>{statusName(status)}</span>
        <span aria-hidden className={`text-muted transition-transform ${open ? 'rotate-90' : ''}`}>
          ›
        </span>
      </button>
      <div id={id} hidden={!open} className="space-y-1 pt-1 pb-3 text-sm">
        <p>
          {of === 0
            ? tr('No answers yet.')
            : questions === 1
              ? tr('{0} of {1} right, across 1 question', right, of)
              : tr('{0} of {1} right, across {2} questions', right, of, questions)}
        </p>
        {status === 'unknown' && of >= 4 && (
          <p>
            {unclear
              ? tr('Some questions that also need this skill went wrong for a reason the app could not tell.')
              : tr('Try a different question on this skill too.')}
          </p>
        )}
        <p className="text-muted">
          {before.length ? tr('Builds on: {0}.', list(before)) : tr('A starting point: nothing comes before it.')}
        </p>
        <Link to={practiseSkillHref(skill, course)} className={`${practise} mt-1 bg-surface-2`}>
          {tr('Practise {0}', skillName(skill))}
        </Link>
      </div>
    </li>
  );
}

export function SkillMap({ attempts }: { attempts: readonly Attempt[] }) {
  const course = useLevelStore((s) => s.course);
  const states = useMemo(() => judgeSkills(attempts, course), [attempts, course]);
  const title = tr('Knowledge map');
  return (
    <section className="mb-4 rounded-2xl bg-surface p-4" aria-label={title}>
      <h2 className="font-semibold">{title}</h2>
      <p className="mb-3 text-xs text-muted">
        {tr('Later skills build on earlier ones. Each is judged on your latest answers, once there are at least 4.')}
      </p>
      <div className="rounded-xl border border-border p-3">
        <Next states={states} course={course} />
      </div>
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6">
        {skillStages(course).map((skills, i) => (
          <div key={i} className="mt-4">
            <h3 className="text-sm font-semibold text-muted">{i === 0 ? tr('Starting points') : tr('Stage {0}', i + 1)}</h3>
            <ul className="divide-y divide-border">
              {skills.map((s) => (
                <Skill key={s} skill={s} state={states.get(s)!} course={course} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
