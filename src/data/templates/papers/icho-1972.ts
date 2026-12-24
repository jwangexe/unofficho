import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 4th IChO, Moscow 1972: the calculation tasks of the theoretical paper, adapted from Volume 1 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1972,
    number: 2,
    title: 'Iron and its oxides',
    topic: 'stoich',
    intro:
      'A mixture of metallic iron with freshly prepared iron(II) and iron(III) oxides was heated in a closed vessel in an atmosphere of hydrogen. All the oxygen in the oxides was turned into water.',
    tasks: [
      {
        id: 'icho-1972-2-1',
        task: '2.1',
        title: 'Acid to dissolve the mixture',
        difficulty: 3,
        data: {
          m0: { label: 'm(mixture)', value: 4.72, unit: 'g', sig: 3 },
          m: { label: 'm(Fe)', value: 3.92, unit: 'g', sig: 3 },
          w: { label: 'w(HCl)', value: 7.3, unit: '%', sig: 2 },
          rho: { label: 'ρ(acid)', value: 1.03, unit: 'g/cm3', sig: 3 },
        },
        masses: { MF: 'Fe', MH: 'HCl' },
        text: 'When {m0} of the mixture reacted with hydrogen it gave {m} of iron. Calculate the volume of {w} (by mass) hydrochloric acid with a density of {rho} that is needed to dissolve {m0} of the starting mixture completely. Any iron(III) formed is reduced to iron(II) by the metallic iron, which is in excess.',
        reference: [
          { id: 'n', label: 'n(Fe) in total', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.MF' } },
          { id: 'nH', label: 'n(HCl)', op: 'scale', inputs: ['n.n'], coef: 2 },
          { id: 'mH', label: 'm(HCl)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nH', M: 'g.MH' } },
          { id: 'ma', label: 'm(acid)', op: 'div', inputs: ['n.mH', 'g.w'] },
          { id: 'V', label: 'V(acid)', op: 'div', inputs: ['n.ma', 'g.rho'] },
        ],
        answer: { node: 'V', label: 'V(acid)', unit: 'cm3' },
        explanation:
          'In the end all the iron is present as $\\ce{FeCl2}$, because $\\ce{Fe + 2FeCl3 -> 3FeCl2}$. So the acid must supply two moles of chloride for each mole of iron, whatever form the iron started in.',
        reviewed: false,
        official: { value: 68 },
      },
      {
        id: 'icho-1972-2-2',
        task: '2.2',
        title: 'Hydrogen released',
        difficulty: 3,
        data: {
          m0: { label: 'm(mixture)', value: 4.72, unit: 'g', sig: 3 },
          m: { label: 'm(Fe)', value: 3.92, unit: 'g', sig: 3 },
          mw: { label: 'm(H₂O)', value: 0.9, unit: 'g', sig: 2 },
          Vm: { label: 'V_m', value: 22.4, unit: 'dm3 per mol', sig: 3 },
        },
        masses: { MF: 'Fe', MW: 'H2O' },
        text: 'When {m0} of the mixture reacted with hydrogen it gave {m} of iron and {mw} of water. Another {m0} was dissolved in hydrochloric acid, so that all the iron ended up as $\\ce{FeCl2}$. What volume of hydrogen was released, at standard temperature and pressure (molar volume {Vm})?',
        reference: [
          { id: 'n', label: 'n(Fe) in total', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.MF' } },
          { id: 'nO', label: 'n(H₂O) = n(O)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mw', M: 'g.MW' } },
          { id: 'h', label: 'n(H₂)', op: 'sub', inputs: ['n.n', 'n.nO'] },
          { id: 'V', label: 'V(H₂)', op: 'mul', inputs: ['n.h', 'g.Vm'] },
        ],
        answer: { node: 'V', label: 'V(H₂)', unit: 'dm3' },
        explanation:
          'Making $\\ce{FeCl2}$ takes two moles of $\\ce{HCl}$ for each mole of iron, which is one mole of $\\ce{H2}$ if it is all released. Every oxygen atom in the oxides takes two hydrogen atoms to form water instead, so $n(\\ce{H2}) = n(\\ce{Fe}) - n(\\ce{O})$.',
        reviewed: false,
        official: { value: 0.448 },
      },
    ],
  }),
  definePaperProblem({
    year: 1972,
    number: 3,
    title: 'Brine with copper electrodes',
    topic: 'electro',
    intro:
      'A sodium chloride solution was electrolysed with constant stirring in a cell with copper electrodes. The chlorine reacts with the copper anode to form $\\ce{CuCl2}$, which reacts with the $\\ce{NaOH}$ in the solution to give solid $\\ce{Cu(OH)2}$ and $\\ce{NaCl}$.',
    tasks: [
      {
        id: 'icho-1972-3-1',
        task: '3.1',
        title: 'Sodium chloride after electrolysis',
        difficulty: 3,
        data: {
          V: { label: 'V(solution)', value: 200, unit: 'cm3', sig: 3 },
          c: { label: 'c(NaCl)', value: 2, unit: 'mol/dm3', sig: 1 },
          rho: { label: 'ρ(solution)', value: 1.1, unit: 'g/cm3', sig: 3 },
          Vg: { label: 'V(gas)', value: 22.4, unit: 'dm3', sig: 3 },
          Vm: { label: 'V_m', value: 22.4, unit: 'dm3 per mol', sig: 3 },
        },
        masses: { MS: 'NaCl', MW: 'H2O' },
        text: '{V} of {c} sodium chloride solution (density {rho}) was electrolysed until {Vg} of gas had been liberated at the cathode, at standard temperature and pressure (molar volume {Vm}). Calculate the percentage by mass of $\\ce{NaCl}$ in the solution after electrolysis.',
        reference: [
          { id: 'n', label: 'n(NaCl)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
          { id: 'mS', label: 'm(NaCl)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.MS' } },
          { id: 'm0', label: 'm(solution) before', op: 'mul', inputs: ['g.V', 'g.rho'] },
          { id: 'h', label: 'n(H₂)', op: 'div', inputs: ['g.Vg', 'g.Vm'] },
          { id: 'nW', label: 'n(H₂O) used', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.h', a: '#1', b: '#2' } },
          { id: 'mW', label: 'm(H₂O) used', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nW', M: 'g.MW' } },
          { id: 'm1', label: 'm(solution) after', op: 'sub', inputs: ['n.m0', 'n.mW'] },
          { id: 'w', label: 'w(NaCl)', op: 'div', inputs: ['n.mS', 'n.m1'] },
        ],
        answer: { node: 'w', label: 'w(NaCl)', unit: '%' },
        misconceptions: [
          {
            reference: [
              { id: 'n', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
              { id: 'mS', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.MS' } },
              { id: 'm0', op: 'mul', inputs: ['g.V', 'g.rho'] },
              { id: 'h', op: 'div', inputs: ['g.Vg', 'g.Vm'] },
              { id: 'mW', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.h', M: 'g.MW' } },
              { id: 'm1', op: 'sub', inputs: ['n.m0', 'n.mW'] },
              { id: 'w', op: 'div', inputs: ['n.mS', 'n.m1'] },
            ],
            answer: 'w',
            message:
              'Two moles of water are used for each mole of hydrogen, because the hydroxide stays in the solid copper(II) hydroxide.',
          },
        ],
        explanation:
          'All the $\\ce{NaCl}$ is formed again, so overall $\\ce{Cu + 2H2O -> Cu(OH)2 + H2}$. The mass of $\\ce{NaCl}$ stays the same while two moles of water are lost for each mole of $\\ce{H2}$.',
        reviewed: false,
        official: { value: 12.72 },
      },
    ],
  }),
  definePaperProblem({
    year: 1972,
    number: 4,
    title: 'Mixing acids with an alkali',
    topic: 'thermo',
    intro:
      'Solutions of sodium hydroxide and hydrochloric acid, both at $20\\,{}^\\circ\\mathrm{C}$, were mixed in a heat-insulated vessel. A solution of sulfuric acid was then added.',
    tasks: [
      {
        id: 'icho-1972-4-1',
        task: '4.1',
        title: 'Overall rise in temperature',
        difficulty: 3,
        data: {
          mb: { label: 'm(NaOH solution)', value: 50, unit: 'g', sig: 2 },
          wb: { label: 'w(NaOH)', value: 4, unit: '%', sig: 1 },
          ma: { label: 'm(HCl solution)', value: 50, unit: 'g', sig: 2 },
          wa: { label: 'w(HCl)', value: 1.825, unit: '%', sig: 4 },
          T1: { label: 'T₁', value: 20, unit: 'degC', sig: 2 },
          T2: { label: 'T₂', value: 23.4, unit: 'degC', sig: 3 },
          ms: { label: 'm(H₂SO₄ solution)', value: 70, unit: 'g', sig: 2 },
          ws: { label: 'w(H₂SO₄)', value: 3.5, unit: '%', sig: 2 },
          c: { label: 'c', value: 4.19, unit: 'J/(g K)', sig: 3 },
        },
        masses: { MA: 'HCl', MB: 'NaOH' },
        text: 'Mixing {mb} of a {wb} (by mass) sodium hydroxide solution with {ma} of a {wa} solution of hydrochloric acid raised the temperature from {T1} to {T2}. Then {ms} of a {ws} solution of sulfuric acid, also at {T1}, was added, just enough to turn the remaining $\\ce{NaOH}$ into $\\ce{NaHSO4}$. The specific heat capacity of all the solutions is {c}. Take the heat of neutralisation per mole of water formed to be the same for both acids. Calculate the overall rise in temperature above {T1}.',
        reference: [
          { id: 'm1', label: 'm(first mixture)', op: 'add', inputs: ['g.mb', 'g.ma'] },
          { id: 'dT1', label: 'first ΔT', op: 'sub', inputs: ['g.T2', 'g.T1'] },
          { id: 'q1', label: 'q(HCl)', formula: 'heat-mass', solveFor: 'q', inputs: { m: 'n.m1', c: 'g.c', dT: 'n.dT1' } },
          { id: 'mA', label: 'm(HCl)', op: 'mul', inputs: ['g.ma', 'g.wa'] },
          { id: 'nA', label: 'n(HCl)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mA', M: 'g.MA' } },
          { id: 'qm', label: 'heat per mole of NaOH', op: 'div', inputs: ['n.q1', 'n.nA'] },
          { id: 'mB', label: 'm(NaOH)', op: 'mul', inputs: ['g.mb', 'g.wb'] },
          { id: 'nB', label: 'n(NaOH)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mB', M: 'g.MB' } },
          { id: 'q', label: 'total heat', op: 'mul', inputs: ['n.qm', 'n.nB'] },
          { id: 'm', label: 'm(final mixture)', op: 'add', inputs: ['n.m1', 'g.ms'] },
          { id: 'dT', label: 'overall ΔT', formula: 'heat-mass', solveFor: 'dT', inputs: { q: 'n.q', m: 'n.m', c: 'g.c' } },
        ],
        answer: { node: 'dT', label: 'ΔT', unit: 'K' },
        explanation:
          'The first mixing gives the heat of neutralisation, about $57\\,\\mathrm{kJ}$ per mole of $\\ce{NaOH}$, with $\\ce{HCl}$ limiting. In the end all the $\\ce{NaOH}$ is neutralised, half by each acid, and the heat warms $170\\,\\mathrm{g}$. The final temperature is $24\\,{}^\\circ\\mathrm{C}$.',
        reviewed: false,
        official: { value: 4, note: 'The book gives the final temperature, 24 °C.' },
      },
      {
        id: 'icho-1972-4-2',
        task: '4.2',
        title: 'Dry residue',
        topic: 'stoich',
        difficulty: 2,
        data: {
          m: { label: 'm(NaOH solution)', value: 50, unit: 'g', sig: 2 },
          w: { label: 'w(NaOH)', value: 4, unit: '%', sig: 1 },
          ma: { label: 'm(HCl solution)', value: 50, unit: 'g', sig: 2 },
          wa: { label: 'w(HCl)', value: 1.825, unit: '%', sig: 4 },
          ms: { label: 'm(H₂SO₄ solution)', value: 70, unit: 'g', sig: 2 },
          ws: { label: 'w(H₂SO₄)', value: 3.5, unit: '%', sig: 2 },
        },
        masses: { MB: 'NaOH', MS: 'Na2SO4' },
        text: 'The final mixture was made from {m} of a {w} (by mass) sodium hydroxide solution, {ma} of {wa} hydrochloric acid and {ms} of {ws} sulfuric acid. When it is evaporated, $\\ce{NaCl + NaHSO4 -> Na2SO4 + HCl}$ takes place, and the dry residue is sodium sulfate alone. Calculate the mass of the residue.',
        reference: [
          { id: 'mB', label: 'm(NaOH)', op: 'mul', inputs: ['g.m', 'g.w'] },
          { id: 'nB', label: 'n(NaOH)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mB', M: 'g.MB' } },
          { id: 'nS', label: 'n(Na₂SO₄)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nB', a: '#2', b: '#1' } },
          { id: 'mS', label: 'm(Na₂SO₄)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nS', M: 'g.MS' } },
        ],
        answer: { node: 'mS', label: 'm(residue)', unit: 'g' },
        explanation:
          'All the sodium ends up in the residue, two ions in each $\\ce{Na2SO4}$. The mixture holds 0.050 moles of sodium and 0.025 moles of sulfate, so none of either is left over.',
        reviewed: false,
        official: { value: 3.55 },
      },
    ],
  }),
  definePaperProblem({
    year: 1972,
    number: 5,
    title: 'One product with bromine',
    topic: 'stoich',
    intro: 'Only one product was obtained by the reaction of bromine with an unknown hydrocarbon. It is a monobromo derivative.',
    tasks: [
      {
        id: 'icho-1972-5-1',
        task: '5.1',
        title: 'Molar mass of the hydrocarbon',
        difficulty: 1,
        data: {
          d: { label: 'relative density', value: 5.207, unit: '1', sig: 4 },
          Ma: { label: 'M(air)', value: 29, unit: 'g/mol', sig: 2 },
        },
        masses: { MB: 'Br', MH: 'H' },
        text: 'The vapour of the product is {d} times as dense as air, whose mean molar mass is {Ma}. Calculate the molar mass of the hydrocarbon.',
        reference: [
          { id: 'P', label: 'M(product)', op: 'mul', inputs: ['g.d', 'g.Ma'] },
          { id: 'M', label: 'M(hydrocarbon)', op: 'sum', inputs: ['n.P', 'g.MB', 'g.MH'], coefs: [1, -1, 1] },
        ],
        answer: { node: 'M', label: 'M(hydrocarbon)', unit: 'g/mol' },
        tolerance: 0.005,
        misconceptions: [
          {
            reference: [
              { id: 'P', op: 'mul', inputs: ['g.d', 'g.Ma'] },
              { id: 'M', op: 'sub', inputs: ['n.P', 'g.MB'] },
            ],
            answer: 'M',
            message: 'The bromine atom replaced a hydrogen atom, so add that hydrogen back.',
          },
        ],
        explanation:
          'At the same temperature and pressure, densities are in the ratio of molar masses. Replace the bromine atom by hydrogen to get about $72\\,\\mathrm{g\\,mol^{-1}}$, which is $\\ce{C5H12}$. Only 2,2-dimethylpropane gives a single monobromo product.',
        reviewed: false,
        official: { value: 72 },
      },
    ],
  }),
];

export default papers;
