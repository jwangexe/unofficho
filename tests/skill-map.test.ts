/** The GCSE knowledge map: what builds on what, and what a student's answers say about each skill. */
import { describe, expect, it } from 'vitest';
import { ANY_COURSE, BOARD_IDS, courseChoices, GCSE_SKILLS, onCourse, type Course, type GcseSkill } from '@/data/levels/courses';
import { allBefore, buildsOn, BUILDS_ON, skillStages } from '@/data/levels/skillMap';
import { gcseTemplates } from '@/data/templates/gcse';
import { evidenceFrom, heldBack, judgeSkills, nextSkill, practiseSkillHref, questionsFor } from '@/features/progress/skills';
import type { Attempt } from '@/storage/db';

const COURSES: Course[] = [ANY_COURSE, ...BOARD_IDS.flatMap(courseChoices)];
const AQA_FOUNDATION: Course = { board: 'aqa', higher: false, separate: false };
const EDEXCEL_FOUNDATION: Course = { board: 'edexcel', higher: false, separate: true };

let clock = 0;
const attempt = (id: string, score: number, meta?: Record<string, unknown>): Attempt => ({
  itemId: `calc:calc-gc-${id}`,
  section: 'calc',
  topic: 'stoich',
  ts: ++clock,
  score,
  ...(meta && { meta }),
});
const right = (id: string, meta = {}) => attempt(id, 1, { revealed: false, mistakes: [], ...meta });
const wrong = (id: string, meta = {}) => attempt(id, 0, { revealed: false, mistakes: [], ...meta });
const times = (n: number, make: () => Attempt) => Array.from({ length: n }, make);
/** What one answer says: "+moles-mass" is a success, "-moles-mass" a failure, "?moles-mass" a miss that may be down to it. */
const says = (a: Attempt) =>
  [...evidenceFrom([a])].flatMap(([skill, list]) => list.map((e) => `${e.right === null ? '?' : e.right ? '+' : '-'}${skill}`));
const state = (attempts: Attempt[], skill: GcseSkill, course = ANY_COURSE) => judgeSkills(attempts, course).get(skill)!;

describe('the map', () => {
  it('has no cycles, and nothing builds on itself', () => {
    const visit = (s: GcseSkill, path: GcseSkill[]): void => {
      expect(path, [...path, s].join(' > ')).not.toContain(s);
      for (const p of BUILDS_ON[s]) visit(p, [...path, s]);
    };
    for (const s of GCSE_SKILLS) visit(s, []);
  });

  it('agrees with the questions: of two skills used together, one builds on the other, or a third skill there builds on both', () => {
    const apart = new Set<string>();
    for (const { skills = [] } of gcseTemplates) {
      const related = (a: GcseSkill, b: GcseSkill) => skills.some((s) => [a, b].every((x) => x === s || allBefore(s).has(x)));
      for (const a of skills) for (const b of skills) if (a < b && !related(a, b)) apart.add(`${a} + ${b}`);
    }
    // One gas question starts from a mass and an equation, but the other two need neither.
    expect([...apart]).toEqual(['gas-volume + reacting-masses']);
  });

  it('looks through a skill the course leaves out', () => {
    expect(buildsOn('reacting-masses')).toEqual(['moles-mass']);
    // Edexcel Foundation has reacting masses without moles.
    expect(buildsOn('reacting-masses', EDEXCEL_FOUNDATION)).toEqual(['formula-mass']);
    expect([...allBefore('molecular', EDEXCEL_FOUNDATION)]).toEqual(['empirical', 'formula-mass']);
  });

  it('puts every skill on the course in one stage, after all it builds on', () => {
    for (const course of COURSES) {
      const stages = skillStages(course);
      expect(stages.flat().sort()).toEqual(GCSE_SKILLS.filter((s) => onCourse(course, s)).sort());
      stages.forEach((list, i) => {
        expect(list.length).toBeGreaterThan(0);
        for (const s of list) for (const p of allBefore(s, course)) expect(stages.slice(0, i).flat(), `${p} before ${s}`).toContain(p);
      });
    }
  });
});

