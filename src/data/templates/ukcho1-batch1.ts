import type { CalcTemplate } from '@/engine/template';

/**
 * UKChO Round 1, first batch: deduction from analytical data, redox titrations, solubility,
 * kinetics beyond A-level, the links between E°, ΔG° and K, and a solution-enthalpy cycle.
 */
export const ukcho1Batch1Templates: CalcTemplate[] = [
  {
    id: 'calc-r1-combustion-analysis',
    topic: 'stoich',
    title: 'Oxygen content from combustion analysis',
    difficulty: 3,
    params: {
      nc: { unit: '1', choices: [2, 3, 4, 5, 6], decimals: 0 },
      // Rings and double bonds: H = 2C + 2 − 2u, so no formula has more hydrogen than carbon can hold.
      u: { unit: '1', choices: [0, 1, 2], decimals: 0 },
      no: { unit: '1', choices: [1, 2, 3], decimals: 0 },
      m: { unit: 'g', min: 0.1, max: 0.4, decimals: 4 },
    },
    masses: { MC: 'C', MH: 'H', MO: 'O', MCO2: 'CO2', MH2O: 'H2O' },
    setup: [
      { id: 'nh', op: 'sum', inputs: ['p.nc', 'p.u', '#2'], coefs: [2, -2, 1] },
      { id: 'a', op: 'mul', inputs: ['p.nc', 'p.MC'] },
      { id: 'b', op: 'mul', inputs: ['n.nh', 'p.MH'] },
      { id: 'c', op: 'mul', inputs: ['p.no', 'p.MO'] },
      { id: 'M', op: 'sum', inputs: ['n.a', 'n.b', 'n.c'], coefs: [1, 1, 1] },
      { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'p.m', M: 'n.M' } },
      { id: 'nCO2', op: 'mul', inputs: ['n.n', 'p.nc'] },
      { id: 'mCO2', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nCO2', M: 'p.MCO2' } },
      { id: 'nH', op: 'mul', inputs: ['n.n', 'n.nh'] },
      { id: 'nH2O', op: 'scale', inputs: ['n.nH'], coef: 0.5 },
      { id: 'mH2O', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nH2O', M: 'p.MH2O' } },
    ],
    given: [
      { key: 'm', label: 'm(sample)', from: 'p.m' },
      { key: 'mCO2', label: 'm(CO₂)', from: 'n.mCO2', unit: 'g', decimals: 4 },
      { key: 'mH2O', label: 'm(H₂O)', from: 'n.mH2O', unit: 'g', decimals: 4 },
    ],
    reference: [
      { id: 'nC', label: 'n(C) = n(CO₂)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mCO2', M: 'g.MCO2' } },
      { id: 'mC', label: 'm(C)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nC', M: 'g.MC' } },
      { id: 'nW', label: 'n(H₂O)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mH2O', M: 'g.MH2O' } },
      { id: 'nH', label: 'n(H) = 2n(H₂O)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nW', a: '#1', b: '#2' } },
      { id: 'mH', label: 'm(H)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nH', M: 'g.MH' } },
      { id: 'mO', label: 'm(O) by difference', op: 'sum', inputs: ['g.m', 'n.mC', 'n.mH'], coefs: [1, -1, -1] },
      { id: 'P', label: 'O by mass', op: 'div', inputs: ['n.mO', 'g.m'] },
    ],
    answer: { node: 'P', label: 'O by mass', unit: '%' },
    // The mass of oxygen is a small difference: masses to 3 figures move it by up to 2.5%.
    tolerance: 0.03,
    // With little hydrogen beside the oxygen, forgetting that water has two H would hardly show.
    constraint: (v) => (0.056 * v.mH2O!) / (v.answer! * v.m!) > 0.05,
    misconceptions: [
      {
        reference: [
          { id: 'nC', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mCO2', M: 'g.MCO2' } },
          { id: 'mC', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nC', M: 'g.MC' } },
          { id: 'nW', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mH2O', M: 'g.MH2O' } },
          { id: 'mH', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nW', M: 'g.MH' } },
          { id: 'mO', op: 'sum', inputs: ['g.m', 'n.mC', 'n.mH'], coefs: [1, -1, -1] },
          { id: 'P', op: 'div', inputs: ['n.mO', 'g.m'] },
        ],
        answer: 'P',
        message: 'Each H₂O contains two hydrogen atoms: n(H) = 2 × n(H₂O).',
      },
    ],
    wordings: [
      'Complete combustion of {m} of an organic compound containing only C, H and O gave {mCO2} of $\\ce{CO2}$ and {mH2O} of $\\ce{H2O}$. Calculate the percentage by mass of oxygen in the compound.',
      'A {m} sample of a C, H, O compound burns completely to give {mCO2} of carbon dioxide and {mH2O} of water. What percentage of its mass is oxygen?',
    ],
    approachText: 'Combustion analysis of a C, H, O compound; oxygen is found by difference.',
    explanation:
      'All the carbon ends up in $\\ce{CO2}$ and all the hydrogen in $\\ce{H2O}$. $n(\\ce{C}) = n(\\ce{CO2})$ and $n(\\ce{H}) = 2n(\\ce{H2O})$; convert each to a mass. Oxygen is what is left: $m(\\ce{O}) = m(\\text{sample}) - m(\\ce{C}) - m(\\ce{H})$. The same data give the empirical formula from the mole ratio C : H : O.',
    levels: ['ukcho1'],
    reviewed: false,
  },
  {
    id: 'calc-r1-permanganate-iron',
    topic: 'stoich',
    title: 'Iron in a tablet by permanganate titration',
    difficulty: 3,
    params: {
      m: { unit: 'g', min: 0.8, max: 1.2, decimals: 3 },
      frac: { unit: '1', min: 0.12, max: 0.18 },
      c: { unit: 'mol/dm3', choices: [0.002], sig: 3 },
      Vf: { unit: 'cm3', choices: [250], decimals: 1 },
      Va: { unit: 'cm3', choices: [25], decimals: 2 },
    },
    masses: { M: 'Fe' },
    setup: [
      { id: 'mFe', op: 'mul', inputs: ['p.m', 'p.frac'] },
      { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mFe', M: 'p.M' } },
      { id: 'nal', op: 'scale', inputs: ['n.n'], coef: 0.1 },
      { id: 'nMn', op: 'scale', inputs: ['n.nal'], coef: 0.2 },
      { id: 'V', formula: 'concentration', solveFor: 'V', inputs: { n: 'n.nMn', c: 'p.c' } },
    ],
    given: [
      { key: 'm', label: 'm(tablet)', from: 'p.m' },
      { key: 'Vf', label: 'made up to', from: 'p.Vf' },
      { key: 'Va', label: 'portion titrated', from: 'p.Va' },
      { key: 'c', label: 'c(KMnO₄)', from: 'p.c' },
      { key: 'V', label: 'titre', from: 'n.V', unit: 'cm3', decimals: 2 },
    ],
    reference: [
      { id: 'nMn', label: 'n(MnO₄⁻)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
      { id: 'nFe', label: 'n(Fe²⁺) in the portion', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nMn', a: '#1', b: '#5' } },
      { id: 'ratio', label: 'Flask volume ÷ portion', op: 'div', inputs: ['g.Vf', 'g.Va'] },
      { id: 'nAll', label: 'n(Fe²⁺) in the tablet', op: 'mul', inputs: ['n.nFe', 'n.ratio'] },
      { id: 'mFe', label: 'm(Fe)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nAll', M: 'g.M' } },
      { id: 'P', label: 'Fe by mass', op: 'div', inputs: ['n.mFe', 'g.m'] },
    ],
    answer: { node: 'P', label: 'Fe by mass', unit: '%' },
    misconceptions: [
      {
        reference: [
          { id: 'nMn', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
          { id: 'ratio', op: 'div', inputs: ['g.Vf', 'g.Va'] },
          { id: 'nAll', op: 'mul', inputs: ['n.nMn', 'n.ratio'] },
          { id: 'mFe', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nAll', M: 'g.M' } },
          { id: 'P', op: 'div', inputs: ['n.mFe', 'g.m'] },
        ],
        answer: 'P',
        message: 'MnO₄⁻ + 8H⁺ + 5Fe²⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O: each permanganate oxidises five Fe²⁺.',
      },
      {
        reference: [
          { id: 'nMn', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
          { id: 'nFe', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nMn', a: '#1', b: '#5' } },
          { id: 'mFe', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nFe', M: 'g.M' } },
          { id: 'P', op: 'div', inputs: ['n.mFe', 'g.m'] },
        ],
        answer: 'P',
        message: 'Only one portion of the solution was titrated: scale up by the flask volume ÷ the portion volume.',
      },
    ],
    wordings: [
      'An iron tablet of mass {m} was dissolved in dilute sulfuric acid and made up to {Vf}. A {Va} portion needed {V} of {c} potassium manganate(VII) to reach the end point. Calculate the percentage by mass of iron in the tablet.',
      'A {m} iron supplement was dissolved in acid (all the iron as $\\ce{Fe^2+}$) and made up to {Vf}. Titrating {Va} portions with {c} $\\ce{KMnO4}$ gave a mean titre of {V}. Find the percentage of iron by mass.',
    ],
    approachText: 'Fe²⁺ titrated with acidified permanganate; one portion of a made-up solution titrated.',
    explanation:
      '$n(\\ce{MnO4-}) = cV$. The half-equations ($\\ce{MnO4-}$ gains $5\\ce{e-}$, $\\ce{Fe^2+}$ loses $1\\ce{e-}$) give $n(\\ce{Fe^2+}) = 5n(\\ce{MnO4-})$ in the portion. Multiply by $\\text{flask volume} \\div \\text{portion volume}$ for the whole tablet, then convert to a mass and a percentage.',
    levels: ['ukcho1'],
    reviewed: false,
  },
  {
    id: 'calc-r1-iodometric-copper',
    topic: 'stoich',
    title: 'Copper(II) by iodometric titration',
    difficulty: 2,
    params: {
      Va: { unit: 'cm3', choices: [10, 20, 25], decimals: 2 },
      cCu: { unit: 'mol/dm3', min: 0.05, max: 0.15 },
      cs: { unit: 'mol/dm3', choices: [0.1], decimals: 3 },
    },
    setup: [
      { id: 'nCu', formula: 'concentration', solveFor: 'n', inputs: { c: 'p.cCu', V: 'p.Va' } },
      { id: 'V', formula: 'concentration', solveFor: 'V', inputs: { n: 'n.nCu', c: 'p.cs' } },
    ],
    given: [
      { key: 'Va', label: 'V(Cu²⁺ solution)', from: 'p.Va' },
      { key: 'cs', label: 'c(S₂O₃²⁻)', from: 'p.cs' },
      { key: 'Vt', label: 'titre', from: 'n.V', unit: 'cm3', decimals: 2 },
    ],
    constraint: (v) => v.Vt! > 8e-6 && v.Vt! < 45e-6,
    reference: [
      { id: 'nS', label: 'n(S₂O₃²⁻)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cs', V: 'g.Vt' } },
      { id: 'nI2', label: 'n(I₂)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nS', a: '#2', b: '#1' } },
      { id: 'nCu', label: 'n(Cu²⁺)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nI2', a: '#1', b: '#2' } },
      { id: 'c', label: 'c(Cu²⁺)', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.nCu', V: 'g.Va' } },
    ],
    answer: { node: 'c', label: 'c(Cu²⁺)', unit: 'mol/dm3' },
    misconceptions: [
      {
        reference: [
          { id: 'nS', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cs', V: 'g.Vt' } },
          { id: 'nI2', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nS', a: '#2', b: '#1' } },
          { id: 'c', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.nI2', V: 'g.Va' } },
        ],
        answer: 'c',
        message: 'Two Cu²⁺ make one I₂ (2Cu²⁺ + 4I⁻ → 2CuI + I₂), so n(Cu²⁺) = 2n(I₂) = n(S₂O₃²⁻).',
      },
    ],
    wordings: [
      'Excess potassium iodide was added to {Va} of a copper(II) sulfate solution: $\\ce{2Cu^2+ + 4I- -> 2CuI + I2}$. The iodine released needed {Vt} of {cs} sodium thiosulfate: $\\ce{I2 + 2S2O3^2- -> 2I- + S4O6^2-}$. Calculate the concentration of $\\ce{Cu^2+}$.',
      'In an iodometric titration, {Va} of $\\ce{Cu^2+(aq)}$ was treated with excess KI, and the $\\ce{I2}$ formed was titrated with {cs} $\\ce{Na2S2O3}$, needing {Vt}. Find $[\\ce{Cu^2+}]$ in the original solution.',
    ],
    approachText: 'Copper(II) releases iodine from iodide; the iodine is titrated with thiosulfate.',
    explanation:
      '$n(\\ce{S2O3^2-}) = cV$. Each $\\ce{I2}$ needs two thiosulfate, and each $\\ce{I2}$ came from two $\\ce{Cu^2+}$, so the twos cancel: $n(\\ce{Cu^2+}) = n(\\ce{S2O3^2-})$. Divide by the volume of copper solution.',
    levels: ['ukcho1'],
    reviewed: false,
  },
  {
    id: 'calc-r1-ksp-from-mass-solubility',
    topic: 'equilibrium',
    title: 'Ksp from a solubility in g dm⁻³',
    difficulty: 2,
    params: {
      typical: { unit: 'g/dm3', min: 0.01, max: 2, sig: 3 },
      // Solubility varies with temperature.
      vary: { unit: '1', min: 0.7, max: 1.3, sig: 3 },
    },
    variants: [
      { words: { name: 'calcium fluoride', formula: '$\\ce{CaF2}$' }, masses: { M: 'CaF2' }, set: { typical: 0.016 } },
      { words: { name: 'strontium fluoride', formula: '$\\ce{SrF2}$' }, masses: { M: 'SrF2' }, set: { typical: 0.12 } },
      { words: { name: 'barium fluoride', formula: '$\\ce{BaF2}$' }, masses: { M: 'BaF2' }, set: { typical: 1.6 } },
      { words: { name: 'magnesium fluoride', formula: '$\\ce{MgF2}$' }, masses: { M: 'MgF2' }, set: { typical: 0.13 } },
      { words: { name: 'lead(II) fluoride', formula: '$\\ce{PbF2}$' }, masses: { M: 'PbF2' }, set: { typical: 0.47 } },
      { words: { name: 'lead(II) iodide', formula: '$\\ce{PbI2}$' }, masses: { M: 'PbI2' }, set: { typical: 0.76 } },
    ],
    setup: [{ id: 'rho', op: 'mul', inputs: ['p.typical', 'p.vary'] }],
    given: [{ key: 'rho', label: 'solubility', from: 'n.rho', unit: 'g/dm3', sig: 3 }],
    reference: [
      { id: 's', label: 'Molar solubility', formula: 'mass-concentration', solveFor: 'c', inputs: { rho: 'g.rho', M: 'g.M' } },
      { id: 'K', label: 'Ksp = 4s³', formula: 'ksp-solubility', solveFor: 'Ksp', inputs: { s: 'n.s', x: '#1', y: '#2' } },
    ],
    answer: { node: 'K', label: 'Ksp', unit: '1' },
    // The solubility is cubed, and so is its rounding.
    tolerance: 0.02,
    misconceptions: [
      {
        reference: [
          { id: 's', formula: 'mass-concentration', solveFor: 'c', inputs: { rho: 'g.rho', M: 'g.M' } },
          { id: 'K', formula: 'ksp-solubility', solveFor: 'Ksp', inputs: { s: 'n.s', x: '#1', y: '#1' } },
        ],
        answer: 'K',
        message: 'MX₂ ⇌ M²⁺ + 2X⁻: [X⁻] = 2s, so Ksp = s × (2s)² = 4s³, not s².',
      },
    ],
    wordings: [
      'At a certain temperature the solubility of {name}, {formula}, in water is {rho}. Calculate its solubility product, $K_\\mathrm{sp}$.',
      'A saturated aqueous solution of {formula} contains {rho} of the salt. Find $K_\\mathrm{sp}$ at this temperature.',
    ],
    approachText: 'Mass solubility of an MX₂ salt; find Ksp.',
    explanation:
      'Convert to a molar solubility: $s = (\\mathrm{g\\,dm^{-3}}) \\div M$. Each formula unit, $\\ce{MX2}$, gives one $\\ce{M^2+}$ and two $\\ce{X-}$, so $K_\\mathrm{sp} = [\\ce{M^2+}][\\ce{X-}]^2 = s(2s)^2 = 4s^3$ (with concentrations in $\\mathrm{mol\\,dm^{-3}}$).',
    levels: ['ukcho1'],
    reviewed: false,
  },
  {
    id: 'calc-r1-common-ion',
    topic: 'equilibrium',
    title: 'Solubility with a common ion',
    difficulty: 2,
    params: {
      Ksp: { unit: '1', min: 1.5e-10, max: 1.8e-10, sig: 2 },
      // Below 2 × 10⁻⁴ the approximation s = Ksp ÷ c is close to 1% out.
      cCl: { unit: 'mol/dm3', min: 2e-4, max: 0.1, log: true, sig: 2 },
    },
    given: [
      { key: 'Ksp', label: 'Ksp(AgCl)', from: 'p.Ksp' },
      { key: 'cCl', label: 'c(NaCl)', from: 'p.cCl' },
    ],
    reference: [
      {
        id: 's',
        label: 'Solubility of AgCl',
        formula: 'ice',
        solveFor: 'xi',
        inputs: { K: 'g.Ksp', nu1: '#1', X01: '#0@mol/dm3', nu2: '#1', X02: 'g.cCl' },
      },
    ],
    answer: { node: 's', label: 's(AgCl)', unit: 'mol/dm3' },
    misconceptions: [
      {
        reference: [{ id: 's', formula: 'ksp-solubility', solveFor: 's', inputs: { Ksp: 'g.Ksp', x: '#1', y: '#1' } }],
        answer: 's',
        message: 'That is the solubility in pure water. The chloride already in solution suppresses dissolving: s ≈ Ksp ÷ [Cl⁻].',
      },
    ],
    wordings: [
      '$K_\\mathrm{sp}(\\ce{AgCl}) = {Ksp}$. Calculate the solubility of silver chloride, in $\\mathrm{mol\\,dm^{-3}}$, in {cCl} sodium chloride solution.',
      'How much AgCl ($K_\\mathrm{sp} = {Ksp}$) dissolves, in $\\mathrm{mol\\,dm^{-3}}$, in a solution that is already {cCl} in NaCl?',
    ],
    approachText: 'Sparingly soluble salt dissolving in a solution that already contains one of its ions.',
    explanation:
      '$\\ce{AgCl(s) <=> Ag+ + Cl-}$ with $[\\ce{Ag+}] = s$ and $[\\ce{Cl-}] = c + s$. Then $K_\\mathrm{sp} = s(c + s)$. Because $s$ is tiny compared with $c$, $s \\approx K_\\mathrm{sp} \\div c$: far less than the $\\sqrt{K_\\mathrm{sp}}$ in pure water.',
    levels: ['ukcho1'],
    reviewed: false,
  },
  {
    id: 'calc-r1-second-order-time',
    topic: 'kinetics',
    title: 'Time for a second-order reaction to reach a concentration',
    difficulty: 2,
    params: {
      k: { unit: 'dm3/(mol s)', min: 0.3, max: 0.8, sig: 2 },
      A0: { unit: 'mol/dm3', min: 0.01, max: 0.1, sig: 2 },
      frac: { unit: '1', min: 0.15, max: 0.6 },
    },
    setup: [{ id: 'A', op: 'mul', inputs: ['p.A0', 'p.frac'] }],
    given: [
      { key: 'k', label: 'k', from: 'p.k' },
      { key: 'A0', label: '[NO₂]₀', from: 'p.A0' },
      { key: 'A', label: '[NO₂]', from: 'n.A', unit: 'mol/dm3', sig: 2 },
    ],
    reference: [{ id: 't', label: 't', formula: 'second-order', solveFor: 't', inputs: { A: 'g.A', A0: 'g.A0', k: 'g.k' } }],
    answer: { node: 't', label: 't', unit: 's' },
    wordings: [
      'Nitrogen dioxide decomposes, $\\ce{2NO2 -> 2NO + O2}$, with $-\\mathrm{d}[\\ce{NO2}]/\\mathrm{d}t = k[\\ce{NO2}]^2$ and $k = {k}$. Starting from {A0}, how long does it take for $[\\ce{NO2}]$ to fall to {A}?',
      'For the second-order decomposition of $\\ce{NO2}$ ($-\\mathrm{d}[\\ce{NO2}]/\\mathrm{d}t = k[\\ce{NO2}]^2$, $k = {k}$), find the time for the concentration to drop from {A0} to {A}.',
    ],
    approachText: 'Second-order decay with k known; find the time to reach a given concentration.',
    explanation:
      'Integrating $-\\mathrm{d}[\\mathrm{A}]/\\mathrm{d}t = k[\\mathrm{A}]^2$ gives $1/[\\mathrm{A}] = 1/[\\mathrm{A}]_0 + kt$, so $t = (1/[\\mathrm{A}] - 1/[\\mathrm{A}]_0) \\div k$. Unlike first order, the time to halve gets longer as the concentration falls.',
    levels: ['ukcho1'],
    reviewed: false,
  },
  {
    id: 'calc-r1-n2o5-pressure',
    topic: 'kinetics',
    title: 'Rate constant from total pressure',
    difficulty: 3,
    params: {
      p0: { unit: 'kPa', min: 30, max: 60, sig: 3 },
      k: { unit: '1/s', min: 3e-4, max: 8e-4 },
      t: { unit: 'min', min: 10, max: 40, decimals: 0 },
    },
    setup: [
      { id: 'pA', formula: 'first-order', solveFor: 'A', inputs: { A0: 'p.p0', k: 'p.k', t: 'p.t' } },
      { id: 'pt', op: 'sum', inputs: ['p.p0', 'n.pA'], coefs: [2.5, -1.5] },
    ],
    given: [
      { key: 'p0', label: 'p(N₂O₅) at start', from: 'p.p0' },
      { key: 'pt', label: 'p(total)', from: 'n.pt', unit: 'kPa', sig: 3 },
      { key: 't', label: 't', from: 'p.t' },
    ],
    reference: [
      { id: 'pA', label: 'p(N₂O₅) at time t = (5p₀ − 2p)/3', op: 'sum', inputs: ['g.p0', 'g.pt'], coefs: [5 / 3, -2 / 3] },
      { id: 'k', label: 'k', formula: 'first-order', solveFor: 'k', inputs: { A0: 'g.p0', A: 'n.pA', t: 'g.t' } },
    ],
    answer: { node: 'k', label: 'k', unit: '1/s' },
    misconceptions: [
      {
        reference: [
          { id: 'pA', op: 'sub', inputs: ['g.pt', 'g.p0'] },
          { id: 'k', formula: 'first-order', solveFor: 'k', inputs: { A0: 'g.p0', A: 'n.pA', t: 'g.t' } },
        ],
        answer: 'k',
        message:
          'The rise in pressure is not the N₂O₅ left. If x kPa of N₂O₅ react, the total rises by 1.5x, so p(N₂O₅) = p₀ − (p − p₀)/1.5.',
      },
    ],
    wordings: [
      'Dinitrogen pentoxide decomposes in the gas phase by a first-order reaction: $\\ce{2N2O5(g) -> 4NO2(g) + O2(g)}$. In a sealed vessel at constant temperature, pure $\\ce{N2O5}$ at {p0} gives a total pressure of {pt} after {t}. Calculate the rate constant $k$ in $-\\mathrm{d}p(\\ce{N2O5})/\\mathrm{d}t = k\\,p(\\ce{N2O5})$.',
      'Pure $\\ce{N2O5}$ ({p0}) decomposes at constant volume and temperature: $\\ce{2N2O5 -> 4NO2 + O2}$ (first order). After {t} the total pressure is {pt}. Find $k$, in $\\mathrm{s^{-1}}$, where $-\\mathrm{d}p(\\ce{N2O5})/\\mathrm{d}t = k\\,p(\\ce{N2O5})$.',
    ],
    approachText: 'Gas-phase first-order decomposition followed by total pressure; deduce the reactant pressure first.',
    explanation:
      'If $x$ of $\\ce{N2O5}$ has reacted, the mixture holds $p_0 - x$ of $\\ce{N2O5}$, $2x$ of $\\ce{NO2}$ and $x/2$ of $\\ce{O2}$: total $p = p_0 + 1.5x$. So $p(\\ce{N2O5}) = p_0 - x = (5p_0 - 2p)/3$. Partial pressures are proportional to concentrations at constant $V$ and $T$, so $k = \\ln(p_0/p(\\ce{N2O5})) \\div t$.',
    levels: ['ukcho1'],
    reviewed: false,
  },
  {
    id: 'calc-r1-k-from-ecell',
    topic: 'electro',
    title: 'Equilibrium constant from E°cell',
    difficulty: 2,
    params: {
      E: { unit: 'V', min: 0.05, max: 0.5, decimals: 3 },
      z: { unit: '1', choices: [1, 2], decimals: 0 },
      T: { unit: 'K', choices: [298], decimals: 0 },
    },
    given: [
      { key: 'E', label: 'E°cell', from: 'p.E' },
      { key: 'z', label: 'n (electrons)', from: 'p.z' },
      { key: 'T', label: 'T', from: 'p.T' },
    ],
    reference: [
      { id: 'dG', label: 'ΔG°', formula: 'gibbs-emf', solveFor: 'dG0', inputs: { n: 'g.z', E0: 'g.E' } },
      { id: 'K', label: 'K', formula: 'gibbs-k', solveFor: 'K', inputs: { dG0: 'n.dG', T: 'g.T' } },
    ],
    answer: { node: 'K', label: 'K', unit: '1' },
    // K = exp(−ΔG°/RT) magnifies rounding: a ΔG° to 3 figures moves K by 2%.
    tolerance: 0.03,
    misconceptions: [
      {
        reference: [
          { id: 'dG', formula: 'gibbs-emf', solveFor: 'dG0', inputs: { n: '#1', E0: 'g.E' } },
          { id: 'K', formula: 'gibbs-k', solveFor: 'K', inputs: { dG0: 'n.dG', T: 'g.T' } },
        ],
        answer: 'K',
        message: 'ΔG° = −nFE°: include the number of electrons transferred in the balanced equation.',
      },
    ],
    wordings: [
      'A cell reaction transferring {z} electron(s) per formula equation has $E^\\circ_\\mathrm{cell} = {E}$ at {T}. Calculate the equilibrium constant for the reaction.',
      'Find $K$ at {T} for a redox reaction with $E^\\circ_\\mathrm{cell} = {E}$ and $n = {z}$.',
    ],
    approachText: 'Standard cell potential and electrons transferred known; find K.',
    explanation:
      '$\\Delta G^\\circ = -nFE^\\circ$, then $K = \\exp(-\\Delta G^\\circ/RT)$. Combined: $\\ln K = nFE^\\circ/RT$, so even a few tenths of a volt give a very large $K$.',
    levels: ['ukcho1'],
    reviewed: false,
  },
  {
    id: 'calc-r1-nernst-iron',
    topic: 'electro',
    title: 'Electrode potential away from standard conditions',
    difficulty: 2,
    params: {
      E0: { unit: 'V', choices: [0.77], decimals: 2 },
      c3: { unit: 'mol/dm3', min: 0.001, max: 0.5, log: true, sig: 2 },
      c2: { unit: 'mol/dm3', min: 0.001, max: 0.5, log: true, sig: 2 },
      T: { unit: 'K', choices: [298], decimals: 0 },
    },
    given: [
      { key: 'E0', label: 'E°(Fe³⁺/Fe²⁺)', from: 'p.E0' },
      { key: 'c3', label: '[Fe³⁺]', from: 'p.c3' },
      { key: 'c2', label: '[Fe²⁺]', from: 'p.c2' },
      { key: 'T', label: 'T', from: 'p.T' },
    ],
    constraint: (v) => Math.abs(Math.log(v.c2! / v.c3!)) > 0.7,
    reference: [
      { id: 'Q', label: 'Q = [Fe²⁺]/[Fe³⁺]', op: 'div', inputs: ['g.c2', 'g.c3'] },
      { id: 'E', label: 'E', formula: 'nernst', solveFor: 'E', inputs: { E0: 'g.E0', T: 'g.T', n: '#1', Q: 'n.Q' } },
    ],
    answer: { node: 'E', label: 'E', unit: 'V' },
    tolerance: { abs: 0.003 },
    misconceptions: [
      {
        reference: [
          { id: 'Q', op: 'div', inputs: ['g.c3', 'g.c2'] },
          { id: 'E', formula: 'nernst', solveFor: 'E', inputs: { E0: 'g.E0', T: 'g.T', n: '#1', Q: 'n.Q' } },
        ],
        answer: 'E',
        message: 'For the reduction Fe³⁺ + e⁻ → Fe²⁺, Q = [Fe²⁺]/[Fe³⁺] (product over reactant). More Fe³⁺ makes E more positive.',
      },
    ],
    wordings: [
      'Calculate the electrode potential at {T} of a platinum electrode in a solution with $[\\ce{Fe^3+}] = {c3}$ and $[\\ce{Fe^2+}] = {c2}$. $E^\\circ(\\ce{Fe^3+}/\\ce{Fe^2+}) = {E0}$.',
      'A Pt wire dips into a solution that is {c3} in $\\ce{Fe^3+}$ and {c2} in $\\ce{Fe^2+}$. With $E^\\circ = {E0}$, what is the electrode potential at {T}?',
    ],
    approachText: 'Fe³⁺/Fe²⁺ half-cell at non-standard concentrations.',
    explanation:
      'For $\\ce{Fe^3+ + e- -> Fe^2+}$: $E = E^\\circ - (RT/F) \\ln([\\ce{Fe^2+}]/[\\ce{Fe^3+}])$. At $298\\,\\mathrm{K}$, $RT/F = 0.0257\\,\\mathrm{V}$, so each tenfold change in the ratio shifts $E$ by $59\\,\\mathrm{mV}$.',
    levels: ['ukcho1'],
    reviewed: false,
  },
  {
    id: 'calc-r1-enthalpy-of-solution',
    topic: 'thermo',
    title: 'Enthalpy of solution from a thermodynamic cycle',
    difficulty: 2,
    params: {
      L: { unit: 'kJ/mol', min: 2000, max: 2600, decimals: 0 },
      hM: { unit: 'kJ/mol', min: -2000, max: -1500, decimals: 0 },
      hX: { unit: 'kJ/mol', min: -400, max: -300, decimals: 0 },
    },
    given: [
      { key: 'L', label: 'ΔLH (dissociation)', from: 'p.L' },
      { key: 'hM', label: 'ΔhydH(M²⁺)', from: 'p.hM' },
      { key: 'hX', label: 'ΔhydH(X⁻)', from: 'p.hX' },
    ],
    constraint: (v) => Math.abs(v.answer!) > 5000 && Math.abs(v.answer!) < 150000,
    reference: [{ id: 'dH', label: 'ΔsolH', op: 'sum', inputs: ['g.L', 'g.hM', 'g.hX'], coefs: [1, 1, 2] }],
    answer: { node: 'dH', label: 'ΔsolH', unit: 'kJ/mol' },
    misconceptions: [
      {
        reference: [{ id: 'dH', op: 'sum', inputs: ['g.L', 'g.hM', 'g.hX'], coefs: [1, 1, 1] }],
        answer: 'dH',
        message: 'MX₂ releases two X⁻ ions: include 2 × ΔhydH(X⁻).',
      },
      {
        reference: [{ id: 'dH', op: 'sum', inputs: ['g.L', 'g.hM', 'g.hX'], coefs: [-1, 1, 2] }],
        answer: 'dH',
        message: 'Dissolving first breaks the lattice apart (endothermic, +ΔLH dissociation), then hydrates the gaseous ions.',
      },
    ],
    wordings: [
      'For a salt $\\ce{MX2}$, the lattice dissociation enthalpy is {L}, and the hydration enthalpies are {hM} for $\\ce{M^2+}$ and {hX} for $\\ce{X-}$. Calculate the enthalpy of solution of $\\ce{MX2}$.',
      'Use a thermodynamic cycle to find $\\Delta_\\mathrm{sol} H$ of $\\ce{MX2(s)}$, given $\\Delta_\\mathrm{L} H(\\text{dissociation}) = {L}$, $\\Delta_\\mathrm{hyd} H(\\ce{M^2+}) = {hM}$ and $\\Delta_\\mathrm{hyd} H(\\ce{X-}) = {hX}$.',
    ],
    approachText: 'Lattice and hydration enthalpies for an MX₂ salt; find the enthalpy of solution.',
    explanation:
      '$\\ce{MX2(s) -> M^2+(g) + 2X-(g) -> M^2+(aq) + 2X-(aq)}$. So $\\Delta_\\mathrm{sol} H = \\Delta_\\mathrm{L} H(\\text{dissociation}) + \\Delta_\\mathrm{hyd} H(\\ce{M^2+}) + 2\\Delta_\\mathrm{hyd} H(\\ce{X-})$. It is a small difference between large numbers, which is why solubility is hard to predict from these data alone.',
    levels: ['ukcho1'],
    reviewed: false,
  },
];
