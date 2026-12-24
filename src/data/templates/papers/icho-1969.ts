import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 2nd IChO, Katowice 1969: the calculation tasks of the theoretical paper, adapted from Volume 1 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1969,
    number: 1,
    title: 'Electrolysis of potassium sulfate solution',
    topic: 'electro',
    intro: 'A solution of potassium sulfate in water was electrolysed.',
    tasks: [
      {
        id: 'icho-1969-1-1',
        task: '1.1',
        title: 'Volume of hydrogen',
        difficulty: 2,
        data: {
          m: { label: 'm(K₂SO₄)', value: 20, unit: 'g', sig: 2 },
          Vw: { label: 'V(water)', value: 150, unit: 'cm3', sig: 3 },
          rho: { label: 'ρ(water)', value: 1, unit: 'g/cm3', sig: 1 },
          w: { label: 'w(K₂SO₄) after', value: 15, unit: '%', sig: 2 },
          T: { label: 'T', value: 20, unit: 'degC', sig: 2 },
          p: { label: 'p', value: 101325, unit: 'Pa', sig: 6 },
        },
        masses: { M: 'H2O' },
        text: '{m} of potassium sulfate was dissolved in {Vw} of water (density {rho}) and the solution was electrolysed. After electrolysis the content of potassium sulfate in the solution was {w} by mass. Calculate the volume of hydrogen obtained at {T} and {p}.',
        reference: [
          { id: 'm0', label: 'm(water) before', op: 'mul', inputs: ['g.Vw', 'g.rho'] },
          { id: 'ms', label: 'm(solution) after', op: 'div', inputs: ['g.m', 'g.w'] },
          { id: 'mw', label: 'm(water) electrolysed', op: 'sum', inputs: ['n.m0', 'g.m', 'n.ms'], coefs: [1, 1, -1] },
          { id: 'n', label: 'n(H₂O) = n(H₂)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mw', M: 'g.M' } },
          { id: 'V', label: 'V(H₂)', formula: 'ideal-gas', solveFor: 'V', inputs: { n: 'n.n', T: 'g.T', p: 'g.p' } },
        ],
        answer: { node: 'V', label: 'V(H₂)', unit: 'dm3' },
        explanation:
          'Only water is decomposed, $\\ce{2H2O -> 2H2 + O2}$, so the mass of $\\ce{K2SO4}$ does not change. The mass lost by the solution is water, and each mole of it gives one mole of $\\ce{H2}$.',
        reviewed: false,
        official: { value: 49 },
      },
    ],
  }),
  definePaperProblem({
    year: 1969,
    number: 2,
    title: 'Heating a compound of potassium',
    topic: 'stoich',
    intro:
      'A compound A contains only potassium, nitrogen and oxygen. On heating, it is converted to a compound B, which contains the same elements.',
    tasks: [
      {
        id: 'icho-1969-2-1',
        task: '2.1',
        title: 'Oxygen in compound A',
        difficulty: 1,
        data: {
          wK: { label: 'w(K)', value: 38.67, unit: '%', sig: 4 },
          wN: { label: 'w(N)', value: 13.85, unit: '%', sig: 4 },
          wO: { label: 'w(O)', value: 47.48, unit: '%', sig: 4 },
        },
        masses: { MK: 'K', MO: 'O' },
        text: 'Compound A contains {wK} of potassium, {wN} of nitrogen and {wO} of oxygen by mass. How many oxygen atoms are there in A for each potassium atom?',
        reference: [
          { id: 'k', label: 'w(K)/M(K)', op: 'div', inputs: ['g.wK', 'g.MK'] },
          { id: 'o', label: 'w(O)/M(O)', op: 'div', inputs: ['g.wO', 'g.MO'] },
          { id: 'r', label: 'n(O)/n(K)', op: 'div', inputs: ['n.o', 'n.k'] },
        ],
        answer: { node: 'r', label: 'n(O)/n(K)', unit: '1' },
        explanation:
          'Divide each percentage by the molar mass of the element. The ratio K : N : O is 1 : 1 : 3, so A is $\\ce{KNO3}$. For B (45.85% K, 16.47% N and 37.66% O) the ratio is 1 : 1 : 2. The reaction is $\\ce{2KNO3 -> 2KNO2 + O2}$.',
        reviewed: false,
        official: { value: 3 },
      },
    ],
  }),
  definePaperProblem({
    year: 1969,
    number: 3,
    title: 'An unknown gaseous hydrocarbon',
    topic: 'stoich',
    intro:
      'A gaseous hydrocarbon was burned in an excess of oxygen. All the gas volumes were measured at standard temperature and pressure.',
    tasks: [
      {
        id: 'icho-1969-3-1',
        task: '3.1',
        title: 'Hydrogen atoms in the molecule',
        difficulty: 2,
        data: {
          V: { label: 'V(hydrocarbon)', value: 10, unit: 'cm3', sig: 2 },
          V0: { label: 'V(O₂) at the start', value: 70, unit: 'cm3', sig: 2 },
          V1: { label: 'V after burning', value: 65, unit: 'cm3', sig: 2 },
          V2: { label: 'V after KOH', value: 45, unit: 'cm3', sig: 2 },
        },
        text: '{V} of the hydrocarbon was mixed with {V0} of oxygen and ignited by a spark. After the reaction, when the water vapour had liquefied, the volume of the gases was {V1}. Potassium hydroxide solution then reduced it to {V2}. Calculate the number of hydrogen atoms in one molecule of the hydrocarbon.',
        reference: [
          { id: 'O', label: 'V(O₂) used', op: 'sub', inputs: ['g.V0', 'g.V2'] },
          { id: 'C', label: 'V(CO₂)', op: 'sub', inputs: ['g.V1', 'g.V2'] },
          { id: 'H', label: 'V(O₂) used by hydrogen', op: 'sub', inputs: ['n.O', 'n.C'] },
          { id: 'r', label: 'y/4', op: 'div', inputs: ['n.H', 'g.V'] },
          { id: 'y', label: 'y', op: 'scale', inputs: ['n.r'], coef: 4 },
        ],
        answer: { node: 'y', label: 'y', unit: '1' },
        explanation:
          'Potassium hydroxide absorbs the $\\ce{CO2}$ and leaves the unused oxygen. Forming $\\ce{CO2}$ uses an equal volume of oxygen, and the remaining oxygen used went to water. Each molecule of $\\ce{C_xH_y}$ needs $y/4$ molecules of oxygen for its hydrogen. With $x = 2$ and $y = 2$ the hydrocarbon is ethyne, $\\ce{C2H2}$.',
        reviewed: false,
        official: { value: 2 },
      },
    ],
  }),
];

export default papers;
