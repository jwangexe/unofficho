import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 5th IChO, Sofia 1973: the calculation tasks of the theoretical paper, adapted from Volume 1 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1973,
    number: 1,
    title: 'Electroreduction of a nitro compound',
    topic: 'electro',
    intro:
      'Nitrating a hydroxy derivative of benzene gives a compound whose molecule is benzene, $\\ce{C6H6}$, with some of the hydrogen atoms replaced by $\\ce{OH}$ groups and $z$ of them replaced by $\\ce{NO2}$ groups. Its electroreduction turns every nitro group into an amino group: $\\ce{R-NO2 + 6H+ + 6e- -> R-NH2 + 2H2O}$.',
    tasks: [
      {
        id: 'icho-1973-1-1a',
        task: '1.1a',
        title: 'Molar mass for each nitro group',
        difficulty: 2,
        data: {
          Q: { label: 'Q', value: 4350, unit: 'C', sig: 4 },
          m: { label: 'm(compound)', value: 0.458, unit: 'g', sig: 3 },
          e: { label: 'efficiency', value: 80, unit: '%', sig: 2 },
        },
        text: 'A charge of {Q} is required for the total electroreduction of {m} of the compound, the efficiency being {e}. Calculate $M/z$, the molar mass of the compound divided by the number of nitro groups in its molecule.',
        reference: [
          { id: 'q', label: 'charge used', op: 'mul', inputs: ['g.Q', 'g.e'] },
          { id: 'n', label: 'n(NO₂ groups)', formula: 'faraday', solveFor: 'n', inputs: { Q: 'n.q', z: '#6' } },
          { id: 'M', label: 'M/z', formula: 'moles-mass', solveFor: 'M', inputs: { m: 'g.m', n: 'n.n' } },
        ],
        answer: { node: 'M', label: 'M/z', unit: 'g/mol' },
        explanation:
          'Only 80% of the charge does the reduction, and each nitro group takes six electrons. This gives the amount of nitro groups in the sample.',
        reviewed: false,
        official: { value: 76.2 },
      },
      {
        id: 'icho-1973-1-1b',
        task: '1.1b',
        title: 'Molar mass of the compound',
        topic: 'stoich',
        difficulty: 3,
        data: { r: { label: 'M/z', value: 76.2, unit: 'g/mol', sig: 3 }, w: { label: 'w(O)', value: 49, unit: '%', sig: 3 } },
        masses: { MB: 'C6H6', MN: 'N', MH: 'H' },
        text: 'The compound contains {w} of oxygen by mass, and the electroreduction shows that $M/z$ is {r}. Calculate the molar mass $M$ of the compound.',
        reference: [
          { id: 'd', label: 'M(N) − M(H)', op: 'sub', inputs: ['g.MN', 'g.MH'] },
          { id: 'f', label: '(M(N) − M(H))/(M/z)', op: 'div', inputs: ['n.d', 'g.r'] },
          { id: 'k', label: '1 − w(O) − f', op: 'sum', inputs: ['#1', 'g.w', 'n.f'], coefs: [1, -1, -1] },
          { id: 'M', label: 'M', op: 'div', inputs: ['g.MB', 'n.k'] },
        ],
        answer: { node: 'M', label: 'M', unit: 'g/mol' },
        explanation:
          'Replacing H by $\\ce{OH}$ adds one oxygen atom. Replacing H by $\\ce{NO2}$ adds two oxygen atoms and swaps H for N. So $M = M(\\ce{C6H6}) + 0.490M + z\\,[M(\\ce{N}) - M(\\ce{H})]$, where $z = M/76.2$. Solving for $M$ gives about $230\\,\\mathrm{g\\,mol^{-1}}$, so $z = 3$ and there are 7 oxygen atoms. The compound is $\\ce{C6H2(OH)(NO2)3}$, 2,4,6-trinitrophenol, whose molar mass is $229\\,\\mathrm{g\\,mol^{-1}}$.',
        reviewed: false,
        official: { value: 229 },
      },
    ],
  }),
  definePaperProblem({
    year: 1973,
    number: 2,
    title: 'Combustion in a closed vessel',
    topic: 'stoich',
    intro:
      'A mixture of a gaseous hydrocarbon $\\ce{C_{x}H_{y}}$ and oxygen is in a closed vessel. There is twice as much oxygen in the mixture as is needed for the reaction with the hydrocarbon. The hydrocarbon is burned completely, and the water formed is a vapour.',
    tasks: [
      {
        id: 'icho-1973-2-1a',
        task: '2.1a',
        title: 'Hydrogen atoms in the hydrocarbon',
        difficulty: 3,
        data: {
          V: { label: 'V', value: 1, unit: 'dm3', sig: 1 },
          T: { label: 'T', value: 406.5, unit: 'K', sig: 4 },
          p: { label: 'p', value: 101325, unit: 'Pa', sig: 6 },
          r: { label: 'rise in pressure', value: 5, unit: '%', sig: 1 },
          m: { label: 'm(H₂O)', value: 0.162, unit: 'g', sig: 3 },
        },
        masses: { M: 'H2O' },
        text: 'The vessel has a volume of {V}, and the mixture is at {T} and {p}. After the combustion the pressure in the vessel, at the same temperature, has increased by {r}. The mass of water formed was {m}. How many hydrogen atoms, $y$, are there in a molecule of the hydrocarbon?',
        reference: [
          { id: 'n0', label: 'n(gases) at the start', formula: 'ideal-gas', solveFor: 'n', inputs: { p: 'g.p', V: 'g.V', T: 'g.T' } },
          { id: 'dn', label: 'increase in n(gases)', op: 'mul', inputs: ['n.n0', 'g.r'] },
          { id: 'w', label: 'n(H₂O)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'a', label: 'n(hydrocarbon)', op: 'sum', inputs: ['n.w', 'n.dn'], coefs: [0.5, -1] },
          { id: 'h', label: 'n(H)', op: 'scale', inputs: ['n.w'], coef: 2 },
          { id: 'y', label: 'y', op: 'div', inputs: ['n.h', 'n.a'] },
        ],
        answer: { node: 'y', label: 'y', unit: '1' },
        explanation:
          'In $\\ce{C_{x}H_{y}} + (x + \\tfrac{y}{4})\\,\\ce{O2} \\rightarrow x\\,\\ce{CO2} + \\tfrac{y}{2}\\,\\ce{H2O}$, each mole of hydrocarbon raises the amount of gas by $\\tfrac{y}{4} - 1$ moles. The term $\\tfrac{y}{4}$ is half the amount of water, so $n(\\text{hydrocarbon}) = \\tfrac{1}{2}n(\\ce{H2O}) - \\Delta n$, which is 0.0030 moles.',
        reviewed: false,
        official: { value: 6 },
      },
      {
        id: 'icho-1973-2-1b',
        task: '2.1b',
        title: 'Carbon atoms in the hydrocarbon',
        difficulty: 2,
        data: {
          n: { label: 'n(mixture)', value: 0.03, unit: 'mol', sig: 1 },
          a: { label: 'n(hydrocarbon)', value: 0.003, unit: 'mol', sig: 1 },
          y: { label: 'y', value: 6, unit: '1', sig: 1 },
        },
        text: 'The mixture contained {n} of gas in all, and {a} of it was the hydrocarbon. A molecule of the hydrocarbon has {y} hydrogen atoms. How many carbon atoms, $x$, does it have?',
        reference: [
          { id: 'o', label: 'n(O₂) in the mixture', op: 'sub', inputs: ['g.n', 'g.a'] },
          { id: 'u', label: 'n(O₂) used', op: 'scale', inputs: ['n.o'], coef: 0.5 },
          { id: 'k', label: 'O₂ per molecule', op: 'div', inputs: ['n.u', 'g.a'] },
          { id: 'x', label: 'x', op: 'sum', inputs: ['n.k', 'g.y'], coefs: [1, -0.25] },
        ],
        answer: { node: 'x', label: 'x', unit: '1' },
        explanation:
          'Half of the oxygen is used, 4.5 molecules for each molecule of hydrocarbon. This equals $x + \\tfrac{y}{4}$. The hydrocarbon is $\\ce{C3H6}$.',
        reviewed: false,
        official: { value: 3 },
      },
    ],
  }),
  definePaperProblem({
    year: 1973,
    number: 3,
    title: 'Two weak acids in one solution',
    topic: 'equilibrium',
    intro:
      'Equal volumes of solutions of $\\ce{CH3COOH}$ and $\\ce{HClO}$ were mixed and then diluted. $\\ce{CH3COOH}$ is by far the stronger of the two acids.',
    tasks: [
      {
        id: 'icho-1973-3-1a',
        task: '3.1a',
        title: 'Ionisation of ethanoic acid',
        difficulty: 3,
        data: {
          V: { label: 'V(each acid)', value: 10, unit: 'cm3', sig: 2 },
          c0: { label: 'c₀', value: 0.01, unit: 'mol/dm3', sig: 2 },
          Vt: { label: 'V(total)', value: 100, unit: 'cm3', sig: 3 },
          K: { label: 'K(CH₃COOH)', value: 1.8e-5, unit: 'mol/dm3', sig: 2 },
        },
        text: '{V} of {c0} $\\ce{CH3COOH}$ was mixed with the same volume of $\\ce{HClO}$ solution of the same concentration, and the mixture was diluted to a total volume of {Vt}. The ionisation constant of $\\ce{CH3COOH}$ is {K}. Calculate the degree of ionisation of $\\ce{CH3COOH}$ in the solution. The $\\ce{H3O+}$ from $\\ce{HClO}$ can be neglected.',
        reference: [
          { id: 'c', label: 'c', formula: 'dilution', solveFor: 'c2', inputs: { c1: 'g.c0', V1: 'g.V', V2: 'g.Vt' } },
          { id: 'r', label: 'K/c', op: 'div', inputs: ['g.K', 'n.c'] },
          { id: 'r2', label: '(K/c)²', op: 'pow', inputs: ['n.r'], exponent: 2 },
          { id: 's', label: '(K/c)² + 4K/c', op: 'sum', inputs: ['n.r2', 'n.r'], coefs: [1, 4] },
          { id: 'q', label: 'square root', op: 'pow', inputs: ['n.s'], exponent: 0.5 },
          { id: 'a', label: 'α₁', op: 'sum', inputs: ['n.q', 'n.r'], coefs: [0.5, -0.5] },
        ],
        answer: { node: 'a', label: 'α₁', unit: '1' },
        misconceptions: [
          {
            reference: [
              { id: 'c', formula: 'dilution', solveFor: 'c2', inputs: { c1: 'g.c0', V1: 'g.V', V2: 'g.Vt' } },
              { id: 'r', op: 'div', inputs: ['g.K', 'n.c'] },
              { id: 'a', op: 'pow', inputs: ['n.r'], exponent: 0.5 },
            ],
            answer: 'a',
            message: 'The solution is so dilute that $1 - \\alpha$ cannot be taken as 1. Solve the quadratic equation.',
          },
        ],
        explanation:
          '$K_1 = \\frac{\\alpha_1^2 c}{1 - \\alpha_1}$ gives $\\alpha_1^2 + \\frac{K_1}{c}\\alpha_1 - \\frac{K_1}{c} = 0$. Take the positive root.',
        reviewed: false,
        official: { value: 0.125 },
      },
      {
        id: 'icho-1973-3-1b',
        task: '3.1b',
        title: 'Ionisation of HClO in the mixture',
        difficulty: 2,
        data: {
          c: { label: 'c(each acid)', value: 1e-3, unit: 'mol/dm3', sig: 1 },
          a: { label: 'α₁ (from 3.1a)', value: 0.125, unit: '1', sig: 3 },
          K: { label: 'K(HClO)', value: 3.7e-8, unit: 'mol/dm3', sig: 2 },
        },
        text: 'In the final solution the concentration of each acid is {c}. The degree of ionisation of $\\ce{CH3COOH}$ is {a}, and almost all the $\\ce{H3O+}$ comes from this acid. The ionisation constant of $\\ce{HClO}$ is {K}. Calculate the degree of ionisation of $\\ce{HClO}$ in this solution.',
        reference: [
          { id: 'H', label: '[H₃O⁺]', op: 'mul', inputs: ['g.a', 'g.c'] },
          { id: 'a2', label: 'α₂', op: 'div', inputs: ['g.K', 'n.H'] },
        ],
        answer: { node: 'a2', label: 'α₂', unit: '1' },
        explanation:
          '$K_2 = \\frac{[\\ce{H3O+}]\\alpha_2}{1 - \\alpha_2}$, and $\\alpha_2$ is so small that $1 - \\alpha_2$ is 1. The $\\ce{H3O+}$ from $\\ce{CH3COOH}$ holds back the ionisation of $\\ce{HClO}$.',
        reviewed: false,
        official: { value: 2.94e-4 },
      },
      {
        id: 'icho-1973-3-2',
        task: '3.2',
        title: 'Ionisation of HClO alone',
        difficulty: 2,
        data: {
          c: { label: 'c(HClO)', value: 1e-3, unit: 'mol/dm3', sig: 1 },
          K: { label: 'K(HClO)', value: 3.7e-8, unit: 'mol/dm3', sig: 2 },
        },
        text: 'Calculate the degree of ionisation of $\\ce{HClO}$ if the diluted solution did not contain $\\ce{CH3COOH}$. The concentration of $\\ce{HClO}$ is {c} and its ionisation constant is {K}.',
        reference: [
          { id: 'r', label: 'K/c', op: 'div', inputs: ['g.K', 'g.c'] },
          { id: 'a', label: 'α₂', op: 'pow', inputs: ['n.r'], exponent: 0.5 },
        ],
        answer: { node: 'a', label: 'α₂', unit: '1' },
        explanation:
          'Alone, the acid makes its own $\\ce{H3O+}$, so $K = \\frac{\\alpha^2 c}{1 - \\alpha}$. Because $\\alpha$ is much less than 1, $\\alpha = \\sqrt{K/c}$. This is about 20 times the value in the mixture.',
        reviewed: false,
        official: { value: 6.08e-3 },
      },
      {
        id: 'icho-1973-3-3',
        task: '3.3',
        title: 'pH of the mixture',
        difficulty: 1,
        data: {
          c: { label: 'c(each acid)', value: 1e-3, unit: 'mol/dm3', sig: 1 },
          a1: { label: 'α(CH₃COOH)', value: 0.125, unit: '1', sig: 3 },
          a2: { label: 'α(HClO)', value: 2.94e-4, unit: '1', sig: 3 },
        },
        text: 'In the solution that contains both acids, each at a concentration of {c}, the degree of ionisation is {a1} for $\\ce{CH3COOH}$ and {a2} for $\\ce{HClO}$. Calculate the pH of the solution.',
        reference: [
          { id: 's', label: 'α₁ + α₂', op: 'add', inputs: ['g.a1', 'g.a2'] },
          { id: 'H', label: '[H₃O⁺]', op: 'mul', inputs: ['n.s', 'g.c'] },
          { id: 'pH', formula: 'ph', solveFor: 'pH', inputs: { H: 'n.H' } },
        ],
        answer: { node: 'pH', label: 'pH', unit: '1' },
        explanation: '$[\\ce{H3O+}] = (\\alpha_1 + \\alpha_2)c$. The contribution of $\\ce{HClO}$ is too small to change the pH.',
        reviewed: false,
        official: { value: 3.9 },
      },
    ],
  }),
  definePaperProblem({
    year: 1973,
    number: 4,
    title: 'Two unknown substances',
    topic: 'stoich',
    intro:
      'When solutions of two unknown substances are mixed in stoichiometric ratio, a precipitate forms. Evaporating the filtrate leaves a dry residue, which decomposes completely at $215\\,{}^\\circ\\mathrm{C}$ into a gaseous oxide and water vapour.',
    tasks: [
      {
        id: 'icho-1973-4-1',
        task: '4.1',
        title: 'The gaseous oxide',
        difficulty: 2,
        data: {
          m: { label: 'm(residue)', value: 2, unit: 'g', sig: 2 },
          mw: { label: 'm(H₂O)', value: 0.9, unit: 'g', sig: 2 },
          V: { label: 'V(gases)', value: 1.68, unit: 'dm3', sig: 3 },
          Vm: { label: 'V_m', value: 22.4, unit: 'dm3 per mol', sig: 3 },
        },
        masses: { MW: 'H2O' },
        text: 'The dry residue has a mass of {m}. It gives the gaseous oxide and {mw} of water vapour. The total volume of this gaseous mixture is {V}, converted to standard temperature and pressure (molar volume {Vm}). Calculate the molar mass of the gaseous oxide.',
        reference: [
          { id: 'nt', label: 'n(gases)', op: 'div', inputs: ['g.V', 'g.Vm'] },
          { id: 'nw', label: 'n(H₂O)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mw', M: 'g.MW' } },
          { id: 'n', label: 'n(oxide)', op: 'sub', inputs: ['n.nt', 'n.nw'] },
          { id: 'mo', label: 'm(oxide)', op: 'sub', inputs: ['g.m', 'g.mw'] },
          { id: 'M', label: 'M(oxide)', formula: 'moles-mass', solveFor: 'M', inputs: { m: 'n.mo', n: 'n.n' } },
        ],
        answer: { node: 'M', label: 'M(oxide)', unit: 'g/mol' },
        explanation:
          'Take the water away from both the mass and the amount of gas. The oxide is $\\ce{N2O}$, because $\\ce{NH4NO3}$ decomposes to $\\ce{N2O}$ and two molecules of water. The precipitate is $\\ce{CaCO3}$, so the two substances are $\\ce{Ca(NO3)2}$ and $\\ce{(NH4)2CO3}$.',
        reviewed: false,
        official: { value: 44 },
      },
    ],
  }),
  definePaperProblem({
    year: 1973,
    number: 6,
    title: 'Hydration of two alkynes',
    topic: 'stoich',
    intro:
      'A gaseous mixture of ethyne, $\\ce{C2H2}$, and propyne, $\\ce{C3H4}$, was partly hydrated: $\\ce{C2H2 + H2O -> CH3CHO}$ and $\\ce{C3H4 + H2O -> CH3COCH3}$. The products were absorbed in water. Silver(I) oxide oxidises the ethanal but not the propanone: $\\ce{CH3CHO + Ag2O -> CH3COOH + 2Ag}$.',
    tasks: [
      {
        id: 'icho-1973-6-3',
        task: '6.3',
        title: 'Ethyne that was hydrated',
        difficulty: 3,
        data: {
          mt: { label: 'm(solution)', value: 350, unit: 'g', sig: 3 },
          ms: { label: 'm(portion)', value: 10, unit: 'g', sig: 2 },
          V: { label: 'V(AgNO₃)', value: 70, unit: 'cm3', sig: 2 },
          c: { label: 'c(AgNO₃)', value: 1, unit: 'mol/dm3', sig: 1 },
          m: { label: 'm(AgBr)', value: 9.4, unit: 'g', sig: 2 },
        },
        masses: { M: 'AgBr' },
        text: 'The products of hydration gave {mt} of solution. A portion of {ms} was heated with the silver(I) oxide prepared from {V} of a {c} silver nitrate solution. The unreacted $\\ce{Ag2O}$ was dissolved in aqueous ammonia, and the silver metal was filtered off. The filtrate was acidified with nitric acid, and an excess of sodium bromide precipitated {m} of $\\ce{AgBr}$. Calculate the amount of ethyne that was hydrated.',
        reference: [
          { id: 'n0', label: 'n(Ag⁺) at the start', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
          { id: 'nb', label: 'n(AgBr)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'd', label: 'n(Ag) reduced', op: 'sub', inputs: ['n.n0', 'n.nb'] },
          { id: 'a', label: 'n(CH₃CHO) in the portion', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.d', a: '#2', b: '#1' } },
          { id: 'r', label: 'm(solution)/m(portion)', op: 'div', inputs: ['g.mt', 'g.ms'] },
          { id: 'n', label: 'n(C₂H₂) hydrated', op: 'mul', inputs: ['n.a', 'n.r'] },
        ],
        answer: { node: 'n', label: 'n(C₂H₂)', unit: 'mol' },
        explanation:
          'The silver that does not come back as $\\ce{AgBr}$ was reduced to the metal, two atoms for each molecule of ethanal. The portion is one thirty-fifth of the solution, and each ethanal came from one ethyne.',
        reviewed: false,
        official: { value: 0.35 },
      },
    ],
  }),
];

export default papers;
