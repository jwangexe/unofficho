import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 17th IChO, Bratislava 1985: the calculation tasks of the theoretical paper, adapted from Volume 1 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1985,
    number: 1,
    title: 'Aluminium in an alloy',
    topic: 'stoich',
    intro:
      'An alloy containing aluminium is dissolved. The aluminium is precipitated as aluminium 8-hydroxyquinolate, which has three 8-hydroxyquinoline ligands for each $\\ce{Al^3+}$ ion. The precipitate is separated and dissolved in hydrochloric acid, and the 8-hydroxyquinoline formed is titrated with a standard solution of potassium bromate containing potassium bromide.',
    tasks: [
      {
        id: 'icho-1985-1-6',
        task: '1.6',
        title: 'Percentage of aluminium in the alloy',
        difficulty: 3,
        data: {
          ms: { label: 'm(alloy)', value: 0.5284, unit: 'g', sig: 4 },
          c: { label: 'c(KBrO₃)', value: 0.02, unit: 'mol/dm3', sig: 3 },
          V: { label: 'V(KBrO₃)', value: 17.4, unit: 'cm3', sig: 4 },
        },
        masses: { M: 'Al' },
        text: 'The sample of alloy weighs {ms}, and the titration needs {V} of {c} $\\ce{KBrO3}$. Bromine forms by $\\ce{BrO3- + 5 Br- + 6 H+ -> 3 Br2 + 3 H2O}$, and each 8-hydroxyquinoline molecule reacts with two molecules of $\\ce{Br2}$ to give a dibromo derivative. Calculate the percentage by mass of aluminium in the alloy.',
        reference: [
          { id: 'nB', label: 'n(BrO₃⁻)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
          { id: 'n2', label: 'n(Br₂)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nB', a: '#1', b: '#3' } },
          { id: 'nq', label: 'n(8-hydroxyquinoline)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.n2', a: '#2', b: '#1' } },
          { id: 'nAl', label: 'n(Al)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nq', a: '#3', b: '#1' } },
          { id: 'm', label: 'm(Al)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nAl', M: 'g.M' } },
          { id: 'w', label: 'w(Al)', op: 'div', inputs: ['n.m', 'g.ms'] },
        ],
        answer: { node: 'w', label: 'w(Al)', unit: '%' },
        explanation:
          'One $\\ce{Al^3+}$ gives 3 molecules of 8-hydroxyquinoline, which need 6 of $\\ce{Br2}$, and so 2 of $\\ce{BrO3-}$. The official answer is 0.74%, but it counts 5 electrons for each bromate ion. Going from $\\ce{BrO3-}$ to $\\ce{Br-}$ takes 6, which gives 0.89%.',
        reviewed: false,
        official: {
          value: 0.74,
          within: 0.17,
          note: 'The official solution takes 0.0200 mol dm⁻³ bromate as 0.1000 normal, 5 electrons per ion. BrO₃⁻ to Br⁻ takes 6, so its answer is too low by a factor 5/6.',
        },
      },
    ],
  }),
  definePaperProblem({
    year: 1985,
    number: 3,
    title: 'Calcium sulfate and EDTA',
    topic: 'equilibrium',
    intro:
      'Calcium sulfate is a sparingly soluble compound. The anion of ethylenediaminetetraacetic acid (EDTA), $\\ce{C10H12N2O8^4-}$, forms a stable complex, $\\ce{CaC10H12N2O8^2-}$, with calcium ions. EDTA is completely dissociated in strongly alkaline solution.',
    tasks: [
      {
        id: 'icho-1985-3-1',
        task: '3.1',
        title: 'Calcium ions in saturated calcium sulfate',
        difficulty: 1,
        data: { K: { label: 'Kₛ(CaSO₄)', value: 6.1e-5, unit: 'mol2/dm6', sig: 2 } },
        text: 'The solubility product of calcium sulfate is {K}. Calculate the concentration of calcium ions in a saturated solution of calcium sulfate.',
        reference: [{ id: 'c', label: '[Ca²⁺]', op: 'pow', inputs: ['g.K'], exponent: 0.5 }],
        answer: { node: 'c', label: '[Ca²⁺]', unit: 'mol/dm3' },
        explanation: 'In a saturated solution $[\\ce{Ca^2+}] = [\\ce{SO4^2-}]$, so $[\\ce{Ca^2+}] = \\sqrt{K_\\mathrm{s}}$.',
        reviewed: false,
        official: { value: 0.0078 },
      },
      {
        id: 'icho-1985-3-2',
        task: '3.2',
        title: 'Free calcium ions in the complex',
        difficulty: 2,
        data: {
          c: { label: 'c(complex)', value: 0.1, unit: 'mol/dm3', sig: 1 },
          K: { label: 'K', value: 100000000000.0, unit: 'dm3/mol', sig: 2 },
        },
        text: 'The stability constant of the complex is $K = \\frac{[\\ce{CaC10H12N2O8^2-}]}{[\\ce{Ca^2+}][\\ce{C10H12N2O8^4-}]} = {K}$. Calculate the concentration of free $\\ce{Ca^2+}$ in a {c} solution of $\\ce{Na2(CaC10H12N2O8)}$. Ignore any protonation of the ligand.',
        reference: [
          { id: 'q', label: '[Ca²⁺]²', op: 'div', inputs: ['g.c', 'g.K'] },
          { id: 'x', label: '[Ca²⁺]', op: 'pow', inputs: ['n.q'], exponent: 0.5 },
        ],
        answer: { node: 'x', label: '[Ca²⁺]', unit: 'mol/dm3' },
        explanation:
          'The complex dissociates very little, so its concentration stays close to $0.1\\,\\mathrm{mol\\,dm^{-3}}$. The ion and the ligand are released in equal amounts, so $[\\ce{Ca^2+}]^2 = c/K$.',
        reviewed: false,
        official: { value: 1e-6 },
      },
      {
        id: 'icho-1985-3-3',
        task: '3.3',
        title: 'Dissolving calcium sulfate in EDTA',
        difficulty: 2,
        data: {
          K: { label: 'Kₛ(CaSO₄)', value: 6.1e-5, unit: 'mol2/dm6', sig: 2 },
          c: { label: 'c(Na₄C₁₀H₁₂N₂O₈)', value: 0.1, unit: 'mol/dm3', sig: 1 },
        },
        text: 'Excess calcium sulfate is shaken with a strongly alkaline {c} solution of $\\ce{Na4C10H12N2O8}$. The solubility product of calcium sulfate is {K}. Calculate the concentration of calcium ions in the resulting solution.',
        reference: [{ id: 'x', label: '[Ca²⁺]', op: 'div', inputs: ['g.K', 'g.c'] }],
        answer: { node: 'x', label: '[Ca²⁺]', unit: 'mol/dm3' },
        misconceptions: [
          {
            reference: [{ id: 'x', op: 'pow', inputs: ['g.K'], exponent: 0.5 }],
            answer: 'x',
            message: 'That is for pure water. Here nearly all the sulfate comes from calcium sulfate dissolved by the EDTA.',
          },
        ],
        explanation:
          'The complex is so stable that 0.1 mol of $\\ce{CaSO4}$ dissolves in each $\\mathrm{dm^3}$, one for each EDTA ion. This leaves $[\\ce{SO4^2-}] = 0.1\\,\\mathrm{mol\\,dm^{-3}}$, and $[\\ce{Ca^2+}] = K_\\mathrm{s}/[\\ce{SO4^2-}]$.',
        reviewed: false,
        official: { value: 0.00061 },
      },
    ],
  }),
  definePaperProblem({
    year: 1985,
    number: 4,
    title: 'Racemisation of pinene',
    topic: 'kinetics',
    intro:
      'At about $200\\,{}^\\circ\\mathrm{C}$ the racemisation of $\\alpha$-pinene can be followed in the gas phase by measuring the optical rotation. If you start with the (+)-enantiomer, an equilibrium is gradually established between the two enantiomers. The two opposing reactions are both first order, with the same rate constant $k$.',
    tasks: [
      {
        id: 'icho-1985-4-3',
        task: '4.3',
        title: 'Rate constant for the conversion',
        difficulty: 2,
        data: {
          a1: { label: 'α₁', value: 30.64, unit: '1', sig: 4 },
          a2: { label: 'α₂', value: 8.74, unit: '1', sig: 3 },
          t: { label: 't', value: 371, unit: 'min', sig: 3 },
        },
        text: 'At $503.9\\,\\mathrm{K}$ the optical rotation falls from {a1} to {a2} scale units in {t}. The rotation is proportional to the difference between the concentrations of the two enantiomers. Calculate the rate constant $k$ for the conversion of the (+)-enantiomer into the ($-$)-enantiomer.',
        reference: [
          { id: 'r', label: 'α₁/α₂', op: 'div', inputs: ['g.a1', 'g.a2'] },
          { id: 'ln', label: 'ln(α₁/α₂)', op: 'ln', inputs: ['n.r'] },
          { id: 'k2', label: '2k', op: 'div', inputs: ['n.ln', 'g.t'] },
          { id: 'k', label: 'k', op: 'scale', inputs: ['n.k2'], coef: 0.5 },
        ],
        answer: { node: 'k', label: 'k', unit: '1/min' },
        misconceptions: [
          {
            reference: [
              { id: 'r', op: 'div', inputs: ['g.a1', 'g.a2'] },
              { id: 'ln', op: 'ln', inputs: ['n.r'] },
              { id: 'k', op: 'div', inputs: ['n.ln', 'g.t'] },
            ],
            answer: 'k',
            message: 'Each conversion changes the difference between the enantiomers by two molecules, so the rotation decays with 2k.',
          },
        ],
        explanation:
          "With $c$ and $c'$ for the two enantiomers, $c$ falls at the rate $k(c - c')$ and $c'$ rises at the same rate. The difference $c - c'$ therefore falls with the constant $2k$, so $\\ln\\frac{\\alpha_1}{\\alpha_2} = 2kt$.",
        reviewed: false,
        official: { value: 0.00169 },
      },
      {
        id: 'icho-1985-4-4',
        task: '4.4',
        title: 'Activation energy',
        difficulty: 2,
        data: {
          k1: { label: 'k₁', value: 0.00053, unit: '1/min', sig: 2 },
          T1: { label: 'T₁', value: 490.9, unit: 'K', sig: 4 },
          k2: { label: 'k₂', value: 0.00169, unit: '1/min', sig: 3 },
          T2: { label: 'T₂', value: 503.9, unit: 'K', sig: 4 },
        },
        text: 'The rate constant is {k1} at {T1} and {k2} at {T2}. Calculate the activation energy from these two temperatures.',
        reference: [
          {
            id: 'Ea',
            label: 'Eₐ',
            formula: 'arrhenius-two-point',
            solveFor: 'Ea',
            inputs: { k1: 'g.k1', T1: 'g.T1', k2: 'g.k2', T2: 'g.T2' },
          },
        ],
        answer: { node: 'Ea', label: 'Eₐ', unit: 'kJ/mol' },
        explanation:
          'Use $\\ln\\frac{k_2}{k_1} = \\frac{E_\\mathrm{a}}{R}\\left(\\frac{1}{T_1} - \\frac{1}{T_2}\\right)$. The paper averages this value with those from two more temperatures, which gives $187\\,\\mathrm{kJ\\,mol^{-1}}$.',
        reviewed: false,
        official: { value: 183.4 },
      },
    ],
  }),
  definePaperProblem({
    year: 1985,
    number: 5,
    title: 'Thermodynamics of a galvanic cell',
    topic: 'electro',
    intro:
      'The equilibrium voltage of the cell $\\ce{Zn}\\,|\\,\\ce{ZnSO4}\\,(0.0125\\,\\mathrm{M})\\,||\\,\\ce{Ag2SO4}\\,(0.0125\\,\\mathrm{M})\\,|\\,\\ce{Ag}$ was measured at several temperatures. The cell reaction is $\\ce{Zn + Ag2SO4 -> ZnSO4 + 2 Ag}$.',
    tasks: [
      {
        id: 'icho-1985-5-2',
        task: '5.2',
        title: 'Cell voltage at 298 K',
        difficulty: 1,
        data: {
          E1: { label: 'E at T₁', value: 1.5675, unit: 'V', sig: 5 },
          T1: { label: 'T₁', value: 20, unit: 'degC', sig: 2 },
          E2: { label: 'E at T₂', value: 1.5566, unit: 'V', sig: 5 },
          T2: { label: 'T₂', value: 30, unit: 'degC', sig: 2 },
          T: { label: 'T', value: 298, unit: 'K', sig: 3 },
        },
        text: 'The cell voltage is {E1} at {T1} and {E2} at {T2}, and it changes linearly with temperature. Determine the cell voltage at {T}.',
        reference: [
          { id: 'dE', label: 'ΔE', op: 'sub', inputs: ['g.E2', 'g.E1'] },
          { id: 'dT', label: 'T₂ − T₁', op: 'sub', inputs: ['g.T2', 'g.T1'] },
          { id: 's', label: 'dE/dT', op: 'div', inputs: ['n.dE', 'n.dT'] },
          { id: 'd', label: 'T − T₁', op: 'sub', inputs: ['g.T', 'g.T1'] },
          { id: 'c', label: 'change in E', op: 'mul', inputs: ['n.s', 'n.d'] },
          { id: 'E', label: 'E(298 K)', op: 'add', inputs: ['g.E1', 'n.c'] },
        ],
        answer: { node: 'E', label: 'E(298 K)', unit: 'V' },
        tolerance: 0.001,
        explanation:
          'The slope is $-1.09\\times10^{-3}\\,\\mathrm{V\\,K^{-1}}$, so 5 K above $20\\,{}^\\circ\\mathrm{C}$ the voltage is lower by 0.005 V.',
        reviewed: false,
        official: { value: 1.562 },
      },
      {
        id: 'icho-1985-5-3',
        task: '5.3',
        title: 'Gibbs energy of the cell reaction',
        difficulty: 1,
        data: { E: { label: 'E', value: 1.562, unit: 'V', sig: 4 }, n: { label: 'n', value: 2, unit: '1', sig: 1 } },
        text: 'At $298\\,\\mathrm{K}$ the cell voltage is {E}, and {n} mol of electrons pass for each mole of zinc. Calculate the Gibbs energy change of the cell reaction, $\\Delta_\\mathrm{r}G_{298}$.',
        reference: [{ id: 'G', label: 'ΔG', formula: 'gibbs-emf', solveFor: 'dG0', inputs: { n: 'g.n', E0: 'g.E' } }],
        answer: { node: 'G', label: 'ΔG', unit: 'kJ/mol' },
        explanation: '$\\Delta_\\mathrm{r}G = -nFE$. The voltage is positive, so $\\Delta_\\mathrm{r}G$ is negative.',
        reviewed: false,
        official: { value: -301.4 },
      },
      {
        id: 'icho-1985-5-4',
        task: '5.4',
        title: 'Enthalpy of the cell reaction',
        topic: 'thermo',
        difficulty: 3,
        data: {
          G: { label: 'ΔG(298 K)', value: -301.4, unit: 'kJ/mol', sig: 4 },
          T: { label: 'T', value: 298, unit: 'K', sig: 3 },
          E1: { label: 'E at T₁', value: 1.5784, unit: 'V', sig: 5 },
          T1: { label: 'T₁', value: 10, unit: 'degC', sig: 2 },
          E2: { label: 'E at T₂', value: 1.5566, unit: 'V', sig: 5 },
          T2: { label: 'T₂', value: 30, unit: 'degC', sig: 2 },
        },
        text: 'The cell voltage is {E1} at {T1} and {E2} at {T2}, and it changes linearly between them. The reaction transfers 2 mol of electrons for each mole of zinc, and its Gibbs energy change at {T} is {G}. Calculate the enthalpy change at {T}.',
        reference: [
          { id: 'dE', label: 'ΔE', op: 'sub', inputs: ['g.E2', 'g.E1'] },
          { id: 'dT', label: 'ΔT', op: 'sub', inputs: ['g.T2', 'g.T1'] },
          { id: 's', label: 'dE/dT', op: 'div', inputs: ['n.dE', 'n.dT'] },
          { id: 'f', label: 'F × dE/dT', op: 'mul', inputs: ['c.F', 'n.s'] },
          { id: 'S', label: 'ΔS = 2F × dE/dT', op: 'scale', inputs: ['n.f'], coef: 2 },
          { id: 'H', label: 'ΔH', formula: 'gibbs', solveFor: 'dH', inputs: { dG: 'g.G', T: 'g.T', dS: 'n.S' } },
        ],
        answer: { node: 'H', label: 'ΔH', unit: 'kJ/mol' },
        explanation:
          '$\\Delta S = nF\\frac{\\mathrm{d}E}{\\mathrm{d}T}$, and the slope is $-1.09\\times10^{-3}\\,\\mathrm{V\\,K^{-1}}$, so $\\Delta S$ is negative. Then $\\Delta H = \\Delta G + T\\Delta S$. The official solution prints this without its minus sign, a misprint: both of its terms are negative.',
        reviewed: false,
        official: {
          value: -364.1,
          note: 'The book prints 364098.1 J mol⁻¹ without the minus sign, though its own sum, −301417.9 − 62680, is negative.',
        },
      },
    ],
  }),
  definePaperProblem({
    year: 1985,
    number: 8,
    title: 'Sugar phosphates in glycolysis',
    topic: 'equilibrium',
    intro:
      'Part of glycolysis, the breakdown of sugars without oxygen, is a pair of equilibria: glucose-1-phosphate $\\rightleftharpoons$ glucose-6-phosphate, with constant $K_1$, and glucose-6-phosphate $\\rightleftharpoons$ fructose-6-phosphate, with constant $K_2$.',
    tasks: [
      {
        id: 'icho-1985-8-2',
        task: '8.2',
        title: 'Fructose-6-phosphate at equilibrium',
        difficulty: 2,
        data: {
          n: { label: 'n(Glc-6-P) at first', value: 1, unit: 'mmol', sig: 1 },
          K1: { label: 'K₁', value: 19, unit: '1', sig: 2 },
          K2: { label: 'K₂', value: 0.5, unit: '1', sig: 2 },
        },
        text: 'At the beginning the reaction mixture contained {n} of glucose-6-phosphate only. The equilibrium constants are $K_1 = {K1}$ and $K_2 = {K2}$, and the volume is constant. Calculate the amount of fructose-6-phosphate in the mixture at equilibrium.',
        reference: [
          { id: 'KK', label: 'K₁K₂', op: 'mul', inputs: ['g.K1', 'g.K2'] },
          { id: 's', label: '1 + K₁ + K₁K₂', op: 'sum', inputs: ['#1', 'g.K1', 'n.KK'], coefs: [1, 1, 1] },
          { id: 'y', label: 'n(Glc-1-P)', op: 'div', inputs: ['g.n', 'n.s'] },
          { id: 'x', label: 'n(Fru-6-P)', op: 'mul', inputs: ['n.y', 'n.KK'] },
        ],
        answer: { node: 'x', label: 'n(Fru-6-P)', unit: 'mmol' },
        explanation:
          'For each mole of glucose-1-phosphate there are $K_1 = 19$ moles of glucose-6-phosphate and $K_1K_2 = 9.5$ moles of fructose-6-phosphate, a total of 29.5. The other two amounts are $0.034\\,\\mathrm{mmol}$ of glucose-1-phosphate and $0.644\\,\\mathrm{mmol}$ of glucose-6-phosphate.',
        reviewed: false,
        official: { value: 0.322 },
      },
    ],
  }),
];

export default papers;
