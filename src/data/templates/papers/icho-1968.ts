import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 1st IChO, Prague 1968: the calculation tasks of the theoretical paper, adapted from Volume 1 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1968,
    number: 1,
    title: 'Hydrogen and chlorine in light',
    topic: 'stoich',
    intro: 'A mixture of hydrogen and chlorine kept in a closed flask at a constant temperature was irradiated by scattered light.',
    tasks: [
      {
        id: 'icho-1968-1-1',
        task: '1.1',
        title: 'Chlorine in the starting mixture',
        difficulty: 1,
        data: {
          dec: { label: 'decrease in Cl₂', value: 20, unit: '%', sig: 2 },
          Cl: { label: 'φ(Cl₂)', value: 60, unit: '%', sig: 2 },
          H: { label: 'φ(H₂)', value: 10, unit: '%', sig: 2 },
          HCl: { label: 'φ(HCl)', value: 30, unit: '%', sig: 2 },
        },
        text: 'After a certain time the chlorine content had decreased by {dec} compared with that of the starting mixture. The resulting mixture contained {Cl} of chlorine, {H} of hydrogen and {HCl} of hydrogen chloride by volume. Calculate the percentage by volume of chlorine in the initial mixture.',
        reference: [{ id: 'x', label: 'φ₀(Cl₂)', op: 'sum', inputs: ['g.Cl', 'g.HCl'], coefs: [1, 0.5] }],
        answer: { node: 'x', label: 'φ₀(Cl₂)', unit: '%' },
        misconceptions: [
          {
            reference: [{ id: 'x', op: 'add', inputs: ['g.Cl', 'g.HCl'] }],
            answer: 'x',
            message: 'One molecule of chlorine gives two of hydrogen chloride, so only half as much chlorine has reacted.',
          },
        ],
        explanation:
          '$\\ce{H2 + Cl2 -> 2HCl}$ leaves the total volume unchanged. The hydrogen chloride came from half its own volume of chlorine, so add that half to the chlorine that is left.',
        reviewed: false,
        official: { value: 75 },
      },
    ],
  }),
  definePaperProblem({
    year: 1968,
    number: 3,
    title: 'Burning blast furnace gas',
    topic: 'stoich',
    intro: 'The gas escaping from a blast furnace is burned in air. The gas and the air are measured at the same temperature and pressure.',
    tasks: [
      {
        id: 'icho-1968-3-1',
        task: '3.1',
        title: 'Air for complete combustion',
        difficulty: 2,
        data: {
          V: { label: 'V(gas)', value: 200, unit: 'm3', sig: 3 },
          CO: { label: 'φ(CO)', value: 28, unit: '%', sig: 3 },
          H2: { label: 'φ(H₂)', value: 3, unit: '%', sig: 2 },
          CH4: { label: 'φ(CH₄)', value: 0.6, unit: '%', sig: 1 },
          C2H4: { label: 'φ(C₂H₄)', value: 0.2, unit: '%', sig: 1 },
          O2: { label: 'φ(O₂ in air)', value: 20, unit: '%', sig: 2 },
        },
        text: 'The gas contains {CO} of $\\ce{CO}$, {H2} of $\\ce{H2}$, {CH4} of $\\ce{CH4}$ and {C2H4} of $\\ce{C2H4}$ by volume. The rest is $\\ce{CO2}$ and $\\ce{N2}$. Calculate the theoretical volume of air needed for the complete combustion of {V} of this gas. Air contains about {O2} of oxygen by volume.',
        reference: [
          { id: 'f', label: 'O₂ per volume of gas', op: 'sum', inputs: ['g.CO', 'g.H2', 'g.CH4', 'g.C2H4'], coefs: [0.5, 0.5, 2, 3] },
          { id: 'VO', label: 'V(O₂)', op: 'mul', inputs: ['n.f', 'g.V'] },
          { id: 'Va', label: 'V(air)', op: 'div', inputs: ['n.VO', 'g.O2'] },
        ],
        answer: { node: 'Va', label: 'V(air)', unit: 'm3' },
        explanation:
          'Each volume of $\\ce{CO}$ or $\\ce{H2}$ needs half a volume of oxygen, $\\ce{CH4}$ needs two and $\\ce{C2H4}$ needs three. That is 17.3 volumes of oxygen for 100 volumes of gas. Dividing by the fraction of oxygen in air gives the volume of air.',
        reviewed: false,
        official: { value: 173 },
      },
      {
        id: 'icho-1968-3-2',
        task: '3.2',
        title: 'Nitrogen in the combustion products',
        difficulty: 3,
        data: {
          CO2: { label: 'φ(CO₂)', value: 12, unit: '%', sig: 3 },
          CO: { label: 'φ(CO)', value: 28, unit: '%', sig: 3 },
          H2: { label: 'φ(H₂)', value: 3, unit: '%', sig: 2 },
          CH4: { label: 'φ(CH₄)', value: 0.6, unit: '%', sig: 1 },
          C2H4: { label: 'φ(C₂H₄)', value: 0.2, unit: '%', sig: 1 },
          N2: { label: 'φ(N₂)', value: 56.2, unit: '%', sig: 3 },
          O2: { label: 'φ(O₂ in air)', value: 20, unit: '%', sig: 2 },
          ex: { label: 'excess air', value: 20, unit: '%', sig: 2 },
        },
        text: 'The gas contains {CO2} of $\\ce{CO2}$, {CO} of $\\ce{CO}$, {H2} of $\\ce{H2}$, {CH4} of $\\ce{CH4}$, {C2H4} of $\\ce{C2H4}$ and {N2} of $\\ce{N2}$ by volume. It is burned completely in a {ex} excess of air. Air contains {O2} of oxygen by volume, and the rest is nitrogen. Calculate the percentage by volume of nitrogen in the combustion products, with the water as vapour.',
        reference: [
          {
            id: 'f',
            label: 'O₂ needed per volume of gas',
            op: 'sum',
            inputs: ['g.CO', 'g.H2', 'g.CH4', 'g.C2H4'],
            coefs: [0.5, 0.5, 2, 3],
          },
          { id: 'k', label: '1 + excess', op: 'add', inputs: ['#1', 'g.ex'] },
          { id: 's', label: 'O₂ supplied', op: 'mul', inputs: ['n.f', 'n.k'] },
          { id: 'air', label: 'air supplied', op: 'div', inputs: ['n.s', 'g.O2'] },
          { id: 'n', label: 'N₂ in the products', op: 'sum', inputs: ['g.N2', 'n.air', 'n.s'], coefs: [1, 1, -1] },
          { id: 'b', label: 'CO₂ + H₂O', op: 'sum', inputs: ['g.CO2', 'g.CO', 'g.H2', 'g.CH4', 'g.C2H4'], coefs: [1, 1, 1, 3, 4] },
          { id: 't', label: 'all products', op: 'sum', inputs: ['n.n', 'n.b', 'n.s', 'n.f'], coefs: [1, 1, 1, -1] },
          { id: 'x', label: 'φ(N₂) in the products', op: 'div', inputs: ['n.n', 'n.t'] },
        ],
        answer: { node: 'x', label: 'φ(N₂)', unit: '%' },
        tolerance: 0.004,
        misconceptions: [
          {
            reference: [
              { id: 'f', op: 'sum', inputs: ['g.CO', 'g.H2', 'g.CH4', 'g.C2H4'], coefs: [0.5, 0.5, 2, 3] },
              { id: 'air', op: 'div', inputs: ['n.f', 'g.O2'] },
              { id: 'n', op: 'sum', inputs: ['g.N2', 'n.air', 'n.f'], coefs: [1, 1, -1] },
              { id: 'b', op: 'sum', inputs: ['g.CO2', 'g.CO', 'g.H2', 'g.CH4', 'g.C2H4'], coefs: [1, 1, 1, 3, 4] },
              { id: 't', op: 'add', inputs: ['n.n', 'n.b'] },
              { id: 'x', op: 'div', inputs: ['n.n', 'n.t'] },
            ],
            answer: 'x',
            message: 'The gas is burned in 20% more air than it needs. The extra air brings more nitrogen, and leaves oxygen over.',
          },
        ],
        explanation:
          'Take 100 volumes of gas. They need 17.3 volumes of oxygen and get 20.76, which come with 83.04 volumes of nitrogen. The products are 41.00 volumes of $\\ce{CO2}$, 4.60 of $\\ce{H2O}$, 139.24 of $\\ce{N2}$ and 3.46 of oxygen left over, 188.30 in all. That is 2.44% $\\ce{H2O}$ and 1.84% $\\ce{O2}$ as well.',
        reviewed: false,
        official: { value: 73.95 },
      },
    ],
  }),
  definePaperProblem({
    year: 1968,
    number: 4,
    title: 'An organic acid',
    topic: 'stoich',
    intro: 'A common organic acid, which has one acidic proton in each molecule, is titrated with sodium hydroxide solution.',
    tasks: [
      {
        id: 'icho-1968-4-1',
        task: '4.1',
        title: 'Molar mass by titration',
        difficulty: 1,
        data: {
          V: { label: 'V(NaOH)', value: 31.7, unit: 'cm3', sig: 3 },
          c: { label: 'c(NaOH)', value: 0.1, unit: 'mol/dm3', sig: 1 },
          m: { label: 'm(acid)', value: 0.19, unit: 'g', sig: 2 },
        },
        text: 'Neutralising {m} of the acid takes {V} of {c} $\\ce{NaOH}$. Calculate the molar mass of the acid from the titration.',
        reference: [
          { id: 'n', label: 'n(NaOH) = n(acid)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
          { id: 'M', label: 'M(acid)', formula: 'moles-mass', solveFor: 'M', inputs: { m: 'g.m', n: 'n.n' } },
        ],
        answer: { node: 'M', label: 'M(acid)', unit: 'g/mol' },
        explanation:
          'The acid is monoprotic, so its amount equals that of $\\ce{NaOH}$. The molar mass is about $60\\,\\mathrm{g\\,mol^{-1}}$, which fits ethanoic (acetic) acid, $\\ce{CH3COOH}$. Its vapour is thirty times as dense as hydrogen, which gives the same molar mass.',
        reviewed: false,
        official: { value: 60 },
      },
    ],
  }),
];

export default papers;
