/**
 * GCSE and IGCSE courses: which calculations each exam board's specification asks for, by tier and course. The board's
 * column decides which GCSE questions and formulas a student sees. The table, and what was read to make it, is in
 * docs/superpowers/specs/2026-12-22-gcse-level-design.md; tests/gcse.test.ts checks this file against a copy.
 */

/** Calculation types, in the order of the table. */
const SKILL_NAMES = {
  'formula-mass': 'Formula mass',
  isotopes: 'Atomic mass from isotopes',
  'percentage-by-mass': 'Percentage by mass',
  'moles-mass': 'Moles and mass',
  particles: 'Number of particles',
  empirical: 'Empirical formula from masses',
  molecular: 'Molecular formula',
  'reacting-masses': 'Reacting masses',
  limiting: 'Limiting reactant',
  balancing: 'Balancing from masses',
  'conc-mass': 'Concentration, g/dm³',
  'conc-mol': 'Concentration, mol/dm³',
  titration: 'Titration',
  'gas-volume': 'Gas volume, 24 dm³',
  yield: 'Percentage yield',
  'atom-economy': 'Atom economy',
  'bond-energies': 'Bond energies',
  'mean-rate': 'Mean rate',
  'rate-from-time': 'Rate as 1 ÷ time',
  rf: 'Rf value',
  heat: 'Heat, Q = mcΔT',
  'molar-enthalpy': 'Molar enthalpy change',
  water: 'Water of crystallisation',
  purity: 'Percentage purity',
  solubility: 'Solubility, g per 100 g',
} as const;
export type GcseSkill = keyof typeof SKILL_NAMES;
export const GCSE_SKILLS = Object.keys(SKILL_NAMES) as readonly GcseSkill[];
export const skillName = (s: GcseSkill): string => SKILL_NAMES[s];

/**
 * Who a calculation is for: everyone (F), Higher tier (H), Chemistry but not Combined (S), Higher tier Chemistry (HS), or
 * Higher tier and also Chemistry at either tier (H/S). A type that is left out is not on the specification.
 */
export type Reach = 'F' | 'H' | 'S' | 'HS' | 'H/S';

interface Board {
  /** In the picker. */
  name: string;
  /** In the guide's table. */
  short: string;
  /** What the lower and upper tier are called. Left out for a board without tiers. */
  tiers?: readonly [string, string];
  skills: Partial<Record<GcseSkill, Reach>>;
}

const TIERS = ['Foundation', 'Higher'] as const;

