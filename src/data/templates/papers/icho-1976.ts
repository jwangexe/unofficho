import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 8th IChO, Halle 1976: calculation tasks of the theoretical paper, adapted from Volume 1 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1976,
    number: 2,
    title: 'Identifying a hydrated salt',
    topic: 'stoich',
    intro:
      'A crystalline hydrate has the formula $\\mathrm{M}_x\\mathrm{A}_y \\cdot z\\,\\ce{H2O}$, where M is a metal. Thionyl chloride reacts with the water in it: $\\ce{SOCl2 + H2O -> SO2 + 2HCl}$. The $\\ce{SO2}$ is passed into barium chloride solution containing hydrochloric acid and hydrogen peroxide, which turns it into a precipitate of $\\ce{BaSO4}$.',
    tasks: [
      {
        id: 'icho-1976-2-1a',
        task: '2.1a',
        title: 'Water in the sample',
        difficulty: 1,
        data: { m: { label: 'm(BaSO₄)', value: 14.004, unit: 'g', sig: 5 } },
        masses: { M: 'BaSO4' },
        text: 'A sample of the hydrate reacted with an excess of $\\ce{SOCl2}$. Any $\\ce{SOCl2}$ carried over by the gases was removed by freezing. The gases gave {m} of $\\ce{BaSO4}$. Calculate the amount of water in the sample.',
        reference: [{ id: 'n', label: 'n(H₂O)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } }],
        answer: { node: 'n', label: 'n(H₂O)', unit: 'mol' },
        explanation:
          'Each molecule of water gives one $\\ce{SO2}$, and each $\\ce{SO2}$ gives one $\\ce{BaSO4}$, so $n(\\ce{H2O}) = n(\\ce{BaSO4})$.',
        reviewed: false,
        official: { value: 0.06 },
      },
      {
        id: 'icho-1976-2-1b',
        task: '2.1b',
        title: 'Molar mass of the metal',
        difficulty: 2,
        data: {
          m: { label: 'm(hydrate)', value: 1.1896, unit: 'g', sig: 5 },
          V: { label: 'V(AgNO₃)', value: 10, unit: 'cm3', sig: 2 },
          c: { label: 'c(AgNO₃)', value: 0.2, unit: 'mol/dm3', sig: 1 },
        },
        masses: { MCl: 'Cl', MW: 'H2O' },
        text: 'In another experiment, {m} of the hydrate was dissolved in water. One fifth of this solution needed {V} of {c} $\\ce{AgNO3}$ solution, and the precipitate was $\\ce{AgCl}$. The results show that the hydrate has three molecules of water for each chloride ion, and the formula $\\ce{MCl2.6H2O}$ fits. Calculate the molar mass of the metal M.',
        reference: [
          { id: 'n', label: 'n(Ag⁺) = n(Cl⁻) in one fifth', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
          { id: 'nt', label: 'n(Cl⁻) in the sample', op: 'scale', inputs: ['n.n'], coef: 5 },
          { id: 'nh', label: 'n(hydrate)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nt', a: '#2', b: '#1' } },
          { id: 'Mh', label: 'M(hydrate)', formula: 'moles-mass', solveFor: 'M', inputs: { m: 'g.m', n: 'n.nh' } },
          { id: 'M', label: 'M(metal)', op: 'sum', inputs: ['n.Mh', 'g.MCl', 'g.MW'], coefs: [1, -2, -6] },
        ],
        answer: { node: 'M', label: 'M(metal)', unit: 'g/mol' },
        misconceptions: [
          {
            reference: [
              { id: 'n', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
              { id: 'nt', op: 'scale', inputs: ['n.n'], coef: 5 },
              { id: 'nh', op: 'scale', inputs: ['n.nt'], coef: 0.5 },
              { id: 'Mh', formula: 'moles-mass', solveFor: 'M', inputs: { m: 'g.m', n: 'n.nh' } },
            ],
            answer: 'Mh',
            message: 'That is the molar mass of the whole hydrate. Take away two chlorines and six waters.',
          },
        ],
        explanation:
          'The sample holds 0.010 mol of $\\ce{Cl-}$, so 0.005 mol of $\\ce{MCl2.6H2O}$. Its molar mass is about $238\\,\\mathrm{g\\,mol^{-1}}$, and taking away $\\ce{2Cl}$ and $\\ce{6H2O}$ leaves about $59\\,\\mathrm{g\\,mol^{-1}}$: M is cobalt.',
        reviewed: false,
        official: { value: 58.932 },
      },
    ],
  }),
  definePaperProblem({
    year: 1976,
    number: 3,
    title: 'Impure iron(II) sulfide',
    topic: 'stoich',
    intro:
      'Technical iron(II) sulfide, $\\ce{FeS}$, contains some metallic iron. Both react with hydrochloric acid, giving $\\ce{H2S}$ and $\\ce{H2}$.',
    tasks: [
      {
        id: 'icho-1976-3-1',
        task: '3.1',
        title: 'Volume of gas',
        difficulty: 2,
        data: {
          m: { label: 'm(sample)', value: 5, unit: 'g', sig: 1 },
          w: { label: 'w(Fe)', value: 5, unit: '%', sig: 1 },
          Vm: { label: 'molar gas volume', value: 22.4, unit: 'dm3 per mol', sig: 3 },
        },
        masses: { MFe: 'Fe', MS: 'FeS' },
        text: 'A sample of {m} of technical iron(II) sulfide, which contains {w} of metallic iron by mass, reacted with hydrochloric acid. Calculate the total volume of the gases formed at standard temperature and pressure, where the molar gas volume is {Vm}.',
        reference: [
          { id: 'mFe', label: 'm(Fe)', op: 'mul', inputs: ['g.m', 'g.w'] },
          { id: 'mS', label: 'm(FeS)', op: 'sub', inputs: ['g.m', 'n.mFe'] },
          { id: 'n1', label: 'n(H₂) = n(Fe)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mFe', M: 'g.MFe' } },
          { id: 'n2', label: 'n(H₂S) = n(FeS)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mS', M: 'g.MS' } },
          { id: 'n', label: 'n(gas)', op: 'add', inputs: ['n.n1', 'n.n2'] },
          { id: 'V', label: 'V(gas)', op: 'mul', inputs: ['n.n', 'g.Vm'] },
        ],
        answer: { node: 'V', label: 'V(gas)', unit: 'dm3' },
        explanation:
          'Each mole of iron gives one mole of $\\ce{H2}$, and each mole of $\\ce{FeS}$ gives one mole of $\\ce{H2S}$. Add the two amounts and multiply by the molar gas volume.',
        reviewed: false,
        official: { value: 1.31 },
      },
      {
        id: 'icho-1976-3-2',
        task: '3.2',
        title: 'Hydrogen in the gas',
        difficulty: 2,
        data: {
          m: { label: 'm(sample)', value: 5, unit: 'g', sig: 1 },
          w: { label: 'w(Fe)', value: 5, unit: '%', sig: 1 },
        },
        masses: { MFe: 'Fe', MS: 'FeS' },
        text: 'A sample of {m} of technical iron(II) sulfide, which contains {w} of metallic iron by mass, reacted with hydrochloric acid. What percentage of the gas formed is hydrogen, by volume?',
        reference: [
          { id: 'mFe', label: 'm(Fe)', op: 'mul', inputs: ['g.m', 'g.w'] },
          { id: 'mS', label: 'm(FeS)', op: 'sub', inputs: ['g.m', 'n.mFe'] },
          { id: 'n1', label: 'n(H₂) = n(Fe)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mFe', M: 'g.MFe' } },
          { id: 'n2', label: 'n(H₂S) = n(FeS)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mS', M: 'g.MS' } },
          { id: 'n', label: 'n(gas)', op: 'add', inputs: ['n.n1', 'n.n2'] },
          { id: 'f', label: 'φ(H₂)', op: 'div', inputs: ['n.n1', 'n.n'] },
        ],
        answer: { node: 'f', label: 'φ(H₂)', unit: '%' },
        explanation:
          'At the same temperature and pressure, the fraction by volume equals the fraction by amount: $\\frac{n(\\ce{H2})}{n(\\ce{H2}) + n(\\ce{H2S})}$.',
        reviewed: false,
        official: { value: 7.63 },
      },
    ],
  }),
  definePaperProblem({
    year: 1976,
    number: 6,
    title: 'A gas thermometer',
    topic: 'stoich',
    intro:
      'The temperature in a large room is measured with a gas thermometer. A glass tube is filled with nitrogen and moved slowly and steadily through the room. Gas that expands out of the tube is collected over a liquid with negligible vapour pressure. The thermal expansion of the glass is negligible.',
    tasks: [
      {
        id: 'icho-1976-6-1',
        task: '6.1',
        title: 'Nitrogen in the tube',
        difficulty: 1,
        data: {
          V: { label: 'V(tube)', value: 80, unit: 'cm3', sig: 2 },
          T: { label: 'T', value: 20, unit: 'degC', sig: 2 },
          p: { label: 'p', value: 101.325, unit: 'kPa', sig: 6 },
        },
        text: 'The glass tube has an internal volume of {V}. It is filled with nitrogen at a temperature of {T} and a pressure of {p}. How many moles of nitrogen were used to fill the tube?',
        reference: [{ id: 'n', label: 'n(N₂)', formula: 'ideal-gas', solveFor: 'n', inputs: { p: 'g.p', V: 'g.V', T: 'g.T' } }],
        answer: { node: 'n', label: 'n(N₂)', unit: 'mol' },
        explanation: 'Use $n = \\frac{pV}{RT}$ with the temperature in kelvin.',
        reviewed: false,
        official: { value: 3.33e-3 },
      },
      {
        id: 'icho-1976-6-3',
        task: '6.3',
        title: 'Average temperature of the room',
        difficulty: 2,
        data: {
          V1: { label: 'V(tube)', value: 80, unit: 'cm3', sig: 2 },
          V2: { label: 'V(escaped gas)', value: 35, unit: 'cm3', sig: 2 },
          T: { label: 'T₁', value: 20, unit: 'degC', sig: 2 },
          p: { label: 'p', value: 101.325, unit: 'kPa', sig: 6 },
        },
        text: 'The tube has an internal volume of {V1} and was filled at {T} and {p}. The gas that escaped from it in the room has a volume of {V2}, measured at the same temperature and pressure. Calculate the average temperature in the room.',
        reference: [
          { id: 'n1', label: 'n(N₂) at the start', formula: 'ideal-gas', solveFor: 'n', inputs: { p: 'g.p', V: 'g.V1', T: 'g.T' } },
          { id: 'n2', label: 'n(N₂) escaped', formula: 'ideal-gas', solveFor: 'n', inputs: { p: 'g.p', V: 'g.V2', T: 'g.T' } },
          { id: 'n3', label: 'n(N₂) left in the tube', op: 'sub', inputs: ['n.n1', 'n.n2'] },
          { id: 'T2', label: 'T₂', formula: 'ideal-gas', solveFor: 'T', inputs: { p: 'g.p', V: 'g.V1', n: 'n.n3' } },
        ],
        answer: { node: 'T2', label: 'T₂', unit: 'K' },
        misconceptions: [
          {
            reference: [
              { id: 'n2', formula: 'ideal-gas', solveFor: 'n', inputs: { p: 'g.p', V: 'g.V2', T: 'g.T' } },
              { id: 'T2', formula: 'ideal-gas', solveFor: 'T', inputs: { p: 'g.p', V: 'g.V1', n: 'n.n2' } },
            ],
            answer: 'T2',
            message: 'That uses the gas that escaped. The gas left in the tube is what fills it at the higher temperature.',
          },
        ],
        explanation:
          'The nitrogen left in the tube, $n_1 - n_2$, fills the same volume at the same pressure, so $T = \\frac{pV_1}{(n_1 - n_2)R}$, about 521 K or $248\\,^\\circ\\mathrm{C}$.',
        reviewed: false,
        official: { value: 521 },
      },
    ],
  }),
  definePaperProblem({
    year: 1976,
    number: 7,
    title: 'The lead accumulator',
    topic: 'electro',
    intro:
      'When a lead accumulator is discharged, the overall reaction is $\\ce{PbO2 + Pb + 2H2SO4 -> 2PbSO4 + 2H2O}$. Two moles of electrons pass for each mole of lead. Charging reverses the reaction, and the density of the acid shows how far the accumulator is charged.',
    tasks: [
      {
        id: 'icho-1976-7-3',
        task: '7.3',
        title: 'Sulfuric acid needed',
        difficulty: 2,
        data: { Q: { label: 'capacity', value: 120, unit: 'A h', sig: 3 } },
        masses: { M: 'H2SO4' },
        text: 'Calculate the mass of $\\ce{H2SO4}$ that a lead accumulator with a capacity of {Q} uses up when it is fully discharged.',
        reference: [
          { id: 'n', label: 'n(e⁻)', formula: 'faraday', solveFor: 'n', inputs: { Q: 'g.Q', z: '#1' } },
          { id: 'na', label: 'n(H₂SO₄)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.n', a: '#1', b: '#1' } },
          { id: 'm', label: 'm(H₂SO₄)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.na', M: 'g.M' } },
        ],
        answer: { node: 'm', label: 'm(H₂SO₄)', unit: 'g' },
        misconceptions: [
          {
            reference: [
              { id: 'n', formula: 'faraday', solveFor: 'n', inputs: { Q: 'g.Q', z: '#2' } },
              { id: 'm', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.M' } },
            ],
            answer: 'm',
            message: 'Two electrons go with two moles of $\\ce{H2SO4}$, so the ratio is 1 : 1.',
          },
        ],
        explanation: 'Two moles of electrons use up two moles of $\\ce{H2SO4}$, so $n(\\ce{H2SO4}) = n(\\mathrm{e^-}) = \\frac{Q}{F}$.',
        reviewed: false,
        official: { value: 438.8 },
      },
      {
        id: 'icho-1976-7-4',
        task: '7.4',
        title: 'Change in volume of the acid',
        topic: 'stoich',
        difficulty: 3,
        data: {
          mA: { label: 'm(H₂SO₄) formed', value: 438.8, unit: 'g', sig: 4 },
          mW: { label: 'm(H₂O) used', value: 80.6, unit: 'g', sig: 3 },
          r2: { label: 'ρ, charged', value: 1.28, unit: 'g/cm3', sig: 3 },
          w2: { label: 'w(H₂SO₄), charged', value: 36.87, unit: '%', sig: 4 },
          r1: { label: 'ρ, discharged', value: 1.1, unit: 'g/cm3', sig: 3 },
          w1: { label: 'w(H₂SO₄), discharged', value: 14.35, unit: '%', sig: 4 },
        },
        text: 'Charging the accumulator forms {mA} of $\\ce{H2SO4}$ and uses {mW} of water. The acid has a density of {r2} and contains {w2} of $\\ce{H2SO4}$ by mass when the accumulator is charged. When it is discharged, the density is {r1} and the acid contains {w1} of $\\ce{H2SO4}$. Calculate the difference between the volumes of the acid in the charged and the discharged accumulator.',
        reference: [
          { id: 'dm', label: 'gain in mass of the acid', op: 'sub', inputs: ['g.mA', 'g.mW'] },
          { id: 'a', label: 'w₂ × gain', op: 'mul', inputs: ['g.w2', 'n.dm'] },
          { id: 't', label: 'm(H₂SO₄) − w₂ × gain', op: 'sub', inputs: ['g.mA', 'n.a'] },
          { id: 'dw', label: 'w₂ − w₁', op: 'sub', inputs: ['g.w2', 'g.w1'] },
          { id: 'm1', label: 'm(acid), discharged', op: 'div', inputs: ['n.t', 'n.dw'] },
          { id: 'm2', label: 'm(acid), charged', op: 'add', inputs: ['n.m1', 'n.dm'] },
          { id: 'V1', label: 'V, discharged', op: 'div', inputs: ['n.m1', 'g.r1'] },
          { id: 'V2', label: 'V, charged', op: 'div', inputs: ['n.m2', 'g.r2'] },
          { id: 'dV', label: 'ΔV', op: 'sub', inputs: ['n.V2', 'n.V1'] },
        ],
        answer: { node: 'dV', label: 'ΔV', unit: 'cm3' },
        explanation:
          'Let $m$ be the mass of acid solution when discharged. Charging adds $438.8 - 80.6 = 358.2\\,\\mathrm{g}$, so $w_1 m + 438.8 = w_2(m + 358.2)$, which gives $m = 1362\\,\\mathrm{g}$. Divide each mass by its density and subtract.',
        reviewed: false,
        official: { value: 105.7 },
      },
    ],
  }),
];

export default papers;