describe('evidence', () => {
  it('counts a right answer for every skill of the question, unless the solution was shown', () => {
    expect(says(right('limiting-acid'))).toEqual(['+limiting', '+reacting-masses', '+moles-mass']);
    expect(says(right('limiting-acid', { revealed: true }))).toEqual([]);
  });

  it('counts a typed mistake against the skill it names, once, and no other', () => {
    const ratio = { type: 'ratio', step: 'need', skill: 'reacting-masses' };
    expect(says(wrong('limiting-acid', { mistakes: [ratio] }))).toEqual(['-reacting-masses']);
    expect(says(wrong('limiting-acid', { mistakes: [ratio, { ...ratio, type: 'concept' }] }))).toEqual(['-reacting-masses']);
    expect(says(wrong('limiting-acid', { mistakes: [ratio, { type: 'concept', skill: 'limiting' }] }))).toEqual([
      '-reacting-masses',
      '-limiting',
    ]);
  });

  it('blames the only skill for a typed mistake that names none, such as cm³ left as they are', () => {
    expect(says(wrong('mass-from-moles', { mistakes: [{ type: 'units' }] }))).toEqual(says(wrong('mass-from-moles', {})));
    expect(says(wrong('mass-from-moles', { mistakes: [{ type: 'arithmetic' }] }))).toEqual([]);
  });
  it('does not count an arithmetic slip', () => {
    expect(says(wrong('mass-from-moles', { mistakes: [{ type: 'arithmetic', skill: 'moles-mass' }] }))).toEqual([]);
  });

  it('counts an unexplained wrong answer against the main skill, and as a doubt about the others, unless the answer was in the working', () => {
    expect(says(wrong('mass-from-moles'))).toEqual(['-moles-mass']);
    expect(says(wrong('mass-from-moles', { solved: true }))).toEqual([]);
    const unexplained = ['-limiting', '?reacting-masses', '?moles-mass'];
    expect(says(wrong('limiting-acid'))).toEqual(unexplained);
    expect(says(wrong('limiting-acid', { mistakes: [{ type: 'units' }] }))).toEqual(unexplained);
    expect(says(wrong('limiting-acid', { solved: true }))).toEqual([]);
  });

  it('reads answers from before mistakes were saved, and ignores what it does not know', () => {
    expect(says(attempt('mass-from-moles', 0, { revealed: false, diagnoses: [] }))).toEqual(['-moles-mass']);
    expect(says(attempt('mass-from-moles', 1))).toEqual(['+moles-mass']);
    expect(says(attempt('limiting-acid', 0))).toEqual(says(wrong('limiting-acid')));
    expect(says(attempt('no-such-question', 1))).toEqual([]);
    expect(says({ ...right('mass-from-moles'), itemId: 'calc:calc-nernst' })).toEqual([]);
    expect(says({ ...right('mass-from-moles'), itemId: 'reagent:nabh4', section: 'reagents' })).toEqual([]);
    for (const mistakes of ['x', [null], [{ type: 'concept', skill: 'magic' }]])
      expect(says(wrong('limiting-acid', { mistakes })), JSON.stringify(mistakes)).toEqual(says(wrong('limiting-acid')));
  });
});

