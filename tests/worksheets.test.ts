import { describe, expect, it } from 'vitest';
import { ANY_COURSE, BOARD_IDS, courseChoices, GCSE_SKILLS, onCourse, type Course, type GcseSkill } from '@/data/levels/courses';
import { gcseTemplates } from '@/data/templates/gcse';
import { formatAnswer, formatQuantity, qty } from '@/engine/quantity';
import { instantiate, type CalcInstance } from '@/engine/template';
import {
  answerText,
  buildSheet,
  COUNTS,
  DEFAULT_OPTIONS,
  needsAvogadro,
  parseOptions,
  serialiseOptions,
  sheetVersion,
  skillsWithQuestions,
  templateOf,
  type SheetOptions,
} from '@/features/worksheets/worksheet';

const courses: Course[] = [ANY_COURSE, ...BOARD_IDS.flatMap(courseChoices)];
const options = (o: Partial<SheetOptions>): SheetOptions => ({ ...DEFAULT_OPTIONS, ...o });
const signature = (i: CalcInstance) =>
  [i.templateId, ...i.givens.map((g) => formatQuantity(g.q, g.sig)), ...i.masses.map((m) => m.formula)].join('|');

function check(o: SheetOptions, sheet: CalcInstance[]) {
  for (const inst of sheet) {
    const t = templateOf(inst);
    expect(
      t.skills!.every((s) => onCourse(o.course, s)),
      inst.key,
    ).toBe(true);
    expect(
      t.skills!.some((s) => o.skills.includes(s)),
      inst.key,
    ).toBe(true);
    // Every given is in the question's text, or listed beside it.
    const shown = inst.givens.filter((g) => inst.tagged.text.includes(`given=${g.key}}`)).length + inst.tagged.untold.length;
    expect(shown, inst.key).toBe(inst.givens.length);
  }
  expect(new Set(sheet.map(signature)).size).toBe(sheet.length);
  expect(new Set(sheet.map((i) => i.text)).size).toBe(sheet.length);
}

describe('buildSheet', () => {
  it('builds a valid sheet for every course and each of its topics', () => {
    for (const course of courses) {
      const skills = skillsWithQuestions(course);
      expect(skills.length).toBeGreaterThan(0);
      for (const skill of skills) {
        const o = options({ course, skills: [skill], count: 4 });
        const sheet = buildSheet(o);
        expect(sheet.length, `${course.board} ${skill}`).toBe(4);
        check(o, sheet);
      }
    }
  });

  it('lists only topics that are on the course and have a question', () => {
    for (const course of courses) {
      for (const s of GCSE_SKILLS) {
        const has = gcseTemplates.some((t) => t.skills!.includes(s) && t.skills!.every((x) => onCourse(course, x)));
        expect(skillsWithQuestions(course).includes(s), `${course.board} ${s}`).toBe(has);
      }
    }
  });

  it('gives the number asked for with every topic chosen, over many seeds', () => {
    for (let seed = 1; seed <= 20; seed++) {
      for (const count of COUNTS) {
        const o = options({ course: courses[seed % courses.length]!, skills: [...GCSE_SKILLS], count, seed });
        const sheet = buildSheet(o);
        expect(sheet.length).toBe(count);
        check(o, sheet);
      }
    }
  });

  it('is deterministic, and a new seed gives new numbers', () => {
    expect(buildSheet(DEFAULT_OPTIONS)).toEqual(buildSheet(DEFAULT_OPTIONS));
    expect(buildSheet(options({ seed: 2 })).map((i) => i.text)).not.toEqual(buildSheet(DEFAULT_OPTIONS).map((i) => i.text));
  });

  it('spreads the questions over the chosen topics', () => {
    const skills: GcseSkill[] = ['rf', 'yield', 'bond-energies'];
    for (let seed = 1; seed <= 10; seed++) {
      const sheet = buildSheet(options({ skills, count: 6, seed }));
      for (const s of skills) expect(sheet.filter((i) => templateOf(i).skills!.includes(s)).length, `${seed} ${s}`).toBe(2);
    }
  });

  it('repeats a question type only once all have been used', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const skills: GcseSkill[] = ['formula-mass'];
      const pool = gcseTemplates.filter((t) => t.skills!.includes('formula-mass'));
      const ids = buildSheet(options({ skills, count: 12, seed })).map((i) => i.templateId);
      const first = ids.slice(0, pool.length);
      expect(new Set(first).size).toBe(first.length);
    }
  });

  it('is empty with no topic, or none on the course', () => {
    expect(buildSheet(options({ skills: [] }))).toEqual([]);
    const course: Course = { board: 'aqa', higher: false, separate: false };
    expect(buildSheet(options({ course, skills: ['titration'] }))).toEqual([]);
  });

  it('agrees whether the Avogadro constant is taken as 6.02e23 or exactly', () => {
    let used = 0;
    for (let seed = 1; seed <= 40; seed++) {
      for (const inst of buildSheet(options({ skills: ['particles'], count: 12, seed }))) {
        if (!needsAvogadro(templateOf(inst))) continue;
        used++;
        for (const k of [6.02e23 / 6.02214076e23, 6.02214076e23 / 6.02e23]) {
          const other = qty(inst.expected.value * k, inst.expected.unit);
          expect(formatQuantity(other, 3), inst.key).toBe(formatQuantity(qty(inst.expected.value, inst.expected.unit), 3));
        }
      }
    }
    expect(used).toBeGreaterThan(0);
  });
});

