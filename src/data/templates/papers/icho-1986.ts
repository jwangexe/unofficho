import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 18th IChO, Leiden 1986: the calculation tasks of the theoretical paper, adapted from Volume 1 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1986,
    number: 1,
    title: 'Platinum compounds against tumours',
    topic: 'other',
    intro:
      'The compound $\\ce{PtCl2(NH3)2}$ is used to treat tumours. It is square planar and has two isomers. In the cell it loses its chloride ions, and the platinum can then bind to nitrogen atoms of two neighbouring guanine bases in the same strand of DNA.',
    tasks: [
      {
        id: 'icho-1986-1-8',
        task: '1.8',
        title: 'Can the platinum bridge two bases?',
        difficulty: 1,
        data: { d: { label: 'd(Pt–N)', value: 210, unit: 'pm', sig: 3 } },
        text: 'The $\\ce{Pt-N}$ distance is {d}. In one of the isomers, the two bonds from platinum to the bases are at right angles. Calculate the distance between the two nitrogen atoms, to compare it with the distance between the bases in DNA, $320\\,\\mathrm{pm}$.',
        reference: [
          { id: 'd2', label: 'd²', op: 'pow', inputs: ['g.d'], exponent: 2 },
          { id: 's', label: '2d²', op: 'scale', inputs: ['n.d2'], coef: 2 },
          { id: 'x', label: 'd(N…N)', op: 'pow', inputs: ['n.s'], exponent: 0.5 },
        ],
        answer: { node: 'x', label: 'd(N…N)', unit: 'pm' },
        explanation:
          'By Pythagoras the distance is $\\sqrt{2} \\times 210\\,\\mathrm{pm}$, close to the 320 pm between the bases. In the other isomer the bonds point in opposite directions, and the distance would be 420 pm. So the cis isomer can form this bridge.',
        reviewed: false,
        official: { value: 297 },
      },
    ],
  }),
  definePaperProblem({
    year: 1986,
    number: 2,
    title: 'Triphosphate in detergents',
    topic: 'equilibrium',
    intro:
      'The compound $\\ce{Na5P3O10}$ is used as an additive in detergents. It binds the $\\ce{Ca^2+}$ and $\\ce{Mg^2+}$ ions present in water, so that they do not precipitate the fatty acid salts on the laundry.',
    tasks: [
      {
        id: 'icho-1986-2-4',
        task: '2.4',
        title: 'Triphosphate needed in a washing machine',
        difficulty: 3,
        data: {
          V: { label: 'V', value: 20, unit: 'dm3', sig: 2 },
          r0: { label: 'ρ(Ca²⁺) at first', value: 0.225, unit: 'g/dm3', sig: 3 },
          r1: { label: 'ρ(Ca²⁺) at the end', value: 0.02, unit: 'g/dm3', sig: 2 },
          K: { label: 'K', value: 1e-6, unit: 'mol/dm3', sig: 2 },
        },
        masses: { MCa: 'Ca', M: 'Na5P3O10' },
        text: 'Calculate the mass of $\\ce{Na5P3O10}$ needed in a washing machine to reduce the free $\\ce{Ca^2+}$ in {V} of city water from {r0} to an acceptable maximum of {r1}. For the complex, $\\frac{[\\ce{Ca^2+}][\\ce{P3O10^5-}]}{[\\ce{CaP3O10^3-}]} = {K}$. Neglect the effect of pH and of other positive ions.',
        reference: [
          { id: 'dr', label: 'ρ(Ca) bound', op: 'sub', inputs: ['g.r0', 'g.r1'] },
          { id: 'cc', label: '[CaP₃O₁₀³⁻]', op: 'div', inputs: ['n.dr', 'g.MCa'] },
          { id: 'cf', label: '[Ca²⁺]', op: 'div', inputs: ['g.r1', 'g.MCa'] },
          { id: 'kc', label: 'K[CaP₃O₁₀³⁻]', op: 'mul', inputs: ['g.K', 'n.cc'] },
          { id: 'p', label: '[P₃O₁₀⁵⁻]', op: 'div', inputs: ['n.kc', 'n.cf'] },
          { id: 'ct', label: 'c(P₃O₁₀) in total', op: 'add', inputs: ['n.cc', 'n.p'] },
          { id: 'n', label: 'n(Na₅P₃O₁₀)', formula: 'concentration', solveFor: 'n', inputs: { c: 'n.ct', V: 'g.V' } },
          { id: 'm', label: 'm(Na₅P₃O₁₀)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.M' } },
        ],
        answer: { node: 'm', label: 'm(Na₅P₃O₁₀)', unit: 'g' },
        explanation:
          'The calcium removed is all in the complex, $5.1\\times10^{-3}\\,\\mathrm{mol\\,dm^{-3}}$. The equilibrium needs a further $1.0\\times10^{-5}\\,\\mathrm{mol\\,dm^{-3}}$ of free triphosphate, which adds very little.',
        reviewed: false,
        official: { value: 37.6 },
      },
    ],
  }),
  definePaperProblem({
    year: 1986,
    number: 3,
    title: 'Why dyes are coloured',
    topic: 'other',
    intro:
      'A dye can be treated as a one-dimensional box of length $l$ over which its $k$ electrons are spread. An electron in level $n$ has the energy $\\frac{n^2h^2}{8ml^2}$, and each level holds two electrons. For even $k$, the longest wavelength absorbed is therefore $\\lambda = \\frac{8mcl^2}{h(k+1)}$, where $m$ is the mass of the electron.',
    tasks: [
      {
        id: 'icho-1986-3-5',
        task: '3.5',
        title: 'Carbon atoms needed for a colour',
        difficulty: 3,
        data: {
          L: { label: 'λ', value: 400, unit: 'nm', sig: 3 },
          a: { label: 'C–C bond length', value: 142, unit: 'pm', sig: 3 },
          m: { label: 'm(electron)', value: 9.109e-31, unit: 'kg', sig: 4 },
        },
        text: 'A conjugated chain of $N$ carbon atoms has $N$ electrons and a length of $(N-1)a$, where $a$ is the bond length, {a}. For the dye to have a colour, its longest wavelength must be at least {L}. The mass of the electron is {m}. Calculate the value of $N$, not rounded, for which the wavelength is exactly this long.',
        reference: [
          { id: 'mc', label: 'mc', op: 'mul', inputs: ['g.m', 'c.c'] },
          { id: 'mch', label: 'mc/h', op: 'div', inputs: ['n.mc', 'c.h'] },
          { id: 'a2', label: 'a²', op: 'pow', inputs: ['g.a'], exponent: 2 },
          { id: 'k1', label: 'mca²/h', op: 'mul', inputs: ['n.mch', 'n.a2'] },
          { id: 'k8', label: '8mca²/h', op: 'scale', inputs: ['n.k1'], coef: 8 },
          { id: 'q', label: 'q = (N − 1)²/(N + 1)', op: 'div', inputs: ['g.L', 'n.k8'] },
          { id: 'b', label: 'b = q + 2', op: 'add', inputs: ['n.q', '#2'] },
          { id: 'b2', label: 'b²', op: 'pow', inputs: ['n.b'], exponent: 2 },
          { id: 'D', label: 'b² + 4(q − 1)', op: 'sum', inputs: ['n.b2', 'n.q', '#1'], coefs: [1, 4, -4] },
          { id: 'r', label: '√(b² + 4(q − 1))', op: 'pow', inputs: ['n.D'], exponent: 0.5 },
          { id: 'N', label: 'N', op: 'sum', inputs: ['n.b', 'n.r'], coefs: [0.5, 0.5] },
        ],
        answer: { node: 'N', label: 'N', unit: '1' },
        explanation:
          'Here $\\lambda = \\frac{8mca^2}{h} \\cdot \\frac{(N-1)^2}{N+1}$, so $\\frac{(N-1)^2}{N+1} = 6.02$ at 400 nm. This gives $N^2 - 8.02N - 5.02 = 0$, and the positive root is 8.60. $N$ must be even, so at least 10 carbon atoms are needed. The official solution prints the equation as $N^2 - 6.02N - 6.02$, a slip, but its root, 8.60, is that of the right equation.',
        reviewed: false,
        official: { value: 8.6 },
      },
      {
        id: 'icho-1986-3-7',
        task: '3.7',
        title: 'Absorption of retinal in rhodopsin',
        difficulty: 2,
        data: {
          l: { label: 'l', value: 1.54, unit: 'nm', sig: 3 },
          k: { label: 'k', value: 12, unit: '1', sig: 2 },
          m: { label: 'm(electron)', value: 9.109e-31, unit: 'kg', sig: 4 },
        },
        text: 'In the eye, retinal is bound to the protein opsin to form rhodopsin. Suppose that the protein forces the whole chain, from C5 to the oxygen atom at its end, into one plane. The box is then {l} long and holds {k} electrons. The mass of the electron is {m}. Calculate the longest wavelength that it absorbs.',
        reference: [
          { id: 'mc', label: 'mc', op: 'mul', inputs: ['g.m', 'c.c'] },
          { id: 'mch', label: 'mc/h', op: 'div', inputs: ['n.mc', 'c.h'] },
          { id: 'l2', label: 'l²', op: 'pow', inputs: ['g.l'], exponent: 2 },
          { id: 'p', label: 'mcl²/h', op: 'mul', inputs: ['n.mch', 'n.l2'] },
          { id: 'p8', label: '8mcl²/h', op: 'scale', inputs: ['n.p'], coef: 8 },
          { id: 'k1', label: 'k + 1', op: 'add', inputs: ['g.k', '#1'] },
          { id: 'L', label: 'λ', op: 'div', inputs: ['n.p8', 'n.k1'] },
        ],
        answer: { node: 'L', label: 'λ', unit: 'nm' },
        explanation:
          'The paper gives 600 nm for rhodopsin, which agrees, so the protein must hold all the atoms from C5 to the oxygen in one plane. A longer box absorbs at a longer wavelength.',
        reviewed: false,
        official: { value: 602 },
      },
    ],
  }),
  definePaperProblem({
    year: 1986,
    number: 6,
    title: 'Cutting DNA with an enzyme',
    topic: 'other',
    intro:
      'In recombinant DNA technology, specific endonucleases recognise a short sequence of bases and hydrolyse the phosphate ester bond in each of the two strands. The enzyme Cla I recognises the six-base sequence ATCGAT.',
    tasks: [
      {
        id: 'icho-1986-6-2',
        task: '6.2',
        title: 'How often the sequence occurs',
        difficulty: 1,
        data: { N: { label: 'base pairs', value: 100000.0, unit: '1', sig: 1 } },
        text: 'How often, on average, will this six-base sequence occur in one strand of a DNA molecule of {N} base pairs? Assume that the four bases occur equally often and are randomly distributed.',
        reference: [
          { id: 'c', label: 'possible sequences', op: 'pow', inputs: ['#4'], exponent: 6 },
          { id: 'k', label: 'occurrences', op: 'div', inputs: ['g.N', 'n.c'] },
        ],
        answer: { node: 'k', label: 'occurrences', unit: '1' },
        explanation:
          'Each base matches with probability $\\frac{1}{4}$, so six in a row match with probability $\\left(\\frac{1}{4}\\right)^6 = \\frac{1}{4096}$.',
        reviewed: false,
        official: { value: 24.4 },
      },
      {
        id: 'icho-1986-6-3',
        task: '6.3',
        title: 'Length of the sequence Taq I recognises',
        difficulty: 2,
        data: { L: { label: 'fragment length', value: 256, unit: '1', sig: 3 } },
        text: 'Another enzyme, Taq I, cuts a long double-stranded DNA molecule into fragments that are on average {L} base pairs long. How many bases long is the sequence that Taq I recognises? Assume that the four bases occur equally often and are randomly distributed.',
        reference: [
          { id: 'a', label: 'ln(length)', op: 'ln', inputs: ['g.L'] },
          { id: 'b', label: 'ln 4', op: 'ln', inputs: ['#4'] },
          { id: 'n', label: 'number of bases', op: 'div', inputs: ['n.a', 'n.b'] },
        ],
        answer: { node: 'n', label: 'number of bases', unit: '1' },
        explanation: 'A sequence of $n$ bases occurs on average once in every $4^n$ bases, and $4^4 = 256$.',
        reviewed: false,
        official: { value: 4 },
      },
    ],
  }),
  definePaperProblem({
    year: 1986,
    number: 7,
    title: 'A continuous gas reaction',
    topic: 'equilibrium',
    intro:
      'The reaction $\\ce{A(g) + 2 B(g) <=> 2 C(g)}$ runs continuously. The starting materials are heated to $100\\,{}^\\circ\\mathrm{C}$ in a reactor, where complete equilibrium is reached.',
    tasks: [
      {
        id: 'icho-1986-7-2',
        task: '7.2',
        title: 'Degree of conversion',
        difficulty: 3,
        data: {
          K: { label: 'Kp', value: 0.01, unit: '1/kPa', sig: 3 },
          p: { label: 'p', value: 100, unit: 'kPa', sig: 3 },
        },
        text: 'The equilibrium constant $K_p$ is {K}. The feed to the reactor is stoichiometric, and the total pressure is {p}. Express $K_p$ in terms of the degree of conversion $x$ (the fraction of A converted in the reactor) and the total pressure. What is the value of $x$?',
        reference: [
          { id: 'Q', label: 'Kp·p', op: 'mul', inputs: ['g.K', 'g.p'] },
          { id: 'x', label: 'x, from 3x = Kp·p = 1', op: 'div', inputs: ['n.Q', '#3'] },
        ],
        answer: { node: 'x', label: 'x', unit: '1' },
        explanation:
          'From 1 mol of A and 2 mol of B, there are $1 - x$ of A, $2(1 - x)$ of B and $2x$ of C, a total of $3 - x$. So $K_p\\,p = \\frac{x^2(3 - x)}{(1 - x)^3}$. Here $K_p\\,p$ is exactly 1, so the $x^2$ and $x^3$ terms cancel and $3x = 1$. This shortcut works only at this pressure. The official solution prints $x = 0.5$, but that is the flow of A converted, in $\\mathrm{mol\\,s^{-1}}$, out of a feed of 1.5.',
        reviewed: false,
        official: {
          value: 0.3333,
          note: 'The book prints x = 0.5 mol s⁻¹ of A converted, from a feed of 1.5 mol s⁻¹, so its degree of conversion is 0.5/1.5.',
        },
      },
    ],
  }),
];

export default papers;
