import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 16th IChO, Frankfurt am Main 1984: the calculation tasks of the theoretical paper, adapted from Volume 1 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1984,
    number: 1,
    title: 'Dating with radioisotopes',
    topic: 'kinetics',
    intro:
      'Carbon has the stable isotopes $\\ce{^{12}C}$ (98.90 percent of atoms) and $\\ce{^{13}C}$ (1.10 percent of atoms). It also contains a small fraction of the radioisotope $\\ce{^{14}C}$, which cosmic rays form continuously in the atmosphere as $\\ce{CO2}$ and which mixes with the other isotopes through the natural $\\ce{CO2}$ cycle. When a plant dies, it no longer takes part in the cycle.',
    tasks: [
      {
        id: 'icho-1984-1-2',
        task: '1.2',
        title: 'Age of the wood of a Viking ship',
        difficulty: 2,
        data: {
          A0: { label: 'decay rate in the cycle', value: 13.6, unit: '1/min', sig: 3 },
          A: { label: 'decay rate of the wood', value: 12.0, unit: '1/min', sig: 3 },
          th: { label: 't½', value: 5730, unit: 'yr', sig: 4 },
        },
        text: 'For each gram of carbon that takes part in the $\\ce{CO2}$ cycle, the decay rate is {A0}. In 1983, {A} was measured for each gram of carbon in a piece of wood from a Viking ship. The half-life of $\\ce{^{14}C}$ is {th}. How many years before 1983 was the tree cut?',
        reference: [{ id: 't', label: 't', formula: 'radioactive-decay', solveFor: 't', inputs: { N: 'g.A', N0: 'g.A0', thalf: 'g.th' } }],
        answer: { node: 't', label: 't', unit: 'yr' },
        explanation:
          'The decay rate is proportional to the number of $\\ce{^{14}C}$ atoms, so $t = \\frac{t_{1/2}}{\\ln 2}\\ln\\frac{13.6}{12.0}$. The tree was cut in about the year 950.',
        reviewed: false,
        official: { value: 1035 },
      },
      {
        id: 'icho-1984-1-3',
        task: '1.3',
        title: 'Error in the age',
        difficulty: 2,
        data: {
          A: { label: 'decay rate of the wood', value: 12.0, unit: '1/min', sig: 3 },
          e: { label: 'error', value: 0.2, unit: '1/min', sig: 1 },
          th: { label: 't½', value: 5730, unit: 'yr', sig: 4 },
        },
        text: 'The decay rate of {A} measured for each gram of carbon in the wood has an error of {e}. The half-life of $\\ce{^{14}C}$ is {th}. By how many years would the age of the wood increase if the true decay rate were lower than the measured one by this error?',
        reference: [
          { id: 'A2', label: 'lowest decay rate', op: 'sub', inputs: ['g.A', 'g.e'] },
          { id: 'dt', label: 'Δt', formula: 'radioactive-decay', solveFor: 't', inputs: { N: 'n.A2', N0: 'g.A', thalf: 'g.th' } },
        ],
        answer: { node: 'dt', label: 'Δt', unit: 'yr' },
        tolerance: 0.01,
        explanation:
          'The extra age is the time the decay rate takes to fall from 12.0 to 11.8. The rate at the start cancels. A rate of 12.2 would make the wood 137 years younger, so the tree was cut $1035^{+139}_{-137}$ years before 1983.',
        reviewed: false,
        official: { value: 139 },
      },
      {
        id: 'icho-1984-1-4a',
        task: '1.4a',
        title: 'Carbon-14 atoms in one gram',
        difficulty: 2,
        data: { A: { label: 'decay rate', value: 13.6, unit: '1/min', sig: 3 }, th: { label: 't½', value: 5730, unit: 'yr', sig: 4 } },
        text: 'For each gram of carbon that takes part in the $\\ce{CO2}$ cycle, the decay rate is {A}. The half-life of $\\ce{^{14}C}$ is {th}. How many $\\ce{^{14}C}$ atoms does one gram of this carbon contain?',
        reference: [
          { id: 'k', label: 'λ', formula: 'half-life-first', solveFor: 'k', inputs: { thalf: 'g.th' } },
          { id: 'N', label: 'N(¹⁴C)', op: 'div', inputs: ['g.A', 'n.k'] },
        ],
        answer: { node: 'N', label: 'N(¹⁴C)', unit: '1' },
        explanation:
          'The decay rate is $\\lambda N$, with $\\lambda = \\ln 2/t_{1/2}$. The half-life and the decay rate must use the same unit of time.',
        reviewed: false,
        official: { value: 59100000000.0 },
      },
      {
        id: 'icho-1984-1-4b',
        task: '1.4b',
        title: 'Ratio of carbon-12 to carbon-14',
        topic: 'other',
        difficulty: 2,
        data: { N: { label: 'N(¹⁴C)', value: 59100000000.0, unit: '1', sig: 3 }, m: { label: 'm(¹²C)', value: 0.989, unit: 'g', sig: 3 } },
        text: 'One gram of carbon that takes part in the $\\ce{CO2}$ cycle contains about {m} of $\\ce{^{12}C}$ and {N} atoms of $\\ce{^{14}C}$. How many $\\ce{^{12}C}$ atoms are there for each $\\ce{^{14}C}$ atom?',
        reference: [
          { id: 'n', label: 'n(¹²C)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: '#12@g/mol' } },
          { id: 'N12', label: 'N(¹²C)', formula: 'particles', solveFor: 'N', inputs: { n: 'n.n' } },
          { id: 'r', label: '¹²C : ¹⁴C', op: 'div', inputs: ['n.N12', 'g.N'] },
        ],
        answer: { node: 'r', label: '¹²C : ¹⁴C', unit: '1' },
        explanation: 'One mole of $\\ce{^{12}C}$ atoms has a mass of 12 g, so 0.989 g contains $4.96\\times10^{22}$ atoms.',
        reviewed: false,
        official: { value: 840000000000.0 },
      },
    ],
  }),
  definePaperProblem({
    year: 1984,
    number: 2,
    title: 'Carbonyl compounds of iron',
    topic: 'stoich',
    intro:
      'Finely divided nickel reacts with carbon monoxide to form $\\ce{Ni(CO)4}$. Iron forms several carbonyl compounds. One of them is compound D, $\\ce{Fe_{c}(CO)_{d}}$, which forms from $\\ce{Fe(CO)5}$ in light.',
    tasks: [
      {
        id: 'icho-1984-2-7',
        task: '2.7',
        title: 'Carbonyl groups in compound D',
        difficulty: 2,
        data: { w: { label: 'w(Fe)', value: 30.7, unit: '%', sig: 4 }, M: { label: 'M(D)', value: 363.8, unit: 'g/mol', sig: 4 } },
        masses: { MCO: 'CO' },
        text: 'Compound D contains {w} of $\\ce{Fe}$ by mass and has a molar mass of {M}. Find $d$, the number of $\\ce{CO}$ groups in each molecule.',
        reference: [
          { id: 'wC', label: 'w(CO)', op: 'sub', inputs: ['#1', 'g.w'] },
          { id: 'm', label: 'mass of CO per mole', op: 'mul', inputs: ['n.wC', 'g.M'] },
          { id: 'd', label: 'd', op: 'div', inputs: ['n.m', 'g.MCO'] },
        ],
        answer: { node: 'd', label: 'd', unit: '1' },
        explanation:
          'Everything in D that is not iron is $\\ce{CO}$. The iron makes up $0.3070 \\times 363.8 = 111.7\\,\\mathrm{g}$ of each mole, which is 2 mol, so D is $\\ce{Fe2(CO)9}$.',
        reviewed: false,
        official: { value: 9 },
      },
    ],
  }),
  definePaperProblem({
    year: 1984,
    number: 3,
    title: 'A coloured acid anion',
    topic: 'other',
    intro: 'A weak acid $\\ce{HA}$ is dissolved in a buffer. Its anion $\\ce{A-}$ is coloured; the acid itself is not.',
    tasks: [
      {
        id: 'icho-1984-3-2',
        task: '3.2',
        title: 'Concentration of the anion',
        difficulty: 2,
        data: {
          a: { label: 'light absorbed', value: 60, unit: '%', sig: 2 },
          e: { label: 'ε', value: 21, unit: 'dm3/(mol cm)', sig: 2 },
          l: { label: 'l', value: 1.0, unit: 'cm', sig: 2 },
        },
        text: 'A layer of the solution {l} thick absorbs {a} of the incident light. The molar absorption coefficient of $\\ce{A-}$ is {e}. What is the concentration of $\\ce{A-}$ in the buffer solution?',
        reference: [
          { id: 'T', label: 'I/I₀', op: 'sub', inputs: ['#1', 'g.a'] },
          { id: 'lg', label: 'log(I/I₀)', op: 'log10', inputs: ['n.T'] },
          { id: 'A', label: 'A', op: 'scale', inputs: ['n.lg'], coef: -1 },
          { id: 'c', label: '[A⁻]', formula: 'beer-lambert', solveFor: 'c', inputs: { A: 'n.A', eps: 'g.e', l: 'g.l' } },
        ],
        answer: { node: 'c', label: '[A⁻]', unit: 'mol/dm3' },
        misconceptions: [
          {
            reference: [
              { id: 'lg', op: 'log10', inputs: ['g.a'] },
              { id: 'A', op: 'scale', inputs: ['n.lg'], coef: -1 },
              { id: 'c', formula: 'beer-lambert', solveFor: 'c', inputs: { A: 'n.A', eps: 'g.e', l: 'g.l' } },
            ],
            answer: 'c',
            message: 'The absorbance uses the light that passes through, not the light absorbed.',
          },
        ],
        explanation:
          'If 60% is absorbed, 40% passes through, so $A = -\\log_{10}0.40 = 0.398$. Then $c = A/(\\varepsilon l)$. The paper gives $\\varepsilon$ as $2.1\\times10^{4}\\,\\mathrm{cm^2\\,mol^{-1}}$, which is the same value.',
        reviewed: false,
        official: { value: 0.01895 },
      },
      {
        id: 'icho-1984-3-3',
        task: '3.3',
        title: 'pKa of the acid',
        topic: 'equilibrium',
        difficulty: 2,
        data: {
          ct: { label: 'c(total)', value: 0.02, unit: 'mol/dm3', sig: 1 },
          cA: { label: '[A⁻]', value: 0.01895, unit: 'mol/dm3', sig: 4 },
          pH: { label: 'pH', value: 8.8, unit: '1', sig: 2 },
        },
        text: 'The total concentration of the acid is {ct} and the pH of the buffer is {pH}. The concentration of $\\ce{A-}$ is {cA}. How large is the $\\mathrm{p}K_\\mathrm{a}$ of the acid?',
        reference: [
          { id: 'HA', label: '[HA]', op: 'sub', inputs: ['g.ct', 'g.cA'] },
          { id: 'r', label: '[A⁻]/[HA]', op: 'div', inputs: ['g.cA', 'n.HA'] },
          { id: 'lg', label: 'log([A⁻]/[HA])', op: 'log10', inputs: ['n.r'] },
          { id: 'pKa', label: 'pKₐ', op: 'sub', inputs: ['g.pH', 'n.lg'] },
        ],
        answer: { node: 'pKa', label: 'pKₐ', unit: '1' },
        explanation:
          '$[\\ce{HA}]$ is the total minus $[\\ce{A-}]$. Then $\\mathrm{p}K_\\mathrm{a} = \\mathrm{pH} - \\log_{10}\\frac{[\\ce{A-}]}{[\\ce{HA}]}$.',
        reviewed: false,
        official: { value: 7.5 },
      },
    ],
  }),
  definePaperProblem({
    year: 1984,
    number: 4,
    title: 'Burning a gaseous hydrocarbon',
    topic: 'stoich',
    intro:
      'A gaseous hydrocarbon $\\ce{C_{x}H_{y}}$ is mixed with an excess of oxygen and ignited. The burned gases are shaken with concentrated aqueous $\\ce{KOH}$, which absorbs both the $\\ce{CO2}$ and the $\\ce{H2O}$.',
    tasks: [
      {
        id: 'icho-1984-4-3',
        task: '4.3',
        title: 'Formula of the hydrocarbon',
        difficulty: 2,
        data: {
          Vh: { label: 'V(CₓHᵧ)', value: 15, unit: 'cm3', sig: 2 },
          V0: { label: 'V(O₂) at first', value: 120, unit: 'cm3', sig: 3 },
          V1: { label: 'V(gas left)', value: 67.5, unit: 'cm3', sig: 3 },
        },
        text: '{Vh} of the hydrocarbon was mixed with {V0} of oxygen. After burning and shaking with $\\ce{KOH}$, {V1} of gas was left, at the same temperature and pressure as the original mixture. The hydrocarbon is an alkane. Find $x$, the number of carbon atoms in its molecule.',
        reference: [
          { id: 'Vu', label: 'V(O₂) used', op: 'sub', inputs: ['g.V0', 'g.V1'] },
          { id: 'r', label: 'O₂ per molecule', op: 'div', inputs: ['n.Vu', 'g.Vh'] },
          { id: 't', label: '3x = 2r − 1', op: 'sum', inputs: ['n.r', '#1'], coefs: [2, -1] },
          { id: 'x', label: 'x', op: 'div', inputs: ['n.t', '#3'] },
        ],
        answer: { node: 'x', label: 'x', unit: '1' },
        explanation:
          'The gas left is oxygen, so each molecule uses $52.5/15 = 3.5$ molecules of $\\ce{O2}$. In general this is $x + \\frac{y}{4}$; for an alkane, with $y = 2x + 2$, it is $\\frac{3x + 1}{2}$. So $x = 2$ and $y = 6$: ethane. The printed question does not say that it is an alkane. The two equations in the official solution are the same equation, so without this you must try whole numbers: only $\\ce{C2H6}$ and $\\ce{C3H2}$ fit, and $\\ce{C3H2}$ is not a stable gas.',
        reviewed: false,
        official: { value: 2 },
      },
    ],
  }),
  definePaperProblem({
    year: 1984,
    number: 7,
    title: 'The length of DNA',
    topic: 'other',
    intro:
      'Deoxyribonucleic acid (DNA) represents the genetic program of all living beings. The human genetic program is subdivided into 23 chromosomes.',
    tasks: [
      {
        id: 'icho-1984-7-1',
        task: '7.1',
        title: 'A DNA thread from the Earth to the Moon',
        difficulty: 2,
        data: {
          d: { label: 'distance', value: 340000, unit: 'km', sig: 2 },
          a: { label: 'length of one pair', value: 0.34, unit: 'nm', sig: 2 },
          m: { label: 'mass of 1000 pairs', value: 1e-18, unit: 'g', sig: 1 },
        },
        text: 'Calculate the mass of a DNA thread that reaches from the Earth to the Moon, {d}. One nucleotide pair (base pair) has a length of {a}, and 1000 nucleotide pairs have a mass of {m}.',
        reference: [
          { id: 'N', label: 'number of pairs', op: 'div', inputs: ['g.d', 'g.a'] },
          { id: 'k', label: 'thousands of pairs', op: 'scale', inputs: ['n.N'], coef: 0.001 },
          { id: 'mt', label: 'm(DNA)', op: 'mul', inputs: ['n.k', 'g.m'] },
        ],
        answer: { node: 'mt', label: 'm(DNA)', unit: 'mg' },
        explanation:
          'The thread has $3.4\\times10^{8}\\,\\mathrm{m}/3.4\\times10^{-10}\\,\\mathrm{m} = 10^{18}$ pairs. The printed question gives the mass of 1000 pairs as 1 g, a misprint: the official solution uses $10^{-18}\\,\\mathrm{g}$, as here.',
        reviewed: false,
        official: {
          value: 1,
          note: 'The printed question says 1 g represents 1000 nucleotide pairs; the solution uses 10⁻¹⁸ g, which is right.',
        },
      },
      {
        id: 'icho-1984-7-2',
        task: '7.2',
        title: 'Nucleotide pairs in human DNA',
        difficulty: 1,
        data: {
          P: { label: 'number of proteins', value: 50000, unit: '1', sig: 1 },
          a: { label: 'amino acids in each', value: 300, unit: '1', sig: 1 },
          f: { label: 'share that codes', value: 2, unit: '%', sig: 1 },
        },
        text: 'Human cells can synthesise {P} different proteins, which are on average {a} amino acids long. Only {f} of the DNA codes for proteins. Estimate how many nucleotide pairs are stored in the chromosome set of a human being.',
        reference: [
          { id: 'aa', label: 'amino acids coded', op: 'mul', inputs: ['g.P', 'g.a'] },
          { id: 'c', label: 'coding pairs', op: 'scale', inputs: ['n.aa'], coef: 3 },
          { id: 'N', label: 'nucleotide pairs', op: 'div', inputs: ['n.c', 'g.f'] },
        ],
        answer: { node: 'N', label: 'nucleotide pairs', unit: '1' },
        misconceptions: [
          {
            reference: [
              { id: 'aa', op: 'mul', inputs: ['g.P', 'g.a'] },
              { id: 'N', op: 'div', inputs: ['n.aa', 'g.f'] },
            ],
            answer: 'N',
            message: 'Each amino acid is coded by three nucleotide pairs, not one.',
          },
        ],
        explanation:
          'Three nucleotide pairs code for each amino acid, so $4.5\\times10^{7}$ pairs code for proteins. These are only 2% of the total. This is the 1984 estimate: human cells are now known to have about 20,000 protein-coding genes.',
        reviewed: false,
        official: { value: 2250000000.0 },
      },
    ],
  }),
];

export default papers;
