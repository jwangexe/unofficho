/** The GCSE level: which calculations each exam board's course includes, and the questions and formulas that follow from it. */
import { describe, expect, it } from 'vitest';
import { formulaInScope, LEVEL_IDS, LEVELS } from '@/data/levels';
import {
  ANY_COURSE,
  BOARD_IDS,
  BOARDS,
  changeBoard,
  courseChoices,
  courseFormula,
  GCSE_FORMULAS,
  GCSE_SKILLS,
  onCourse,
  readCourse,
  skillName,
  type Course,
} from '@/data/levels/courses';
import { weightedPool } from '@/data/levels/pool';
import { CALC_TEMPLATES, PROBLEMS } from '@/data/templates';
import { filterPool } from '@/features/calc/filters';
import { isFormulaNode } from '@/engine/graph';

/** A copy of the table in the design document, checked there against each specification. */
const TABLE = `
| Calculation | AQA | Edexcel | OCR A | OCR B | Eduqas | WJEC Double | WJEC Chem | CCEA | Cambridge | Edexcel IGCSE | OxfordAQA |
| Formula mass | F | F | F | F | F | F | F | F | F | F | F |
| Atomic mass from isotopes | F | H | – | – | – | – | H | F | H | F | – |
| Percentage by mass | F | – | – | – | – | F | F | F | H | – | F |
| Moles and mass | H | H | H | H | H | H | H | F | H | F | F |
| Number of particles | H | H | H | H | H | – | H | – | H | – | F |
| Empirical formula from masses | – | F | – | – | H | H | H | H | H | F | F |
| Molecular formula | – | F | – | – | – | – | – | – | H | F | F |
| Reacting masses | H | F | H/S | H | H | H | H | H | F | F | F |
| Limiting reactant | H | H | H | H | H | – | – | H | H | – | – |
| Balancing from masses | H | H | H | H | H | – | – | – | – | – | – |
| Concentration, g/dm³ | F | F | H | H | H | – | – | H | H | – | F |
| Concentration, mol/dm³ | HS | HS | HS | H | H | – | H | H | H | S | F |
| Titration | HS | HS | HS | HS | H | – | H | H | H | S | F |
| Gas volume, 24 dm³ | HS | HS | HS | HS | H | – | – | H | H | S | F |
| Percentage yield | S | S | S | S | F | – | F | F | H | F | – |
| Atom economy | S | S | S | S | F | – | – | F | – | – | – |
| Bond energies | H | H | H | H | H | F | F | F | H | S | F |
| Mean rate | F | F | F | F | F | H | H | – | – | – | F |
| Rate as 1 ÷ time | – | – | – | – | – | – | – | F | – | – | – |
| Rf value | F | F | F | F | F | F | F | F | H | F | F |
| Heat, Q = mcΔT | – | – | – | – | – | – | – | – | – | F | F |
| Molar enthalpy change | – | – | – | – | – | – | – | – | – | F | – |
| Water of crystallisation | – | – | – | – | F | – | – | F | – | F | – |
| Percentage purity | – | – | – | – | – | – | – | – | H | – | – |
| Solubility, g per 100 g | – | – | – | – | – | – | – | F | – | S | – |
`;

const rows = TABLE.trim()
  .split('\n')
  .map((l) =>
    l
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim()),
  );
const ON: Record<string, (higher: boolean, separate: boolean) => boolean> = {
  F: () => true,
  H: (higher) => higher,
  S: (_, separate) => separate,
  HS: (higher, separate) => higher && separate,
  'H/S': (higher, separate) => higher || separate,
  '–': () => false,
};

/** Every course that can be chosen: each board, at each tier and course it has. */
const COURSES: Course[] = BOARD_IDS.flatMap((board) => courseChoices(board));
const name = (c: Course) => `${c.board} ${c.higher ? 'Higher' : 'Foundation'} ${c.separate ? 'Chemistry' : 'Combined'}`;
const gcse = CALC_TEMPLATES.filter((t) => t.levels.includes('gcse'));
const pool = (course: Course) => weightedPool(gcse, { level: 'gcse', includeEasier: true, course }).map((x) => x.item);

