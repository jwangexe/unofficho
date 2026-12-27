import type { CalcTemplate, ParamSpec } from '@/engine/template';

/**
 * GCSE and IGCSE calculations. `skills` names every calculation type a question needs, and a student sees it only if
 * their course has them all (src/data/levels/courses.ts). Relative masses have no units, so Ar and Mr use
 * the unit 'rel': g/mol to the engine, and just a number on screen. Questions never state them: `masses` lists the ones to find
 * from the periodic table, and `variants` gives real substances to choose from.
 */

/** A relative atomic or formula mass that never changes. */
const fixed = (value: number, decimals = 0): ParamSpec => ({ unit: 'rel', choices: [value], decimals });

/** Volume of one mole of gas at room temperature and pressure. */
const GAS: ParamSpec = { unit: 'dm3 per mol', choices: [24], decimals: 0 };

export const gcseTemplates: CalcTemplate[] = [
  // ── Formula mass ──────────────────────────────────────────────────────────
  {
    id: 'calc-gc-mr-nitrate',
    topic: 'stoich',
    title: 'Relative formula mass of a nitrate',
    difficulty: 1,
    params: {},
    masses: { N: 'N', O: 'O' },
    variants: [
      { words: { name: 'magnesium nitrate', formula: '$\\ce{Mg(NO3)2}$' }, masses: { X: 'Mg' } },
      { words: { name: 'calcium nitrate', formula: '$\\ce{Ca(NO3)2}$' }, masses: { X: 'Ca' } },
      { words: { name: 'strontium nitrate', formula: '$\\ce{Sr(NO3)2}$' }, masses: { X: 'Sr' } },
      { words: { name: 'barium nitrate', formula: '$\\ce{Ba(NO3)2}$' }, masses: { X: 'Ba' } },
      { words: { name: 'manganese nitrate', formula: '$\\ce{Mn(NO3)2}$' }, masses: { X: 'Mn' } },
      { words: { name: 'cobalt nitrate', formula: '$\\ce{Co(NO3)2}$' }, masses: { X: 'Co' } },
      { words: { name: 'nickel nitrate', formula: '$\\ce{Ni(NO3)2}$' }, masses: { X: 'Ni' } },
      { words: { name: 'copper nitrate', formula: '$\\ce{Cu(NO3)2}$' }, masses: { X: 'Cu' } },
      { words: { name: 'zinc nitrate', formula: '$\\ce{Zn(NO3)2}$' }, masses: { X: 'Zn' } },
      { words: { name: 'cadmium nitrate', formula: '$\\ce{Cd(NO3)2}$' }, masses: { X: 'Cd' } },
      { words: { name: 'lead nitrate', formula: '$\\ce{Pb(NO3)2}$' }, masses: { X: 'Pb' } },
    ],
    given: [],
    reference: [{ id: 'Mr', label: 'Mr', op: 'sum', inputs: ['g.X', 'g.N', 'g.O'], coefs: [1, 2, 6] }],
    answer: { node: 'Mr', label: 'Mr', unit: 'rel' },
    misconceptions: [
      {
        reference: [{ id: 'Mr', op: 'sum', inputs: ['g.X', 'g.N', 'g.O'], coefs: [1, 1, 3] }],
        answer: 'Mr',
        message: 'The 2 outside the bracket doubles everything inside it: 2 N and 6 O.',
        type: 'ratio',
        skill: 'formula-mass',
      },
      {
        reference: [{ id: 'Mr', op: 'sum', inputs: ['g.X', 'g.N', 'g.O'], coefs: [1, 1, 6] }],
        answer: 'Mr',
        message: 'The 2 outside the bracket applies to the N as well as the O.',
        type: 'ratio',
        skill: 'formula-mass',
      },
    ],
    wordings: ['Calculate the relative formula mass of {name}, {formula}.', 'What is the $M_\\mathrm{r}$ of {formula}?'],
    approachText: 'Add up the relative atomic masses of every atom in a formula that has a bracket.',
    explanation:
      'Count the atoms first: each formula has one metal atom, two N and six O. Then $M_\\mathrm{r} = A_\\mathrm{r}(\\text{metal}) + 2 \\times 14 + 6 \\times 16$. The number outside a bracket multiplies everything inside it.',
    levels: ['gcse'],
    skills: ['formula-mass'],
    reviewed: false,
  },
  {
    id: 'calc-gc-mr-sulfate',
    topic: 'stoich',
    title: 'Relative formula mass of a sulfate',
    difficulty: 2,
    params: {},
    masses: { S: 'S', O: 'O' },
    variants: [
      { words: { name: 'aluminium sulfate', formula: '$\\ce{Al2(SO4)3}$' }, masses: { X: 'Al' } },
      { words: { name: 'chromium sulfate', formula: '$\\ce{Cr2(SO4)3}$' }, masses: { X: 'Cr' } },
      { words: { name: 'iron(III) sulfate', formula: '$\\ce{Fe2(SO4)3}$' }, masses: { X: 'Fe' } },
      { words: { name: 'gallium sulfate', formula: '$\\ce{Ga2(SO4)3}$' }, masses: { X: 'Ga' } },
      { words: { name: 'vanadium(III) sulfate', formula: '$\\ce{V2(SO4)3}$' }, masses: { X: 'V' } },
    ],
    given: [],
    reference: [{ id: 'Mr', label: 'Mr', op: 'sum', inputs: ['g.X', 'g.S', 'g.O'], coefs: [2, 3, 12] }],
    answer: { node: 'Mr', label: 'Mr', unit: 'rel' },
    misconceptions: [
      {
        reference: [{ id: 'Mr', op: 'sum', inputs: ['g.X', 'g.S', 'g.O'], coefs: [2, 1, 4] }],
        answer: 'Mr',
        message: 'There are three sulfate groups, so count 3 S and 12 O.',
        type: 'ratio',
        skill: 'formula-mass',
      },
      {
        reference: [{ id: 'Mr', op: 'sum', inputs: ['g.X', 'g.S', 'g.O'], coefs: [1, 3, 12] }],
        answer: 'Mr',
        message: 'The small 2 after the metal means two atoms of it.',
        type: 'ratio',
        skill: 'formula-mass',
      },
    ],
    wordings: ['Calculate the relative formula mass of {name}, {formula}.', 'What is the $M_\\mathrm{r}$ of {formula}?'],
    approachText: 'Add up the relative atomic masses in a formula where the bracket holds four oxygen atoms.',
    explanation:
      'The formula has two metal atoms, three S and $3 \\times 4 = 12$ O. So $M_\\mathrm{r} = 2 \\times A_\\mathrm{r}(\\text{metal}) + 3 \\times 32 + 12 \\times 16$.',
    levels: ['gcse'],
    skills: ['formula-mass'],
    reviewed: false,
  },
  {
    id: 'calc-gc-ar-from-mr',
    topic: 'stoich',
    title: 'Relative atomic mass from a formula mass',
    difficulty: 2,
    params: { X: { unit: 'rel', min: 7, max: 135, decimals: 1 } },
    masses: { C: 'C', O: 'O' },
    setup: [{ id: 'Mr', op: 'sum', inputs: ['p.X', 'p.C', 'p.O'], coefs: [2, 1, 3] }],
    given: [{ key: 'Mr', label: 'Mr(X₂CO₃)', from: 'n.Mr', unit: 'rel', decimals: 1 }],
    reference: [
      { id: 'two', label: 'Mass of two X', op: 'sum', inputs: ['g.Mr', 'g.C', 'g.O'], coefs: [1, -1, -3] },
      { id: 'X', label: 'Ar(X)', op: 'scale', inputs: ['n.two'], coef: 0.5 },
    ],
    answer: { node: 'X', label: 'Ar(X)', unit: 'rel' },
    misconceptions: [
      {
        reference: [{ id: 'two', op: 'sum', inputs: ['g.Mr', 'g.C', 'g.O'], coefs: [1, -1, -3] }],
        answer: 'two',
        message: 'That is the mass of two X atoms. Halve it for one.',
        type: 'ratio',
        skill: 'formula-mass',
      },
    ],
    wordings: [
      'The carbonate $\\ce{X2CO3}$ has a relative formula mass of {Mr}. Find the relative atomic mass of X.',
      'Metal X forms a carbonate, $\\ce{X2CO3}$, with $M_\\mathrm{r} = {Mr}$. What is $A_\\mathrm{r}$ of X?',
    ],
    approachText: 'Work backwards from a relative formula mass to the relative atomic mass of the metal.',
    explanation:
      'Take away the carbon and the three oxygens: $M_\\mathrm{r} - 12 - 3 \\times 16$ is the mass of two X atoms. Halve it for $A_\\mathrm{r}(\\mathrm{X})$.',
    levels: ['gcse'],
    skills: ['formula-mass'],
    reviewed: false,
  },

  // ── Isotopes ──────────────────────────────────────────────────────────────
  {
    id: 'calc-gc-isotopes-two',
    topic: 'stoich',
    title: 'Relative atomic mass from two isotopes',
    difficulty: 1,
    params: {
      // Below 100, so that 3 significant figures is the 1 decimal place asked for.
      a: { unit: '1', min: 10, max: 70, decimals: 0 },
      d: { unit: '1', choices: [1, 2], decimals: 0 },
      p: { unit: '%', min: 60, max: 95, decimals: 1 },
    },
    setup: [
      { id: 'b', op: 'add', inputs: ['p.a', 'p.d'] },
      { id: 'q', op: 'sub', inputs: ['#1', 'p.p'] },
    ],
    given: [
      { key: 'a', label: 'mass number 1', from: 'p.a' },
      { key: 'p', label: 'abundance 1', from: 'p.p' },
      { key: 'b', label: 'mass number 2', from: 'n.b', decimals: 0 },
      { key: 'q', label: 'abundance 2', from: 'n.q', unit: '%', decimals: 1 },
    ],
    reference: [
      { id: 'one', label: 'Share of isotope 1', op: 'mul', inputs: ['g.a', 'g.p'] },
      { id: 'two', label: 'Share of isotope 2', op: 'mul', inputs: ['g.b', 'g.q'] },
      { id: 'Ar', label: 'Ar', op: 'add', inputs: ['n.one', 'n.two'] },
    ],
    answer: { node: 'Ar', label: 'Ar', unit: '1' },
    tolerance: { abs: 0.06 },
    // Mass numbers 2 apart have the one between as their plain average, so the answer must not round to it.
    constraint: (v) => !(v.b! - v.a! === 2 && v.q! >= 0.24),
    misconceptions: [
      {
        reference: [
          { id: 's', op: 'add', inputs: ['g.a', 'g.b'] },
          { id: 'Ar', op: 'scale', inputs: ['n.s'], coef: 0.5 },
        ],
        answer: 'Ar',
        message:
          'That is the plain average. Multiply each mass number by its abundance, because there is more of one isotope than the other.',
        type: 'concept',
        skill: 'isotopes',
      },
      {
        reference: [
          { id: 'one', op: 'mul', inputs: ['g.a', 'g.q'] },
          { id: 'two', op: 'mul', inputs: ['g.b', 'g.p'] },
          { id: 'Ar', op: 'add', inputs: ['n.one', 'n.two'] },
        ],
        answer: 'Ar',
        message: 'The abundances look swapped. Match each one to its own mass number.',
        type: 'formula',
        skill: 'isotopes',
      },
    ],
    wordings: [
      'An element has two isotopes. One has mass number {a} and makes up {p} of the atoms. The other has mass number {b} and makes up {q}. Calculate the relative atomic mass to 1 decimal place.',
      'A sample of an element is {p} atoms of mass number {a} and {q} atoms of mass number {b}. What is its relative atomic mass, to 1 decimal place?',
    ],
    approachText: 'Mass numbers and percentage abundances of two isotopes; find the weighted average.',
    explanation:
      'Multiply each mass number by its abundance, add the results, and divide by 100: $A_\\mathrm{r} = \\dfrac{\\text{mass}_1 \\times \\%_1 + \\text{mass}_2 \\times \\%_2}{100}$. The answer lies between the two mass numbers, closer to the more common isotope.',
    levels: ['gcse'],
    skills: ['isotopes'],
    reviewed: false,
  },
  {
    id: 'calc-gc-isotopes-three',
    topic: 'stoich',
    title: 'Relative atomic mass from three isotopes',
    difficulty: 2,
    params: {
      a: { unit: '1', min: 20, max: 90, decimals: 0 },
      // Mostly the lightest, as in magnesium, so that the answer never rounds to the plain average.
      p: { unit: '%', min: 76, max: 85, decimals: 1 },
      q: { unit: '%', min: 5, max: 12, decimals: 1 },
    },
    setup: [
      { id: 'b', op: 'add', inputs: ['p.a', '#1'] },
      { id: 'c', op: 'add', inputs: ['p.a', '#2'] },
      { id: 'r', op: 'sum', inputs: ['#1', 'p.p', 'p.q'], coefs: [1, -1, -1] },
    ],
    given: [
      { key: 'a', label: 'mass number 1', from: 'p.a' },
      { key: 'p', label: 'abundance 1', from: 'p.p' },
      { key: 'b', label: 'mass number 2', from: 'n.b', decimals: 0 },
      { key: 'q', label: 'abundance 2', from: 'p.q' },
      { key: 'c', label: 'mass number 3', from: 'n.c', decimals: 0 },
      { key: 'r', label: 'abundance 3', from: 'n.r', unit: '%', decimals: 1 },
    ],
    reference: [
      { id: 'one', label: 'Share of isotope 1', op: 'mul', inputs: ['g.a', 'g.p'] },
      { id: 'two', label: 'Share of isotope 2', op: 'mul', inputs: ['g.b', 'g.q'] },
      { id: 'three', label: 'Share of isotope 3', op: 'mul', inputs: ['g.c', 'g.r'] },
      { id: 'Ar', label: 'Ar', op: 'sum', inputs: ['n.one', 'n.two', 'n.three'], coefs: [1, 1, 1] },
    ],
    answer: { node: 'Ar', label: 'Ar', unit: '1' },
    tolerance: { abs: 0.06 },
    misconceptions: [
      {
        reference: [
          { id: 's', op: 'sum', inputs: ['g.a', 'g.b', 'g.c'], coefs: [1, 1, 1] },
          { id: 'Ar', op: 'div', inputs: ['n.s', '#3'] },
        ],
        answer: 'Ar',
        message: 'That is the plain average of the mass numbers. Multiply each one by its abundance first.',
        type: 'concept',
        skill: 'isotopes',
      },
    ],
    wordings: [
      'An element has three isotopes: {p} of its atoms have mass number {a}, {q} have mass number {b} and {r} have mass number {c}. Calculate its relative atomic mass to 1 decimal place.',
      'The isotopes of an element have mass numbers {a}, {b} and {c}, with abundances {p}, {q} and {r}. Work out the relative atomic mass to 1 decimal place.',
    ],
    approachText: 'Mass numbers and percentage abundances of three isotopes; find the weighted average.',
    explanation:
      'Do the same as for two isotopes, with one more term: multiply each mass number by its percentage, add all three, and divide by 100. Check that the percentages add up to 100.',
    levels: ['gcse'],
    skills: ['isotopes'],
    reviewed: false,
  },

  // ── Percentage by mass ────────────────────────────────────────────────────
  {
    id: 'calc-gc-percent-oxygen',
    topic: 'stoich',
    title: 'Percentage by mass of oxygen in a carbonate',
    difficulty: 1,
    params: {},
    masses: { C: 'C', O: 'O' },
    variants: [
      { words: { name: 'magnesium carbonate', formula: '$\\ce{MgCO3}$' }, masses: { X: 'Mg' } },
      { words: { name: 'calcium carbonate', formula: '$\\ce{CaCO3}$' }, masses: { X: 'Ca' } },
      { words: { name: 'strontium carbonate', formula: '$\\ce{SrCO3}$' }, masses: { X: 'Sr' } },
      { words: { name: 'barium carbonate', formula: '$\\ce{BaCO3}$' }, masses: { X: 'Ba' } },
      { words: { name: 'manganese carbonate', formula: '$\\ce{MnCO3}$' }, masses: { X: 'Mn' } },
      { words: { name: 'cobalt carbonate', formula: '$\\ce{CoCO3}$' }, masses: { X: 'Co' } },
      { words: { name: 'nickel carbonate', formula: '$\\ce{NiCO3}$' }, masses: { X: 'Ni' } },
      { words: { name: 'copper carbonate', formula: '$\\ce{CuCO3}$' }, masses: { X: 'Cu' } },
      { words: { name: 'zinc carbonate', formula: '$\\ce{ZnCO3}$' }, masses: { X: 'Zn' } },
      { words: { name: 'cadmium carbonate', formula: '$\\ce{CdCO3}$' }, masses: { X: 'Cd' } },
      { words: { name: 'lead carbonate', formula: '$\\ce{PbCO3}$' }, masses: { X: 'Pb' } },
    ],
    given: [],
    reference: [
      { id: 'Mr', label: 'Mr of the carbonate', op: 'sum', inputs: ['g.X', 'g.C', 'g.O'], coefs: [1, 1, 3] },
      { id: 'P', label: '% of oxygen', formula: 'percentage-by-mass', solveFor: 'P', inputs: { N: '#3', A: 'g.O', M: 'n.Mr' } },
    ],
    answer: { node: 'P', label: '% of oxygen by mass', unit: '%' },
    misconceptions: [
      {
        reference: [
          { id: 'Mr', op: 'sum', inputs: ['g.X', 'g.C', 'g.O'], coefs: [1, 1, 3] },
          { id: 'P', op: 'div', inputs: ['g.O', 'n.Mr'] },
        ],
        answer: 'P',
        message: 'There are three oxygen atoms in the formula, so use 3 × 16.',
        type: 'ratio',
        skill: 'percentage-by-mass',
      },
    ],
    wordings: ['Calculate the percentage by mass of oxygen in {name}, {formula}.', 'What percentage of the mass of {formula} is oxygen?'],
    approachText: 'Find the formula mass of a carbonate, then the share of it that is oxygen.',
    explanation:
      'First find $M_\\mathrm{r}$ of the carbonate. Then $\\%\\,\\mathrm{O} = \\dfrac{3 \\times 16}{M_\\mathrm{r}} \\times 100$, because the formula has three oxygen atoms.',
    levels: ['gcse'],
    skills: ['percentage-by-mass', 'formula-mass'],
    reviewed: false,
  },
  {
    id: 'calc-gc-nitrogen-in-fertiliser',
    topic: 'stoich',
    title: 'Mass of nitrogen in a fertiliser',
    difficulty: 2,
    params: {
      m: { unit: 'kg', min: 5, max: 60, decimals: 1 },
    },
    masses: { N: 'N', Mr: 'NH4NO3' },
    given: [{ key: 'm', label: 'mass of fertiliser', from: 'p.m' }],
    reference: [
      { id: 'P', label: '% of nitrogen', formula: 'percentage-by-mass', solveFor: 'P', inputs: { N: '#2', A: 'g.N', M: 'g.Mr' } },
      { id: 'mN', label: 'Mass of nitrogen', op: 'mul', inputs: ['g.m', 'n.P'] },
    ],
    answer: { node: 'mN', label: 'mass of nitrogen', unit: 'kg' },
    misconceptions: [
      {
        reference: [
          { id: 'P', op: 'div', inputs: ['g.N', 'g.Mr'] },
          { id: 'mN', op: 'mul', inputs: ['g.m', 'n.P'] },
        ],
        answer: 'mN',
        message: 'Ammonium nitrate, NH₄NO₃, has two nitrogen atoms. Count both.',
        type: 'ratio',
        skill: 'percentage-by-mass',
      },
    ],
    wordings: [
      'A farmer spreads {m} of ammonium nitrate, $\\ce{NH4NO3}$, on a field. What mass of nitrogen does it contain?',
      'Calculate the mass of nitrogen in a {m} bag of ammonium nitrate, $\\ce{NH4NO3}$.',
    ],
    approachText: 'Find the percentage of nitrogen in ammonium nitrate, then that share of a bag of fertiliser.',
    explanation:
      '$\\ce{NH4NO3}$ has two nitrogen atoms, so $\\%\\,\\mathrm{N} = \\dfrac{2 \\times 14}{80} \\times 100 = 35\\%$. Take 35% of the mass of fertiliser.',
    levels: ['gcse'],
    skills: ['percentage-by-mass'],
    reviewed: false,
  },

  // ── Moles and mass ────────────────────────────────────────────────────────
  {
    id: 'calc-gc-moles-from-mass',
    topic: 'stoich',
    title: 'Moles from a mass',
    difficulty: 1,
    params: { m: { unit: 'g', min: 1, max: 50, sig: 3 } },
    masses: { Mr: 'CaCO3' },
    given: [{ key: 'm', label: 'm', from: 'p.m' }],
    reference: [{ id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.Mr' } }],
    answer: { node: 'n', label: 'n(CaCO₃)', unit: 'mol' },
    wordings: [
      'How many moles are there in {m} of calcium carbonate, $\\ce{CaCO3}$?',
      'Calculate the amount, in moles, of $\\ce{CaCO3}$ in a {m} sample.',
    ],
    approachText: 'Turn a mass into moles with the relative formula mass.',
    explanation: '$\\text{moles} = \\dfrac{\\text{mass in g}}{M_\\mathrm{r}}$. One mole of calcium carbonate has a mass of 100 g.',
    levels: ['gcse'],
    skills: ['moles-mass'],
    reviewed: false,
  },
  {
    id: 'calc-gc-mass-from-moles',
    topic: 'stoich',
    title: 'Mass from a number of moles',
    difficulty: 1,
    params: { n: { unit: 'mol', min: 0.02, max: 2.5, sig: 3 } },
    masses: { Mr: 'NaOH' },
    given: [{ key: 'n', label: 'n', from: 'p.n' }],
    reference: [{ id: 'm', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'g.n', M: 'g.Mr' } }],
    answer: { node: 'm', label: 'm(NaOH)', unit: 'g' },
    wordings: [
      'What is the mass of {n} of sodium hydroxide, $\\ce{NaOH}$?',
      'A technician needs {n} of $\\ce{NaOH}$. What mass should they weigh out?',
    ],
    approachText: 'Turn a number of moles into a mass with the relative formula mass.',
    explanation:
      'Rearrange $\\text{moles} = \\dfrac{\\text{mass}}{M_\\mathrm{r}}$ to $\\text{mass} = \\text{moles} \\times M_\\mathrm{r}$.',
    levels: ['gcse'],
    skills: ['moles-mass'],
    reviewed: false,
  },
  {
    id: 'calc-gc-mr-from-moles',
    topic: 'stoich',
    title: 'Relative formula mass from a mass and moles',
    difficulty: 1,
    params: { n: { unit: 'mol', min: 0.05, max: 1.5, sig: 3 }, Mr: { unit: 'rel', min: 40, max: 250, decimals: 0 } },
    setup: [{ id: 'm', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'p.n', M: 'p.Mr' } }],
    given: [
      { key: 'm', label: 'm', from: 'n.m', unit: 'g', sig: 3 },
      { key: 'n', label: 'n', from: 'p.n' },
    ],
    reference: [{ id: 'Mr', label: 'Mr', formula: 'moles-mass', solveFor: 'M', inputs: { m: 'g.m', n: 'g.n' } }],
    answer: { node: 'Mr', label: 'Mr', unit: 'rel' },
    wordings: [
      '{n} of a compound has a mass of {m}. Calculate its relative formula mass.',
      'A sample of a compound has a mass of {m} and contains {n}. What is the $M_\\mathrm{r}$ of the compound?',
    ],
    approachText: 'Find a relative formula mass from the mass of a known number of moles.',
    explanation:
      '$M_\\mathrm{r} = \\dfrac{\\text{mass in g}}{\\text{moles}}$: the mass of one mole, in grams, has the same number as $M_\\mathrm{r}$.',
    levels: ['gcse'],
    skills: ['moles-mass'],
    reviewed: false,
  },

  // ── Number of particles ───────────────────────────────────────────────────
  {
    id: 'calc-gc-particles-from-moles',
    topic: 'stoich',
    title: 'Number of molecules from moles',
    difficulty: 1,
    params: { n: { unit: 'mol', min: 0.01, max: 5, sig: 3 } },
    given: [{ key: 'n', label: 'n(CO₂)', from: 'p.n' }],
    reference: [{ id: 'N', formula: 'particles', solveFor: 'N', inputs: { n: 'g.n' } }],
    answer: { node: 'N', label: 'number of molecules', unit: '1' },
    misconceptions: [
      {
        reference: [
          { id: 'N0', formula: 'particles', solveFor: 'N', inputs: { n: 'g.n' } },
          { id: 'N', op: 'scale', inputs: ['n.N0'], coef: 3 },
        ],
        answer: 'N',
        message: 'That counts atoms. The question asks for molecules of CO₂.',
        type: 'concept',
        skill: 'particles',
      },
    ],
    wordings: [
      'How many molecules are there in {n} of carbon dioxide? Give your answer in standard form.',
      'Calculate the number of $\\ce{CO2}$ molecules in {n} of the gas, in standard form.',
    ],
    approachText: 'Use the Avogadro constant to turn moles into a number of molecules.',
    explanation: 'One mole of anything contains $6.02 \\times 10^{23}$ particles (the Avogadro constant). Multiply the moles by it.',
    levels: ['gcse'],
    skills: ['particles'],
    reviewed: false,
  },
  {
    id: 'calc-gc-molecules-in-water',
    topic: 'stoich',
    title: 'Number of molecules in a mass of water',
    difficulty: 2,
    params: { m: { unit: 'g', min: 0.5, max: 100, sig: 3 } },
    masses: { Mr: 'H2O' },
    given: [{ key: 'm', label: 'm(H₂O)', from: 'p.m' }],
    reference: [
      { id: 'n', label: 'n(H₂O)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.Mr' } },
      { id: 'N', formula: 'particles', solveFor: 'N', inputs: { n: 'n.n' } },
    ],
    answer: { node: 'N', label: 'number of molecules', unit: '1' },
    wordings: [
      'How many molecules are there in {m} of water, $\\ce{H2O}$? Give your answer in standard form.',
      'A beaker holds {m} of water. Calculate the number of water molecules in it, in standard form.',
    ],
    approachText: 'Turn a mass of water into moles, then into a number of molecules.',
    explanation:
      'Two steps: $\\text{moles} = \\dfrac{\\text{mass}}{M_\\mathrm{r}}$, then multiply by $6.02 \\times 10^{23}$ molecules in each mole.',
    levels: ['gcse'],
    skills: ['particles', 'moles-mass'],
    reviewed: false,
  },
  {
    id: 'calc-gc-mass-of-one-atom',
    topic: 'stoich',
    title: 'Mass of one atom',
    difficulty: 2,
    params: {},
    variants: [
      { words: { name: 'lithium' }, masses: { A: 'Li' } },
      { words: { name: 'carbon' }, masses: { A: 'C' } },
      { words: { name: 'nitrogen' }, masses: { A: 'N' } },
      { words: { name: 'oxygen' }, masses: { A: 'O' } },
      { words: { name: 'sodium' }, masses: { A: 'Na' } },
      { words: { name: 'magnesium' }, masses: { A: 'Mg' } },
      { words: { name: 'aluminium' }, masses: { A: 'Al' } },
      { words: { name: 'silicon' }, masses: { A: 'Si' } },
      { words: { name: 'phosphorus' }, masses: { A: 'P' } },
      { words: { name: 'sulfur' }, masses: { A: 'S' } },
      { words: { name: 'potassium' }, masses: { A: 'K' } },
      { words: { name: 'calcium' }, masses: { A: 'Ca' } },
      { words: { name: 'titanium' }, masses: { A: 'Ti' } },
      { words: { name: 'chromium' }, masses: { A: 'Cr' } },
      { words: { name: 'iron' }, masses: { A: 'Fe' } },
      { words: { name: 'nickel' }, masses: { A: 'Ni' } },
      { words: { name: 'copper' }, masses: { A: 'Cu' } },
      { words: { name: 'zinc' }, masses: { A: 'Zn' } },
      { words: { name: 'silver' }, masses: { A: 'Ag' } },
      { words: { name: 'tin' }, masses: { A: 'Sn' } },
      { words: { name: 'platinum' }, masses: { A: 'Pt' } },
      { words: { name: 'gold' }, masses: { A: 'Au' } },
      { words: { name: 'mercury' }, masses: { A: 'Hg' } },
      { words: { name: 'lead' }, masses: { A: 'Pb' } },
    ],
    given: [],
    reference: [{ id: 'm', label: 'Mass of one atom', op: 'div', inputs: ['g.A', 'c.NA'] }],
    answer: { node: 'm', label: 'mass of one atom', unit: 'g' },
    wordings: [
      'Calculate the mass, in grams, of one atom of {name}. Give your answer in standard form.',
      'What is the mass in grams of a single {name} atom? Use standard form.',
    ],
    approachText: 'Share the mass of one mole between all the atoms in it.',
    explanation:
      'One mole of atoms has a mass of $A_\\mathrm{r}$ grams and contains $6.02 \\times 10^{23}$ atoms, so the mass of one atom is $\\dfrac{A_\\mathrm{r}}{6.02 \\times 10^{23}}$ grams.',
    levels: ['gcse'],
    skills: ['particles'],
    reviewed: false,
  },

  // ── Empirical and molecular formulas ──────────────────────────────────────
  {
    id: 'calc-gc-empirical-chloride',
    topic: 'stoich',
    title: 'Empirical formula of a titanium chloride',
    difficulty: 2,
    params: {
      mT: { unit: 'g', min: 1, max: 6, decimals: 2 },
      x: { unit: '1', choices: [2, 3, 4], decimals: 0 },
    },
    masses: { T: 'Ti', Cl: 'Cl' },
    setup: [
      { id: 'nT', op: 'div', inputs: ['p.mT', 'p.T'] },
      { id: 'nC', op: 'mul', inputs: ['n.nT', 'p.x'] },
      { id: 'mC', op: 'mul', inputs: ['n.nC', 'p.Cl'] },
    ],
    given: [
      { key: 'mT', label: 'm(Ti)', from: 'p.mT' },
      { key: 'mC', label: 'm(Cl)', from: 'n.mC', unit: 'g', decimals: 2 },
    ],
    reference: [
      { id: 'nT', label: 'mass ÷ Ar for Ti', op: 'div', inputs: ['g.mT', 'g.T'] },
      { id: 'nC', label: 'mass ÷ Ar for Cl', op: 'div', inputs: ['g.mC', 'g.Cl'] },
      { id: 'x', label: 'x', op: 'div', inputs: ['n.nC', 'n.nT'] },
    ],
    answer: { node: 'x', label: 'x', unit: '1' },
    tolerance: 0.03,
    misconceptions: [
      {
        reference: [{ id: 'x', op: 'div', inputs: ['g.mC', 'g.mT'] }],
        answer: 'x',
        message: 'That is the ratio of masses. Divide each mass by its Ar first, to get the ratio of atoms.',
        type: 'concept',
        skill: 'empirical',
      },
    ],
    wordings: [
      '{mT} of titanium combines with {mC} of chlorine. The empirical formula of the product is $\\ce{TiCl}_x$. Find $x$.',
      'A chloride of titanium, $\\ce{TiCl}_x$, is made from {mT} of titanium and {mC} of chlorine. Work out $x$.',
    ],
    approachText: 'Masses of a metal and chlorine that combine; find how many chlorine atoms go with each metal atom.',
    explanation:
      'Divide each mass by its $A_\\mathrm{r}$ to compare numbers of atoms, then divide the chlorine value by the titanium value. The answer should be close to a whole number, and that is $x$.',
    levels: ['gcse'],
    skills: ['empirical'],
    reviewed: false,
  },
  {
    id: 'calc-gc-empirical-hydrocarbon',
    topic: 'stoich',
    title: 'Empirical formula of a hydrocarbon',
    difficulty: 2,
    params: {
      mC: { unit: 'g', min: 12, max: 60, decimals: 1 },
      x: { unit: '1', choices: [1, 2, 3, 4], decimals: 0 },
    },
    masses: { C: 'C', H: 'H' },
    setup: [
      { id: 'nC', op: 'div', inputs: ['p.mC', 'p.C'] },
      { id: 'nH', op: 'mul', inputs: ['n.nC', 'p.x'] },
      { id: 'mH', op: 'mul', inputs: ['n.nH', 'p.H'] },
      { id: 'm', op: 'add', inputs: ['p.mC', 'n.mH'] },
    ],
    given: [
      { key: 'm', label: 'm(hydrocarbon)', from: 'n.m', unit: 'g', decimals: 2 },
      { key: 'mC', label: 'm(C)', from: 'p.mC' },
    ],
    reference: [
      { id: 'mH', label: 'm(H)', op: 'sub', inputs: ['g.m', 'g.mC'] },
      { id: 'nC', label: 'mass ÷ Ar for C', op: 'div', inputs: ['g.mC', 'g.C'] },
      { id: 'nH', label: 'mass ÷ Ar for H', op: 'div', inputs: ['n.mH', 'g.H'] },
      { id: 'x', label: 'x', op: 'div', inputs: ['n.nH', 'n.nC'] },
    ],
    answer: { node: 'x', label: 'x', unit: '1' },
    tolerance: 0.03,
    misconceptions: [
      {
        reference: [
          { id: 'nC', op: 'div', inputs: ['g.mC', 'g.C'] },
          { id: 'nH', op: 'div', inputs: ['g.m', 'g.H'] },
          { id: 'x', op: 'div', inputs: ['n.nH', 'n.nC'] },
        ],
        answer: 'x',
        message: 'Subtract the carbon first: only the rest of the mass is hydrogen.',
        type: 'concept',
        skill: 'empirical',
      },
    ],
    wordings: [
      'A {m} sample of a hydrocarbon contains {mC} of carbon. Its empirical formula is $\\ce{CH}_x$. Find $x$.',
      'A hydrocarbon contains only carbon and hydrogen. In {m} of it there is {mC} of carbon. How many hydrogen atoms, $x$, are there for each carbon atom?',
    ],
    approachText: 'Mass of a hydrocarbon and of the carbon in it; find how many hydrogen atoms there are for each carbon atom.',
    explanation:
      'The mass that is not carbon is hydrogen. Divide each mass by its $A_\\mathrm{r}$, then divide the hydrogen value by the carbon value to get the hydrogen atoms for each carbon atom.',
    levels: ['gcse'],
    skills: ['empirical'],
    reviewed: false,
  },
  {
    id: 'calc-gc-molecular-formula',
    topic: 'stoich',
    title: 'Carbon atoms in a molecule from its empirical formula',
    difficulty: 2,
    params: {
      mC: { unit: 'g', min: 12, max: 60, decimals: 1 },
      y: { unit: '1', choices: [1, 2], decimals: 0 },
      N: { unit: '1', choices: [2, 4, 6], decimals: 0 },
    },
    masses: { C: 'C', H: 'H' },
    setup: [
      { id: 'nC', op: 'div', inputs: ['p.mC', 'p.C'] },
      { id: 'nH', op: 'mul', inputs: ['n.nC', 'p.y'] },
      { id: 'mH', op: 'mul', inputs: ['n.nH', 'p.H'] },
      { id: 'hs', op: 'mul', inputs: ['p.H', 'p.y'] },
      { id: 'unit', op: 'add', inputs: ['p.C', 'n.hs'] },
      { id: 'Mr', op: 'mul', inputs: ['n.unit', 'p.N'] },
    ],
    given: [
      { key: 'mC', label: 'm(C)', from: 'p.mC' },
      { key: 'mH', label: 'm(H)', from: 'n.mH', unit: 'g', decimals: 2 },
      { key: 'Mr', label: 'Mr', from: 'n.Mr', unit: 'rel', decimals: 0 },
    ],
    reference: [
      { id: 'nC', label: 'mass ÷ Ar for C', op: 'div', inputs: ['g.mC', 'g.C'] },
      { id: 'nH', label: 'mass ÷ Ar for H', op: 'div', inputs: ['g.mH', 'g.H'] },
      { id: 'y', label: 'H atoms for each C atom', op: 'div', inputs: ['n.nH', 'n.nC'] },
      { id: 'hs', label: 'Mass of that H', op: 'mul', inputs: ['g.H', 'n.y'] },
      { id: 'unit', label: 'Mass of the empirical formula', op: 'add', inputs: ['g.C', 'n.hs'] },
      { id: 'N', label: 'C atoms in the molecule', op: 'div', inputs: ['g.Mr', 'n.unit'] },
    ],
    answer: { node: 'N', label: 'number of carbon atoms', unit: '1' },
    tolerance: 0.03,
    misconceptions: [
      {
        reference: [{ id: 'N', op: 'div', inputs: ['g.Mr', 'g.C'] }],
        answer: 'N',
        message: 'Divide Mr by the mass of the whole empirical formula, hydrogen included.',
        type: 'concept',
        skill: 'molecular',
        step: 'unit',
      },
    ],
    wordings: [
      'A hydrocarbon contains {mC} of carbon for every {mH} of hydrogen, and its relative formula mass is {Mr}. How many carbon atoms are in one molecule?',
      'Analysis of a hydrocarbon gives {mC} of carbon and {mH} of hydrogen. Its $M_\\mathrm{r}$ is {Mr}. Find its empirical formula, then the number of carbon atoms in its molecular formula.',
    ],
    approachText: 'Find the empirical formula of a hydrocarbon from masses, then scale it up to match the relative formula mass.',
    explanation:
      'Divide each mass by its $A_\\mathrm{r}$ and take the ratio to get the empirical formula, $\\ce{CH}$ or $\\ce{CH2}$. Divide $M_\\mathrm{r}$ by the mass of that formula (13 or 14) to see how many of them make one molecule.',
    levels: ['gcse'],
    skills: ['molecular', 'empirical'],
    reviewed: false,
  },

  // ── Reacting masses ───────────────────────────────────────────────────────
  {
    id: 'calc-gc-scale-limestone',
    topic: 'stoich',
    title: 'Scaling up a reaction: heating limestone',
    difficulty: 1,
    params: {
      m1: { unit: 'g', min: 5, max: 25, decimals: 1 },
      m2: { unit: 'g', min: 40, max: 200, decimals: 0 },
      r: fixed(100),
      o: fixed(56),
    },
    setup: [
      { id: 'n', op: 'div', inputs: ['p.m1', 'p.r'] },
      { id: 'p1', op: 'mul', inputs: ['n.n', 'p.o'] },
    ],
    given: [
      { key: 'm1', label: 'm(CaCO₃), first', from: 'p.m1' },
      { key: 'p1', label: 'm(CaO), first', from: 'n.p1', unit: 'g', decimals: 2 },
      { key: 'm2', label: 'm(CaCO₃), second', from: 'p.m2' },
    ],
    reference: [
      { id: 'k', label: 'Times as much CaCO₃', op: 'div', inputs: ['g.m2', 'g.m1'] },
      { id: 'p2', label: 'm(CaO), second', op: 'mul', inputs: ['g.p1', 'n.k'] },
    ],
    answer: { node: 'p2', label: 'm(CaO)', unit: 'g' },
    misconceptions: [
      {
        reference: [
          { id: 'd', op: 'sub', inputs: ['g.m2', 'g.m1'] },
          { id: 'p2', op: 'add', inputs: ['g.p1', 'n.d'] },
        ],
        answer: 'p2',
        message: 'Masses go up by multiplying, not by adding the same amount to each.',
        type: 'concept',
        skill: 'reacting-masses',
      },
    ],
    wordings: [
      'Heating {m1} of calcium carbonate makes {p1} of calcium oxide. What mass of calcium oxide does {m2} of calcium carbonate make?',
      '{m1} of calcium carbonate breaks down to give {p1} of calcium oxide. Calculate the mass of calcium oxide from {m2} of calcium carbonate.',
    ],
    approachText: 'One pair of reacting masses is known; scale it to a new mass.',
    explanation:
      'The two masses stay in the same ratio. Divide the new mass of calcium carbonate by the old one to see how many times bigger it is, and multiply the calcium oxide by that.',
    levels: ['gcse'],
    skills: ['reacting-masses'],
    reviewed: false,
  },
  {
    id: 'calc-gc-scale-carbon-dioxide',
    topic: 'stoich',
    title: 'Conservation of mass: gas given off',
    difficulty: 2,
    params: {
      m1: { unit: 'g', min: 5, max: 20, decimals: 1 },
      m2: { unit: 'g', min: 30, max: 150, decimals: 0 },
      r: fixed(123.5, 1),
      o: fixed(79.5, 1),
    },
    setup: [
      { id: 'n', op: 'div', inputs: ['p.m1', 'p.r'] },
      { id: 'p1', op: 'mul', inputs: ['n.n', 'p.o'] },
    ],
    given: [
      { key: 'm1', label: 'm(CuCO₃), first', from: 'p.m1' },
      { key: 'p1', label: 'm(CuO), first', from: 'n.p1', unit: 'g', decimals: 2 },
      { key: 'm2', label: 'm(CuCO₃), second', from: 'p.m2' },
    ],
    reference: [
      { id: 'g1', label: 'm(CO₂), first', op: 'sub', inputs: ['g.m1', 'g.p1'] },
      { id: 'k', label: 'Times as much CuCO₃', op: 'div', inputs: ['g.m2', 'g.m1'] },
      { id: 'g2', label: 'm(CO₂), second', op: 'mul', inputs: ['n.g1', 'n.k'] },
    ],
    answer: { node: 'g2', label: 'm(CO₂)', unit: 'g' },
    misconceptions: [
      {
        reference: [
          { id: 'k', op: 'div', inputs: ['g.m2', 'g.m1'] },
          { id: 'g2', op: 'mul', inputs: ['g.p1', 'n.k'] },
        ],
        answer: 'g2',
        message: 'That is the copper oxide left behind. The carbon dioxide is the mass that went missing.',
        type: 'concept',
        skill: 'reacting-masses',
      },
    ],
    wordings: [
      'When {m1} of copper carbonate is heated, {p1} of copper oxide is left and carbon dioxide escapes. What mass of carbon dioxide would {m2} of copper carbonate give off?',
      'Copper carbonate breaks down into copper oxide and carbon dioxide. {m1} of copper carbonate leaves {p1} of copper oxide. Calculate the mass of carbon dioxide given off by {m2} of copper carbonate.',
    ],
    approachText: 'Mass of a solid before and after heating; find the gas given off, then scale it up.',
    explanation:
      'No mass is lost in a reaction, so the carbon dioxide is the difference between the copper carbonate and the copper oxide. Then multiply it by how many times more copper carbonate there is.',
    levels: ['gcse'],
    skills: ['reacting-masses'],
    reviewed: false,
  },
  {
    id: 'calc-gc-scale-magnesium-needed',
    topic: 'stoich',
    title: 'Mass of a reactant needed',
    difficulty: 1,
    params: {
      m1: { unit: 'g', min: 2, max: 8, decimals: 1 },
      p2: { unit: 'g', min: 20, max: 120, decimals: 0 },
      M: fixed(24),
      o: fixed(40),
    },
    setup: [
      { id: 'n', op: 'div', inputs: ['p.m1', 'p.M'] },
      { id: 'p1', op: 'mul', inputs: ['n.n', 'p.o'] },
    ],
    given: [
      { key: 'm1', label: 'm(Mg), first', from: 'p.m1' },
      { key: 'p1', label: 'm(MgO), first', from: 'n.p1', unit: 'g', decimals: 2 },
      { key: 'p2', label: 'm(MgO), wanted', from: 'p.p2' },
    ],
    reference: [
      { id: 'k', label: 'Times as much MgO', op: 'div', inputs: ['g.p2', 'g.p1'] },
      { id: 'm2', label: 'm(Mg) needed', op: 'mul', inputs: ['g.m1', 'n.k'] },
    ],
    answer: { node: 'm2', label: 'm(Mg)', unit: 'g' },
    misconceptions: [
      {
        reference: [
          { id: 'k', op: 'div', inputs: ['g.p1', 'g.m1'] },
          { id: 'm2', op: 'mul', inputs: ['g.p2', 'n.k'] },
        ],
        answer: 'm2',
        message: 'The magnesium needed must weigh less than the oxide it makes. Turn the ratio the other way up.',
        type: 'ratio',
        skill: 'reacting-masses',
      },
    ],
    wordings: [
      'Burning {m1} of magnesium makes {p1} of magnesium oxide. What mass of magnesium is needed to make {p2} of magnesium oxide?',
      '{m1} of magnesium burns to give {p1} of magnesium oxide. Calculate the mass of magnesium that would give {p2} of magnesium oxide.',
    ],
    approachText: 'One pair of reacting masses is known; work back to the mass of reactant for a target mass of product.',
    explanation:
      'See how many times more magnesium oxide is wanted, and use that many times more magnesium. The two masses always stay in the same ratio.',
    levels: ['gcse'],
    skills: ['reacting-masses'],
    reviewed: false,
  },
  {
    id: 'calc-gc-reacting-magnesium',
    topic: 'stoich',
    title: 'Reacting masses: burning magnesium',
    difficulty: 1,
    params: { m: { unit: 'g', min: 0.5, max: 30, sig: 3 } },
    masses: { M: 'Mg', P: 'MgO' },
    given: [{ key: 'm', label: 'm(Mg)', from: 'p.m' }],
    reference: [
      { id: 'n', label: 'n(Mg) = n(MgO)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
      { id: 'p', label: 'm(MgO)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.P' } },
    ],
    answer: { node: 'p', label: 'm(MgO)', unit: 'g' },
    misconceptions: [
      {
        reference: [
          { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'n2', op: 'scale', inputs: ['n.n'], coef: 2 },
          { id: 'p', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n2', M: 'g.P' } },
        ],
        answer: 'p',
        message: 'The equation has 2Mg and 2MgO, so one mole of magnesium makes one mole of magnesium oxide.',
        type: 'ratio',
        skill: 'reacting-masses',
        step: 'n',
      },
    ],
    wordings: [
      'Magnesium burns in air: $\\ce{2Mg + O2 -> 2MgO}$. What mass of magnesium oxide forms from {m} of magnesium?',
      'Calculate the mass of $\\ce{MgO}$ made when {m} of magnesium burns completely. $\\ce{2Mg + O2 -> 2MgO}$.',
    ],
    approachText: 'Mass of a reactant and a balanced equation; go through moles to the mass of product.',
    explanation:
      'Mass to moles, use the equation, then moles to mass. Here 2 moles of $\\ce{Mg}$ give 2 moles of $\\ce{MgO}$, so the moles are the same.',
    levels: ['gcse'],
    skills: ['reacting-masses', 'moles-mass'],
    reviewed: false,
  },
  {
    id: 'calc-gc-reacting-iron-oxide',
    topic: 'stoich',
    title: 'Reacting masses: iron from iron oxide',
    difficulty: 2,
    params: { m: { unit: 'g', min: 10, max: 400, sig: 3 } },
    masses: { M: 'Fe2O3', F: 'Fe' },
    given: [{ key: 'm', label: 'm(Fe₂O₃)', from: 'p.m' }],
    reference: [
      { id: 'n', label: 'n(Fe₂O₃)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
      { id: 'nF', label: 'n(Fe)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.n', a: '#1', b: '#2' } },
      { id: 'mF', label: 'm(Fe)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nF', M: 'g.F' } },
    ],
    answer: { node: 'mF', label: 'm(Fe)', unit: 'g' },
    misconceptions: [
      {
        reference: [
          { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'mF', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.F' } },
        ],
        answer: 'mF',
        message: 'Each mole of Fe₂O₃ makes two moles of iron. Use the numbers in the equation.',
        type: 'ratio',
        skill: 'reacting-masses',
      },
    ],
    wordings: [
      'Iron is made in the blast furnace: $\\ce{Fe2O3 + 3CO -> 2Fe + 3CO2}$. What is the greatest mass of iron that {m} of iron oxide can give?',
      'Calculate the mass of iron made from {m} of $\\ce{Fe2O3}$ in the reaction $\\ce{Fe2O3 + 3CO -> 2Fe + 3CO2}$.',
    ],
    approachText: 'Mass of iron oxide and a balanced equation where one mole gives two moles of iron.',
    explanation:
      'Find the moles of $\\ce{Fe2O3}$, double them because the equation shows $\\ce{Fe2O3}$ giving $\\ce{2Fe}$, then multiply by $A_\\mathrm{r}$ of iron.',
    levels: ['gcse'],
    skills: ['reacting-masses', 'moles-mass'],
    reviewed: false,
  },

  // ── Limiting reactant and balancing ───────────────────────────────────────
  {
    id: 'calc-gc-limiting-thermite',
    topic: 'stoich',
    title: 'Limiting reactant: aluminium and iron oxide',
    difficulty: 3,
    params: {
      mA: { unit: 'g', min: 2, max: 12, decimals: 1 },
      k: { unit: '1', min: 1.2, max: 2, decimals: 2 },
    },
    masses: { A: 'Al', M: 'Fe2O3', F: 'Fe' },
    setup: [
      { id: 'nA', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'p.mA', M: 'p.A' } },
      { id: 'need', op: 'scale', inputs: ['n.nA'], coef: 0.5 },
      { id: 'have', op: 'mul', inputs: ['n.need', 'p.k'] },
      { id: 'mO', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.have', M: 'p.M' } },
    ],
    given: [
      { key: 'mA', label: 'm(Al)', from: 'p.mA' },
      { key: 'mO', label: 'm(Fe₂O₃)', from: 'n.mO', unit: 'g', decimals: 1 },
    ],
    reference: [
      { id: 'nA', label: 'n(Al)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mA', M: 'g.A' } },
      { id: 'nO', label: 'n(Fe₂O₃) present', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mO', M: 'g.M' } },
      {
        id: 'need',
        label: 'n(Fe₂O₃) needed: less than present, so Al runs out',
        formula: 'mole-ratio',
        solveFor: 'nB',
        inputs: { nA: 'n.nA', a: '#2', b: '#1' },
      },
      { id: 'nF', label: 'n(Fe) from the Al', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nA', a: '#2', b: '#2' } },
      { id: 'mF', label: 'm(Fe)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nF', M: 'g.F' } },
    ],
    answer: { node: 'mF', label: 'm(Fe)', unit: 'g' },
    misconceptions: [
      {
        reference: [
          { id: 'nO', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mO', M: 'g.M' } },
          { id: 'nF', op: 'scale', inputs: ['n.nO'], coef: 2 },
          { id: 'mF', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nF', M: 'g.F' } },
        ],
        answer: 'mF',
        message: 'There is more Fe₂O₃ than the aluminium can use up. The limiting reactant, aluminium, decides how much iron forms.',
        type: 'concept',
        skill: 'limiting',
        step: 'need',
      },
    ],
    wordings: [
      '{mA} of aluminium is mixed with {mO} of iron oxide: $\\ce{2Al + Fe2O3 -> Al2O3 + 2Fe}$. Work out which reactant is limiting, then the greatest mass of iron that can form.',
      'In the thermite reaction, $\\ce{2Al + Fe2O3 -> Al2O3 + 2Fe}$, {mO} of $\\ce{Fe2O3}$ reacts with {mA} of aluminium. One reactant is in excess. Calculate the mass of iron made.',
    ],
    approachText: 'Masses of both reactants are given; find which one runs out, then the mass of product.',
    explanation:
      'Find the moles of both reactants. The equation needs half as many moles of $\\ce{Fe2O3}$ as of $\\ce{Al}$, and there is more than that, so aluminium runs out first. Use the moles of aluminium to find the iron.',
    levels: ['gcse'],
    skills: ['limiting', 'reacting-masses', 'moles-mass'],
    reviewed: false,
  },
  {
    id: 'calc-gc-limiting-acid',
    topic: 'stoich',
    title: 'Limiting reactant: magnesium and acid',
    difficulty: 3,
    params: {
      nH: { unit: 'mol', min: 0.05, max: 0.4, decimals: 3 },
      k: { unit: '1', min: 1.2, max: 1.9, decimals: 2 },
    },
    masses: { A: 'Mg', M: 'MgCl2' },
    setup: [
      { id: 'need', op: 'scale', inputs: ['p.nH'], coef: 0.5 },
      { id: 'have', op: 'mul', inputs: ['n.need', 'p.k'] },
      { id: 'mM', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.have', M: 'p.A' } },
    ],
    given: [
      { key: 'mM', label: 'm(Mg)', from: 'n.mM', unit: 'g', decimals: 2 },
      { key: 'nH', label: 'n(HCl)', from: 'p.nH' },
    ],
    reference: [
      { id: 'nM', label: 'n(Mg) present', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mM', M: 'g.A' } },
      {
        id: 'need',
        label: 'n(Mg) needed = n(MgCl₂): less than present, so HCl runs out',
        formula: 'mole-ratio',
        solveFor: 'nB',
        inputs: { nA: 'g.nH', a: '#2', b: '#1' },
      },
      { id: 'm', label: 'm(MgCl₂)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.need', M: 'g.M' } },
    ],
    answer: { node: 'm', label: 'm(MgCl₂)', unit: 'g' },
    misconceptions: [
      {
        reference: [
          { id: 'nM', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mM', M: 'g.A' } },
          { id: 'm', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nM', M: 'g.M' } },
        ],
        answer: 'm',
        message: 'The magnesium is in excess. The acid runs out first, so work from the moles of HCl.',
        type: 'concept',
        skill: 'limiting',
      },
      {
        reference: [{ id: 'm', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'g.nH', M: 'g.M' } }],
        answer: 'm',
        message: 'It takes two moles of HCl to make one mole of MgCl₂, so halve the moles of acid.',
        type: 'ratio',
        skill: 'reacting-masses',
        step: 'need',
      },
    ],
    wordings: [
      '{mM} of magnesium is added to acid containing {nH} of $\\ce{HCl}$: $\\ce{Mg + 2HCl -> MgCl2 + H2}$. One reactant is in excess. What mass of magnesium chloride forms?',
      'Magnesium reacts with hydrochloric acid: $\\ce{Mg + 2HCl -> MgCl2 + H2}$. A student uses {mM} of magnesium and {nH} of $\\ce{HCl}$. Find the limiting reactant, then the mass of $\\ce{MgCl2}$ made.',
    ],
    approachText: 'A mass of metal and the moles of acid are given; find which runs out, then the mass of salt.',
    explanation:
      'Each mole of $\\ce{Mg}$ needs two moles of $\\ce{HCl}$. Half the moles of acid is less than the moles of magnesium, so the acid is limiting. The moles of $\\ce{MgCl2}$ are half the moles of $\\ce{HCl}$.',
    levels: ['gcse'],
    skills: ['limiting', 'reacting-masses', 'moles-mass'],
    reviewed: false,
  },
  {
    id: 'calc-gc-balance-combustion',
    topic: 'stoich',
    title: 'Balancing an equation from masses',
    difficulty: 2,
    params: {
      m: { unit: 'g', min: 2, max: 30, decimals: 1 },
      c: { unit: '1', choices: [1, 3, 5], decimals: 0 },
    },
    masses: { O: 'O2' },
    variants: [
      { words: { name: 'methane', formula: '$\\ce{CH4}$' }, masses: { M: 'CH4' }, set: { c: 1 } },
      { words: { name: 'propane', formula: '$\\ce{C3H8}$' }, masses: { M: 'C3H8' }, set: { c: 3 } },
      { words: { name: 'pentane', formula: '$\\ce{C5H12}$' }, masses: { M: 'C5H12' }, set: { c: 5 } },
    ],
    setup: [
      // The alkane CₙH₂ₙ₊₂ with n = 1, 3 or 5 needs (3n + 1)/2 = 2, 5 or 8 O₂.
      { id: 'x', op: 'sum', inputs: ['p.c', '#1'], coefs: [1.5, 0.5] },
      { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'p.m', M: 'p.M' } },
      { id: 'nO', op: 'mul', inputs: ['n.n', 'n.x'] },
      { id: 'mO', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nO', M: 'p.O' } },
    ],
    given: [
      { key: 'm', label: 'm(alkane)', from: 'p.m' },
      { key: 'mO', label: 'm(O₂)', from: 'n.mO', unit: 'g', decimals: 1 },
    ],
    reference: [
      { id: 'n', label: 'n(alkane)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
      { id: 'nO', label: 'n(O₂)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mO', M: 'g.O' } },
      { id: 'x', label: 'x', op: 'div', inputs: ['n.nO', 'n.n'] },
    ],
    answer: { node: 'x', label: 'x', unit: '1' },
    tolerance: 0.03,
    misconceptions: [
      {
        reference: [{ id: 'x', op: 'div', inputs: ['g.mO', 'g.m'] }],
        answer: 'x',
        message: 'That is the ratio of masses. The numbers in an equation are a ratio of moles.',
        type: 'concept',
        skill: 'balancing',
      },
    ],
    wordings: [
      '{m} of {name}, {formula}, reacts with exactly {mO} of oxygen when it burns completely. Use the masses to find how many moles of oxygen, $x$, react with one mole of {name}.',
      '{m} of {name} ({formula}) needs {mO} of oxygen for complete combustion. In the balanced equation there is one molecule of {name} and $x$ of $\\ce{O2}$. Use the masses to find $x$.',
    ],
    approachText: 'Masses of a fuel and the oxygen it uses; turn them into moles to find the number in front of the oxygen.',
    explanation:
      'Turn both masses into moles, then divide the moles of oxygen by the moles of alkane. The answer is close to a whole number, and that is the number in front of $\\ce{O2}$.',
    levels: ['gcse'],
    skills: ['balancing', 'moles-mass'],
    reviewed: false,
  },

  // ── Concentration ─────────────────────────────────────────────────────────
  {
    id: 'calc-gc-concentration-mass',
    topic: 'stoich',
    title: 'Concentration in g/dm³',
    difficulty: 1,
    params: { m: { unit: 'g', min: 0.5, max: 20, sig: 3 }, V: { unit: 'cm3', choices: [50, 100, 150, 200, 250, 400, 500], decimals: 0 } },
    given: [
      { key: 'm', label: 'm(NaCl)', from: 'p.m' },
      { key: 'V', label: 'V', from: 'p.V' },
    ],
    // Salt dissolves up to about 360 g/dm³.
    constraint: (v) => v.answer! < 300,
    reference: [{ id: 'c', formula: 'mass-per-volume', solveFor: 'c', inputs: { m: 'g.m', V: 'g.V' } }],
    answer: { node: 'c', label: 'concentration', unit: 'g/dm3' },
    wordings: [
      '{m} of sodium chloride is dissolved in water to make {V} of solution. Calculate the concentration in $\\mathrm{g\\,dm^{-3}}$.',
      'A student makes {V} of solution containing {m} of salt. What is its concentration in $\\mathrm{g\\,dm^{-3}}$?',
    ],
    approachText: 'Mass of solute and the volume of solution in cm³; find the concentration in grams per cubic decimetre.',
    explanation:
      'Change the volume to $\\mathrm{dm^3}$ first by dividing by 1000. Then $\\text{concentration} = \\dfrac{\\text{mass}}{\\text{volume}}$. Writing $\\mathrm{g\\,dm^{-3}}$ is the same as writing grams per $\\mathrm{dm^3}$.',
    levels: ['gcse'],
    skills: ['conc-mass'],
    reviewed: false,
  },
  {
    id: 'calc-gc-mass-from-concentration',
    topic: 'stoich',
    title: 'Mass of solute from a concentration in g/dm³',
    difficulty: 1,
    params: { c: { unit: 'g/dm3', min: 2, max: 80, sig: 3 }, V: { unit: 'cm3', choices: [20, 25, 40, 50, 75, 150, 250], decimals: 0 } },
    given: [
      { key: 'c', label: 'concentration', from: 'p.c' },
      { key: 'V', label: 'V', from: 'p.V' },
    ],
    reference: [{ id: 'm', formula: 'mass-per-volume', solveFor: 'm', inputs: { c: 'g.c', V: 'g.V' } }],
    answer: { node: 'm', label: 'mass of solute', unit: 'g' },
    wordings: [
      'A solution has a concentration of {c}. What mass of solute is in {V} of it?',
      'Calculate the mass of solute in {V} of a {c} solution.',
    ],
    approachText: 'Concentration and a volume in cm³; find the mass dissolved.',
    explanation:
      'Change the volume to $\\mathrm{dm^3}$ by dividing by 1000, then $\\text{mass} = \\text{concentration} \\times \\text{volume}$.',
    levels: ['gcse'],
    skills: ['conc-mass'],
    reviewed: false,
  },
  {
    id: 'calc-gc-concentration-moles',
    topic: 'stoich',
    title: 'Concentration in mol/dm³',
    difficulty: 1,
    params: {
      n: { unit: 'mol', min: 0.005, max: 0.6, sig: 3 },
      V: { unit: 'cm3', choices: [50, 100, 150, 200, 250, 400, 500], decimals: 0 },
    },
    given: [
      { key: 'n', label: 'n', from: 'p.n' },
      { key: 'V', label: 'V', from: 'p.V' },
    ],
    constraint: (v) => v.answer! < 3000,
    reference: [{ id: 'c', formula: 'concentration', solveFor: 'c', inputs: { n: 'g.n', V: 'g.V' } }],
    answer: { node: 'c', label: 'concentration', unit: 'mol/dm3' },
    wordings: [
      '{V} of a solution contains {n} of solute. What is its concentration in $\\mathrm{mol\\,dm^{-3}}$?',
      'Calculate the concentration, in $\\mathrm{mol\\,dm^{-3}}$, when {n} of solute is dissolved to make {V} of solution.',
    ],
    approachText: 'Moles of solute and a volume in cm³; find the concentration.',
    explanation:
      'Change the volume to $\\mathrm{dm^3}$ by dividing by 1000, then $\\text{concentration} = \\dfrac{\\text{moles}}{\\text{volume}}$.',
    levels: ['gcse'],
    skills: ['conc-mol'],
    reviewed: false,
  },
  {
    id: 'calc-gc-concentration-convert',
    topic: 'stoich',
    title: 'Changing g/dm³ into mol/dm³',
    difficulty: 2,
    params: { rho: { unit: 'g/dm3', min: 2, max: 60, sig: 3 } },
    masses: { Mr: 'NaOH' },
    given: [{ key: 'rho', label: 'concentration (g/dm³)', from: 'p.rho' }],
    reference: [{ id: 'c', formula: 'mass-concentration', solveFor: 'c', inputs: { rho: 'g.rho', M: 'g.Mr' } }],
    answer: { node: 'c', label: 'concentration', unit: 'mol/dm3' },
    wordings: [
      'A solution of sodium hydroxide, $\\ce{NaOH}$, has a concentration of {rho}. What is this in $\\mathrm{mol\\,dm^{-3}}$?',
      'Convert a concentration of {rho} of $\\ce{NaOH}$ into $\\mathrm{mol\\,dm^{-3}}$.',
    ],
    approachText: 'Turn a concentration in grams per cubic decimetre into moles per cubic decimetre.',
    explanation:
      'Both concentrations are for the same $1\\,\\mathrm{dm^3}$, so only the solute changes from grams to moles: divide by $M_\\mathrm{r}$.',
    levels: ['gcse'],
    skills: ['conc-mol', 'conc-mass'],
    reviewed: false,
  },
  {
    id: 'calc-gc-mass-for-solution',
    topic: 'stoich',
    title: 'Mass needed to make a solution',
    difficulty: 2,
    params: {
      c: { unit: 'mol/dm3', min: 0.05, max: 1.5, sig: 3 },
      V: { unit: 'cm3', choices: [100, 200, 250, 500], decimals: 0 },
    },
    masses: { Mr: 'Na2CO3' },
    given: [
      { key: 'c', label: 'c', from: 'p.c' },
      { key: 'V', label: 'V', from: 'p.V' },
    ],
    reference: [
      { id: 'n', label: 'n(Na₂CO₃)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
      { id: 'm', label: 'm(Na₂CO₃)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.Mr' } },
    ],
    answer: { node: 'm', label: 'm(Na₂CO₃)', unit: 'g' },
    misconceptions: [
      {
        reference: [
          { id: 'c1', op: 'mul', inputs: ['g.c', 'g.Mr'] },
          { id: 'm', op: 'mul', inputs: ['n.c1', '#1@dm3'] },
        ],
        answer: 'm',
        message: 'That is the mass for 1 dm³. Find the moles in the volume you are making first.',
        type: 'formula',
        skill: 'conc-mol',
      },
    ],
    wordings: [
      'What mass of sodium carbonate, $\\ce{Na2CO3}$, is needed to make {V} of a {c} solution?',
      'A student wants {V} of {c} sodium carbonate solution. Calculate the mass of $\\ce{Na2CO3}$ to weigh out.',
    ],
    approachText: 'Concentration and volume of a solution to make; find the moles, then the mass to weigh out.',
    explanation:
      'With the volume in $\\mathrm{dm^3}$, $\\text{moles} = \\text{concentration} \\times \\text{volume}$. Then $\\text{mass} = \\text{moles} \\times M_\\mathrm{r}$.',
    levels: ['gcse'],
    skills: ['conc-mol', 'moles-mass'],
    reviewed: false,
  },

  // ── Titration ─────────────────────────────────────────────────────────────
  {
    id: 'calc-gc-titration-one-to-one',
    topic: 'stoich',
    title: 'Titration: hydrochloric acid and sodium hydroxide',
    difficulty: 2,
    params: {
      Vb: { unit: 'cm3', choices: [25], decimals: 1 },
      cb: { unit: 'mol/dm3', min: 0.05, max: 0.5, sig: 3 },
      Va: { unit: 'cm3', min: 15, max: 40, decimals: 1 },
    },
    given: [
      { key: 'Vb', label: 'V(NaOH)', from: 'p.Vb' },
      { key: 'cb', label: 'c(NaOH)', from: 'p.cb' },
      { key: 'Va', label: 'V(HCl)', from: 'p.Va' },
    ],
    reference: [
      { id: 'n', label: 'n(NaOH) = n(HCl)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cb', V: 'g.Vb' } },
      { id: 'c', label: 'c(HCl)', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.n', V: 'g.Va' } },
    ],
    answer: { node: 'c', label: 'c(HCl)', unit: 'mol/dm3' },
    // Nearly equal volumes hide a swap, and make a rounded answer look like one.
    constraint: (v) => Math.abs(v.Va! / v.Vb! - 1) > 0.05,
    misconceptions: [
      {
        reference: [
          { id: 'n', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cb', V: 'g.Va' } },
          { id: 'c', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.n', V: 'g.Vb' } },
        ],
        answer: 'c',
        message: 'The volumes are swapped. Use the sodium hydroxide’s own volume to find its moles.',
        type: 'formula',
        skill: 'titration',
      },
    ],
    wordings: [
      '{Vb} of {cb} sodium hydroxide is exactly neutralised by {Va} of hydrochloric acid: $\\ce{HCl + NaOH -> NaCl + H2O}$. Calculate the concentration of the acid.',
      'In a titration, {Va} of hydrochloric acid reacts with {Vb} of {cb} $\\ce{NaOH}$. $\\ce{HCl + NaOH -> NaCl + H2O}$. What is the concentration of the $\\ce{HCl}$?',
    ],
    approachText: 'A titration where acid and alkali react one to one; find the concentration of the acid.',
    explanation:
      'Start with the solution you know most about: $n(\\ce{NaOH}) = c \\times V$, with $V$ in $\\mathrm{dm^3}$. The equation is 1 to 1, so the moles of $\\ce{HCl}$ are the same. Divide them by the volume of acid.',
    levels: ['gcse'],
    skills: ['titration', 'conc-mol'],
    reviewed: false,
  },
  {
    id: 'calc-gc-titration-carbonate',
    topic: 'stoich',
    title: 'Titration: sodium carbonate and hydrochloric acid',
    difficulty: 3,
    params: {
      Vb: { unit: 'cm3', choices: [25], decimals: 1 },
      cb: { unit: 'mol/dm3', min: 0.04, max: 0.2, sig: 3 },
      Va: { unit: 'cm3', min: 15, max: 40, decimals: 1 },
    },
    given: [
      { key: 'Vb', label: 'V(Na₂CO₃)', from: 'p.Vb' },
      { key: 'cb', label: 'c(Na₂CO₃)', from: 'p.cb' },
      { key: 'Va', label: 'V(HCl)', from: 'p.Va' },
    ],
    reference: [
      { id: 'n', label: 'n(Na₂CO₃)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cb', V: 'g.Vb' } },
      { id: 'nA', label: 'n(HCl)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.n', a: '#1', b: '#2' } },
      { id: 'c', label: 'c(HCl)', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.nA', V: 'g.Va' } },
    ],
    answer: { node: 'c', label: 'c(HCl)', unit: 'mol/dm3' },
    misconceptions: [
      {
        reference: [
          { id: 'n', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cb', V: 'g.Vb' } },
          { id: 'c', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.n', V: 'g.Va' } },
        ],
        answer: 'c',
        message: 'Each mole of Na₂CO₃ reacts with two moles of HCl. Double the moles.',
        type: 'ratio',
        skill: 'titration',
      },
      {
        reference: [
          { id: 'n', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cb', V: 'g.Vb' } },
          { id: 'nA', op: 'scale', inputs: ['n.n'], coef: 0.5 },
          { id: 'c', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.nA', V: 'g.Va' } },
        ],
        answer: 'c',
        message: 'The ratio is the wrong way round: there are more moles of HCl than of Na₂CO₃.',
        type: 'ratio',
        skill: 'titration',
      },
    ],
    wordings: [
      '{Vb} of {cb} sodium carbonate solution needs {Va} of hydrochloric acid to react completely: $\\ce{Na2CO3 + 2HCl -> 2NaCl + H2O + CO2}$. Find the concentration of the acid.',
      'A student titrates {Vb} of {cb} $\\ce{Na2CO3}$ with hydrochloric acid and uses {Va}. $\\ce{Na2CO3 + 2HCl -> 2NaCl + H2O + CO2}$. Calculate the concentration of the $\\ce{HCl}$.',
    ],
    approachText: 'A titration where one mole of carbonate reacts with two moles of acid; find the concentration of the acid.',
    explanation:
      '$n(\\ce{Na2CO3}) = c \\times V$, with $V$ in $\\mathrm{dm^3}$. The equation shows two $\\ce{HCl}$ for each $\\ce{Na2CO3}$, so double the moles, then divide by the volume of acid.',
    levels: ['gcse'],
    skills: ['titration', 'conc-mol'],
    reviewed: false,
  },

  // ── Gas volumes ───────────────────────────────────────────────────────────
  {
    id: 'calc-gc-gas-volume-from-moles',
    topic: 'stoich',
    title: 'Volume of a gas from moles',
    difficulty: 1,
    params: { n: { unit: 'mol', min: 0.02, max: 4, sig: 3 }, Vm: GAS },
    given: [
      { key: 'n', label: 'n(gas)', from: 'p.n' },
      { key: 'Vm', label: 'molar gas volume', from: 'p.Vm' },
    ],
    reference: [{ id: 'V', label: 'V(gas)', formula: 'gas-volume', solveFor: 'V', inputs: { n: 'g.n' } }],
    answer: { node: 'V', label: 'volume of gas', unit: 'dm3' },
    wordings: [
      'What volume does {n} of oxygen take up at room temperature and pressure? The molar gas volume is {Vm}.',
      'Calculate the volume, in $\\mathrm{dm^3}$, of {n} of carbon dioxide at room temperature and pressure (molar gas volume {Vm}).',
    ],
    approachText: 'Moles of a gas at room temperature and pressure; find its volume.',
    explanation:
      'At room temperature and pressure one mole of any gas takes up $24\\,\\mathrm{dm^3}$, so $\\text{volume} = \\text{moles} \\times 24$. It does not matter which gas it is.',
    levels: ['gcse'],
    skills: ['gas-volume'],
    reviewed: false,
  },
  {
    id: 'calc-gc-moles-from-gas-volume',
    topic: 'stoich',
    title: 'Moles of gas from a volume in cm³',
    difficulty: 1,
    params: { V: { unit: 'cm3', min: 20, max: 900, decimals: 0 }, Vm: GAS },
    given: [
      { key: 'V', label: 'V(gas)', from: 'p.V' },
      { key: 'Vm', label: 'molar gas volume', from: 'p.Vm' },
    ],
    reference: [{ id: 'n', label: 'n(gas)', formula: 'gas-volume', solveFor: 'n', inputs: { V: 'g.V' } }],
    answer: { node: 'n', label: 'moles of gas', unit: 'mol' },
    wordings: [
      'A reaction gives off {V} of hydrogen, measured at room temperature and pressure. How many moles is this? The molar gas volume is {Vm}.',
      'Calculate the number of moles in {V} of gas at room temperature and pressure (molar gas volume {Vm}).',
    ],
    approachText: 'Volume of a gas in cm³ at room temperature and pressure; find the moles.',
    explanation:
      'Change the volume to $\\mathrm{dm^3}$ by dividing by 1000, then divide by 24. Or divide the volume in $\\mathrm{cm^3}$ by 24 000.',
    levels: ['gcse'],
    skills: ['gas-volume'],
    reviewed: false,
  },
  {
    id: 'calc-gc-gas-volume-from-mass',
    topic: 'stoich',
    title: 'Volume of hydrogen from a mass of metal',
    difficulty: 2,
    params: { m: { unit: 'g', min: 0.05, max: 6, sig: 3 }, Vm: GAS },
    masses: { A: 'Mg' },
    given: [
      { key: 'm', label: 'm(Mg)', from: 'p.m' },
      { key: 'Vm', label: 'molar gas volume', from: 'p.Vm' },
    ],
    reference: [
      { id: 'n', label: 'n(Mg) = n(H₂)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.A' } },
      { id: 'V', label: 'V(H₂)', formula: 'gas-volume', solveFor: 'V', inputs: { n: 'n.n' } },
    ],
    answer: { node: 'V', label: 'V(H₂)', unit: 'dm3' },
    misconceptions: [
      {
        reference: [
          { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.A' } },
          { id: 'n2', op: 'scale', inputs: ['n.n'], coef: 2 },
          { id: 'V', formula: 'gas-volume', solveFor: 'V', inputs: { n: 'n.n2' } },
        ],
        answer: 'V',
        message: 'The 2 in the equation belongs to HCl. One mole of magnesium gives one mole of hydrogen.',
        type: 'ratio',
        skill: 'reacting-masses',
        step: 'n',
      },
    ],
    wordings: [
      '{m} of magnesium reacts completely with acid: $\\ce{Mg + 2HCl -> MgCl2 + H2}$. What volume of hydrogen, in $\\mathrm{dm^3}$, forms at room temperature and pressure? The molar gas volume is {Vm}.',
      'Calculate the volume of hydrogen, in $\\mathrm{dm^3}$, made when {m} of magnesium dissolves in excess hydrochloric acid at room temperature and pressure. $\\ce{Mg + 2HCl -> MgCl2 + H2}$. Molar gas volume: {Vm}.',
    ],
    approachText: 'Mass of a metal that reacts with acid; go through moles to the volume of gas.',
    explanation:
      'Find the moles of magnesium. The equation shows one $\\ce{H2}$ for each $\\ce{Mg}$, so the moles of gas are the same. Multiply by 24 for the volume in $\\mathrm{dm^3}$.',
    levels: ['gcse'],
    skills: ['gas-volume', 'moles-mass', 'reacting-masses'],
    reviewed: false,
  },

  // ── Yield and atom economy ────────────────────────────────────────────────
  {
    id: 'calc-gc-yield',
    topic: 'stoich',
    title: 'Percentage yield',
    difficulty: 1,
    params: { theo: { unit: 'g', min: 5, max: 80, sig: 3 }, Y: { unit: '%', min: 35, max: 96 } },
    setup: [{ id: 'act', formula: 'percentage-yield', solveFor: 'act', inputs: { Y: 'p.Y', theo: 'p.theo' } }],
    given: [
      { key: 'act', label: 'actual mass', from: 'n.act', unit: 'g', sig: 3 },
      { key: 'theo', label: 'theoretical mass', from: 'p.theo' },
    ],
    reference: [{ id: 'Y', formula: 'percentage-yield', solveFor: 'Y', inputs: { act: 'g.act', theo: 'g.theo' } }],
    answer: { node: 'Y', label: 'percentage yield', unit: '%' },
    // At a yield of 50%, the percentage lost is the same number.
    constraint: (v) => Math.abs(v.act! / v.theo! - 0.5) > 0.01,
    misconceptions: [
      {
        reference: [
          { id: 'd', op: 'sub', inputs: ['g.theo', 'g.act'] },
          { id: 'Y', op: 'div', inputs: ['n.d', 'g.theo'] },
        ],
        answer: 'Y',
        message: 'That is the percentage lost. The yield is the share that was made.',
        type: 'concept',
        skill: 'yield',
      },
    ],
    wordings: [
      'A reaction could make {theo} of product at most. A student collects {act}. Calculate the percentage yield.',
      'The theoretical mass of a product is {theo}, but only {act} is obtained. What is the percentage yield?',
    ],
    approachText: 'The mass of product collected and the greatest possible mass; find the percentage yield.',
    explanation:
      '$\\text{percentage yield} = \\dfrac{\\text{mass of product actually made}}{\\text{maximum theoretical mass}} \\times 100$. It cannot be more than 100%.',
    levels: ['gcse'],
    skills: ['yield'],
    reviewed: false,
  },
  {
    id: 'calc-gc-yield-copper-oxide',
    topic: 'stoich',
    title: 'Percentage yield from a reacting mass',
    difficulty: 3,
    params: {
      m: { unit: 'g', min: 5, max: 40, decimals: 1 },
      Y: { unit: '%', min: 45, max: 96 },
    },
    masses: { M: 'CuCO3', P: 'CuO' },
    setup: [
      { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'p.m', M: 'p.M' } },
      { id: 'theo', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'p.P' } },
      { id: 'act', formula: 'percentage-yield', solveFor: 'act', inputs: { Y: 'p.Y', theo: 'n.theo' } },
    ],
    given: [
      { key: 'm', label: 'm(CuCO₃)', from: 'p.m' },
      { key: 'act', label: 'm(CuO) made', from: 'n.act', unit: 'g', decimals: 2 },
    ],
    reference: [
      { id: 'n', label: 'n(CuCO₃) = n(CuO)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
      { id: 'theo', label: 'Theoretical m(CuO)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.P' } },
      { id: 'Y', formula: 'percentage-yield', solveFor: 'Y', inputs: { act: 'g.act', theo: 'n.theo' } },
    ],
    answer: { node: 'Y', label: 'percentage yield', unit: '%' },
    misconceptions: [
      {
        reference: [{ id: 'Y', formula: 'percentage-yield', solveFor: 'Y', inputs: { act: 'g.act', theo: 'g.m' } }],
        answer: 'Y',
        message: 'Compare the copper oxide made with the copper oxide that was possible, not with the copper carbonate you started with.',
        type: 'concept',
        skill: 'yield',
        step: 'theo',
      },
    ],
    wordings: [
      'Heating {m} of copper carbonate gives {act} of copper oxide: $\\ce{CuCO3 -> CuO + CO2}$. Calculate the percentage yield of copper oxide.',
      'A student heats {m} of $\\ce{CuCO3}$ and collects {act} of $\\ce{CuO}$. $\\ce{CuCO3 -> CuO + CO2}$. What is the percentage yield?',
    ],
    approachText: 'Mass of reactant and the mass of product collected; find the theoretical mass first, then the yield.',
    explanation:
      'First find the theoretical mass: moles of $\\ce{CuCO3}$, then the same moles of $\\ce{CuO}$, then a mass. Then divide the mass made by that and multiply by 100.',
    levels: ['gcse'],
    skills: ['yield', 'reacting-masses', 'moles-mass'],
    reviewed: false,
  },
  {
    id: 'calc-gc-atom-economy-oxide',
    topic: 'stoich',
    title: 'Atom economy of extracting a metal',
    difficulty: 2,
    params: {},
    masses: { O: 'O', Al: 'Al' },
    variants: [
      { words: { name: 'iron', equation: '$\\ce{Fe2O3 + 2Al -> 2Fe + Al2O3}$' }, masses: { X: 'Fe' } },
      { words: { name: 'chromium', equation: '$\\ce{Cr2O3 + 2Al -> 2Cr + Al2O3}$' }, masses: { X: 'Cr' } },
      { words: { name: 'manganese', equation: '$\\ce{Mn2O3 + 2Al -> 2Mn + Al2O3}$' }, masses: { X: 'Mn' } },
      { words: { name: 'vanadium', equation: '$\\ce{V2O3 + 2Al -> 2V + Al2O3}$' }, masses: { X: 'V' } },
    ],
    given: [],
    reference: [
      { id: 'want', label: 'Mass of the metal', op: 'scale', inputs: ['g.X'], coef: 2 },
      { id: 'all', label: 'Mass of the oxide + 2Al', op: 'sum', inputs: ['g.X', 'g.O', 'g.Al'], coefs: [2, 3, 2] },
      { id: 'AE', formula: 'atom-economy', solveFor: 'AE', inputs: { want: 'n.want', all: 'n.all' } },
    ],
    answer: { node: 'AE', label: 'atom economy', unit: '%' },
    misconceptions: [
      {
        reference: [
          { id: 'all', op: 'sum', inputs: ['g.X', 'g.O', 'g.Al'], coefs: [2, 3, 2] },
          { id: 'AE', op: 'div', inputs: ['g.X', 'n.all'] },
        ],
        answer: 'AE',
        message: 'The equation makes two atoms of the metal, so use twice its relative atomic mass.',
        type: 'ratio',
        skill: 'atom-economy',
      },
      {
        reference: [
          { id: 'want', op: 'scale', inputs: ['g.X'], coef: 2 },
          { id: 'all', op: 'sum', inputs: ['g.X', 'g.O', 'g.Al'], coefs: [2, 3, 1] },
          { id: 'AE', op: 'div', inputs: ['n.want', 'n.all'] },
        ],
        answer: 'AE',
        message: 'There are two Al in the equation. Count them both.',
        type: 'ratio',
        skill: 'atom-economy',
      },
    ],
    wordings: [
      'Aluminium is used to extract {name} from its oxide: {equation}. Calculate the atom economy for making {name}.',
      'What is the percentage atom economy of {equation} if {name} is the useful product?',
    ],
    approachText: 'A balanced equation for extracting a metal; compare the mass of metal with the mass of all the reactants.',
    explanation:
      '$\\text{atom economy} = \\dfrac{M_\\mathrm{r}\\text{ of desired product}}{\\text{total } M_\\mathrm{r}\\text{ of reactants}} \\times 100$, using the numbers in the equation. The desired product is two atoms of the metal; the reactants are its oxide and $\\ce{2Al}$.',
    levels: ['gcse'],
    skills: ['atom-economy', 'formula-mass'],
    reviewed: false,
  },
  {
    id: 'calc-gc-atom-economy-medicine',
    topic: 'stoich',
    title: 'Atom economy of making a medicine',
    difficulty: 2,
    params: {},
    masses: { B: 'NaOH' },
    variants: [
      {
        words: { acid: 'aspirin', medicine: 'sodium aspirin', equation: '$\\ce{C9H8O4 + NaOH -> C9H7NaO4 + H2O}$' },
        masses: { P: 'C9H7NaO4', A: 'C9H8O4' },
      },
      {
        words: { acid: 'ibuprofen', medicine: 'ibuprofen sodium', equation: '$\\ce{C13H18O2 + NaOH -> C13H17NaO2 + H2O}$' },
        masses: { P: 'C13H17NaO2', A: 'C13H18O2' },
      },
      {
        words: { acid: 'naproxen', medicine: 'naproxen sodium', equation: '$\\ce{C14H14O3 + NaOH -> C14H13NaO3 + H2O}$' },
        masses: { P: 'C14H13NaO3', A: 'C14H14O3' },
      },
      {
        words: { acid: 'valproic acid', medicine: 'sodium valproate', equation: '$\\ce{C8H16O2 + NaOH -> C8H15NaO2 + H2O}$' },
        masses: { P: 'C8H15NaO2', A: 'C8H16O2' },
      },
      {
        words: { acid: 'salicylic acid', medicine: 'sodium salicylate', equation: '$\\ce{C7H6O3 + NaOH -> C7H5NaO3 + H2O}$' },
        masses: { P: 'C7H5NaO3', A: 'C7H6O3' },
      },
    ],
    given: [],
    reference: [
      { id: 'all', label: 'Mass of the reactants', op: 'add', inputs: ['g.A', 'g.B'] },
      { id: 'AE', formula: 'atom-economy', solveFor: 'AE', inputs: { want: 'g.P', all: 'n.all' } },
    ],
    answer: { node: 'AE', label: 'atom economy', unit: '%' },
    misconceptions: [
      {
        reference: [{ id: 'AE', op: 'div', inputs: ['g.P', 'g.A'] }],
        answer: 'AE',
        message: 'Divide by the total for all the reactants. Sodium hydroxide counts too.',
        type: 'concept',
        skill: 'atom-economy',
      },
    ],
    wordings: [
      'The medicine {medicine} is made from {acid} and sodium hydroxide: {equation}. Calculate the percentage atom economy.',
      '{equation} makes the medicine {medicine}, with water as waste. What is the atom economy?',
    ],
    approachText: 'Balanced equation with two reactants and one useful product; find the atom economy.',
    explanation:
      'Add the $M_\\mathrm{r}$ of all the reactants. Divide the $M_\\mathrm{r}$ of the useful product by that total and multiply by 100. The rest of the mass ends up as waste.',
    levels: ['gcse'],
    skills: ['atom-economy'],
    reviewed: false,
  },

  // ── Bond energies ─────────────────────────────────────────────────────────
  {
    id: 'calc-gc-bond-hydrogen-chloride',
    topic: 'thermo',
    title: 'Bond energies: making hydrogen chloride',
    difficulty: 1,
    params: {
      HH: { unit: 'kJ/mol', min: 432, max: 440, decimals: 0 },
      CC: { unit: 'kJ/mol', min: 239, max: 246, decimals: 0 },
      HC: { unit: 'kJ/mol', min: 427, max: 434, decimals: 0 },
    },
    given: [
      { key: 'HH', label: 'H–H', from: 'p.HH' },
      { key: 'CC', label: 'Cl–Cl', from: 'p.CC' },
      { key: 'HC', label: 'H–Cl', from: 'p.HC' },
    ],
    reference: [
      { id: 'in', label: 'Energy to break bonds', op: 'add', inputs: ['g.HH', 'g.CC'] },
      { id: 'out', label: 'Energy from making bonds', op: 'scale', inputs: ['g.HC'], coef: 2 },
      { id: 'dH', label: 'Energy change', op: 'sub', inputs: ['n.in', 'n.out'] },
    ],
    answer: { node: 'dH', label: 'energy change', unit: 'kJ/mol' },
    misconceptions: [
      {
        reference: [
          { id: 'in', op: 'add', inputs: ['g.HH', 'g.CC'] },
          { id: 'out', op: 'scale', inputs: ['g.HC'], coef: 2 },
          { id: 'dH', op: 'sub', inputs: ['n.out', 'n.in'] },
        ],
        answer: 'dH',
        message: 'Subtract the other way round: bonds broken minus bonds made. An exothermic reaction has a negative energy change.',
        type: 'sign',
        skill: 'bond-energies',
      },
      {
        reference: [
          { id: 'in', op: 'add', inputs: ['g.HH', 'g.CC'] },
          { id: 'dH', op: 'sub', inputs: ['n.in', 'g.HC'] },
        ],
        answer: 'dH',
        message: 'Two HCl molecules form, so two H–Cl bonds are made.',
        type: 'ratio',
        skill: 'bond-energies',
      },
    ],
    wordings: [
      'Use the bond energies to find the overall energy change for $\\ce{H2 + Cl2 -> 2HCl}$. $\\ce{H-H}$: {HH}; $\\ce{Cl-Cl}$: {CC}; $\\ce{H-Cl}$: {HC}.',
      'Hydrogen burns in chlorine: $\\ce{H2 + Cl2 -> 2HCl}$. The bond energies are $\\ce{H-H}$ {HH}, $\\ce{Cl-Cl}$ {CC} and $\\ce{H-Cl}$ {HC}. Calculate the energy change of the reaction.',
    ],
    approachText: 'Bond energies for hydrogen, chlorine and hydrogen chloride; find the overall energy change.',
    explanation:
      '$\\text{energy change} = \\text{energy to break bonds} - \\text{energy released making bonds}$. One $\\ce{H-H}$ and one $\\ce{Cl-Cl}$ break; two $\\ce{H-Cl}$ form. More energy comes out than goes in, so the answer is negative and the reaction is exothermic.',
    levels: ['gcse'],
    skills: ['bond-energies'],
    reviewed: false,
  },
  {
    id: 'calc-gc-bond-ammonia',
    topic: 'thermo',
    title: 'Bond energies: making ammonia',
    difficulty: 2,
    params: {
      NN: { unit: 'kJ/mol', min: 940, max: 948, decimals: 0 },
      HH: { unit: 'kJ/mol', min: 432, max: 438, decimals: 0 },
      NH: { unit: 'kJ/mol', min: 388, max: 393, decimals: 0 },
    },
    given: [
      { key: 'NN', label: 'N≡N', from: 'p.NN' },
      { key: 'HH', label: 'H–H', from: 'p.HH' },
      { key: 'NH', label: 'N–H', from: 'p.NH' },
    ],
    reference: [
      { id: 'in', label: 'Energy to break bonds', op: 'sum', inputs: ['g.NN', 'g.HH'], coefs: [1, 3] },
      { id: 'out', label: 'Energy from making bonds', op: 'scale', inputs: ['g.NH'], coef: 6 },
      { id: 'dH', label: 'Energy change', op: 'sub', inputs: ['n.in', 'n.out'] },
    ],
    answer: { node: 'dH', label: 'energy change', unit: 'kJ/mol' },
    misconceptions: [
      {
        reference: [
          { id: 'in', op: 'sum', inputs: ['g.NN', 'g.HH'], coefs: [1, 3] },
          { id: 'out', op: 'scale', inputs: ['g.NH'], coef: 3 },
          { id: 'dH', op: 'sub', inputs: ['n.in', 'n.out'] },
        ],
        answer: 'dH',
        message: 'Two NH₃ molecules form, with three N–H bonds each: six bonds in all.',
        type: 'ratio',
        skill: 'bond-energies',
      },
      {
        reference: [
          { id: 'in', op: 'sum', inputs: ['g.NN', 'g.HH'], coefs: [1, 3] },
          { id: 'out', op: 'scale', inputs: ['g.NH'], coef: 6 },
          { id: 'dH', op: 'sub', inputs: ['n.out', 'n.in'] },
        ],
        answer: 'dH',
        message: 'Subtract the other way round: bonds broken minus bonds made.',
        type: 'sign',
        skill: 'bond-energies',
      },
    ],
    wordings: [
      'Calculate the energy change for $\\ce{N2 + 3H2 -> 2NH3}$ from these bond energies: $\\ce{N#N}$ {NN}, $\\ce{H-H}$ {HH}, $\\ce{N-H}$ {NH}.',
      'In the Haber process, $\\ce{N2 + 3H2 -> 2NH3}$. Bond energies: $\\ce{N#N}$ {NN}; $\\ce{H-H}$ {HH}; $\\ce{N-H}$ {NH}. What is the overall energy change?',
    ],
    approachText: 'Bond energies for nitrogen, hydrogen and ammonia; count the bonds, then find the overall energy change.',
    explanation:
      'Break one $\\ce{N#N}$ and three $\\ce{H-H}$. Make six $\\ce{N-H}$: two molecules with three bonds each. Then $\\text{energy change} = \\text{broken} - \\text{made}$, which is negative.',
    levels: ['gcse'],
    skills: ['bond-energies'],
    reviewed: false,
  },
  {
    id: 'calc-gc-bond-hydrogen-bromide',
    topic: 'thermo',
    title: 'Bond energies: an endothermic reaction',
    difficulty: 2,
    params: {
      HB: { unit: 'kJ/mol', min: 362, max: 369, decimals: 0 },
      HH: { unit: 'kJ/mol', min: 432, max: 438, decimals: 0 },
      BB: { unit: 'kJ/mol', min: 190, max: 196, decimals: 0 },
    },
    given: [
      { key: 'HB', label: 'H–Br', from: 'p.HB' },
      { key: 'HH', label: 'H–H', from: 'p.HH' },
      { key: 'BB', label: 'Br–Br', from: 'p.BB' },
    ],
    reference: [
      { id: 'in', label: 'Energy to break bonds', op: 'scale', inputs: ['g.HB'], coef: 2 },
      { id: 'out', label: 'Energy from making bonds', op: 'add', inputs: ['g.HH', 'g.BB'] },
      { id: 'dH', label: 'Energy change', op: 'sub', inputs: ['n.in', 'n.out'] },
    ],
    answer: { node: 'dH', label: 'energy change', unit: 'kJ/mol' },
    misconceptions: [
      {
        reference: [
          { id: 'in', op: 'scale', inputs: ['g.HB'], coef: 2 },
          { id: 'out', op: 'add', inputs: ['g.HH', 'g.BB'] },
          { id: 'dH', op: 'sub', inputs: ['n.out', 'n.in'] },
        ],
        answer: 'dH',
        message: 'Subtract the other way round: bonds broken minus bonds made. This reaction takes in energy, so the answer is positive.',
        type: 'sign',
        skill: 'bond-energies',
      },
    ],
    wordings: [
      'Hydrogen bromide breaks down when heated: $\\ce{2HBr -> H2 + Br2}$. Use the bond energies $\\ce{H-Br}$ {HB}, $\\ce{H-H}$ {HH} and $\\ce{Br-Br}$ {BB} to find the energy change.',
      'Calculate the energy change for $\\ce{2HBr -> H2 + Br2}$. Bond energies: $\\ce{H-Br}$ {HB}; $\\ce{H-H}$ {HH}; $\\ce{Br-Br}$ {BB}.',
    ],
    approachText: 'Bond energies for a reaction that takes in energy; find the overall energy change.',
    explanation:
      'Two $\\ce{H-Br}$ bonds break; one $\\ce{H-H}$ and one $\\ce{Br-Br}$ form. Breaking takes in more energy than making gives out, so the energy change is positive: the reaction is endothermic.',
    levels: ['gcse'],
    skills: ['bond-energies'],
    reviewed: false,
  },

  // ── Rates ─────────────────────────────────────────────────────────────────
  {
    id: 'calc-gc-mean-rate-gas',
    topic: 'kinetics',
    title: 'Mean rate from a volume of gas',
    difficulty: 1,
    params: { V: { unit: 'cm3', min: 15, max: 95, decimals: 0 }, t: { unit: 's', min: 20, max: 180, decimals: 0 } },
    given: [
      { key: 'V', label: 'gas collected', from: 'p.V' },
      { key: 't', label: 'time', from: 'p.t' },
    ],
    reference: [{ id: 'rate', formula: 'mean-rate', solveFor: 'rate', inputs: { Q: 'g.V', t: 'g.t' } }],
    answer: { node: 'rate', label: 'mean rate', unit: 'cm3/s' },
    misconceptions: [
      {
        reference: [
          { id: 'r', op: 'div', inputs: ['g.V', 'g.t'] },
          { id: 'rate', op: 'scale', inputs: ['n.r'], coef: 60 },
        ],
        answer: 'rate',
        message: 'That is the rate for each minute. The time is in seconds, so give the rate for each second.',
        type: 'units',
        skill: 'mean-rate',
      },
    ],
    wordings: [
      'Marble chips react with acid and give {V} of carbon dioxide in {t}. Calculate the mean rate of reaction in $\\mathrm{cm^3\\,s^{-1}}$.',
      'A gas syringe fills with {V} of gas in {t}. What is the mean rate of the reaction, in $\\mathrm{cm^3\\,s^{-1}}$?',
    ],
    approachText: 'Volume of gas collected and the time it took; find the mean rate.',
    explanation:
      '$\\text{mean rate} = \\dfrac{\\text{quantity of product formed}}{\\text{time taken}}$. The units follow from the division: $\\mathrm{cm^3}$ divided by seconds gives $\\mathrm{cm^3\\,s^{-1}}$.',
    levels: ['gcse'],
    skills: ['mean-rate'],
    reviewed: false,
  },
  {
    id: 'calc-gc-mean-rate-mass',
    topic: 'kinetics',
    title: 'Mean rate from a loss in mass',
    difficulty: 1,
    params: {
      m1: { unit: 'g', min: 120, max: 180, decimals: 2 },
      loss: { unit: 'g', min: 0.6, max: 4, decimals: 2 },
      t: { unit: 's', min: 40, max: 300, decimals: 0 },
    },
    setup: [{ id: 'm2', op: 'sub', inputs: ['p.m1', 'p.loss'] }],
    given: [
      { key: 'm1', label: 'mass at the start', from: 'p.m1' },
      { key: 'm2', label: 'mass at the end', from: 'n.m2', unit: 'g', decimals: 2 },
      { key: 't', label: 'time', from: 'p.t' },
    ],
    reference: [
      { id: 'loss', label: 'Mass of gas lost', op: 'sub', inputs: ['g.m1', 'g.m2'] },
      { id: 'rate', formula: 'mean-rate', solveFor: 'rate', inputs: { Q: 'n.loss', t: 'g.t' } },
    ],
    answer: { node: 'rate', label: 'mean rate', unit: 'g/s' },
    misconceptions: [
      {
        reference: [{ id: 'rate', op: 'div', inputs: ['g.m1', 'g.t'] }],
        answer: 'rate',
        message: 'Use the change in mass, not the mass of the whole flask.',
        type: 'concept',
        skill: 'mean-rate',
      },
    ],
    wordings: [
      'A flask of acid and marble chips goes from {m1} to {m2} in {t} as carbon dioxide escapes. Calculate the mean rate of reaction in $\\mathrm{g\\,s^{-1}}$.',
      'A reaction gives off a gas. The mass of the flask falls from {m1} to {m2} over {t}. What is the mean rate in $\\mathrm{g\\,s^{-1}}$?',
    ],
    approachText: 'Mass of a flask at the start and end, and the time; find the mean rate.',
    explanation:
      'The mass lost is the mass of gas given off. Divide it by the time: $\\text{mean rate} = \\dfrac{\\text{change in mass}}{\\text{time}}$.',
    levels: ['gcse'],
    skills: ['mean-rate'],
    reviewed: false,
  },
  {
    id: 'calc-gc-rate-from-time',
    topic: 'kinetics',
    title: 'Rate from the time taken',
    difficulty: 1,
    params: { t: { unit: 's', min: 12, max: 400, decimals: 0 } },
    given: [{ key: 't', label: 'time', from: 'p.t' }],
    reference: [{ id: 'rate', formula: 'rate-from-time', solveFor: 'rate', inputs: { t: 'g.t' } }],
    answer: { node: 'rate', label: 'rate', unit: '1/s' },
    wordings: [
      'Sodium thiosulfate and acid turn cloudy, and a cross under the flask disappears after {t}. Calculate the rate as 1 divided by the time.',
      'A reaction takes {t} to finish. What is its rate in $\\mathrm{s^{-1}}$, using $\\text{rate} = 1 \\div \\text{time}$?',
    ],
    approachText: 'The time a reaction takes; find the rate as one divided by the time.',
    explanation:
      '$\\text{rate} = \\dfrac{1}{\\text{time}}$, in $\\mathrm{s^{-1}}$. A shorter time means a faster reaction, so the rate is larger.',
    levels: ['gcse'],
    skills: ['rate-from-time'],
    reviewed: false,
  },

  // ── Chromatography ────────────────────────────────────────────────────────
  {
    id: 'calc-gc-rf-value',
    topic: 'other',
    title: 'Rf value from a chromatogram',
    difficulty: 1,
    params: {
      front: { unit: 'cm', min: 6, max: 14, decimals: 1 },
      f: { unit: '1', min: 0.12, max: 0.93, decimals: 2 },
    },
    setup: [{ id: 'spot', formula: 'rf', solveFor: 'spot', inputs: { Rf: 'p.f', front: 'p.front' } }],
    given: [
      { key: 'spot', label: 'distance moved by spot', from: 'n.spot', unit: 'cm', decimals: 1 },
      { key: 'front', label: 'distance moved by solvent', from: 'p.front' },
    ],
    reference: [{ id: 'Rf', formula: 'rf', solveFor: 'Rf', inputs: { spot: 'g.spot', front: 'g.front' } }],
    answer: { node: 'Rf', label: 'Rf', unit: '1' },
    // 2 decimal places, as an Rf is usually given.
    tolerance: { abs: 0.006 },
    wordings: [
      'On a paper chromatogram a dye moves {spot} from the start line while the solvent moves {front}. Calculate the $R_\\mathrm{f}$ value of the dye.',
      'The solvent front is {front} from the start line and a spot is {spot} from it. What is the $R_\\mathrm{f}$ value of the spot?',
    ],
    approachText: 'Distances moved by a spot and by the solvent; find the Rf value.',
    explanation:
      '$R_\\mathrm{f} = \\dfrac{\\text{distance moved by substance}}{\\text{distance moved by solvent}}$. Measure both from the start line. The value is never more than 1 and has no units.',
    levels: ['gcse'],
    skills: ['rf'],
    reviewed: false,
  },
  {
    id: 'calc-gc-rf-distance',
    topic: 'other',
    title: 'Distance moved from an Rf value',
    difficulty: 2,
    params: { front: { unit: 'cm', min: 6, max: 14, decimals: 1 }, Rf: { unit: '1', min: 0.15, max: 0.9, decimals: 2 } },
    given: [
      { key: 'Rf', label: 'Rf', from: 'p.Rf' },
      { key: 'front', label: 'distance moved by solvent', from: 'p.front' },
    ],
    reference: [{ id: 'spot', label: 'Distance moved by spot', formula: 'rf', solveFor: 'spot', inputs: { Rf: 'g.Rf', front: 'g.front' } }],
    answer: { node: 'spot', label: 'distance moved', unit: 'cm' },
    // In metres: to the nearest millimetre, as a ruler gives it.
    tolerance: { abs: 0.0006 },
    misconceptions: [
      {
        reference: [{ id: 'spot', op: 'div', inputs: ['g.front', 'g.Rf'] }],
        answer: 'spot',
        message: 'A spot cannot move further than the solvent. Multiply by Rf instead of dividing.',
        type: 'formula',
        skill: 'rf',
      },
    ],
    wordings: [
      'A food colouring has an $R_\\mathrm{f}$ value of {Rf}. How far from the start line will its spot be when the solvent has moved {front}?',
      'The solvent moves {front} up the paper. Calculate how far a dye with $R_\\mathrm{f} = {Rf}$ moves.',
    ],
    approachText: 'An Rf value and the distance moved by the solvent; find how far the spot moves.',
    explanation:
      'Rearrange the $R_\\mathrm{f}$ equation: $\\text{distance moved by substance} = R_\\mathrm{f} \\times \\text{distance moved by solvent}$.',
    levels: ['gcse'],
    skills: ['rf'],
    reviewed: false,
  },

  // ── Heat and enthalpy ─────────────────────────────────────────────────────
  {
    id: 'calc-gc-heat-water',
    topic: 'thermo',
    title: 'Heat gained by water',
    difficulty: 1,
    params: {
      m: { unit: 'g', min: 50, max: 250, decimals: 0 },
      c: { unit: 'J/(g K)', choices: [4.18], decimals: 2 },
      dT: { unit: 'degC', kind: 'delta-temp', min: 5, max: 45, decimals: 1 },
    },
    given: [
      { key: 'm', label: 'm(water)', from: 'p.m' },
      { key: 'c', label: 'c', from: 'p.c' },
      { key: 'dT', label: 'ΔT', from: 'p.dT' },
    ],
    reference: [{ id: 'q', label: 'Q', formula: 'heat-mass', solveFor: 'q', inputs: { m: 'g.m', c: 'g.c', dT: 'g.dT' } }],
    answer: { node: 'q', label: 'Q', unit: 'kJ' },
    wordings: [
      'A burning fuel heats {m} of water, and the temperature goes up by {dT}. Calculate the heat energy gained by the water in kJ. $c = {c}$.',
      'How much heat energy, in kJ, raises the temperature of {m} of water by {dT}? The specific heat capacity of water is {c}.',
    ],
    approachText: 'Mass of water and its temperature rise; find the heat energy gained.',
    explanation:
      '$Q = mc\\Delta T$ gives the energy in joules; divide by 1000 for kJ. A rise of $1\\,^\\circ\\mathrm{C}$ is the same as a rise of 1 K, so the temperature change needs no conversion.',
    levels: ['gcse'],
    skills: ['heat'],
    reviewed: false,
  },
  {
    id: 'calc-gc-heat-temperature-rise',
    topic: 'thermo',
    title: 'Temperature rise from heat energy',
    difficulty: 2,
    params: {
      Q: { unit: 'kJ', min: 2, max: 25, sig: 3 },
      m: { unit: 'g', min: 100, max: 300, decimals: 0 },
      c: { unit: 'J/(g K)', choices: [4.18], decimals: 2 },
    },
    given: [
      { key: 'Q', label: 'Q', from: 'p.Q' },
      { key: 'm', label: 'm(water)', from: 'p.m' },
      { key: 'c', label: 'c', from: 'p.c' },
    ],
    // Water starts near room temperature, so it must stay below boiling.
    constraint: (v) => v.answer! < 60,
    reference: [{ id: 'dT', label: 'ΔT', formula: 'heat-mass', solveFor: 'dT', inputs: { q: 'g.Q', m: 'g.m', c: 'g.c' } }],
    answer: { node: 'dT', label: 'ΔT', unit: 'degC' },
    wordings: [
      '{Q} of heat energy goes into {m} of water. By how much does its temperature rise? $c = {c}$.',
      'Calculate the temperature rise when {m} of water ($c = {c}$) gains {Q} of heat energy.',
    ],
    approachText: 'Heat energy given to a mass of water; find the temperature rise.',
    explanation:
      'Rearrange $Q = mc\\Delta T$ to $\\Delta T = \\dfrac{Q}{mc}$. Turn the energy into joules first, because $c$ is in joules.',
    levels: ['gcse'],
    skills: ['heat'],
    reviewed: false,
  },
  {
    id: 'calc-gc-molar-enthalpy',
    topic: 'thermo',
    title: 'Molar enthalpy change from heat given out',
    difficulty: 2,
    params: {
      m: { unit: 'g', min: 0.5, max: 5, sig: 3 },
      dH: { unit: 'kJ/mol', min: -3300, max: -1300 },
    },
    variants: [
      { words: { name: 'methanol', formula: '$\\ce{CH3OH}$' }, masses: { M: 'CH3OH' }, set: { dH: -726 } },
      { words: { name: 'ethanol', formula: '$\\ce{C2H5OH}$' }, masses: { M: 'C2H5OH' }, set: { dH: -1367 } },
      { words: { name: 'propanol', formula: '$\\ce{C3H7OH}$' }, masses: { M: 'C3H7OH' }, set: { dH: -2021 } },
      { words: { name: 'butanol', formula: '$\\ce{C4H9OH}$' }, masses: { M: 'C4H9OH' }, set: { dH: -2676 } },
      { words: { name: 'ethane', formula: '$\\ce{C2H6}$' }, masses: { M: 'C2H6' }, set: { dH: -1561 } },
      { words: { name: 'propane', formula: '$\\ce{C3H8}$' }, masses: { M: 'C3H8' }, set: { dH: -2219 } },
      { words: { name: 'butane', formula: '$\\ce{C4H10}$' }, masses: { M: 'C4H10' }, set: { dH: -2877 } },
      { words: { name: 'pentane', formula: '$\\ce{C5H12}$' }, masses: { M: 'C5H12' }, set: { dH: -3509 } },
    ],
    setup: [
      { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'p.m', M: 'p.M' } },
      { id: 'Q', formula: 'molar-enthalpy', solveFor: 'Q', inputs: { dH: 'p.dH', n: 'n.n' } },
    ],
    given: [
      { key: 'm', label: 'm(fuel)', from: 'p.m' },
      { key: 'Q', label: 'Q', from: 'n.Q', unit: 'kJ', sig: 3 },
    ],
    reference: [
      { id: 'n', label: 'n(fuel)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
      { id: 'dH', formula: 'molar-enthalpy', solveFor: 'dH', inputs: { Q: 'g.Q', n: 'n.n' } },
    ],
    answer: { node: 'dH', label: 'ΔH', unit: 'kJ/mol' },
    misconceptions: [
      {
        reference: [
          { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'dH', op: 'div', inputs: ['g.Q', 'n.n'] },
        ],
        answer: 'dH',
        message: 'Burning gives out heat, so ΔH is negative.',
        type: 'sign',
        skill: 'molar-enthalpy',
      },
    ],
    wordings: [
      'Burning {m} of {name}, {formula}, gives out {Q} of heat energy. Calculate the molar enthalpy change of combustion, $\\Delta H$.',
      'When {m} of {name} ({formula}) burns, {Q} of heat is released. Find $\\Delta H$ in $\\mathrm{kJ\\,mol^{-1}}$.',
    ],
    approachText: 'Mass of a fuel burned and the heat it gives out; find the enthalpy change for one mole.',
    explanation: 'Find the moles of fuel, then $\\Delta H = -\\dfrac{Q}{n}$. The minus sign shows that heat is given out.',
    levels: ['gcse'],
    skills: ['molar-enthalpy', 'moles-mass'],
    reviewed: false,
  },
  {
    id: 'calc-gc-enthalpy-from-burner',
    topic: 'thermo',
    title: 'Enthalpy of combustion from a spirit burner',
    difficulty: 3,
    params: {
      mw: { unit: 'g', min: 100, max: 200, decimals: 0 },
      c: { unit: 'J/(g K)', choices: [4.18], decimals: 2 },
      dT: { unit: 'degC', kind: 'delta-temp', min: 15, max: 45, decimals: 1 },
      // Measured values fall well short of the true −726 kJ/mol, because heat escapes.
      dH: { unit: 'kJ/mol', min: -560, max: -300 },
    },
    masses: { M: 'CH3OH' },
    setup: [
      { id: 'q', formula: 'heat-mass', solveFor: 'q', inputs: { m: 'p.mw', c: 'p.c', dT: 'p.dT' } },
      { id: 'n', formula: 'molar-enthalpy', solveFor: 'n', inputs: { dH: 'p.dH', Q: 'n.q' } },
      { id: 'm', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'p.M' } },
    ],
    given: [
      { key: 'mw', label: 'm(water)', from: 'p.mw' },
      { key: 'c', label: 'c', from: 'p.c' },
      { key: 'dT', label: 'ΔT', from: 'p.dT' },
      { key: 'm', label: 'm(methanol)', from: 'n.m', unit: 'g', decimals: 2 },
    ],
    reference: [
      { id: 'q', label: 'Q', formula: 'heat-mass', solveFor: 'q', inputs: { m: 'g.mw', c: 'g.c', dT: 'g.dT' } },
      { id: 'n', label: 'n(methanol)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
      { id: 'dH', formula: 'molar-enthalpy', solveFor: 'dH', inputs: { Q: 'n.q', n: 'n.n' } },
    ],
    answer: { node: 'dH', label: 'ΔH', unit: 'kJ/mol' },
    misconceptions: [
      {
        reference: [
          { id: 'q', formula: 'heat-mass', solveFor: 'q', inputs: { m: 'g.m', c: 'g.c', dT: 'g.dT' } },
          { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'dH', formula: 'molar-enthalpy', solveFor: 'dH', inputs: { Q: 'n.q', n: 'n.n' } },
        ],
        answer: 'dH',
        message: 'In Q = mcΔT, m is the mass of water heated, not the mass of methanol burned.',
        type: 'formula',
        skill: 'heat',
      },
      {
        reference: [
          { id: 'q', formula: 'heat-mass', solveFor: 'q', inputs: { m: 'g.mw', c: 'g.c', dT: 'g.dT' } },
          { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'dH', op: 'div', inputs: ['n.q', 'n.n'] },
        ],
        answer: 'dH',
        message: 'Burning gives out heat, so ΔH is negative.',
        type: 'sign',
        skill: 'molar-enthalpy',
      },
    ],
    wordings: [
      'Burning {m} of methanol, $\\ce{CH3OH}$, raises the temperature of {mw} of water by {dT}. Calculate the molar enthalpy change of combustion from these results. $c = {c}$.',
      'A spirit burner loses {m} of methanol, $\\ce{CH3OH}$, while heating {mw} of water ($c = {c}$) by {dT}. Work out $\\Delta H$ for burning one mole of methanol.',
    ],
    approachText: 'Results of heating water with a spirit burner; find the heat, the moles of fuel, then the enthalpy change for one mole.',
    explanation:
      'Three steps: $Q = mc\\Delta T$ using the mass of water, then the moles of methanol, then $\\Delta H = -\\dfrac{Q}{n}$ with $Q$ in kJ. The result is smaller than the data-book value because much of the heat never reaches the water.',
    levels: ['gcse'],
    skills: ['molar-enthalpy', 'heat', 'moles-mass'],
    reviewed: false,
  },

  // ── Water of crystallisation ──────────────────────────────────────────────
  {
    id: 'calc-gc-percent-water',
    topic: 'stoich',
    title: 'Percentage of water in a hydrated salt',
    difficulty: 1,
    params: { m1: { unit: 'g', min: 2, max: 9, decimals: 2 }, f: { unit: '1', min: 0.38, max: 0.8 } },
    setup: [{ id: 'm2', op: 'mul', inputs: ['p.m1', 'p.f'] }],
    given: [
      { key: 'm1', label: 'mass before heating', from: 'p.m1' },
      { key: 'm2', label: 'mass after heating', from: 'n.m2', unit: 'g', decimals: 2 },
    ],
    reference: [
      { id: 'w', label: 'Mass of water lost', op: 'sub', inputs: ['g.m1', 'g.m2'] },
      { id: 'P', label: '% of water', op: 'div', inputs: ['n.w', 'g.m1'] },
    ],
    answer: { node: 'P', label: '% of water by mass', unit: '%' },
    // Near half water, dividing the wrong mass gives the right answer. Near 0.618, both slips give the same one.
    constraint: (v) => Math.abs(v.m2! / v.m1! - 0.5) > 0.02 && Math.abs(v.m2! / v.m1! - 0.618) > 0.01,
    misconceptions: [
      {
        reference: [{ id: 'P', op: 'div', inputs: ['g.m2', 'g.m1'] }],
        answer: 'P',
        message: 'That is the percentage of the salt left behind. The water is the mass that was lost.',
        type: 'concept',
        skill: 'water',
      },
      {
        reference: [
          { id: 'w', op: 'sub', inputs: ['g.m1', 'g.m2'] },
          { id: 'P', op: 'div', inputs: ['n.w', 'g.m2'] },
        ],
        answer: 'P',
        message: 'Divide by the mass of the crystals before heating, because the water was part of them.',
        type: 'concept',
        skill: 'water',
      },
    ],
    wordings: [
      'Hydrated crystals with a mass of {m1} are heated until the mass stops changing. {m2} of anhydrous salt is left. What percentage of the crystals was water?',
      'Heating {m1} of a hydrated salt to constant mass leaves {m2}. Calculate the percentage by mass of water in the crystals.',
    ],
    approachText: 'Mass of a hydrated salt before and after heating; find the percentage of it that was water.',
    explanation:
      'The mass lost is water. Divide it by the starting mass and multiply by 100. Heating until the mass stops changing makes sure all the water has gone.',
    levels: ['gcse'],
    skills: ['water'],
    reviewed: false,
  },
  {
    id: 'calc-gc-water-of-crystallisation',
    topic: 'stoich',
    title: 'Water of crystallisation: finding x',
    difficulty: 3,
    params: {
      ma: { unit: 'g', min: 4, max: 10, decimals: 2 },
      x: { unit: '1', choices: [2, 4, 5, 6, 7], decimals: 0 },
    },
    masses: { W: 'H2O' },
    variants: [
      { words: { name: 'copper sulfate', formula: '$\\ce{CuSO4}{\\cdot}x\\ce{H2O}$' }, masses: { M: 'CuSO4' }, set: { x: 5 } },
      { words: { name: 'magnesium sulfate', formula: '$\\ce{MgSO4}{\\cdot}x\\ce{H2O}$' }, masses: { M: 'MgSO4' }, set: { x: 7 } },
      { words: { name: 'zinc sulfate', formula: '$\\ce{ZnSO4}{\\cdot}x\\ce{H2O}$' }, masses: { M: 'ZnSO4' }, set: { x: 7 } },
      { words: { name: 'iron(II) sulfate', formula: '$\\ce{FeSO4}{\\cdot}x\\ce{H2O}$' }, masses: { M: 'FeSO4' }, set: { x: 7 } },
      { words: { name: 'sodium carbonate', formula: '$\\ce{Na2CO3}{\\cdot}x\\ce{H2O}$' }, masses: { M: 'Na2CO3' }, set: { x: 10 } },
      { words: { name: 'sodium sulfate', formula: '$\\ce{Na2SO4}{\\cdot}x\\ce{H2O}$' }, masses: { M: 'Na2SO4' }, set: { x: 10 } },
      { words: { name: 'cobalt chloride', formula: '$\\ce{CoCl2}{\\cdot}x\\ce{H2O}$' }, masses: { M: 'CoCl2' }, set: { x: 6 } },
      { words: { name: 'barium chloride', formula: '$\\ce{BaCl2}{\\cdot}x\\ce{H2O}$' }, masses: { M: 'BaCl2' }, set: { x: 2 } },
      { words: { name: 'calcium sulfate', formula: '$\\ce{CaSO4}{\\cdot}x\\ce{H2O}$' }, masses: { M: 'CaSO4' }, set: { x: 2 } },
    ],
    setup: [
      { id: 'n', op: 'div', inputs: ['p.ma', 'p.M'] },
      { id: 'nw', op: 'mul', inputs: ['n.n', 'p.x'] },
      { id: 'mw', op: 'mul', inputs: ['n.nw', 'p.W'] },
      { id: 'mh', op: 'add', inputs: ['p.ma', 'n.mw'] },
    ],
    given: [
      { key: 'mh', label: 'mass before heating', from: 'n.mh', unit: 'g', decimals: 2 },
      { key: 'ma', label: 'mass after heating', from: 'p.ma' },
    ],
    reference: [
      { id: 'mw', label: 'Mass of water lost', op: 'sub', inputs: ['g.mh', 'g.ma'] },
      { id: 'nw', label: 'mass ÷ Mr for water', op: 'div', inputs: ['n.mw', 'g.W'] },
      { id: 'n', label: 'mass ÷ Mr for the salt', op: 'div', inputs: ['g.ma', 'g.M'] },
      { id: 'x', label: 'x', op: 'div', inputs: ['n.nw', 'n.n'] },
    ],
    answer: { node: 'x', label: 'x', unit: '1' },
    tolerance: 0.03,
    misconceptions: [
      {
        reference: [
          { id: 'mw', op: 'sub', inputs: ['g.mh', 'g.ma'] },
          { id: 'nw', op: 'div', inputs: ['n.mw', 'g.W'] },
          { id: 'n', op: 'div', inputs: ['g.mh', 'g.M'] },
          { id: 'x', op: 'div', inputs: ['n.nw', 'n.n'] },
        ],
        answer: 'x',
        message: 'Use the mass left after heating for the anhydrous salt, not the mass at the start.',
        type: 'concept',
        skill: 'water',
      },
    ],
    wordings: [
      'Heating {mh} of hydrated {name}, {formula}, leaves {ma} of the anhydrous salt. Find $x$.',
      'Crystals of {name} have the formula {formula}. {mh} of them are heated to constant mass and {ma} remains. Calculate $x$.',
    ],
    approachText: 'Mass of a hydrated salt before and after heating; find how many water molecules go with each formula unit.',
    explanation:
      'The mass lost is water. Divide the mass of water by 18 and the mass of anhydrous salt by its $M_\\mathrm{r}$. Then $x$ is the water value divided by the salt value, which should be close to a whole number.',
    levels: ['gcse'],
    skills: ['water', 'empirical'],
    reviewed: false,
  },

  // ── Purity and solubility ─────────────────────────────────────────────────
  {
    id: 'calc-gc-purity',
    topic: 'stoich',
    title: 'Percentage purity',
    difficulty: 1,
    params: { all: { unit: 'g', min: 5, max: 90, sig: 3 }, P: { unit: '%', min: 55, max: 99 } },
    setup: [{ id: 'pure', formula: 'percentage-purity', solveFor: 'pure', inputs: { P: 'p.P', all: 'p.all' } }],
    given: [
      { key: 'all', label: 'mass of sample', from: 'p.all' },
      { key: 'pure', label: 'mass of pure copper', from: 'n.pure', unit: 'g', sig: 3 },
    ],
    reference: [{ id: 'P', formula: 'percentage-purity', solveFor: 'P', inputs: { pure: 'g.pure', all: 'g.all' } }],
    answer: { node: 'P', label: 'percentage purity', unit: '%' },
    misconceptions: [
      {
        reference: [
          { id: 'd', op: 'sub', inputs: ['g.all', 'g.pure'] },
          { id: 'P', op: 'div', inputs: ['n.d', 'g.all'] },
        ],
        answer: 'P',
        message: 'That is the percentage of impurities. The purity is the share that is copper.',
        type: 'concept',
        skill: 'purity',
      },
    ],
    wordings: [
      'A {all} sample of impure copper contains {pure} of copper. Calculate its percentage purity.',
      'Purifying {all} of impure copper gives {pure} of pure copper, with none lost. What was the percentage purity of the sample?',
    ],
    approachText: 'Mass of an impure sample and of the pure substance in it; find the percentage purity.',
    explanation: '$\\text{percentage purity} = \\dfrac{\\text{mass of pure substance}}{\\text{mass of impure sample}} \\times 100$.',
    levels: ['gcse'],
    skills: ['purity'],
    reviewed: false,
  },
  {
    id: 'calc-gc-solubility',
    topic: 'stoich',
    title: 'Solubility in g per 100 g of water',
    difficulty: 1,
    params: { w: { unit: 'g', min: 15, max: 80, decimals: 1 }, S: { unit: 'g/100g', min: 12, max: 95 } },
    setup: [{ id: 'm', formula: 'solubility', solveFor: 'm', inputs: { S: 'p.S', w: 'p.w' } }],
    given: [
      { key: 'm', label: 'mass of solid', from: 'n.m', unit: 'g', decimals: 1 },
      { key: 'w', label: 'mass of water', from: 'p.w' },
    ],
    reference: [{ id: 'S', formula: 'solubility', solveFor: 'S', inputs: { m: 'g.m', w: 'g.w' } }],
    answer: { node: 'S', label: 'solubility', unit: 'g/100g' },
    misconceptions: [
      {
        reference: [
          { id: 't', op: 'add', inputs: ['g.m', 'g.w'] },
          { id: 'S', op: 'div', inputs: ['g.m', 'n.t'] },
        ],
        answer: 'S',
        message: 'Solubility is for 100 g of water, not 100 g of solution. Divide by the mass of water.',
        type: 'concept',
        skill: 'solubility',
      },
    ],
    wordings: [
      'At one temperature, {m} of a salt just saturates {w} of water. Calculate its solubility in g per 100 g of water.',
      'The most of a solid that dissolves in {w} of water is {m}. What is its solubility, in g per 100 g of water, at this temperature?',
    ],
    approachText: 'Mass of a solid that saturates a mass of water; find the solubility for 100 g of water.',
    explanation:
      '$\\text{solubility} = \\dfrac{\\text{mass of solute}}{\\text{mass of water}} \\times 100$. It tells you how much would dissolve in 100 g of water at that temperature.',
    levels: ['gcse'],
    skills: ['solubility'],
    reviewed: false,
  },
  {
    id: 'calc-gc-crystals-on-cooling',
    topic: 'stoich',
    title: 'Mass of crystals formed on cooling',
    difficulty: 2,
    params: {
      hot: { unit: 'g/100g', min: 60, max: 110, decimals: 0 },
      cold: { unit: 'g/100g', min: 15, max: 45, decimals: 0 },
      w: { unit: 'g', min: 20, max: 90, decimals: 0 },
    },
    given: [
      { key: 'hot', label: 'solubility when hot', from: 'p.hot' },
      { key: 'cold', label: 'solubility when cold', from: 'p.cold' },
      { key: 'w', label: 'mass of water', from: 'p.w' },
    ],
    reference: [
      { id: 'mh', label: 'Mass dissolved when hot', formula: 'solubility', solveFor: 'm', inputs: { S: 'g.hot', w: 'g.w' } },
      { id: 'mc', label: 'Mass still dissolved when cold', formula: 'solubility', solveFor: 'm', inputs: { S: 'g.cold', w: 'g.w' } },
      { id: 'm', label: 'Mass of crystals', op: 'sub', inputs: ['n.mh', 'n.mc'] },
    ],
    answer: { node: 'm', label: 'mass of crystals', unit: 'g' },
    misconceptions: [
      {
        reference: [
          { id: 'd', op: 'sub', inputs: ['g.hot', 'g.cold'] },
          { id: 'm', op: 'mul', inputs: ['n.d', '#100@g'] },
        ],
        answer: 'm',
        message: 'That is the mass for 100 g of water. Scale it to the mass of water in the question.',
        type: 'ratio',
        skill: 'solubility',
      },
    ],
    wordings: [
      'A saturated solution is made with {w} of hot water, where the solubility of the salt is {hot} of water. It cools until the solubility is {cold} of water. What mass of crystals forms?',
      'The solubility of a salt falls from {hot} of water to {cold} of water as its solution cools. Calculate the mass of crystals from a hot saturated solution containing {w} of water.',
    ],
    approachText: 'Solubilities at two temperatures and a mass of water; find how much solid comes out of solution.',
    explanation:
      'Find the mass dissolved at each temperature: $\\text{mass} = \\dfrac{\\text{solubility}}{100} \\times \\text{mass of water}$. The difference can no longer stay dissolved, so it forms crystals.',
    levels: ['gcse'],
    skills: ['solubility'],
    reviewed: false,
  },
];
