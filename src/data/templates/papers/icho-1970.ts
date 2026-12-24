import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 3rd IChO, Budapest 1970: the calculation tasks of the theoretical paper, adapted from Volume 1 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1970,
    number: 2,
    title: 'Crystalline soda',
    topic: 'stoich',
    intro: 'Crystalline soda is hydrated sodium carbonate, $\\ce{Na2CO3.}x\\ce{H2O}$.',
    tasks: [
      {
        id: 'icho-1970-2-1',
        task: '2.1',
        title: 'Water of crystallisation',
        difficulty: 2,
        data: {
          m: { label: 'm(soda)', value: 1.287, unit: 'g', sig: 4 },
          V: { label: 'V(CO₂)', value: 100.8, unit: 'cm3', sig: 4 },
          Vm: { label: 'V_m', value: 22.4, unit: 'dm3 per mol', sig: 3 },
        },
        masses: { Ms: 'Na2CO3', Mw: 'H2O' },
        text: 'A sample of crystalline soda with a mass of {m} reacted with an excess of hydrochloric acid, and {V} of gas was liberated, measured at standard temperature and pressure (molar volume {Vm}). How many molecules of water are there for each formula unit of $\\ce{Na2CO3}$?',
        reference: [
          { id: 'n', label: 'n(CO₂) = n(soda)', op: 'div', inputs: ['g.V', 'g.Vm'] },
          { id: 'M', label: 'M(soda)', formula: 'moles-mass', solveFor: 'M', inputs: { m: 'g.m', n: 'n.n' } },
          { id: 'd', label: 'mass of water per mole', op: 'sub', inputs: ['n.M', 'g.Ms'] },
          { id: 'x', label: 'x', op: 'div', inputs: ['n.d', 'g.Mw'] },
        ],
        answer: { node: 'x', label: 'x', unit: '1' },
        explanation:
          'Each mole of soda gives one mole of $\\ce{CO2}$, so the mass divided by the amount of $\\ce{CO2}$ is the molar mass of the soda. What is left after taking away $\\ce{Na2CO3}$ is ten molecules of water.',
        reviewed: false,
        official: { value: 10 },
      },
      {
        id: 'icho-1970-2-2',
        task: '2.2',
        title: 'Molar mass of a second sample',
        difficulty: 2,
        data: {
          m: { label: 'm(soda)', value: 0.715, unit: 'g', sig: 3 },
          Va: { label: 'V(H₂SO₄)', value: 50, unit: 'cm3', sig: 2 },
          ca: { label: 'c(H₂SO₄)', value: 0.1, unit: 'mol/dm3', sig: 1 },
          Vb: { label: 'V(NaOH)', value: 50, unit: 'cm3', sig: 2 },
          cb: { label: 'c(NaOH)', value: 0.1, unit: 'mol/dm3', sig: 1 },
        },
        text: 'Another sample of crystalline soda, with a mass of {m}, was decomposed by {Va} of {ca} sulfuric acid. After total decomposition of the soda, neutralising the excess of the sulfuric acid required {Vb} of {cb} sodium hydroxide solution. Calculate the molar mass of this soda, to see whether both samples have the same composition.',
        reference: [
          { id: 'na', label: 'n(H₂SO₄) added', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.ca', V: 'g.Va' } },
          { id: 'nb', label: 'n(NaOH)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cb', V: 'g.Vb' } },
          { id: 'nx', label: 'n(H₂SO₄) in excess', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nb', a: '#2', b: '#1' } },
          { id: 'n', label: 'n(soda)', op: 'sub', inputs: ['n.na', 'n.nx'] },
          { id: 'M', label: 'M(soda)', formula: 'moles-mass', solveFor: 'M', inputs: { m: 'g.m', n: 'n.n' } },
        ],
        answer: { node: 'M', label: 'M(soda)', unit: 'g/mol' },
        explanation:
          'Two moles of $\\ce{NaOH}$ neutralise one mole of $\\ce{H2SO4}$, so half of the acid was in excess and the other half reacted 1 : 1 with the soda. The molar mass is the same as for the first sample, so both have the same composition.',
        reviewed: false,
        official: { value: 286 },
      },
    ],
  }),
  definePaperProblem({
    year: 1970,
    number: 3,
    title: 'Carbon monoxide and steam',
    topic: 'equilibrium',
    intro: 'Carbon monoxide reacts with water vapour: $\\ce{CO + H2O <=> CO2 + H2}$.',
    tasks: [
      {
        id: 'icho-1970-3-1',
        task: '3.1',
        title: 'Carbon dioxide at equilibrium, by mass',
        difficulty: 2,
        data: { r: { label: 'n(H₂O)/n(CO)', value: 1.5, unit: '1', sig: 2 }, a: { label: 'CO converted', value: 80, unit: '%', sig: 2 } },
        masses: { MCO: 'CO', MW: 'H2O', MCO2: 'CO2' },
        text: 'Carbon monoxide was mixed with {r} times its own volume of water vapour. Calculate the percentage by mass of carbon dioxide in the mixture at equilibrium if {a} of the carbon monoxide is converted to carbon dioxide.',
        reference: [
          { id: 'm', label: 'm(CO₂) per mol of CO', op: 'mul', inputs: ['g.a', 'g.MCO2'] },
          { id: 'mw', label: 'm(steam) per mol of CO', op: 'mul', inputs: ['g.r', 'g.MW'] },
          { id: 't', label: 'total mass per mol of CO', op: 'add', inputs: ['g.MCO', 'n.mw'] },
          { id: 'w', label: 'w(CO₂)', op: 'div', inputs: ['n.m', 'n.t'] },
        ],
        answer: { node: 'w', label: 'w(CO₂)', unit: '%' },
        explanation:
          'Start from one mole of $\\ce{CO}$ and 1.5 moles of steam. The total mass does not change in the reaction, so divide the mass of 0.8 moles of $\\ce{CO2}$ by the starting mass.',
        reviewed: false,
        official: { value: 64 },
      },
      {
        id: 'icho-1970-3-2',
        task: '3.2',
        title: 'Water vapour at equilibrium, by volume',
        difficulty: 1,
        data: { r: { label: 'n(H₂O)/n(CO)', value: 1.5, unit: '1', sig: 2 }, a: { label: 'CO converted', value: 80, unit: '%', sig: 2 } },
        text: 'Carbon monoxide was mixed with {r} times its own volume of water vapour, and {a} of the carbon monoxide is converted to carbon dioxide. Calculate the percentage by volume of water vapour in the mixture at equilibrium.',
        reference: [
          { id: 'w', label: 'H₂O left per mol of CO', op: 'sub', inputs: ['g.r', 'g.a'] },
          { id: 't', label: 'total amount per mol of CO', op: 'add', inputs: ['#1', 'g.r'] },
          { id: 'x', label: 'φ(H₂O)', op: 'div', inputs: ['n.w', 'n.t'] },
        ],
        answer: { node: 'x', label: 'φ(H₂O)', unit: '%' },
        explanation:
          'Two molecules of gas become two others, so the total stays at 2.5 moles for each mole of $\\ce{CO}$ at the start. The other gases are 8% $\\ce{CO}$, 32% $\\ce{CO2}$ and 32% $\\ce{H2}$.',
        reviewed: false,
        official: { value: 28 },
      },
    ],
  }),
  definePaperProblem({
    year: 1970,
    number: 4,
    title: 'An alloy of rubidium',
    topic: 'stoich',
    intro:
      'An alloy consists of rubidium and one other alkali metal. The mean molar mass found from its reaction with water shows that the other metal is lithium.',
    tasks: [
      {
        id: 'icho-1970-4-2',
        task: '4.2',
        title: 'Rubidium in the alloy',
        difficulty: 3,
        data: {
          m: { label: 'm(alloy)', value: 4.6, unit: 'g', sig: 2 },
          V: { label: 'V(H₂)', value: 2.241, unit: 'dm3', sig: 4 },
          Vm: { label: 'V_m', value: 22.4, unit: 'dm3 per mol', sig: 3 },
        },
        masses: { MR: 'Rb', ML: 'Li' },
        text: '{m} of the alloy of rubidium and lithium reacts with water and liberates {V} of hydrogen at standard temperature and pressure (molar volume {Vm}). Calculate the percentage by mass of rubidium in the alloy.',
        reference: [
          { id: 'h', label: 'n(H₂)', op: 'div', inputs: ['g.V', 'g.Vm'] },
          { id: 'n', label: 'n(Rb) + n(Li)', op: 'scale', inputs: ['n.h'], coef: 2 },
          { id: 'mL', label: 'mass if all were Li', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.ML' } },
          { id: 'dm', label: 'extra mass', op: 'sub', inputs: ['g.m', 'n.mL'] },
          { id: 'dM', label: 'M(Rb) − M(Li)', op: 'sub', inputs: ['g.MR', 'g.ML'] },
          { id: 'nR', label: 'n(Rb)', op: 'div', inputs: ['n.dm', 'n.dM'] },
          { id: 'mR', label: 'm(Rb)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nR', M: 'g.MR' } },
          { id: 'w', label: 'w(Rb)', op: 'div', inputs: ['n.mR', 'g.m'] },
        ],
        answer: { node: 'w', label: 'w(Rb)', unit: '%' },
        explanation:
          'Two moles of metal give one mole of $\\ce{H2}$, so the alloy contains 0.2 moles of atoms. If they were all lithium the mass would be too small. Each rubidium atom in place of a lithium atom adds $M(\\ce{Rb}) - M(\\ce{Li})$, which gives the amount of rubidium.',
        reviewed: false,
        official: { value: 76 },
      },
    ],
  }),
  definePaperProblem({
    year: 1970,
    number: 5,
    title: 'Crystals of copper(II) sulfate',
    topic: 'stoich',
    intro:
      'Copper(II) oxide dissolves in warm dilute sulfuric acid to give a solution of copper(II) sulfate. Crystals of $\\ce{CuSO4.5H2O}$ form when the solution cools.',
    tasks: [
      {
        id: 'icho-1970-5-1',
        task: '5.1',
        title: 'Mass of the crystals',
        difficulty: 3,
        data: {
          m: { label: 'm(CuO)', value: 20, unit: 'g', sig: 2 },
          wa: { label: 'w(H₂SO₄)', value: 20, unit: '%', sig: 2 },
          s: { label: 'm(CuSO₄) dissolved', value: 20.9, unit: 'g', sig: 3 },
          b: { label: 'in m(H₂O)', value: 100, unit: 'g', sig: 3 },
        },
        masses: { MO: 'CuO', MA: 'H2SO4', MS: 'CuSO4', MH: 'CuSO4(H2O)5' },
        text: '{m} of copper(II) oxide was treated with a stoichiometric amount of a warm {wa} (by mass) solution of sulfuric acid. What mass of $\\ce{CuSO4.5H2O}$ crystallises when the solution is cooled to $20\\,{}^\\circ\\mathrm{C}$? At this temperature {s} of $\\ce{CuSO4}$ dissolves in {b} of water.',
        reference: [
          { id: 'n', label: 'n(CuO) = n(CuSO₄)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.MO' } },
          { id: 'mA', label: 'm(H₂SO₄)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.MA' } },
          { id: 'mAs', label: 'm(acid solution)', op: 'div', inputs: ['n.mA', 'g.wa'] },
          { id: 'ms', label: 'm(solution)', op: 'add', inputs: ['g.m', 'n.mAs'] },
          { id: 'mS', label: 'm(CuSO₄)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.MS' } },
          { id: 'sb', label: 'm(saturated solution)', op: 'add', inputs: ['g.s', 'g.b'] },
          { id: 'w2', label: 'w(CuSO₄) when saturated', op: 'div', inputs: ['g.s', 'n.sb'] },
          { id: 'k', label: 'CuSO₄ the solution could hold', op: 'mul', inputs: ['n.w2', 'n.ms'] },
          { id: 'ex', label: 'excess CuSO₄', op: 'sub', inputs: ['n.mS', 'n.k'] },
          { id: 'wc', label: 'w(CuSO₄) in the crystals', op: 'div', inputs: ['g.MS', 'g.MH'] },
          { id: 'dw', label: 'difference in w', op: 'sub', inputs: ['n.wc', 'n.w2'] },
          { id: 'x', label: 'm(crystals)', op: 'div', inputs: ['n.ex', 'n.dw'] },
        ],
        answer: { node: 'x', label: 'm(crystals)', unit: 'g' },
        explanation:
          'The solution has a mass of 143 g and contains 28% $\\ce{CuSO4}$. A mass $x$ of crystals takes water away too, so balance the $\\ce{CuSO4}$: $m(\\ce{CuSO4}) = w_\\mathrm{crystals}x + w_\\mathrm{sat}(m_\\mathrm{solution} - x)$, then solve for $x$.',
        reviewed: false,
        official: { value: 32.9 },
      },
    ],
  }),
  definePaperProblem({
    year: 1970,
    number: 6,
    title: 'Two oxides of a metal',
    topic: 'stoich',
    intro: 'A certain metal forms two oxides with different contents of oxygen.',
    tasks: [
      {
        id: 'icho-1970-6-1',
        task: '6.1',
        title: 'Which metal?',
        difficulty: 2,
        data: {
          w: { label: 'w(O), first oxide', value: 22.55, unit: '%', sig: 4 },
          w2: { label: 'w(O), second oxide', value: 50.48, unit: '%', sig: 4 },
        },
        masses: { MO: 'O' },
        text: 'One oxide contains {w} of oxygen by mass and the other contains {w2}. In each oxide the metal has a single whole-number oxidation state, no higher than 8. Calculate the molar mass of the metal.',
        reference: [
          { id: 'wm', label: 'w(M)', op: 'sub', inputs: ['#1', 'g.w'] },
          { id: 'r', label: 'm(M)/m(O)', op: 'div', inputs: ['n.wm', 'g.w'] },
          { id: 'M', label: 'M(metal)', op: 'mul', inputs: ['n.r', 'g.MO'] },
        ],
        answer: { node: 'M', label: 'M(metal)', unit: 'g/mol' },
        explanation:
          'For the same mass of metal, the second oxide has 3.5 times as much oxygen as the first. The oxidation states are therefore 2 and 7, and the oxides are $\\ce{MO}$ and $\\ce{M2O7}$. In $\\ce{MO}$ there is one metal atom for each oxygen atom, so the ratio of their masses is the ratio of their molar masses. The metal is manganese, and the oxides are $\\ce{MnO}$ and $\\ce{Mn2O7}$.',
        reviewed: false,
        official: { value: 54.95 },
      },
    ],
  }),
];

export default papers;