describe('course data', () => {
  it('has the boards and calculations of the table, in its order', () => {
    expect(BOARD_IDS.map((b) => BOARDS[b].short)).toEqual(rows[0]!.slice(1));
    expect(GCSE_SKILLS.map(skillName)).toEqual(rows.slice(1).map((r) => r[0]));
  });

  it('matches the table for every board, tier and course', () => {
    rows.slice(1).forEach((row, i) =>
      BOARD_IDS.forEach((board, j) => {
        for (const higher of [false, true])
          for (const separate of [false, true])
            expect(onCourse({ board, higher, separate }, GCSE_SKILLS[i]!), `${board} ${row[0]} ${higher} ${separate}`).toBe(
              ON[row[j + 1]!]!(higher, separate),
            );
      }),
    );
  });

  it('"Not sure" includes everything', () => {
    for (const s of GCSE_SKILLS) expect(onCourse(ANY_COURSE, s)).toBe(true);
  });

  it('offers a tier or a course only where the board has them', () => {
    expect(courseChoices('aqa')).toHaveLength(4);
    expect(courseChoices('ocr-a')).toHaveLength(4);
    expect(courseChoices('ccea')).toHaveLength(2);
    expect(courseChoices('edexcel-igcse')).toHaveLength(2);
    expect(courseChoices('oxfordaqa')).toHaveLength(1);
  });

  it('changing board keeps the tier and course where the new board has them, else goes to Higher and Chemistry', () => {
    const aqa: Course = { board: 'aqa', higher: false, separate: false };
    expect(changeBoard(aqa, 'edexcel')).toEqual({ board: 'edexcel', higher: false, separate: false });
    expect(changeBoard(aqa, 'eduqas')).toEqual({ board: 'eduqas', higher: false, separate: true });
    expect(changeBoard(aqa, 'oxfordaqa')).toEqual({ board: 'oxfordaqa', higher: true, separate: true });
    expect(changeBoard(aqa, null)).toEqual(ANY_COURSE);
  });

  it('reads a stored course, and falls back to "Not sure" for anything it does not know', () => {
    const c: Course = { board: 'aqa', higher: false, separate: true };
    expect(readCourse(JSON.parse(JSON.stringify(c)))).toEqual(c);
    for (const bad of [undefined, null, 'aqa', { board: 'nope' }, { board: 'aqa', higher: 'yes' }])
      expect(readCourse(bad)).toEqual(ANY_COURSE);
  });
});

describe('questions follow the course', () => {
  it('every GCSE question names its calculation types, and every type has a question', () => {
    for (const t of gcse) {
      expect(t.levels, t.id).toEqual(['gcse']);
      expect(t.skills?.length, t.id).toBeGreaterThan(0);
    }
    for (const s of GCSE_SKILLS)
      expect(
        gcse.some((t) => t.skills!.includes(s)),
        s,
      ).toBe(true);
    for (const t of [...CALC_TEMPLATES, ...PROBLEMS]) if (!t.levels.includes('gcse')) expect(t.skills, t.id).toBeUndefined();
  });

  it('every type on a course has a question there', () => {
    for (const c of COURSES)
      for (const s of GCSE_SKILLS.filter((x) => onCourse(c, x)))
        expect(
          pool(c).some((t) => t.skills!.includes(s)),
          `${name(c)}: ${s}`,
        ).toBe(true);
  });

  it('no question needs a type or a formula outside the course', () => {
    for (const c of COURSES)
      for (const t of pool(c)) {
        for (const s of t.skills!) expect(onCourse(c, s), `${name(c)}: ${t.id} needs ${s}`).toBe(true);
        for (const n of t.reference.filter(isFormulaNode))
          expect(courseFormula(c, n.formula), `${name(c)}: ${t.id} needs ${n.formula}`).toBe(true);
      }
  });

  it('every course has enough questions, with Exam on too', () => {
    for (const c of COURSES) {
      expect(pool(c).length, name(c)).toBeGreaterThanOrEqual(6);
      expect(
        weightedPool(filterPool('feed', 'gcse', true), { level: 'gcse', includeEasier: true, course: c }).length,
        name(c),
      ).toBeGreaterThanOrEqual(6);
    }
    expect(pool(ANY_COURSE)).toHaveLength(gcse.length);
  });
});

describe('GCSE beside the other levels', () => {
  it('GCSE questions are warm-ups at A-Level only', () => {
    const count = (level: (typeof LEVEL_IDS)[number]) =>
      weightedPool(CALC_TEMPLATES, { level, includeEasier: true }).filter((x) => x.item.levels.includes('gcse')).length;
    expect(count('alevel')).toBe(gcse.length);
    for (const l of ['c3l6', 'ukcho1', 'ukcho2', 'icho'] as const) expect(count(l), l).toBe(0);
  });

  it('formulas written for GCSE stay out of the other levels’ lists', () => {
    expect(formulaInScope('gcse', 'gas-volume')).toBe(true);
    for (const l of LEVEL_IDS.filter((x) => x !== 'gcse')) expect(formulaInScope(l, 'gas-volume'), l).toBe(false);
    expect(formulaInScope('icho', 'moles-mass')).toBe(true);
  });

  it('the level’s formulas are the ones some calculation type uses', () => {
    expect([...(LEVELS.gcse.formulas as string[])].sort()).toEqual(Object.keys(GCSE_FORMULAS).sort());
  });
});