const BOARD_DATA = {
  aqa: {
    name: 'AQA',
    short: 'AQA',
    tiers: TIERS,
    skills: {
      'formula-mass': 'F',
      isotopes: 'F',
      'percentage-by-mass': 'F',
      'moles-mass': 'H',
      particles: 'H',
      'reacting-masses': 'H',
      limiting: 'H',
      balancing: 'H',
      'conc-mass': 'F',
      'conc-mol': 'HS',
      titration: 'HS',
      'gas-volume': 'HS',
      yield: 'S',
      'atom-economy': 'S',
      'bond-energies': 'H',
      'mean-rate': 'F',
      rf: 'F',
    },
  },
  edexcel: {
    name: 'Edexcel',
    short: 'Edexcel',
    tiers: TIERS,
    skills: {
      'formula-mass': 'F',
      isotopes: 'H',
      'moles-mass': 'H',
      particles: 'H',
      empirical: 'F',
      molecular: 'F',
      'reacting-masses': 'F',
      limiting: 'H',
      balancing: 'H',
      'conc-mass': 'F',
      'conc-mol': 'HS',
      titration: 'HS',
      'gas-volume': 'HS',
      yield: 'S',
      'atom-economy': 'S',
      'bond-energies': 'H',
      'mean-rate': 'F',
      rf: 'F',
    },
  },
  'ocr-a': {
    name: 'OCR A (Gateway)',
    short: 'OCR A',
    tiers: TIERS,
    skills: {
      'formula-mass': 'F',
      'moles-mass': 'H',
      particles: 'H',
      'reacting-masses': 'H/S',
      limiting: 'H',
      balancing: 'H',
      'conc-mass': 'H',
      'conc-mol': 'HS',
      titration: 'HS',
      'gas-volume': 'HS',
      yield: 'S',
      'atom-economy': 'S',
      'bond-energies': 'H',
      'mean-rate': 'F',
      rf: 'F',
    },
  },
  'ocr-b': {
    name: 'OCR B (Twenty First Century)',
    short: 'OCR B',
    tiers: TIERS,
    skills: {
      'formula-mass': 'F',
      'moles-mass': 'H',
      particles: 'H',
      'reacting-masses': 'H',
      limiting: 'H',
      balancing: 'H',
      'conc-mass': 'H',
      'conc-mol': 'H',
      titration: 'HS',
      'gas-volume': 'HS',
      yield: 'S',
      'atom-economy': 'S',
      'bond-energies': 'H',
      'mean-rate': 'F',
      rf: 'F',
    },
  },
  eduqas: {
    name: 'Eduqas',
    short: 'Eduqas',
    tiers: TIERS,
    skills: {
      'formula-mass': 'F',
      'moles-mass': 'H',
      particles: 'H',
      empirical: 'H',
      'reacting-masses': 'H',
      limiting: 'H',
      balancing: 'H',
      'conc-mass': 'H',
      'conc-mol': 'H',
      titration: 'H',
      'gas-volume': 'H',
      yield: 'F',
      'atom-economy': 'F',
      'bond-energies': 'H',
      'mean-rate': 'F',
      rf: 'F',
      water: 'F',
    },
  },
  'wjec-double': {
    name: 'WJEC The Sciences (Double Award)',
    short: 'WJEC Double',
    tiers: TIERS,
    skills: {
      'formula-mass': 'F',
      'percentage-by-mass': 'F',
      'moles-mass': 'H',
      empirical: 'H',
      'reacting-masses': 'H',
      'bond-energies': 'F',
      'mean-rate': 'H',
      rf: 'F',
    },
  },
  // TODO(verify): remove once the last exams for this GCSE have been sat.
  'wjec-chemistry': {
    name: 'WJEC GCSE Chemistry',
    short: 'WJEC Chem',
    tiers: TIERS,
    skills: {
      'formula-mass': 'F',
      isotopes: 'H',
      'percentage-by-mass': 'F',
      'moles-mass': 'H',
      particles: 'H',
      empirical: 'H',
      'reacting-masses': 'H',
      'conc-mol': 'H',
      titration: 'H',
      yield: 'F',
      'bond-energies': 'F',
      'mean-rate': 'H',
      rf: 'F',
    },
  },
  ccea: {
    name: 'CCEA',
    short: 'CCEA',
    tiers: TIERS,
    skills: {
      'formula-mass': 'F',
      isotopes: 'F',
      'percentage-by-mass': 'F',
      'moles-mass': 'F',
      empirical: 'H',
      'reacting-masses': 'H',
      limiting: 'H',
      'conc-mass': 'H',
      'conc-mol': 'H',
      titration: 'H',
      'gas-volume': 'H',
      yield: 'F',
      'atom-economy': 'F',
      'bond-energies': 'F',
      'rate-from-time': 'F',
      rf: 'F',
      water: 'F',
      solubility: 'F',
    },
  },
  cambridge: {
    name: 'Cambridge IGCSE',
    short: 'Cambridge',
    tiers: ['Core', 'Extended'],
    skills: {
      'formula-mass': 'F',
      isotopes: 'H',
      'percentage-by-mass': 'H',
      'moles-mass': 'H',
      particles: 'H',
      empirical: 'H',
      molecular: 'H',
      'reacting-masses': 'F',
      limiting: 'H',
      'conc-mass': 'H',
      'conc-mol': 'H',
      titration: 'H',
      'gas-volume': 'H',
      yield: 'H',
      'bond-energies': 'H',
      rf: 'H',
      purity: 'H',
    },
  },
  'edexcel-igcse': {
    name: 'Edexcel International GCSE',
    short: 'Edexcel IGCSE',
    skills: {
      'formula-mass': 'F',
      isotopes: 'F',
      'moles-mass': 'F',
      empirical: 'F',
      molecular: 'F',
      'reacting-masses': 'F',
      'conc-mol': 'S',
      titration: 'S',
      'gas-volume': 'S',
      yield: 'F',
      'bond-energies': 'S',
      rf: 'F',
      heat: 'F',
      'molar-enthalpy': 'F',
      water: 'F',
      solubility: 'S',
    },
  },
  oxfordaqa: {
    name: 'OxfordAQA International GCSE',
    short: 'OxfordAQA',
    skills: {
      'formula-mass': 'F',
      'percentage-by-mass': 'F',
      'moles-mass': 'F',
      particles: 'F',
      empirical: 'F',
      molecular: 'F',
      'reacting-masses': 'F',
      'conc-mass': 'F',
      'conc-mol': 'F',
      titration: 'F',
      'gas-volume': 'F',
      'bond-energies': 'F',
      'mean-rate': 'F',
      rf: 'F',
      heat: 'F',
    },
  },
} as const satisfies Record<string, Board>;

