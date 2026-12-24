import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 11th IChO, Leningrad 1979: calculation tasks of the theoretical paper, adapted from Volume 1 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1979,
    number: 1,
    title: 'Three short calculations',
    topic: 'stoich',
    intro: 'These come from a set of twenty short questions. In the paper each had five answers to choose from.',
    tasks: [
      {
        id: 'icho-1979-1-2',
        task: '1.2',
        title: 'Carbon dioxide from hydrogen carbonate',
        difficulty: 2,
        data: {
          mb: { label: 'm(KHCO₃)', value: 18, unit: 'g', sig: 2 },
          m: { label: 'm(acid solution)', value: 65, unit: 'g', sig: 2 },
          w: { label: 'w(H₂SO₄)', value: 10, unit: '%', sig: 2 },
          Vm: { label: 'V_m', value: 22.4, unit: 'dm3 per mol', sig: 3 },
        },
        masses: { M: 'H2SO4', MB: 'KHCO3' },
        text: 'What volume of $\\ce{CO2}$ will be evolved, at standard temperature and pressure (molar volume {Vm}), in the reaction of {mb} of potassium hydrogen carbonate with {m} of {w} sulfuric acid?',
        reference: [
          { id: 'ma', label: 'm(H₂SO₄)', op: 'mul', inputs: ['g.m', 'g.w'] },
          { id: 'n', label: 'n(H₂SO₄)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.ma', M: 'g.M' } },
          { id: 'c', label: 'n(CO₂)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.n', a: '#1', b: '#2' } },
          { id: 'V', label: 'V(CO₂)', op: 'mul', inputs: ['n.c', 'g.Vm'] },
        ],
        answer: { node: 'V', label: 'V(CO₂)', unit: 'dm3' },
        misconceptions: [
          {
            reference: [
              { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mb', M: 'g.MB' } },
              { id: 'V', op: 'mul', inputs: ['n.n', 'g.Vm'] },
            ],
            answer: 'V',
            message: 'There is not enough acid to react with all the hydrogen carbonate, so the acid is limiting.',
          },
        ],
        explanation:
          '$\\ce{2KHCO3 + H2SO4 -> K2SO4 + 2CO2 + 2H2O}$. There is 0.18 mol of $\\ce{KHCO3}$, but 0.066 mol of acid reacts with only 0.13 mol of it. The paper accepts the nearest whole number, 3.',
        reviewed: false,
        official: { value: 3 },
      },
      {
        id: 'icho-1979-1-7',
        task: '1.7',
        title: 'Potassium hydroxide to neutralise nitric acid',
        difficulty: 1,
        data: { ms: { label: 'm(solution)', value: 1, unit: 'kg', sig: 1 }, n: { label: 'n(HNO₃)', value: 3.57, unit: 'mol', sig: 3 } },
        masses: { M: 'KOH' },
        text: 'What must be the minimum concentration, as a percentage by mass, of {ms} of a potassium hydroxide solution for a complete neutralisation of {n} of nitric acid?',
        reference: [
          { id: 'm', label: 'm(KOH)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'g.n', M: 'g.M' } },
          { id: 'w', label: 'w(KOH)', op: 'div', inputs: ['n.m', 'g.ms'] },
        ],
        answer: { node: 'w', label: 'w(KOH)', unit: '%' },
        explanation:
          '$\\ce{KOH}$ and $\\ce{HNO3}$ react 1 : 1, so 3.57 mol of $\\ce{KOH}$ is needed, about 200 g in each kilogram of solution.',
        reviewed: false,
        official: { value: 20 },
      },
      {
        id: 'icho-1979-1-11',
        task: '1.11',
        title: 'Water in hydrated calcium nitrate',
        difficulty: 1,
        data: { w: { label: 'w(H₂O)', value: 30.5, unit: '%', sig: 3 } },
        masses: { M: 'Ca(NO3)2', MW: 'H2O' },
        text: 'How many moles of water are there for each mole of calcium nitrate, $\\ce{Ca(NO3)2}$, in a hydrate if the water content is {w} by mass?',
        reference: [
          { id: 'u', label: 'w(Ca(NO₃)₂)', op: 'sub', inputs: ['#1', 'g.w'] },
          { id: 'a', label: 'w(H₂O)/M(H₂O)', op: 'div', inputs: ['g.w', 'g.MW'] },
          { id: 'b', label: 'w(Ca(NO₃)₂)/M(Ca(NO₃)₂)', op: 'div', inputs: ['n.u', 'g.M'] },
          { id: 'x', label: 'n(H₂O)/n(Ca(NO₃)₂)', op: 'div', inputs: ['n.a', 'n.b'] },
        ],
        answer: { node: 'x', label: 'n(H₂O)/n(Ca(NO₃)₂)', unit: '1' },
        explanation: 'In 100 g of the hydrate there are 30.5 g of water and 69.5 g of $\\ce{Ca(NO3)2}$. Compare their amounts in moles.',
        reviewed: false,
        official: { value: 4 },
      },
    ],
  }),
  definePaperProblem({
    year: 1979,
    number: 2,
    title: 'Analysis of a four-metal alloy',
    topic: 'stoich',
    intro:
      'An alloy comprises the following metals: cadmium, tin, bismuth and lead. A sample of this alloy was treated with a solution of concentrated nitric acid. Tin precipitated and was separated; an excess of aqueous ammonia then left cadmium in solution, while lead and bismuth precipitated as hydroxides. An excess of $\\ce{NaOH}$ solution dissolved the lead hydroxide but not the bismuth hydroxide. Each metal was then determined separately.',
    tasks: [
      {
        id: 'icho-1979-2-1a',
        task: '2.1a',
        title: 'Tin in the alloy',
        difficulty: 1,
        data: {
          m: { label: 'm(alloy)', value: 1.286, unit: 'g', sig: 5 },
          mp: { label: 'm(SnO₂)', value: 0.3265, unit: 'g', sig: 4 },
        },
        masses: { MSn: 'Sn', MO: 'SnO2' },
        text: 'The sample of the alloy weighed {m}. The tin compound precipitated by the nitric acid was separated, thoroughly washed, dried and calcined to constant mass, giving {mp} of $\\ce{SnO2}$. Calculate the mass percentage of tin in the alloy.',
        reference: [
          { id: 'n', label: 'n(SnO₂)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mp', M: 'g.MO' } },
          { id: 'mSn', label: 'm(Sn)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.MSn' } },
          { id: 'w', label: 'w(Sn)', op: 'div', inputs: ['n.mSn', 'g.m'] },
        ],
        answer: { node: 'w', label: 'w(Sn)', unit: '%' },
        misconceptions: [
          {
            reference: [{ id: 'w', op: 'div', inputs: ['g.mp', 'g.m'] }],
            answer: 'w',
            message: 'That is the mass of the oxide. Only part of it is tin.',
          },
        ],
        explanation:
          'Each mole of $\\ce{SnO2}$ holds one mole of tin, so $m(\\ce{Sn}) = m(\\ce{SnO2}) \\times M(\\ce{Sn})/M(\\ce{SnO2})$. Divide by the mass of the alloy.',
        reviewed: false,
        official: { value: 19.99 },
      },
      {
        id: 'icho-1979-2-1b',
        task: '2.1b',
        title: 'Cadmium in the alloy',
        difficulty: 1,
        data: {
          m: { label: 'm(alloy)', value: 1.286, unit: 'g', sig: 5 },
          mp: { label: 'm(CdS)', value: 0.6613, unit: 'g', sig: 4 },
        },
        masses: { MCd: 'Cd', MS: 'CdS' },
        text: 'The sample of the alloy weighed {m}. Hydrogen sulfide was passed to saturation through the ammonia solution, which contained the cadmium as $\\ce{[Cd(NH3)4]^2+}$. The resulting precipitate of $\\ce{CdS}$ was separated, washed and dried; its mass was {mp}. Calculate the mass percentage of cadmium in the alloy.',
        reference: [
          { id: 'n', label: 'n(CdS)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mp', M: 'g.MS' } },
          { id: 'mCd', label: 'm(Cd)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.MCd' } },
          { id: 'w', label: 'w(Cd)', op: 'div', inputs: ['n.mCd', 'g.m'] },
        ],
        answer: { node: 'w', label: 'w(Cd)', unit: '%' },
        explanation:
          'The amount of cadmium equals the amount of $\\ce{CdS}$. Turn it into a mass of cadmium and divide by the mass of the alloy.',
        reviewed: false,
        official: { value: 39.99 },
      },
      {
        id: 'icho-1979-2-1c',
        task: '2.1c',
        title: 'Lead by iodometric titration',
        difficulty: 3,
        data: {
          m: { label: 'm(alloy)', value: 1.286, unit: 'g', sig: 5 },
          V: { label: 'V(S₂O₃²⁻)', value: 18.46, unit: 'cm3', sig: 4 },
          c: { label: 'c(S₂O₃²⁻)', value: 0.1512, unit: 'mol/dm3', sig: 4 },
        },
        masses: { MPb: 'Pb' },
        text: 'The sample of the alloy weighed {m}. An excess of $\\ce{K2CrO4}$ solution was added to the solution containing the lead, at pH 5 to 6. The yellow precipitate of $\\ce{PbCrO4}$ was separated, washed and transferred to a beaker, and dilute $\\ce{H2SO4}$ solution and crystalline $\\ce{KI}$ were added. The iodine produced was titrated with sodium thiosulfate solution, with starch as an indicator: {V} of {c} $\\ce{Na2S2O3}$ solution were required. The chromium ends up as $\\ce{Cr^3+}$. Calculate the mass percentage of lead in the alloy.',
        reference: [
          { id: 'nT', label: 'n(S₂O₃²⁻)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
          { id: 'nPb', label: 'n(Pb)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nT', a: '#3', b: '#1' } },
          { id: 'mPb', label: 'm(Pb)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nPb', M: 'g.MPb' } },
          { id: 'w', label: 'w(Pb)', op: 'div', inputs: ['n.mPb', 'g.m'] },
        ],
        answer: { node: 'w', label: 'w(Pb)', unit: '%' },
        misconceptions: [
          {
            reference: [
              { id: 'nT', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
              { id: 'mPb', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nT', M: 'g.MPb' } },
              { id: 'w', op: 'div', inputs: ['n.mPb', 'g.m'] },
            ],
            answer: 'w',
            message: 'Lead and thiosulfate are not 1 : 1. Each chromate ion takes three electrons, and each thiosulfate ion gives one.',
          },
        ],
        explanation:
          'Each $\\ce{Pb^2+}$ ion brings down one $\\ce{CrO4^2-}$ ion, which gains three electrons from iodide. Each thiosulfate ion supplies one electron to the iodine, so $n(\\ce{Pb}) = \\frac{1}{3}n(\\ce{S2O3^2-})$.',
        reviewed: false,
        official: { value: 14.99 },
      },
      {
        id: 'icho-1979-2-1d',
        task: '2.1d',
        title: 'Bismuth in the alloy',
        difficulty: 1,
        data: {
          m: { label: 'm(alloy)', value: 1.286, unit: 'g', sig: 5 },
          mp: { label: 'm(BiPO₄)', value: 0.4675, unit: 'g', sig: 4 },
        },
        masses: { MBi: 'Bi', MP: 'BiPO4' },
        text: 'The sample of the alloy weighed {m}. The bismuth, left as a sparingly soluble hydroxide, was transformed into the even less soluble phosphate $\\ce{BiPO4}$, whose mass was found to be {mp}. Calculate the mass percentage of bismuth in the alloy.',
        reference: [
          { id: 'n', label: 'n(BiPO₄)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mp', M: 'g.MP' } },
          { id: 'mBi', label: 'm(Bi)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.MBi' } },
          { id: 'w', label: 'w(Bi)', op: 'div', inputs: ['n.mBi', 'g.m'] },
        ],
        answer: { node: 'w', label: 'w(Bi)', unit: '%' },
        explanation:
          'Each mole of $\\ce{BiPO4}$ holds one mole of bismuth. With 20% tin, 40% cadmium and 15% lead, the four metals add up to 100%, which is a good check.',
        reviewed: false,
        official: { value: 25.0 },
      },
    ],
  }),
  definePaperProblem({
    year: 1979,
    number: 4,
    title: 'A compound of nitrogen and hydrogen',
    topic: 'stoich',
    intro:
      'Compound X contains nitrogen and hydrogen. Strong heating of X leads to its decomposition without the formation of a solid residue. The resulting mixture of gases is partially absorbed by sulfuric acid. The gas that is not absorbed is a mixture of hydrogen and nitrogen.',
    tasks: [
      {
        id: 'icho-1979-4-1',
        task: '4.1',
        title: 'Mean molar mass of the absorbed gases',
        difficulty: 3,
        data: {
          m: { label: 'm(X)', value: 3.2, unit: 'g', sig: 2 },
          f: { label: 'volume factor', value: 2.8, unit: '1', sig: 2 },
          V: { label: 'V(not absorbed)', value: 1.4, unit: 'dm3', sig: 2 },
          rho: { label: 'ρ(not absorbed)', value: 0.786, unit: 'g/dm3', sig: 3 },
          Vm: { label: 'Vₘ', value: 22.4, unit: 'dm3 per mol', sig: 3 },
        },
        text: '{m} of X was decomposed, and the volume of the gaseous mixture decreased by a factor of {f} when it was treated with sulfuric acid. The gas not absorbed occupied {V} under normal conditions (molar volume {Vm}) and had a density of {rho}. Calculate the average molar mass of the gases absorbed by the sulfuric acid, a step towards the formula of X.',
        reference: [
          { id: 'mL', label: 'm(not absorbed)', op: 'mul', inputs: ['g.rho', 'g.V'] },
          { id: 'mA', label: 'm(absorbed)', op: 'sub', inputs: ['g.m', 'n.mL'] },
          { id: 'Vt', label: 'V(all gases)', op: 'mul', inputs: ['g.f', 'g.V'] },
          { id: 'VA', label: 'V(absorbed)', op: 'sub', inputs: ['n.Vt', 'g.V'] },
          { id: 'nA', label: 'n(absorbed)', op: 'div', inputs: ['n.VA', 'g.Vm'] },
          { id: 'M', label: 'M(absorbed)', op: 'div', inputs: ['n.mA', 'n.nA'] },
        ],
        answer: { node: 'M', label: 'M(absorbed)', unit: 'g/mol' },
        explanation:
          'There is no solid residue, so the absorbed gases have the mass of X less the mass $\\rho V$ of the gas that is left. Their volume is $(2.8 - 1) \\times 1.4\\,\\mathrm{dm^3}$. The mean molar mass is a little above that of $\\ce{NH3}$, so the absorbed gas is $\\ce{NH3}$ with some $\\ce{N2H4}$. Counting all the atoms gives N : H as 1 : 2, so X is hydrazine, $\\ce{N2H4}$.',
        reviewed: false,
        official: { value: 18.67 },
      },
      {
        id: 'icho-1979-4-2',
        task: '4.2',
        title: 'Nitrogen and hydrogen in the gas left',
        difficulty: 2,
        data: {
          rho: { label: 'ρ(not absorbed)', value: 0.786, unit: 'g/dm3', sig: 3 },
          Vm: { label: 'Vₘ', value: 22.4, unit: 'dm3 per mol', sig: 3 },
        },
        masses: { MN: 'N2', MH: 'H2' },
        text: 'The mixture of $\\ce{N2}$ and $\\ce{H2}$ that is not absorbed has a density of {rho} under normal conditions (molar volume {Vm}). Calculate the molar ratio $n(\\ce{N2})/n(\\ce{H2})$ in it.',
        reference: [
          { id: 'M', label: 'mean M', op: 'mul', inputs: ['g.rho', 'g.Vm'] },
          { id: 'a', label: 'mean M − M(H₂)', op: 'sub', inputs: ['n.M', 'g.MH'] },
          { id: 'b', label: 'M(N₂) − mean M', op: 'sub', inputs: ['g.MN', 'n.M'] },
          { id: 'r', label: 'n(N₂)/n(H₂)', op: 'div', inputs: ['n.a', 'n.b'] },
        ],
        answer: { node: 'r', label: 'n(N₂)/n(H₂)', unit: '1' },
        explanation:
          'With $r$ moles of $\\ce{N2}$ for each mole of $\\ce{H2}$, the mean molar mass is $\\dfrac{rM(\\ce{N2}) + M(\\ce{H2})}{r + 1}$. Solve this for $r$.',
        reviewed: false,
        official: { value: 1.5 },
      },
    ],
  }),
  definePaperProblem({
    year: 1979,
    number: 6,
    title: 'An unknown metal in nitric acid',
    topic: 'stoich',
    intro:
      'An unknown metal M was treated with an excess of dilute nitric acid. An excess of hot alkaline solution was added to the resulting solution, and a gas was evolved.',
    tasks: [
      {
        id: 'icho-1979-6-1',
        task: '6.1',
        title: 'Relative atomic mass of the metal',
        difficulty: 2,
        data: {
          m: { label: 'm(M)', value: 13, unit: 'g', sig: 2 },
          V: { label: 'V(NH₃)', value: 1.12, unit: 'dm3', sig: 3 },
          Vm: { label: 'Vₘ', value: 22.4, unit: 'dm3 per mol', sig: 3 },
        },
        text: '{m} of the metal M was used, and {V} of gas was evolved under normal conditions (molar volume {Vm}). The gas is ammonia, so the metal had reduced nitric acid all the way to ammonium nitrate. Taking M to form $\\ce{M^2+}$ ions, calculate its molar mass, and so identify it.',
        reference: [
          { id: 'n', label: 'n(NH₃)', op: 'div', inputs: ['g.V', 'g.Vm'] },
          { id: 'ne', label: 'n(e⁻)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.n', a: '#1', b: '#8' } },
          { id: 'nM', label: 'n(M)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.ne', a: '#2', b: '#1' } },
          { id: 'M', label: 'M(M)', formula: 'moles-mass', solveFor: 'M', inputs: { m: 'g.m', n: 'n.nM' } },
        ],
        answer: { node: 'M', label: 'M(M)', unit: 'g/mol' },
        explanation:
          'Nitrogen goes from $+5$ in nitrate to $-3$ in ammonium, gaining 8 electrons. Each $\\ce{M}$ atom loses 2, so 4 mol of metal give 1 mol of ammonia. The molar mass matches zinc. The book prints the mass as 130 g in the question, but its solution uses 13 g; 130 g would give a molar mass of 650 $\\mathrm{g\\,mol^{-1}}$, so 13 g is right.',
        reviewed: false,
        official: { value: 65 },
      },
    ],
  }),
];

export default papers;