describe('judging a skill', () => {
  const mixed = (r: number, w: number) => [
    ...times(w, () => wrong('mass-from-moles')),
    ...times(r - 1, () => right('mass-from-moles')),
    right('moles-from-mass'),
  ];

  it('needs 4 pieces of evidence, from 2 questions', () => {
    expect(state(mixed(3, 0), 'moles-mass').status).toBe('unknown');
    expect(state(mixed(4, 0), 'moles-mass')).toEqual({ status: 'secure', right: 4, of: 4, questions: 2, unclear: 0 });
    expect(
      state(
        times(6, () => right('mass-from-moles')),
        'moles-mass',
      ).status,
    ).toBe('unknown');
    expect(state([], 'moles-mass')).toEqual({ status: 'unknown', right: 0, of: 0, questions: 0, unclear: 0 });
  });

  it('accepts one question where the course has only one for the skill', () => {
    const [only, ...others] = questionsFor('purity', ANY_COURSE);
    expect(others).toEqual([]);
    expect(only!.id).toBe('calc-gc-purity');
    expect(
      state(
        times(4, () => wrong('purity')),
        'purity',
      ).status,
    ).toBe('gap');
  });

  it('is a gap under half, getting there to 79%, and secure from 80%', () => {
    expect(state(mixed(4, 6), 'moles-mass').status).toBe('gap');
    expect(state(mixed(5, 5), 'moles-mass').status).toBe('middle');
    expect(state(mixed(7, 2), 'moles-mass').status).toBe('middle');
    expect(state(mixed(4, 1), 'moles-mass').status).toBe('secure');
  });

  it('uses the latest 10, whatever order they are stored in', () => {
    const attempts = [
      ...times(8, () => wrong('mass-from-moles')),
      ...times(5, () => right('mass-from-moles')),
      ...times(5, () => right('mr-from-moles')),
    ];
    expect(state(attempts.reverse(), 'moles-mass')).toEqual({ status: 'secure', right: 10, of: 10, questions: 2, unclear: 0 });
  });

  it('does not call a skill secure when most questions that need it go wrong without a reason', () => {
    const ids = ['titration-one-to-one', 'titration-two-to-one'].filter((id) => gcseTemplates.some((t) => t.id === `calc-gc-${id}`));
    const [a, b = a] = ids.length > 1 ? ids : questionsFor('titration', ANY_COURSE).map((t) => t.id.replace('calc-gc-', ''));
    const answers = Array.from({ length: 20 }, (_, i) => (i % 5 === 4 ? right : wrong)(i % 2 ? a! : b!));
    expect(state(answers, 'titration').status).toBe('gap');
    // The four right answers did use concentrations, but the sixteen misses may be down to them.
    expect(state(answers, 'conc-mol').status).toBe('unknown');
    expect(state(answers, 'conc-mol').unclear).toBeGreaterThan(0);
  });

  it('keeps its verdict when more of one question is practised', () => {
    const before = [...times(4, () => right('mass-from-moles')), ...times(4, () => right('moles-from-mass'))];
    expect(state([...before, ...times(10, () => right('mass-from-moles'))], 'moles-mass').status).toBe('secure');
  });

  it('judges only the skills on the course', () => {
    expect([...judgeSkills([], AQA_FOUNDATION).keys()].sort()).toEqual(GCSE_SKILLS.filter((s) => onCourse(AQA_FOUNDATION, s)).sort());
  });
});

describe('what to work on next', () => {
  const formulaMassGap = () => [...times(3, () => wrong('mr-nitrate')), wrong('mr-sulfate')];
  const limitingGap = () => {
    const meta = { mistakes: [{ type: 'concept', skill: 'limiting' }] };
    return [...times(3, () => wrong('limiting-acid', meta)), wrong('limiting-thermite', meta)];
  };
  const next = (attempts: Attempt[], course = ANY_COURSE) => nextSkill(judgeSkills(attempts, course), course);

  it('is the earliest gap, even with a skill between that is not judged', () => {
    expect(next(limitingGap())).toBe('limiting');
    expect(next([...limitingGap(), ...formulaMassGap()])).toBe('formula-mass');
  });

  it('is nothing without a gap', () => {
    expect(next([])).toBeUndefined();
    expect(next([right('mr-nitrate'), right('mr-sulfate'), right('mr-nitrate'), right('mr-sulfate')])).toBeUndefined();
  });

  it('names what builds on it and is not secure yet, on the course', () => {
    const states = judgeSkills(
      [right('percent-oxygen'), right('percent-oxygen'), right('nitrogen-in-fertiliser'), right('nitrogen-in-fertiliser')],
      AQA_FOUNDATION,
    );
    expect(states.get('percentage-by-mass')!.status).toBe('secure');
    expect(heldBack('formula-mass', states, AQA_FOUNDATION)).toEqual([]);
    expect(heldBack('reacting-masses', judgeSkills([], ANY_COURSE), ANY_COURSE)).toEqual(['limiting', 'yield']);
  });
});

describe('practising a skill', () => {
  it('offers every question for it on the course, the ones with fewest skills first', () => {
    for (const course of COURSES)
      for (const s of GCSE_SKILLS.filter((x) => onCourse(course, x))) {
        const list = questionsFor(s, course);
        expect(list.length, s).toBeGreaterThan(0);
        expect(list.map((t) => t.skills!.length)).toEqual(list.map((t) => t.skills!.length).sort((a, b) => a - b));
        for (const t of list) for (const x of t.skills!) expect(onCourse(course, x)).toBe(true);
      }
    const params = new URLSearchParams(practiseSkillHref('gas-volume', ANY_COURSE).split('?')[1]);
    expect(params.get('ids')!.split(',')).toEqual([
      'calc:calc-gc-gas-volume-from-moles',
      'calc:calc-gc-moles-from-gas-volume',
      'calc:calc-gc-gas-volume-from-mass',
    ]);
    expect(params.get('label')).toBe('Gas volume, 24 dm³');
    // Feed deals any question; another saved mode could leave some out.
    expect(params.get('mode')).toBe('feed');
  });
});