export type BoardId = keyof typeof BOARD_DATA;
export const BOARDS: Readonly<Record<BoardId, Board>> = BOARD_DATA;
export const BOARD_IDS = Object.keys(BOARD_DATA) as readonly BoardId[];

/** A student's course. `board: null` is "Not sure", which includes everything. */
export interface Course {
  board: BoardId | null;
  /** Higher (or Extended) tier. True for a board without tiers. */
  higher: boolean;
  /** Chemistry on its own, not Combined Science. True for a board that does not mark the difference. */
  separate: boolean;
}
export const ANY_COURSE: Course = { board: null, higher: true, separate: true };

/** Whether a board's specification marks content for Chemistry but not Combined. */
export const hasCombined = (board: BoardId) => Object.values(BOARDS[board].skills).some((r) => r.includes('S'));
export const hasTiers = (board: BoardId) => !!BOARDS[board].tiers;

/** The same tier and course at another board, where it has them; otherwise Higher and Chemistry. */
export const changeBoard = (c: Course, board: BoardId | null): Course =>
  board === null ? ANY_COURSE : { board, higher: hasTiers(board) ? c.higher : true, separate: hasCombined(board) ? c.separate : true };

/** Every course a student of this board can choose. */
export const courseChoices = (board: BoardId): Course[] =>
  (hasTiers(board) ? [false, true] : [true]).flatMap((higher) =>
    (hasCombined(board) ? [false, true] : [true]).map((separate) => ({ board, higher, separate })),
  );

/** A course from storage or an import, or "Not sure" if it is not one. */
export function readCourse(x: unknown): Course {
  const c = x as Partial<Course> | null | undefined;
  if (typeof c !== 'object' || !c || !BOARD_IDS.includes(c.board as BoardId)) return ANY_COURSE;
  if (typeof c.higher !== 'boolean' || typeof c.separate !== 'boolean') return ANY_COURSE;
  return changeBoard({ board: c.board!, higher: c.higher, separate: c.separate }, c.board!);
}

/** Whether a calculation type is on a course. */
export function onCourse({ board, higher, separate }: Course, skill: GcseSkill): boolean {
  if (board === null) return true;
  switch (BOARDS[board].skills[skill]) {
    case 'F':
      return true;
    case 'H':
      return higher;
    case 'S':
      return separate;
    case 'HS':
      return higher && separate;
    case 'H/S':
      return higher || separate;
    default:
      return false;
  }
}

/** The formulas at GCSE, and the calculation types that use each. */
export const GCSE_FORMULAS: Readonly<Record<string, readonly GcseSkill[]>> = {
  'moles-mass': ['moles-mass'],
  'mole-ratio': ['limiting', 'balancing', 'titration', 'moles-mass'],
  particles: ['particles'],
  'percentage-by-mass': ['percentage-by-mass'],
  'mass-per-volume': ['conc-mass'],
  concentration: ['conc-mol'],
  'mass-concentration': ['conc-mol'],
  'gas-volume': ['gas-volume'],
  'percentage-yield': ['yield'],
  'atom-economy': ['atom-economy'],
  'percentage-purity': ['purity'],
  solubility: ['solubility'],
  'heat-mass': ['heat'],
  'molar-enthalpy': ['molar-enthalpy'],
  'mean-rate': ['mean-rate'],
  'rate-from-time': ['rate-from-time'],
  rf: ['rf'],
};

/** Whether a formula is on a course, or belongs to the question's own calculation types (one opened from outside the course). */
export const courseFormula = (course: Course, formula: string, own: readonly GcseSkill[] = []) =>
  !!GCSE_FORMULAS[formula]?.some((s) => own.includes(s) || onCourse(course, s));

/** Formulas written for GCSE: no other level lists them, except beside a GCSE question dealt as a warm-up. */
export const GCSE_ONLY: ReadonlySet<string> = new Set([
  'percentage-by-mass',
  'mass-per-volume',
  'gas-volume',
  'atom-economy',
  'percentage-purity',
  'solubility',
  'molar-enthalpy',
  'mean-rate',
  'rate-from-time',
  'rf',
]);
