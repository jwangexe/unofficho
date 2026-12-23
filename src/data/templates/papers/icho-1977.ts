import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 9th IChO, Bratislava 1977: calculation tasks of the theoretical paper, adapted from Volume 1 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1977,
    number: 2,
    title: 'Permanganate and hydrogen peroxide',
    topic: 'stoich',
    intro:
      'In acidic solution, permanganate ions react with hydrogen peroxide to give a manganese(II) salt and oxygen. The atoms can be balanced in several ways, but only one equation also balances the electrons: $\\ce{MnO4-}$ gains five and $\\ce{H2O2}$ loses two.',
    tasks: [
      {
        id: 'icho-1977-2-3',
        task: '2.3',
        title: 'Potassium permanganate needed',
        difficulty: 2,
        data: {
          V: { label: 'V(O₂)', value: 112, unit: 'cm3', sig: 3 },
          Vm: { label: 'molar gas volume', value: 22.4, unit: 'dm3 per mol', sig: 3 },
        },
        masses: { M: 'KMnO4' },
        text: 'What mass of potassium permanganate is needed to release {V} of oxygen, at standard temperature and pressure, from an excess of hydrogen peroxide in acidic solution? The molar gas volume is {Vm}.',
        reference: [
          { id: 'nO', label: 'n(O₂)', op: 'div', inputs: ['g.V', 'g.Vm'] },
          { id: 'nK', label: 'n(KMnO₄)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nO', a: '#5', b: '#2' } },
          { id: 'm', label: 'm(KMnO₄)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nK', M: 'g.M' } },
        ],
        answer: { node: 'm', label: 'm(KMnO₄)', unit: 'g' },
        explanation:
          'The equation is $\\ce{2MnO4- + 5H2O2 + 6H+ -> 2Mn^2+ + 5O2 + 8H2O}$, so 0.0050 mol of $\\ce{O2}$ needs 0.0020 mol of $\\ce{KMnO4}$.',
        reviewed: false,
        official: { value: 0.316 },
      },
    ],
  }),
  definePaperProblem({
    year: 1977,
    number: 6,
    title: 'Determining amino acids',
    topic: 'stoich',
    intro:
      "Amino acids can be determined by Van Slyke's method, from the volume of nitrogen released with nitrous acid: $\\ce{CH3CH(NH2)COOH + HNO2 -> CH3CH(OH)COOH + N2 + H2O}$. In another method, the amino acid reacts with a standard solution of perchloric acid: $\\ce{CH3CH(NH2)COOH + HClO4 -> CH3CH(NH3+)COOH + ClO4-}$. The excess of perchloric acid is then titrated with sodium acetate in a non-aqueous solution.",
    tasks: [
      {
        id: 'icho-1977-6-1',
        task: '6.1',
        title: "Nitrogen in Van Slyke's method",
        difficulty: 2,
        data: {
          V1: { label: 'V(HClO₄)', value: 50, unit: 'cm3', sig: 3 },
          c1: { label: 'c(HClO₄)', value: 0.1, unit: 'mol/dm3', sig: 3 },
          V2: { label: 'V(CH₃COONa)', value: 16, unit: 'cm3', sig: 3 },
          c2: { label: 'c(CH₃COONa)', value: 0.15, unit: 'mol/dm3', sig: 3 },
          p: { label: 'p', value: 102658, unit: 'Pa', sig: 6 },
          T: { label: 'T', value: 20, unit: 'degC', sig: 2 },
        },
        text: "To a sample of glycine in glacial acetic acid, {V1} of {c1} perchloric acid was added. The excess of perchloric acid needed {V2} of {c2} sodium acetate. What volume of nitrogen, at a pressure of {p} and a temperature of {T}, would be released if the same mass of glycine were analysed by Van Slyke's method?",
        reference: [
          { id: 'n1', label: 'n(HClO₄) added', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c1', V: 'g.V1' } },
          { id: 'n2', label: 'n(HClO₄) in excess', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c2', V: 'g.V2' } },
          { id: 'n', label: 'n(glycine) = n(N₂)', op: 'sub', inputs: ['n.n1', 'n.n2'] },
          { id: 'V', label: 'V(N₂)', formula: 'ideal-gas', solveFor: 'V', inputs: { n: 'n.n', T: 'g.T', p: 'g.p' } },
        ],
        answer: { node: 'V', label: 'V(N₂)', unit: 'cm3' },
        explanation:
          'The glycine used $0.00500 - 0.00240 = 0.00260\\,\\mathrm{mol}$ of perchloric acid, so it gives 0.00260 mol of $\\ce{N2}$, and $V = \\frac{nRT}{p}$ is about $62\\,\\mathrm{cm^3}$. The printed solution gives ten times this, because it goes on with 0.0260 mol by mistake.',
        reviewed: false,
        official: {
          value: 617,
          within: 0.95,
          note: 'The printed solution finds 0.00260 mol, then puts 0.0260 mol into the gas law, so its volume is ten times too big.',
        },
      },
    ],
  }),
  definePaperProblem({
    year: 1977,
    number: 7,
    title: 'Electricity from photosynthesis',
    topic: 'electro',
    intro:
      'Photosynthesis can be summarised by the overall equation $\\ce{6CO2(g) + 6H2O(l) -> C6H12O6(s) + 6O2(g)}$. Imagine electrodes that allow oxygen to be reduced to water and glucose to be oxidised to carbon dioxide in a galvanic cell: the reverse of the photosynthetic reaction.',
    tasks: [
      {
        id: 'icho-1977-7-1',
        task: '7.1',
        title: 'Electromotive force of the cell',
        difficulty: 2,
        data: {
          dH: { label: 'ΔH', value: 2816, unit: 'kJ/mol', sig: 4 },
          dS: { label: 'ΔS', value: -182, unit: 'J/(K mol)', sig: 3 },
          T: { label: 'T', value: 25, unit: 'degC', sig: 2 },
        },
        text: 'At {T}, photosynthesis has $\\Delta H = {dH}$ and $\\Delta S = {dS}$, per mole of glucose formed. What will be the electromotive force of the cell?',
        reference: [
          { id: 'dG', label: 'ΔG(photosynthesis)', formula: 'gibbs', solveFor: 'dG', inputs: { dH: 'g.dH', T: 'g.T', dS: 'g.dS' } },
          { id: 'dGc', label: 'ΔG(cell)', op: 'scale', inputs: ['n.dG'], coef: -1 },
          { id: 'E', label: 'E', formula: 'gibbs-emf', solveFor: 'E0', inputs: { dG0: 'n.dGc', n: '#24' } },
        ],
        answer: { node: 'E', label: 'E', unit: 'V' },
        misconceptions: [
          {
            reference: [
              { id: 'dG', formula: 'gibbs', solveFor: 'dG', inputs: { dH: 'g.dH', T: 'g.T', dS: 'g.dS' } },
              { id: 'dGc', op: 'scale', inputs: ['n.dG'], coef: -1 },
              { id: 'E', formula: 'gibbs-emf', solveFor: 'E0', inputs: { dG0: 'n.dGc', n: '#4' } },
            ],
            answer: 'E',
            message: 'Each $\\ce{O2}$ takes four electrons, but there are six $\\ce{O2}$ for each glucose.',
          },
        ],
        explanation:
          'For photosynthesis $\\Delta G = \\Delta H - T\\Delta S = 2870\\,\\mathrm{kJ\\,mol^{-1}}$, so for the cell $\\Delta G = -2870\\,\\mathrm{kJ\\,mol^{-1}}$. Six $\\ce{O2}$ take 24 electrons, and $E = -\\frac{\\Delta G}{24F}$.',
        reviewed: false,
        official: { value: 1.24 },
      },
      {
        id: 'icho-1977-7-2',
        task: '7.2',
        title: 'Photons for each glucose',
        topic: 'other',
        difficulty: 2,
        data: {
          dG: { label: 'ΔG', value: 2870, unit: 'kJ/mol', sig: 3 },
          lambda: { label: 'λ', value: 500, unit: 'nm', sig: 3 },
        },
        text: 'For photosynthesis, $\\Delta G = {dG}$ per mole of glucose formed. If absorbed light is the only source of this energy, how many moles of photons with a wavelength of {lambda} take part for each mole of glucose?',
        reference: [
          { id: 'Em', label: 'energy per mole of photons', formula: 'photon-molar', solveFor: 'Em', inputs: { lambda: 'g.lambda' } },
          { id: 'x', label: 'photons per glucose', op: 'div', inputs: ['g.dG', 'n.Em'] },
        ],
        answer: { node: 'x', label: 'photons per glucose', unit: '1' },
        explanation: 'A mole of photons carries $\\frac{N_\\mathrm{A}hc}{\\lambda}$. Divide $\\Delta G$ by this energy to get about 12.',
        reviewed: false,
        official: { value: 11.99 },
      },
      {
        id: 'icho-1977-7-3',
        task: '7.3',
        title: 'Power of a swimming pool',
        difficulty: 1,
        data: {
          a: { label: 'side of the pool', value: 10, unit: 'm', sig: 2 },
          j: { label: 'current per area', value: 1, unit: 'mA/cm2', sig: 1 },
          E: { label: 'E', value: 1.24, unit: 'V', sig: 3 },
        },
        text: 'A square swimming pool with a side of {a} contains green algae capable of the photosynthetic reaction. Under average illumination, a current of {j} can be expected at a voltage of {E}. What would be the electric power of the pool?',
        reference: [
          { id: 'A', label: 'area', op: 'pow', inputs: ['g.a'], exponent: 2 },
          { id: 'I', label: 'I', op: 'mul', inputs: ['g.j', 'n.A'] },
          { id: 'P', label: 'P', op: 'mul', inputs: ['n.I', 'g.E'] },
        ],
        answer: { node: 'P', label: 'P', unit: 'W' },
        explanation:
          'The area is $100\\,\\mathrm{m^2}$ and $1\\,\\mathrm{mA\\,cm^{-2}}$ is $10\\,\\mathrm{A\\,m^{-2}}$, so the current is 1000 A. The power is $P = EI$, about 1.24 kW.',
        reviewed: false,
        official: { value: 1240 },
      },
    ],
  }),
  definePaperProblem({
    year: 1977,
    number: 8,
    title: 'Haemoglobin and carbon monoxide',
    topic: 'kinetics',
    intro:
      'Carbon monoxide is toxic because it binds to haemoglobin (Hb) about 200 times more strongly than oxygen does, so the haemoglobin can no longer carry oxygen. In the lungs, oxygen dissolves in the blood and forms oxyhaemoglobin: $\\ce{Hb + O2 -> HbO2}$. The reaction is first order in each reactant.',
    tasks: [
      {
        id: 'icho-1977-8-1',
        task: '8.1',
        title: 'Rate of oxyhaemoglobin formation',
        difficulty: 1,
        data: {
          O: { label: '[O₂]', value: 1.6e-6, unit: 'mol/dm3', sig: 2 },
          Hb: { label: '[Hb]', value: 8e-6, unit: 'mol/dm3', sig: 1 },
          k: { label: 'k', value: 2.1e6, unit: 'dm3/(mol s)', sig: 2 },
        },
        text: 'Breathing keeps the concentration of oxygen in the blood at {O}. The concentration of haemoglobin in the blood of the lung capillaries is also constant, at {Hb}. Calculate the rate of oxyhaemoglobin formation if the rate constant is $k = {k}$ at $37\\,^\\circ\\mathrm{C}$, normal body temperature.',
        reference: [
          { id: 'kHb', label: 'k[Hb]', op: 'mul', inputs: ['g.k', 'g.Hb'] },
          { id: 'v', label: 'v', op: 'mul', inputs: ['n.kHb', 'g.O'] },
        ],
        answer: { node: 'v', label: 'v', unit: 'mol/(dm3 s)' },
        explanation: 'The rate equation is $v = k[\\ce{Hb}][\\ce{O2}]$.',
        reviewed: false,
        official: { value: 2.688e-5 },
      },
      {
        id: 'icho-1977-8-2',
        task: '8.2',
        title: 'Oxygen needed after poisoning',
        difficulty: 1,
        data: {
          v: { label: 'v', value: 1.1e-4, unit: 'mol/(dm3 s)', sig: 2 },
          Hb: { label: '[Hb]', value: 8e-6, unit: 'mol/dm3', sig: 1 },
          k: { label: 'k', value: 2.1e6, unit: 'dm3/(mol s)', sig: 2 },
        },
        text: 'In carbon monoxide poisoning, the rate of oxyhaemoglobin formation may have to be raised to {v}. Calculate the concentration of oxygen this needs. The concentration of haemoglobin stays at {Hb} and $k = {k}$.',
        reference: [
          { id: 'kHb', label: 'k[Hb]', op: 'mul', inputs: ['g.k', 'g.Hb'] },
          { id: 'O', label: '[O₂]', op: 'div', inputs: ['g.v', 'n.kHb'] },
        ],
        answer: { node: 'O', label: '[O₂]', unit: 'mol/dm3' },
        explanation:
          'Rearrange the rate equation: $[\\ce{O2}] = \\frac{v}{k[\\ce{Hb}]}$. This is about four times the normal concentration, so the patient breathes air enriched with oxygen.',
        reviewed: false,
        official: { value: 6.5e-6 },
      },
    ],
  }),
];

export default papers;
