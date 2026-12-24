import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 6th IChO, Bucharest 1974: the calculation tasks of the theoretical paper, adapted from Volume 1 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1974,
    number: 1,
    title: 'From water to methyl orange',
    topic: 'electro',
    intro:
      'Hydrogen from the electrolysis of water is used to make ammonia. The ammonia is oxidised to nitric acid, which nitrates benzene. The nitrobenzene is reduced to aniline, $\\ce{C6H5NH2}$, the starting material for the indicator methyl orange.',
    tasks: [
      {
        id: 'icho-1974-1-2',
        task: '1.2',
        title: 'Mass of aniline',
        difficulty: 2,
        data: { I: { label: 'I', value: 3, unit: 'A', sig: 1 }, t: { label: 't', value: 32167, unit: 's', sig: 5 } },
        masses: { M: 'C6H7N' },
        text: 'A battery drives a current of {I} through the electrolyte for 8 hours, 56 minutes and 7 seconds, which is {t}. All the hydrogen obtained is turned into ammonia, and all the nitrogen in the ammonia ends up in aniline. Calculate the mass of aniline.',
        reference: [
          { id: 'Q', formula: 'charge', solveFor: 'Q', inputs: { I: 'g.I', t: 'g.t' } },
          { id: 'h', label: 'n(H₂)', formula: 'faraday', solveFor: 'n', inputs: { Q: 'n.Q', z: '#2' } },
          { id: 'n', label: 'n(NH₃) = n(aniline)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.h', a: '#3', b: '#2' } },
          { id: 'm', label: 'm(aniline)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.M' } },
        ],
        answer: { node: 'm', label: 'm(aniline)', unit: 'g' },
        explanation:
          'The charge is one faraday, which gives 0.5 moles of $\\ce{H2}$. From $\\ce{N2 + 3H2 -> 2NH3}$ this makes one third of a mole of ammonia. Each nitrogen atom becomes one molecule of $\\ce{HNO3}$, then of nitrobenzene, then of aniline.',
        reviewed: false,
        official: { value: 31 },
      },
    ],
  }),
  definePaperProblem({
    year: 1974,
    number: 3,
    title: 'Acids and bases in solution',
    topic: 'equilibrium',
    intro:
      'Several solutions are available, all with a concentration of $0.2\\,\\mathrm{mol\\,dm^{-3}}$. Among them are A: $\\ce{HCl}$, C: $\\ce{CH3COOH}$, D: $\\ce{NaOH}$ and H: $\\ce{H2SO4}$.',
    tasks: [
      {
        id: 'icho-1974-3-1',
        task: '3.1',
        title: 'Hydronium ions in ethanoic acid',
        difficulty: 1,
        data: {
          c: { label: 'c(CH₃COOH)', value: 0.2, unit: 'mol/dm3', sig: 1 },
          K: { label: 'K_a', value: 1.8e-5, unit: 'mol/dm3', sig: 2 },
        },
        text: 'Solution C is {c} $\\ce{CH3COOH}$, and the acid has a $K_\\mathrm{a}$ of {K}. Determine the concentration of $\\ce{H3O+}$ ions in it.',
        reference: [
          { id: 'p', label: 'K_a·c', op: 'mul', inputs: ['g.K', 'g.c'] },
          { id: 'H', label: '[H₃O⁺]', op: 'pow', inputs: ['n.p'], exponent: 0.5 },
        ],
        answer: { node: 'H', label: '[H₃O⁺]', unit: 'mol/dm3' },
        explanation: 'The acid is weak, so its concentration hardly changes and $[\\ce{H3O+}] = \\sqrt{K_\\mathrm{a}c}$.',
        reviewed: false,
        official: { value: 1.9e-3 },
      },
      {
        id: 'icho-1974-3-2',
        task: '3.2',
        title: 'pH of hydrochloric acid',
        difficulty: 1,
        data: { c: { label: 'c(HCl)', value: 0.2, unit: 'mol/dm3', sig: 1 } },
        text: 'Solution A is {c} $\\ce{HCl}$. Determine its pH.',
        reference: [{ id: 'pH', formula: 'ph', solveFor: 'pH', inputs: { H: 'g.c' } }],
        answer: { node: 'pH', label: 'pH', unit: '1' },
        explanation: '$\\ce{HCl}$ is a strong acid, so $[\\ce{H3O+}]$ equals its concentration.',
        reviewed: false,
        official: { value: 0.7 },
      },
      {
        id: 'icho-1974-3-7',
        task: '3.7',
        title: 'Neutralising sulfuric acid',
        topic: 'stoich',
        difficulty: 1,
        data: {
          V: { label: 'V(H₂SO₄)', value: 20, unit: 'cm3', sig: 3 },
          ca: { label: 'c(H₂SO₄)', value: 0.2, unit: 'mol/dm3', sig: 1 },
          cb: { label: 'c(NaOH)', value: 0.2, unit: 'mol/dm3', sig: 1 },
        },
        text: 'Calculate the volume of solution D ({cb} $\\ce{NaOH}$) that is required to neutralise {V} of solution H ({ca} $\\ce{H2SO4}$).',
        reference: [
          { id: 'n', label: 'n(H₂SO₄)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.ca', V: 'g.V' } },
          { id: 'nb', label: 'n(NaOH)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.n', a: '#1', b: '#2' } },
          { id: 'Vb', label: 'V(NaOH)', formula: 'concentration', solveFor: 'V', inputs: { n: 'n.nb', c: 'g.cb' } },
        ],
        answer: { node: 'Vb', label: 'V(NaOH)', unit: 'cm3' },
        misconceptions: [
          {
            reference: [
              { id: 'n', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.ca', V: 'g.V' } },
              { id: 'Vb', formula: 'concentration', solveFor: 'V', inputs: { n: 'n.n', c: 'g.cb' } },
            ],
            answer: 'Vb',
            message: 'Each molecule of sulfuric acid needs two hydroxide ions.',
          },
        ],
        explanation: '$\\ce{H2SO4 + 2NaOH -> Na2SO4 + 2H2O}$, so the sodium hydroxide needed is twice the amount of acid.',
        reviewed: false,
        official: { value: 40 },
      },
      {
        id: 'icho-1974-3-8',
        task: '3.8',
        title: 'Hydrogen chloride as a gas',
        topic: 'stoich',
        difficulty: 1,
        data: {
          V: { label: 'V(solution)', value: 1, unit: 'dm3', sig: 1 },
          c: { label: 'c(HCl)', value: 0.2, unit: 'mol/dm3', sig: 1 },
          p: { label: 'p', value: 202.65, unit: 'kPa', sig: 5 },
          T: { label: 'T', value: 37, unit: 'degC', sig: 2 },
        },
        text: 'What volume would the hydrogen chloride present in {V} of solution A ({c} $\\ce{HCl}$) have if it were a gas at a pressure of {p} and a temperature of {T}?',
        reference: [
          { id: 'n', label: 'n(HCl)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
          { id: 'Vg', label: 'V(HCl)', formula: 'ideal-gas', solveFor: 'V', inputs: { n: 'n.n', T: 'g.T', p: 'g.p' } },
        ],
        answer: { node: 'Vg', label: 'V(HCl)', unit: 'dm3' },
        explanation: 'Find the amount of $\\ce{HCl}$ in the solution, then use $V = nRT/p$ with the temperature in kelvin.',
        reviewed: false,
        official: { value: 2.544 },
      },
    ],
  }),
  definePaperProblem({
    year: 1974,
    number: 4,
    title: 'Two miscible organic compounds',
    topic: 'stoich',
    intro:
      'A mixture contains propan-2-ol (A) and propanone (B). They burn in a stoichiometric amount of air, taken as four molecules of $\\ce{N2}$ for each molecule of $\\ce{O2}$.',
    tasks: [
      {
        id: 'icho-1974-4-2',
        task: '4.2',
        title: 'Molar ratio in the mixture',
        difficulty: 3,
        data: {
          V: { label: 'V(CO₂ + N₂)', value: 5.432, unit: 'dm3', sig: 4 },
          f: { label: 'decrease in volume', value: 15.46, unit: '%', sig: 4 },
          Vm: { label: 'V_m', value: 22.4, unit: 'dm3 per mol', sig: 3 },
        },
        text: 'After burning, the gases have a total volume of {V} at standard temperature and pressure (molar volume {Vm}), where the water is liquid. Bubbling them through $\\ce{Ba(OH)2}$ solution decreases the volume by {f}. Calculate the molar ratio $n(\\ce{B})/n(\\ce{A})$ in the mixture.',
        reference: [
          { id: 'nt', label: 'n(gases)', op: 'div', inputs: ['g.V', 'g.Vm'] },
          { id: 'nC', label: 'n(CO₂)', op: 'mul', inputs: ['n.nt', 'g.f'] },
          { id: 'nN', label: 'n(N₂)', op: 'sub', inputs: ['n.nt', 'n.nC'] },
          { id: 's', label: 'n(A) + n(B)', op: 'scale', inputs: ['n.nC'], coef: 1 / 3 },
          { id: 'x', label: 'n(A)', op: 'sum', inputs: ['n.nN', 'n.s'], coefs: [0.5, -8] },
          { id: 'y', label: 'n(B)', op: 'sub', inputs: ['n.s', 'n.x'] },
          { id: 'r', label: 'n(B)/n(A)', op: 'div', inputs: ['n.y', 'n.x'] },
        ],
        answer: { node: 'r', label: 'n(B)/n(A)', unit: '1' },
        tolerance: 0.05,
        explanation:
          'A burns as $\\ce{C3H8O + 9/2 O2 -> 3CO2 + 4H2O}$ and B as $\\ce{C3H6O + 4O2 -> 3CO2 + 3H2O}$, so they leave 18 and 16 moles of $\\ce{N2}$ per mole. $\\ce{Ba(OH)2}$ absorbs the $\\ce{CO2}$. Both compounds have three carbon atoms, so $n(\\ce{A}) + n(\\ce{B}) = n(\\ce{CO2})/3$. The nitrogen gives $18n(\\ce{A}) + 16n(\\ce{B}) = n(\\ce{N2})$. Solving the pair gives a ratio of 4, but $n(\\ce{A})$ is a small difference between large numbers, so keep all the figures until the end.',
        reviewed: false,
        official: { value: 4 },
      },
    ],
  }),
];

export default papers;
