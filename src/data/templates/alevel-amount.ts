import type { CalcTemplate } from '@/engine/template';

/**
 * A-Level amount of substance: reacting masses, percentage yield, atom economy,
 * titrations, the ideal gas equation and water of crystallisation. Written in the style of
 * A-level exam questions, within the specification.
 */
export const alevelAmountTemplates: CalcTemplate[] = [
  {
    id: 'calc-al-reacting-mass',
    topic: 'stoich',
    title: 'Reacting masses: iron from iron(III) oxide',
    difficulty: 1,
    params: {
      m: { unit: 'g', min: 10, max: 500, sig: 3 },
      Mox: { unit: 'g/mol', choices: [159.6], decimals: 1 },
      MFe: { unit: 'g/mol', choices: [55.8], decimals: 1 },
    },
    given: [
      { key: 'm', label: 'm(Fe₂O₃)', from: 'p.m' },
      { key: 'Mox', label: 'M(Fe₂O₃)', from: 'p.Mox' },
      { key: 'MFe', label: 'M(Fe)', from: 'p.MFe' },
    ],
    reference: [
      { id: 'nox', label: 'n(Fe₂O₃)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.Mox' } },
      { id: 'nFe', label: 'n(Fe)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nox', a: '#1', b: '#2' } },
      { id: 'mFe', label: 'm(Fe)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nFe', M: 'g.MFe' } },
    ],
    answer: { node: 'mFe', label: 'm(Fe)', unit: 'g' },
    misconceptions: [
      {
        reference: [
          { id: 'nox', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.Mox' } },
          { id: 'mFe', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nox', M: 'g.MFe' } },
        ],
        answer: 'mFe',
        message: 'Each Fe₂O₃ gives two Fe atoms: n(Fe) = 2 × n(Fe₂O₃).',
      },
    ],
    wordings: [
      'In a blast furnace, $\\ce{Fe2O3 + 3CO -> 2Fe + 3CO2}$. Calculate the maximum mass of iron that can be made from {m} of iron(III) oxide. $M(\\ce{Fe2O3}) = {Mox}$, $M(\\ce{Fe}) = {MFe}$.',
      'Iron(III) oxide is reduced by carbon monoxide: $\\ce{Fe2O3 + 3CO -> 2Fe + 3CO2}$. What mass of iron forms from {m} of $\\ce{Fe2O3}$? Use $M(\\ce{Fe2O3}) = {Mox}$ and $M(\\ce{Fe}) = {MFe}$.',
    ],
    approachText: 'Mass of a reactant known; find the mass of product from the balanced equation.',
    explanation:
      '$n(\\ce{Fe2O3}) = m/M$. The equation gives 2 mol Fe per mol $\\ce{Fe2O3}$, so $n(\\ce{Fe}) = 2n(\\ce{Fe2O3})$. Then $m(\\ce{Fe}) = n(\\ce{Fe}) \\times M(\\ce{Fe})$.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-percentage-yield',
    topic: 'stoich',
    title: 'Percentage yield of an ester',
    difficulty: 2,
    params: {
      m: { unit: 'g', min: 5, max: 30, sig: 3 },
      Ma: { unit: 'g/mol', choices: [60.0], decimals: 1 },
      Me: { unit: 'g/mol', choices: [88.0], decimals: 1 },
      Y: { unit: '%', min: 40, max: 85 },
    },
    setup: [
      { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'p.m', M: 'p.Ma' } },
      { id: 'theo', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'p.Me' } },
      { id: 'act', formula: 'percentage-yield', solveFor: 'act', inputs: { Y: 'p.Y', theo: 'n.theo' } },
    ],
    given: [
      { key: 'm', label: 'm(acid)', from: 'p.m' },
      { key: 'act', label: 'm(ester) obtained', from: 'n.act', unit: 'g', sig: 3 },
      { key: 'Ma', label: 'M(CH₃COOH)', from: 'p.Ma' },
      { key: 'Me', label: 'M(CH₃COOC₂H₅)', from: 'p.Me' },
    ],
    reference: [
      { id: 'n', label: 'n(acid)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.Ma' } },
      { id: 'theo', label: 'Theoretical mass of ester', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.Me' } },
      { id: 'Y', formula: 'percentage-yield', solveFor: 'Y', inputs: { act: 'g.act', theo: 'n.theo' } },
    ],
    answer: { node: 'Y', label: 'Percentage yield', unit: '%' },
    misconceptions: [
      {
        reference: [{ id: 'Y', formula: 'percentage-yield', solveFor: 'Y', inputs: { act: 'g.act', theo: 'g.m' } }],
        answer: 'Y',
        message: 'Compare like with like: the theoretical yield is the mass of ester the acid could make, not the mass of acid.',
      },
    ],
    wordings: [
      'Ethyl ethanoate is made from ethanoic acid and excess ethanol: $\\ce{CH3COOH + C2H5OH <=> CH3COOC2H5 + H2O}$. {m} of ethanoic acid gave {act} of ester. Calculate the percentage yield. $M(\\ce{CH3COOH}) = {Ma}$, $M(\\ce{CH3COOC2H5}) = {Me}$.',
      'A student reacted {m} of ethanoic acid ($M = {Ma}$) with excess ethanol and collected {act} of ethyl ethanoate ($M = {Me}$). What was the percentage yield?',
    ],
    approachText: 'Esterification with the acid limiting; mass of ester obtained known.',
    explanation:
      '$n(\\text{acid}) = m/M$. The reaction is 1 : 1, so the theoretical mass of ester is $n \\times M(\\text{ester})$. $\\text{Percentage yield} = \\text{actual mass} \\div \\text{theoretical mass} \\times 100$. The yield is well below 100% partly because esterification is an equilibrium.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-atom-economy',
    topic: 'stoich',
    title: 'Atom economy',
    difficulty: 1,
    params: {
      MA: { unit: 'g/mol', min: 60, max: 200, decimals: 1 },
      MB: { unit: 'g/mol', min: 20, max: 100, decimals: 1 },
      MC: { unit: 'g/mol', min: 30, max: 150, decimals: 1 },
    },
    setup: [
      // Mass is conserved: M(A) + 2M(B) = 2M(C) + M(D).
      { id: 'MD', op: 'sum', inputs: ['p.MA', 'p.MB', 'p.MC'], coefs: [1, 2, -2] },
    ],
    given: [
      { key: 'MA', label: 'Mr(A)', from: 'p.MA' },
      { key: 'MB', label: 'Mr(B)', from: 'p.MB' },
      { key: 'MC', label: 'Mr(C)', from: 'p.MC' },
      { key: 'MD', label: 'Mr(D)', from: 'n.MD', unit: 'g/mol', decimals: 1 },
    ],
    // D must be a real substance, and C a sizeable share of the products.
    constraint: (v) => v.MD! > 0.015 && v.answer! > 0.2 && v.answer! < 0.95,
    reference: [
      { id: 'want', label: 'Mass of desired product', op: 'scale', inputs: ['g.MC'], coef: 2 },
      { id: 'all', label: 'Total mass of reactants', op: 'sum', inputs: ['g.MA', 'g.MB'], coefs: [1, 2] },
      { id: 'AE', label: 'Atom economy', op: 'div', inputs: ['n.want', 'n.all'] },
    ],
    answer: { node: 'AE', label: 'Atom economy', unit: '%' },
    misconceptions: [
      {
        reference: [
          { id: 'all', op: 'sum', inputs: ['g.MA', 'g.MB'], coefs: [1, 1] },
          { id: 'AE', op: 'div', inputs: ['g.MC', 'n.all'] },
        ],
        answer: 'AE',
        message: 'Use the equation’s coefficients: 2 × Mr(C) over Mr(A) + 2 × Mr(B).',
      },
      {
        reference: [
          { id: 'want', op: 'scale', inputs: ['g.MC'], coef: 2 },
          { id: 'AE', op: 'div', inputs: ['n.want', 'g.MD'] },
        ],
        answer: 'AE',
        message:
          'Atom economy compares the desired product with all the reactants (equivalently, all the products), not with the by-product.',
      },
    ],
    wordings: [
      'Product C is made by the reaction $\\ce{A + 2B -> 2C + D}$. The relative formula masses are A {MA}, B {MB}, C {MC} and D {MD}. Calculate the percentage atom economy for making C.',
      'For $\\ce{A + 2B -> 2C + D}$ ($M_\\mathrm{r}$: A {MA}, B {MB}, C {MC}, D {MD}), what is the atom economy of the process if C is the only useful product?',
    ],
    approachText: 'Balanced equation with relative formula masses of every species; C is the desired product.',
    explanation:
      '$\\text{Atom economy} = (\\text{mass of desired product} \\div \\text{total mass of reactants}) \\times 100$, using the coefficients: $2M_\\mathrm{r}(\\mathrm{C}) \\div [M_\\mathrm{r}(\\mathrm{A}) + 2M_\\mathrm{r}(\\mathrm{B})]$. Because mass is conserved, the bottom line also equals $2M_\\mathrm{r}(\\mathrm{C}) + M_\\mathrm{r}(\\mathrm{D})$.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-titration-diprotic',
    topic: 'stoich',
    title: 'Titration: sodium hydroxide against sulfuric acid',
    difficulty: 1,
    params: {
      Vb: { unit: 'cm3', choices: [20, 25], decimals: 1 },
      ca: { unit: 'mol/dm3', min: 0.05, max: 0.15, decimals: 3 },
      Va: { unit: 'cm3', min: 15, max: 35, decimals: 2 },
    },
    given: [
      { key: 'Vb', label: 'V(NaOH)', from: 'p.Vb' },
      { key: 'ca', label: 'c(H₂SO₄)', from: 'p.ca' },
      { key: 'Va', label: 'titre of H₂SO₄', from: 'p.Va' },
    ],
    reference: [
      { id: 'na', label: 'n(H₂SO₄)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.ca', V: 'g.Va' } },
      { id: 'nb', label: 'n(NaOH)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.na', a: '#1', b: '#2' } },
      { id: 'cb', label: 'c(NaOH)', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.nb', V: 'g.Vb' } },
    ],
    answer: { node: 'cb', label: 'c(NaOH)', unit: 'mol/dm3' },
    misconceptions: [
      {
        reference: [
          { id: 'na', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.ca', V: 'g.Va' } },
          { id: 'cb', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.na', V: 'g.Vb' } },
        ],
        answer: 'cb',
        message: 'H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O: each mole of sulfuric acid neutralises two moles of NaOH.',
      },
    ],
    wordings: [
      '{Vb} of sodium hydroxide solution was titrated with {ca} sulfuric acid. The mean titre was {Va}. Calculate the concentration of the sodium hydroxide.',
      'A {Vb} portion of $\\ce{NaOH(aq)}$ needed {Va} of {ca} $\\ce{H2SO4}$ for neutralisation. Find the concentration of the NaOH.',
    ],
    approachText: 'Titration of a base of unknown concentration with a diprotic acid of known concentration.',
    explanation:
      '$n(\\ce{H2SO4}) = c \\times V$ (volume in $\\mathrm{dm^3}$). The equation $\\ce{H2SO4 + 2NaOH -> Na2SO4 + 2H2O}$ gives $n(\\ce{NaOH}) = 2n(\\ce{H2SO4})$. Then $c(\\ce{NaOH}) = n \\div V(\\ce{NaOH})$.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-back-titration',
    topic: 'stoich',
    title: 'Back titration: purity of calcium carbonate',
    difficulty: 3,
    params: {
      mS: { unit: 'g', min: 0.6, max: 1.5, decimals: 3 },
      purity: { unit: '%', min: 85, max: 99 },
      VH: { unit: 'cm3', choices: [50], decimals: 1 },
      cH: { unit: 'mol/dm3', choices: [1.0], decimals: 2 },
      // 1.00 mol dm⁻³ keeps the titre between about 20 and 40 cm³: it must fit in one 50 cm³ burette.
      cN: { unit: 'mol/dm3', choices: [1.0], decimals: 2 },
      M: { unit: 'g/mol', choices: [100.1], decimals: 1 },
    },
    setup: [
      { id: 'mC', op: 'mul', inputs: ['p.mS', 'p.purity'] },
      { id: 'nC', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mC', M: 'p.M' } },
      { id: 'nR', op: 'scale', inputs: ['n.nC'], coef: 2 },
      { id: 'n0', formula: 'concentration', solveFor: 'n', inputs: { c: 'p.cH', V: 'p.VH' } },
      { id: 'nX', op: 'sub', inputs: ['n.n0', 'n.nR'] },
      { id: 'VN', formula: 'concentration', solveFor: 'V', inputs: { n: 'n.nX', c: 'p.cN' } },
    ],
    given: [
      { key: 'mS', label: 'm(sample)', from: 'p.mS' },
      { key: 'VH', label: 'V(HCl)', from: 'p.VH' },
      { key: 'cH', label: 'c(HCl)', from: 'p.cH' },
      { key: 'cN', label: 'c(NaOH)', from: 'p.cN' },
      { key: 'VN', label: 'titre of NaOH', from: 'n.VN', unit: 'cm3', decimals: 2 },
      { key: 'M', label: 'M(CaCO₃)', from: 'p.M' },
    ],
    reference: [
      { id: 'n0', label: 'n(HCl) added', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cH', V: 'g.VH' } },
      { id: 'nX', label: 'n(HCl) left over = n(NaOH)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cN', V: 'g.VN' } },
      { id: 'nR', label: 'n(HCl) that reacted with CaCO₃', op: 'sub', inputs: ['n.n0', 'n.nX'] },
      { id: 'nC', label: 'n(CaCO₃)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nR', a: '#2', b: '#1' } },
      { id: 'mC', label: 'm(CaCO₃)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nC', M: 'g.M' } },
      { id: 'P', label: 'Purity', op: 'div', inputs: ['n.mC', 'g.mS'] },
    ],
    answer: { node: 'P', label: 'Percentage purity', unit: '%' },
    misconceptions: [
      {
        reference: [
          { id: 'n0', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cH', V: 'g.VH' } },
          { id: 'nX', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cN', V: 'g.VN' } },
          { id: 'nR', op: 'sub', inputs: ['n.n0', 'n.nX'] },
          { id: 'mC', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nR', M: 'g.M' } },
          { id: 'P', op: 'div', inputs: ['n.mC', 'g.mS'] },
        ],
        answer: 'P',
        message: 'CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂: halve the moles of HCl that reacted to get moles of CaCO₃.',
      },
      {
        reference: [
          { id: 'nX', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cN', V: 'g.VN' } },
          { id: 'nC', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nX', a: '#2', b: '#1' } },
          { id: 'mC', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nC', M: 'g.M' } },
          { id: 'P', op: 'div', inputs: ['n.mC', 'g.mS'] },
        ],
        answer: 'P',
        message:
          'The NaOH measures the HCl left over. The HCl that reacted with the carbonate is the amount added minus the amount left over.',
      },
    ],
    wordings: [
      'A {mS} sample of impure calcium carbonate was added to {VH} of {cH} hydrochloric acid (an excess). When the reaction was complete, the remaining acid needed {VN} of {cN} sodium hydroxide for neutralisation. Calculate the percentage purity of the calcium carbonate. $M(\\ce{CaCO3}) = {M}$.',
      'Limestone ({mS}) was dissolved in {VH} of {cH} HCl. The excess HCl was titrated with {cN} NaOH, needing {VN}. Assuming the impurities do not react with acid, find the percentage by mass of $\\ce{CaCO3}$ in the limestone ($M = {M}$).',
    ],
    approachText: 'Back titration: excess acid added to a carbonate, then the leftover acid titrated with alkali.',
    explanation:
      '$n(\\ce{HCl})$ added $= cV$. The NaOH titre gives the HCl left over (1 : 1). The difference is the HCl that reacted, and $\\ce{CaCO3 + 2HCl -> CaCl2 + H2O + CO2}$ halves it to $n(\\ce{CaCO3})$. Multiply by $M$ for the mass, then divide by the sample mass.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-gas-volume',
    topic: 'stoich',
    title: 'Volume of gas from a reacting mass',
    difficulty: 2,
    params: {
      m: { unit: 'g', min: 0.5, max: 5, sig: 3 },
      M: { unit: 'g/mol', choices: [100.1], decimals: 1 },
      T: { unit: 'K', min: 290, max: 305, decimals: 0 },
      p: { unit: 'Pa', min: 98000, max: 103000, sig: 3 },
    },
    given: [
      { key: 'm', label: 'm(CaCO₃)', from: 'p.m' },
      { key: 'M', label: 'M(CaCO₃)', from: 'p.M' },
      { key: 'T', label: 'T', from: 'p.T' },
      { key: 'p', label: 'p', from: 'p.p' },
    ],
    reference: [
      { id: 'n', label: 'n(CaCO₃) = n(CO₂)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
      { id: 'V', label: 'V(CO₂)', formula: 'ideal-gas', solveFor: 'V', inputs: { p: 'g.p', n: 'n.n', T: 'g.T' } },
    ],
    answer: { node: 'V', label: 'V(CO₂)', unit: 'cm3' },
    wordings: [
      'Calcium carbonate decomposes on heating: $\\ce{CaCO3 -> CaO + CO2}$. Calculate the volume, in $\\mathrm{cm^3}$, of carbon dioxide formed from {m} of $\\ce{CaCO3}$ ($M = {M}$), measured at {T} and {p}.',
      'What volume of $\\ce{CO2}$ is released when {m} of calcium carbonate ($M = {M}$) is heated strongly? Measure the gas at {p} and {T}.',
    ],
    approachText: 'Mass of a carbonate decomposed; find the volume of gas at a stated temperature and pressure.',
    explanation:
      '$n(\\ce{CO2}) = n(\\ce{CaCO3}) = m/M$ (1 : 1). Then $V = nRT/p$. In SI units $p$ is in Pa and $V$ comes out in $\\mathrm{m^3}$; multiply by $10^6$ for $\\mathrm{cm^3}$.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-mr-volatile-liquid',
    topic: 'stoich',
    title: 'Relative molecular mass of a volatile liquid',
    difficulty: 2,
    params: {
      V: { unit: 'cm3', min: 60, max: 150, decimals: 1 },
      T: { unit: 'K', min: 350, max: 380, decimals: 0 },
      p: { unit: 'Pa', min: 99000, max: 103000, sig: 3 },
      Mtrue: { unit: 'g/mol', min: 46, max: 150 },
    },
    setup: [
      { id: 'n', formula: 'ideal-gas', solveFor: 'n', inputs: { p: 'p.p', V: 'p.V', T: 'p.T' } },
      { id: 'm', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'p.Mtrue' } },
    ],
    given: [
      { key: 'm', label: 'm(liquid)', from: 'n.m', unit: 'g', decimals: 3 },
      { key: 'V', label: 'V(vapour)', from: 'p.V' },
      { key: 'T', label: 'T', from: 'p.T' },
      { key: 'p', label: 'p', from: 'p.p' },
    ],
    reference: [
      { id: 'n', label: 'n(vapour)', formula: 'ideal-gas', solveFor: 'n', inputs: { p: 'g.p', V: 'g.V', T: 'g.T' } },
      { id: 'M', label: 'M', formula: 'moles-mass', solveFor: 'M', inputs: { m: 'g.m', n: 'n.n' } },
    ],
    answer: { node: 'M', label: 'M', unit: 'g/mol' },
    wordings: [
      'A sample of a volatile liquid with mass {m} was injected into a gas syringe and vaporised. The vapour occupied {V} at {T} and {p}. Calculate the relative molecular mass of the liquid.',
      '{m} of a liquid evaporates completely to give {V} of vapour at {T} and {p}. Find its $M_\\mathrm{r}$.',
    ],
    approachText: 'Mass of a liquid and the volume of its vapour at known temperature and pressure.',
    explanation:
      '$n = pV/RT$, with $p$ in Pa, $V$ in $\\mathrm{m^3}$ and $T$ in K. Then $M = m/n$; $M_\\mathrm{r}$ is the same number without units.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-water-of-crystallisation',
    topic: 'stoich',
    title: 'Water of crystallisation',
    difficulty: 2,
    params: {
      mh: { unit: 'g', min: 2, max: 6, decimals: 2 },
      Mh: { unit: 'g/mol', choices: [246.4], decimals: 1 },
      Ma: { unit: 'g/mol', choices: [120.4], decimals: 1 },
      Mw: { unit: 'g/mol', choices: [18.0], decimals: 1 },
    },
    setup: [
      { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'p.mh', M: 'p.Mh' } },
      { id: 'ma', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'p.Ma' } },
    ],
    given: [
      { key: 'mh', label: 'm(hydrated salt)', from: 'p.mh' },
      { key: 'ma', label: 'm(after heating)', from: 'n.ma', unit: 'g', decimals: 2 },
      { key: 'Ma', label: 'M(MgSO₄)', from: 'p.Ma' },
      { key: 'Mw', label: 'M(H₂O)', from: 'p.Mw' },
    ],
    reference: [
      { id: 'mw', label: 'm(water lost)', op: 'sub', inputs: ['g.mh', 'g.ma'] },
      { id: 'nw', label: 'n(H₂O)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mw', M: 'g.Mw' } },
      { id: 'na', label: 'n(MgSO₄)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.ma', M: 'g.Ma' } },
      { id: 'x', label: 'x = n(H₂O) ÷ n(MgSO₄)', op: 'div', inputs: ['n.nw', 'n.na'] },
    ],
    answer: { node: 'x', label: 'x', unit: '1' },
    tolerance: 0.02,
    misconceptions: [
      {
        reference: [
          { id: 'mw', op: 'sub', inputs: ['g.mh', 'g.ma'] },
          { id: 'nw', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mw', M: 'g.Mw' } },
          { id: 'na', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mh', M: 'g.Ma' } },
          { id: 'x', op: 'div', inputs: ['n.nw', 'n.na'] },
        ],
        answer: 'x',
        message: 'The moles of MgSO₄ come from the anhydrous mass left after heating, not the starting mass of the hydrate.',
      },
    ],
    wordings: [
      'A student heated {mh} of hydrated magnesium sulfate, $\\ce{MgSO4}{\\cdot}x\\ce{H2O}$, to constant mass. The anhydrous $\\ce{MgSO4}$ left weighed {ma}. Calculate $x$. $M(\\ce{MgSO4}) = {Ma}$, $M(\\ce{H2O}) = {Mw}$.',
      'Heating {mh} of $\\ce{MgSO4}{\\cdot}x\\ce{H2O}$ drove off all the water, leaving {ma} of $\\ce{MgSO4}$. Using $M(\\ce{MgSO4}) = {Ma}$ and $M(\\ce{H2O}) = {Mw}$, find the value of $x$.',
    ],
    approachText: 'Mass of a hydrated salt before and after heating to constant mass.',
    explanation:
      'Mass of water lost $=$ mass before $-$ mass after. Convert both the water and the anhydrous salt to moles; $x$ is their ratio. Heating to constant mass makes sure all the water has gone.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-standard-solution-dilution',
    topic: 'stoich',
    title: 'Making and diluting a standard solution',
    difficulty: 2,
    params: {
      m: { unit: 'g', min: 1, max: 3, decimals: 3 },
      M: { unit: 'g/mol', choices: [106.0], decimals: 1 },
      Vf: { unit: 'cm3', choices: [250], decimals: 1 },
      V1: { unit: 'cm3', choices: [10, 25], decimals: 1 },
      V2: { unit: 'cm3', choices: [100, 250], decimals: 1 },
    },
    given: [
      { key: 'm', label: 'm(Na₂CO₃)', from: 'p.m' },
      { key: 'M', label: 'M(Na₂CO₃)', from: 'p.M' },
      { key: 'Vf', label: 'volumetric flask', from: 'p.Vf' },
      { key: 'V1', label: 'portion taken', from: 'p.V1' },
      { key: 'V2', label: 'diluted to', from: 'p.V2' },
    ],
    reference: [
      { id: 'n', label: 'n(Na₂CO₃)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
      { id: 'c1', label: 'c of the standard solution', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.n', V: 'g.Vf' } },
      { id: 'c2', label: 'c after dilution', formula: 'dilution', solveFor: 'c2', inputs: { c1: 'n.c1', V1: 'g.V1', V2: 'g.V2' } },
    ],
    answer: { node: 'c2', label: 'c(diluted)', unit: 'mol/dm3' },
    misconceptions: [
      {
        reference: [
          { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'c1', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.n', V: 'g.Vf' } },
        ],
        answer: 'c1',
        message: 'That is the concentration in the flask. The portion was then diluted, which lowers it by V₁/V₂.',
      },
    ],
    wordings: [
      '{m} of anhydrous sodium carbonate ($M = {M}$) was dissolved and made up to {Vf} in a volumetric flask. A {V1} portion was then diluted to {V2} with distilled water. Calculate the concentration of the diluted solution.',
      'A standard solution was made by dissolving {m} of $\\ce{Na2CO3}$ ($M = {M}$) in water and making it up to {Vf}. {V1} of it was transferred to another volumetric flask and made up to {V2}. What is the final concentration?',
    ],
    approachText: 'Standard solution made from a weighed solid, then a portion diluted.',
    explanation:
      '$n = m/M$; $c = n/V$ with $V$ in $\\mathrm{dm^3}$. Diluting a portion: $c_2 = c_1V_1/V_2$ (the moles in the portion are unchanged).',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-number-of-atoms',
    topic: 'stoich',
    title: 'Number of atoms in a mass of compound',
    difficulty: 1,
    params: {
      m: { unit: 'g', min: 0.5, max: 50, sig: 3, log: true },
      M: { unit: 'g/mol', choices: [30.0], decimals: 1 },
    },
    given: [
      { key: 'm', label: 'm(C₂H₆)', from: 'p.m' },
      { key: 'M', label: 'M(C₂H₆)', from: 'p.M' },
    ],
    reference: [
      { id: 'n', label: 'n(C₂H₆)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
      { id: 'N', label: 'Molecules', formula: 'particles', solveFor: 'N', inputs: { n: 'n.n' } },
      { id: 'H', label: 'H atoms (6 per molecule)', op: 'scale', inputs: ['n.N'], coef: 6 },
    ],
    answer: { node: 'H', label: 'Number of H atoms', unit: '1' },
    misconceptions: [
      {
        reference: [
          { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'N', formula: 'particles', solveFor: 'N', inputs: { n: 'n.n' } },
        ],
        answer: 'N',
        message: 'That is the number of molecules. Each C₂H₆ molecule contains six hydrogen atoms.',
      },
    ],
    wordings: [
      'Calculate the number of hydrogen atoms in {m} of ethane, $\\ce{C2H6}$ ($M = {M}$). Use the Avogadro constant, $6.022 \\times 10^{23}\\,\\mathrm{mol^{-1}}$.',
      'How many hydrogen atoms are there in {m} of ethane ($\\ce{C2H6}$, $M = {M}$)?',
    ],
    approachText: 'Mass of a molecular compound; count the atoms of one element in it.',
    explanation: '$n = m/M$, then $\\text{molecules} = n \\times N_\\mathrm{A}$. Each ethane molecule has six H atoms, so multiply by 6.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-empirical-formula',
    topic: 'stoich',
    title: 'Empirical formula from the masses of each element',
    difficulty: 2,
    params: {
      x: { unit: '1', choices: [1, 2, 3, 4, 5] },
      y: { unit: '1', choices: [2, 4, 6, 8, 10, 12] },
      s: { unit: 'g', min: 1, max: 10, sig: 3 },
      MC: { unit: 'g/mol', choices: [12.0], decimals: 1 },
      MH: { unit: 'g/mol', choices: [1.0], decimals: 1 },
      MO: { unit: 'g/mol', choices: [16.0], decimals: 1 },
    },
    setup: [
      // A compound CxHyO: the mass of each element in a sample of mass s.
      { id: 'cx', op: 'mul', inputs: ['p.x', 'p.MC'] },
      { id: 'hy', op: 'mul', inputs: ['p.y', 'p.MH'] },
      { id: 'Mr', op: 'sum', inputs: ['n.cx', 'n.hy', 'p.MO'], coefs: [1, 1, 1] },
      { id: 'units', op: 'div', inputs: ['p.s', 'n.Mr'] },
      { id: 'mC', op: 'mul', inputs: ['n.units', 'n.cx'] },
      { id: 'mH', op: 'mul', inputs: ['n.units', 'n.hy'] },
      { id: 'mO', op: 'mul', inputs: ['n.units', 'p.MO'] },
    ],
    given: [
      { key: 'mC', label: 'm(C)', from: 'n.mC', unit: 'g', sig: 3 },
      { key: 'mH', label: 'm(H)', from: 'n.mH', unit: 'g', sig: 3 },
      { key: 'mO', label: 'm(O)', from: 'n.mO', unit: 'g', sig: 3 },
      { key: 'MC', label: 'M(C)', from: 'p.MC' },
      { key: 'MH', label: 'M(H)', from: 'p.MH' },
      { key: 'MO', label: 'M(O)', from: 'p.MO' },
    ],
    // A plausible compound: at least one H per C (like phenol), and no more than a saturated CxH(2x+2)O.
    constraint: (v) => {
      const x = v.mC! / 12 / (v.mO! / 16);
      return v.answer! >= x - 0.2 && v.answer! <= 2 * x + 2.2;
    },
    reference: [
      { id: 'nC', label: 'n(C)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mC', M: 'g.MC' } },
      { id: 'nH', label: 'n(H)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mH', M: 'g.MH' } },
      { id: 'nO', label: 'n(O), the smallest', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mO', M: 'g.MO' } },
      { id: 'y', label: 'n(H) ÷ n(O)', op: 'div', inputs: ['n.nH', 'n.nO'] },
    ],
    answer: { node: 'y', label: 'H atoms in the empirical formula', unit: '1' },
    // The ratio from three-figure data is within a few hundredths of a whole number; round it.
    tolerance: { abs: 0.15 },
    misconceptions: [
      {
        reference: [{ id: 'y', op: 'div', inputs: ['g.mH', 'g.mO'] }],
        answer: 'y',
        message: 'That is a ratio of masses. Convert each mass to moles first; the formula is a ratio of atoms.',
      },
      {
        reference: [
          { id: 'nC', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mC', M: 'g.MC' } },
          { id: 'nO', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mO', M: 'g.MO' } },
          { id: 'y', op: 'div', inputs: ['n.nC', 'n.nO'] },
        ],
        answer: 'y',
        message: 'That is the number of carbon atoms. The question asks for hydrogen.',
      },
    ],
    wordings: [
      'An organic compound contains only carbon, hydrogen and oxygen. A sample contains {mC} of carbon, {mH} of hydrogen and {mO} of oxygen. Its empirical formula has one oxygen atom. How many hydrogen atoms does the empirical formula contain? $M(\\ce{C}) = {MC}$, $M(\\ce{H}) = {MH}$, $M(\\ce{O}) = {MO}$.',
      'Analysis of a compound of C, H and O found {mC} C, {mH} H and {mO} O. Work out its empirical formula, $\\mathrm{C}_x\\mathrm{H}_y\\mathrm{O}$, and give $y$. Use $M(\\ce{C}) = {MC}$, $M(\\ce{H}) = {MH}$ and $M(\\ce{O}) = {MO}$.',
    ],
    approachText: 'Mass of each element in a compound of C, H and O; find its empirical formula.',
    explanation:
      'Convert each mass to moles ($n = m/M$), divide every amount by the smallest (here oxygen), and round to whole numbers. The Table in + Operation does this in one go: a row of masses, a row of molar masses, $n = m/M$, $\\div$ smallest, then Round.',
    levels: ['alevel'],
    reviewed: false,
  },
];