describe('whole-number answers', () => {
  // The numbers each of these questions is built from.
  const whole: Record<string, number[]> = {
    'calc-gc-empirical-chloride': [2, 3, 4],
    'calc-gc-empirical-hydrocarbon': [1, 2, 3, 4],
    'calc-gc-molecular-formula': [2, 4, 6],
    'calc-gc-balance-combustion': [2, 5, 8],
    'calc-gc-water-of-crystallisation': [2, 5, 6, 7, 10],
  };

  it('prints the whole number the rounded data lead to, not 8.01', () => {
    for (const [id, numbers] of Object.entries(whole)) {
      const t = gcseTemplates.find((x) => x.id === id)!;
      for (let seed = 1; seed <= 500; seed++) {
        const r = instantiate(t, seed);
        if (!r.ok) continue;
        const printed = answerText(r.value);
        expect(numbers.map(String), r.value.text).toContain(printed);
        // The data shown still lead there: far closer to it than to the next whole number.
        expect(Math.abs(r.value.expected.value / Number(printed) - 1), r.value.text).toBeLessThan(0.01);
      }
    }
  });

  it('covers every question marked as having one', () => {
    for (const t of gcseTemplates) if (t.answer.unit === '1' && t.tolerance === 0.03) expect(Object.keys(whole)).toContain(t.id);
  });

  it('leaves other answers as they were', () => {
    for (const inst of buildSheet(DEFAULT_OPTIONS)) expect(answerText(inst)).toBe(formatAnswer(inst.expected));
  });
});

describe('the version in a link', () => {
  const sheet = buildSheet(DEFAULT_OPTIONS);

  it('is short, and the same for the same sheet', () => {
    expect(sheetVersion(sheet)).toMatch(/^[0-9a-z]{1,7}$/);
    expect(sheetVersion(buildSheet(DEFAULT_OPTIONS))).toBe(sheetVersion(sheet));
  });

  it('changes when a question, its answer or the order changes', () => {
    const [first, ...rest] = sheet;
    const edited = [
      [{ ...first!, text: `${first!.text} Show your working.` }, ...rest],
      [{ ...first!, expected: qty(first!.expected.value * 2, first!.expected.unit) }, ...rest],
      [...rest, first!],
      rest,
    ];
    for (const other of edited) expect(sheetVersion(other)).not.toBe(sheetVersion(sheet));
  });

  it('is not taken for one of the options', () => {
    expect(parseOptions(new URLSearchParams(`${serialiseOptions(DEFAULT_OPTIONS)}&v=abc`))).toEqual(DEFAULT_OPTIONS);
  });
});

describe('options in the query string', () => {
  const read = (q: string) => parseOptions(new URLSearchParams(q));

  it('round-trips, so a link carries the whole sheet', () => {
    const samples = [
      DEFAULT_OPTIONS,
      options({ skills: [] }),
      ...courses.map((course, i) => options({ course, skills: skillsWithQuestions(course), count: COUNTS[i % 5]!, seed: i + 1 })),
    ];
    for (const o of samples) expect(read(serialiseOptions(o))).toEqual(o);
  });

  it('uses the defaults when there is no query', () => {
    expect(read('')).toEqual(DEFAULT_OPTIONS);
  });

  it('falls back safely on unknown, duplicate and broken values', () => {
    expect(read('board=nope&tier=x&course=y&n=7&seed=-3&topics=rubbish,also')).toEqual(DEFAULT_OPTIONS);
    expect(read('n=1e1&seed=99999999999999999999')).toEqual(DEFAULT_OPTIONS);
    expect(read('%E0%A4%A=%&&&=&board=__proto__')).toEqual(DEFAULT_OPTIONS);
    expect(read('topics=rf,yield,rf,zzz&topics=heat&seed=5&seed=6')).toEqual(options({ skills: ['yield', 'rf'], seed: 5 }));
    // A board without tiers cannot be Foundation or Combined.
    expect(read('board=oxfordaqa&tier=foundation&course=combined').course).toEqual({ board: 'oxfordaqa', higher: true, separate: true });
    expect(read('board=aqa&tier=foundation&course=combined').course).toEqual({ board: 'aqa', higher: false, separate: false });
  });
});
