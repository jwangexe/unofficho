import type { CalcTemplate } from '@/engine/template';

/**
 * A-Level Kc and Kp, with units, as the specification uses them: Kc from equilibrium
 * concentrations, Kp from partial pressures (via mole fractions). `standardK` is each one's version for UKChO Round 2
 * and IChO, where K has no units.
 */
export const alevelEquilibriumTemplates: CalcTemplate[] = [
  {
    id: 'calc-al-kc-units',
    topic: 'equilibrium',
    title: 'Kc and its units for the Haber process',
    difficulty: 1,
    params: {
      cN: { unit: 'mol/dm3', min: 0.2, max: 1.5, sig: 3 },
      cH: { unit: 'mol/dm3', min: 0.5, max: 2.5, sig: 3 },
      cA: { unit: 'mol/dm3', min: 0.05, max: 0.8, sig: 3 },
    },
    given: [
      { key: 'cN', label: '[N₂]', from: 'p.cN' },
      { key: 'cH', label: '[H₂]', from: 'p.cH' },
      { key: 'cA', label: '[NH₃]', from: 'p.cA' },
    ],
    reference: [
      {
        id: 'K',
        label: 'Kc = [NH₃]² / ([N₂][H₂]³)',
        formula: 'kc',
        solveFor: 'K',
        inputs: { nu1: '#-1', X1: 'g.cN', nu2: '#-3', X2: 'g.cH', nu3: '#2', X3: 'g.cA' },
      },
    ],
    answer: { node: 'K', label: 'Kc', unit: 'dm6/mol2' },
    misconceptions: [
      {
        reference: [
          { id: 'K', formula: 'kc', solveFor: 'K', inputs: { nu1: '#1', X1: 'g.cN', nu2: '#3', X2: 'g.cH', nu3: '#-2', X3: 'g.cA' } },
        ],
        answer: 'K',
        message: 'Products go on top: Kc = [NH₃]² ÷ ([N₂][H₂]³).',
      },
      {
        reference: [
          { id: 'K', formula: 'kc', solveFor: 'K', inputs: { nu1: '#-1', X1: 'g.cN', nu2: '#-1', X2: 'g.cH', nu3: '#1', X3: 'g.cA' } },
        ],
        answer: 'K',
        message: 'Each concentration is raised to the power of its coefficient: [H₂]³ and [NH₃]².',
      },
    ],
    wordings: [
      'For $\\ce{N2(g) + 3H2(g) <=> 2NH3(g)}$, an equilibrium mixture contains $[\\ce{N2}] = {cN}$, $[\\ce{H2}] = {cH}$ and $[\\ce{NH3}] = {cA}$. Calculate $K_\\mathrm{c}$ and give its units.',
      'Find the value and units of $K_\\mathrm{c}$ for the Haber process, $\\ce{N2 + 3H2 <=> 2NH3}$, given equilibrium concentrations $[\\ce{N2}]$ {cN}, $[\\ce{H2}]$ {cH}, $[\\ce{NH3}]$ {cA}.',
    ],
    approachText: 'Equilibrium concentrations of every species known; write Kc and work out its units.',
    explanation:
      '$K_\\mathrm{c} = [\\ce{NH3}]^2 \\div ([\\ce{N2}][\\ce{H2}]^3)$. Units: $(\\mathrm{mol\\,dm^{-3}})^2 \\div (\\mathrm{mol\\,dm^{-3}})^4 = (\\mathrm{mol\\,dm^{-3}})^{-2} = \\mathrm{mol^{-2}\\,dm^6}$. In general the units are $(\\mathrm{mol\\,dm^{-3}})^{\\Delta n}$, with $\\Delta n = $ moles of gas on the right $-$ on the left.',
    standardK: {
      relativeTo: 'c°',
      title: 'Kc for the Haber process',
      wordings: [
        'For $\\ce{N2(g) + 3H2(g) <=> 2NH3(g)}$, an equilibrium mixture contains $[\\ce{N2}] = {cN}$, $[\\ce{H2}] = {cH}$ and $[\\ce{NH3}] = {cA}$. Calculate $K_\\mathrm{c}$, taking $c^\\circ = 1\\,\\mathrm{mol\\,dm^{-3}}$.',
        'Find $K_\\mathrm{c}$ (relative to $c^\\circ = 1\\,\\mathrm{mol\\,dm^{-3}}$) for the Haber process, $\\ce{N2 + 3H2 <=> 2NH3}$, given equilibrium concentrations $[\\ce{N2}]$ {cN}, $[\\ce{H2}]$ {cH}, $[\\ce{NH3}]$ {cA}.',
      ],
      approachText: 'Equilibrium concentrations of every species known; write Kc.',
      explanation:
        '$K_\\mathrm{c} = [\\ce{NH3}]^2 \\div ([\\ce{N2}][\\ce{H2}]^3)$, with each concentration divided by $c^\\circ = 1\\,\\mathrm{mol\\,dm^{-3}}$. So the numbers in $\\mathrm{mol\\,dm^{-3}}$ go straight in, and $K_\\mathrm{c}$ has no units.',
    },
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-kc-from-moles',
    topic: 'equilibrium',
    title: 'Kc from equilibrium amounts and volume',
    difficulty: 2,
    params: {
      n5: { unit: 'mol', min: 0.05, max: 0.5, sig: 3 },
      n3: { unit: 'mol', min: 0.05, max: 0.5, sig: 3 },
      nC: { unit: 'mol', min: 0.05, max: 0.5, sig: 3 },
      V: { unit: 'dm3', choices: [2, 2.5, 5, 10], decimals: 2 },
    },
    given: [
      { key: 'n5', label: 'n(PCl₅)', from: 'p.n5' },
      { key: 'n3', label: 'n(PCl₃)', from: 'p.n3' },
      { key: 'nC', label: 'n(Cl₂)', from: 'p.nC' },
      { key: 'V', label: 'V', from: 'p.V' },
    ],
    reference: [
      { id: 'c5', label: '[PCl₅]', formula: 'concentration', solveFor: 'c', inputs: { n: 'g.n5', V: 'g.V' } },
      { id: 'c3', label: '[PCl₃]', formula: 'concentration', solveFor: 'c', inputs: { n: 'g.n3', V: 'g.V' } },
      { id: 'cC', label: '[Cl₂]', formula: 'concentration', solveFor: 'c', inputs: { n: 'g.nC', V: 'g.V' } },
      {
        id: 'K',
        label: 'Kc',
        formula: 'kc',
        solveFor: 'K',
        inputs: { nu1: '#-1', X1: 'n.c5', nu2: '#1', X2: 'n.c3', nu3: '#1', X3: 'n.cC' },
      },
    ],
    answer: { node: 'K', label: 'Kc', unit: 'mol/dm3' },
    misconceptions: [
      {
        reference: [
          { id: 'top', op: 'mul', inputs: ['g.n3', 'g.nC'] },
          { id: 'K', op: 'div', inputs: ['n.top', 'g.n5'] },
        ],
        answer: 'K',
        message:
          'Kc uses concentrations. With one mole on the left and two on the right, the volume does not cancel: divide each amount by V first.',
      },
    ],
    wordings: [
      'Phosphorus(V) chloride dissociates: $\\ce{PCl5(g) <=> PCl3(g) + Cl2(g)}$. At equilibrium a {V} vessel contains {n5} of $\\ce{PCl5}$, {n3} of $\\ce{PCl3}$ and {nC} of $\\ce{Cl2}$. Calculate $K_\\mathrm{c}$ and give its units.',
      'A {V} flask holds an equilibrium mixture of {n5} $\\ce{PCl5}$, {n3} $\\ce{PCl3}$ and {nC} $\\ce{Cl2}$ ($\\ce{PCl5 <=> PCl3 + Cl2}$). Find $K_\\mathrm{c}$, with units.',
    ],
    approachText: 'Equilibrium amounts in moles and the vessel volume; Δn is not zero.',
    explanation:
      'Convert each amount to a concentration with $c = n/V$, then $K_\\mathrm{c} = [\\ce{PCl3}][\\ce{Cl2}] \\div [\\ce{PCl5}]$. Units: $(\\mathrm{mol\\,dm^{-3}})^2/(\\mathrm{mol\\,dm^{-3}}) = \\mathrm{mol\\,dm^{-3}}$. The volume only cancels when the moles of gas are the same on both sides.',
    standardK: {
      relativeTo: 'c°',
      wordings: [
        'Phosphorus(V) chloride dissociates: $\\ce{PCl5(g) <=> PCl3(g) + Cl2(g)}$. At equilibrium a {V} vessel contains {n5} of $\\ce{PCl5}$, {n3} of $\\ce{PCl3}$ and {nC} of $\\ce{Cl2}$. Calculate $K_\\mathrm{c}$, taking $c^\\circ = 1\\,\\mathrm{mol\\,dm^{-3}}$.',
        'A {V} flask holds an equilibrium mixture of {n5} $\\ce{PCl5}$, {n3} $\\ce{PCl3}$ and {nC} $\\ce{Cl2}$ ($\\ce{PCl5 <=> PCl3 + Cl2}$). Find $K_\\mathrm{c}$, relative to $c^\\circ = 1\\,\\mathrm{mol\\,dm^{-3}}$.',
      ],
      explanation:
        'Convert each amount to a concentration with $c = n/V$, then $K_\\mathrm{c} = [\\ce{PCl3}][\\ce{Cl2}] \\div [\\ce{PCl5}]$, each concentration relative to $c^\\circ = 1\\,\\mathrm{mol\\,dm^{-3}}$. The volume only cancels when the moles of gas are the same on both sides.',
    },
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-kc-from-initial',
    topic: 'equilibrium',
    title: 'Kc from initial amounts and one equilibrium amount',
    difficulty: 3,
    params: {
      a: { unit: 'mol', min: 0.2, max: 1, sig: 3 },
      b: { unit: 'mol', min: 0.2, max: 1, sig: 3 },
      // About 50 for this reaction at 700 K.
      K: { unit: '1', min: 35, max: 65 },
      V: { unit: 'dm3', choices: [1, 2, 5], decimals: 2 },
    },
    setup: [
      { id: 'cA', formula: 'concentration', solveFor: 'c', inputs: { n: 'p.a', V: 'p.V' } },
      { id: 'cB', formula: 'concentration', solveFor: 'c', inputs: { n: 'p.b', V: 'p.V' } },
      {
        id: 'xi',
        formula: 'ice',
        solveFor: 'xi',
        inputs: { K: 'p.K', nu1: '#-1', X01: 'n.cA', nu2: '#-1', X02: 'n.cB', nu3: '#2', X03: '#0@mol/dm3' },
      },
      { id: 'used', formula: 'concentration', solveFor: 'n', inputs: { c: 'n.xi', V: 'p.V' } },
      { id: 'x', op: 'scale', inputs: ['n.used'], coef: 2 },
    ],
    given: [
      { key: 'a', label: 'n(H₂) at start', from: 'p.a' },
      { key: 'b', label: 'n(I₂) at start', from: 'p.b' },
      { key: 'x', label: 'n(HI) at equilibrium', from: 'n.x', unit: 'mol', sig: 3 },
      { key: 'V', label: 'V', from: 'p.V' },
    ],
    // With one reactant nearly used up, rounding n(HI) would change Kc a lot. Nor may taking away all of n(HI) give Kc too.
    constraint: (v) =>
      v.x! / 2 < 0.9 * Math.min(v.a!, v.b!) &&
      v.answer! > 30 &&
      v.answer! < 70 &&
      Math.abs(v.x! ** 2 / ((v.a! - v.x!) * (v.b! - v.x!)) / v.answer! - 1) > 0.05,
    // Halving n(HI) and subtracting loses figures: right working to 3 figures can end 2 to 3% away.
    tolerance: 0.03,
    reference: [
      { id: 'used', label: 'H₂ (and I₂) used = ½ n(HI)', op: 'scale', inputs: ['g.x'], coef: 0.5 },
      { id: 'nH', label: 'n(H₂) at equilibrium', op: 'sub', inputs: ['g.a', 'n.used'] },
      { id: 'nI', label: 'n(I₂) at equilibrium', op: 'sub', inputs: ['g.b', 'n.used'] },
      { id: 'cH', label: '[H₂]', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.nH', V: 'g.V' } },
      { id: 'cI', label: '[I₂]', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.nI', V: 'g.V' } },
      { id: 'cHI', label: '[HI]', formula: 'concentration', solveFor: 'c', inputs: { n: 'g.x', V: 'g.V' } },
      {
        id: 'K',
        label: 'Kc',
        formula: 'kc',
        solveFor: 'K',
        inputs: { nu1: '#-1', X1: 'n.cH', nu2: '#-1', X2: 'n.cI', nu3: '#2', X3: 'n.cHI' },
      },
    ],
    answer: { node: 'K', label: 'Kc', unit: '1' },
    misconceptions: [
      {
        reference: [
          { id: 'nH', op: 'sub', inputs: ['g.a', 'g.x'] },
          { id: 'nI', op: 'sub', inputs: ['g.b', 'g.x'] },
          // By arithmetic, as both amounts can come out negative. The volume cancels.
          { id: 'top', op: 'pow', inputs: ['g.x'], exponent: 2 },
          { id: 'bottom', op: 'mul', inputs: ['n.nH', 'n.nI'] },
          { id: 'K', op: 'div', inputs: ['n.top', 'n.bottom'] },
        ],
        answer: 'K',
        message: 'Forming 2 mol of HI uses only 1 mol each of H₂ and I₂: subtract half the HI formed.',
      },
    ],
    wordings: [
      '{a} of hydrogen and {b} of iodine were sealed in a {V} vessel and heated: $\\ce{H2(g) + I2(g) <=> 2HI(g)}$. At equilibrium the mixture contained {x} of HI. Calculate $K_\\mathrm{c}$.',
      'A mixture of {a} $\\ce{H2}$ and {b} $\\ce{I2}$ in {V} reaches equilibrium, $\\ce{H2 + I2 <=> 2HI}$, with {x} of HI present. Find $K_\\mathrm{c}$ and explain why it has no units.',
    ],
    approachText: 'Initial amounts of reactants and the equilibrium amount of the product; build the equilibrium amounts first.',
    explanation:
      'Making $x$ mol HI uses $x/2$ mol each of $\\ce{H2}$ and $\\ce{I2}$. Equilibrium amounts: $\\ce{H2} = a - x/2$, $\\ce{I2} = b - x/2$, $\\ce{HI} = x$. $K_\\mathrm{c} = [\\ce{HI}]^2 \\div ([\\ce{H2}][\\ce{I2}])$; with two moles of gas on each side the units (and the volume) cancel.',
    standardK: {
      relativeTo: 'c°',
      wordings: [
        '{a} of hydrogen and {b} of iodine were sealed in a {V} vessel and heated: $\\ce{H2(g) + I2(g) <=> 2HI(g)}$. At equilibrium the mixture contained {x} of HI. Calculate $K_\\mathrm{c}$.',
        'A mixture of {a} $\\ce{H2}$ and {b} $\\ce{I2}$ in {V} reaches equilibrium, $\\ce{H2 + I2 <=> 2HI}$, with {x} of HI present. Find $K_\\mathrm{c}$ and explain why it does not depend on the volume.',
      ],
      explanation:
        'Making $x$ mol HI uses $x/2$ mol each of $\\ce{H2}$ and $\\ce{I2}$. Equilibrium amounts: $\\ce{H2} = a - x/2$, $\\ce{I2} = b - x/2$, $\\ce{HI} = x$. $K_\\mathrm{c} = [\\ce{HI}]^2 \\div ([\\ce{H2}][\\ce{I2}])$; with two moles of gas on each side the volume cancels.',
    },
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-kc-find-concentration',
    topic: 'equilibrium',
    title: 'An equilibrium concentration from Kc',
    difficulty: 2,
    params: {
      K: { unit: 'dm3/mol', min: 50, max: 500, sig: 3 },
      cS: { unit: 'mol/dm3', min: 0.02, max: 0.3, sig: 3 },
      cO: { unit: 'mol/dm3', min: 0.02, max: 0.3, sig: 3 },
    },
    given: [
      { key: 'K', label: 'Kc', from: 'p.K' },
      { key: 'cS', label: '[SO₂]', from: 'p.cS' },
      { key: 'cO', label: '[O₂]', from: 'p.cO' },
    ],
    reference: [
      {
        id: 'c',
        label: '[SO₃] = √(Kc[SO₂]²[O₂])',
        formula: 'kc',
        solveFor: 'X3',
        inputs: { K: 'g.K', nu1: '#-2', X1: 'g.cS', nu2: '#-1', X2: 'g.cO', nu3: '#2' },
      },
    ],
    answer: { node: 'c', label: '[SO₃]', unit: 'mol/dm3' },
    misconceptions: [
      {
        reference: [
          { id: 'c', formula: 'kc', solveFor: 'X3', inputs: { K: 'g.K', nu1: '#-1', X1: 'g.cS', nu2: '#-1', X2: 'g.cO', nu3: '#1' } },
        ],
        answer: 'c',
        message: 'Kc = [SO₃]² ÷ ([SO₂]²[O₂]): square [SO₂], and take the square root at the end.',
      },
    ],
    wordings: [
      'For $\\ce{2SO2(g) + O2(g) <=> 2SO3(g)}$, $K_\\mathrm{c} = {K}$ at a certain temperature. An equilibrium mixture contains $[\\ce{SO2}] = {cS}$ and $[\\ce{O2}] = {cO}$. Calculate $[\\ce{SO3}]$.',
      'In the Contact process, $\\ce{2SO2 + O2 <=> 2SO3}$ with $K_\\mathrm{c} = {K}$. If $[\\ce{SO2}] = {cS}$ and $[\\ce{O2}] = {cO}$ at equilibrium, what is the concentration of $\\ce{SO3}$?',
    ],
    approachText: 'Kc and all but one equilibrium concentration known; find the missing one.',
    explanation:
      'Rearrange $K_\\mathrm{c} = [\\ce{SO3}]^2 \\div ([\\ce{SO2}]^2[\\ce{O2}])$ to $[\\ce{SO3}] = \\sqrt{K_\\mathrm{c} \\times [\\ce{SO2}]^2 \\times [\\ce{O2}]}$. Check: $K_\\mathrm{c}$ here has units of $\\mathrm{dm^3\\,mol^{-1}}$.',
    standardK: {
      relativeTo: 'c°',
      K: 'K',
      wordings: [
        'For $\\ce{2SO2(g) + O2(g) <=> 2SO3(g)}$, $K_\\mathrm{c} = {K}$ at a certain temperature (relative to $c^\\circ = 1\\,\\mathrm{mol\\,dm^{-3}}$). An equilibrium mixture contains $[\\ce{SO2}] = {cS}$ and $[\\ce{O2}] = {cO}$. Calculate $[\\ce{SO3}]$.',
        'In the Contact process, $\\ce{2SO2 + O2 <=> 2SO3}$ with $K_\\mathrm{c} = {K}$, relative to $c^\\circ = 1\\,\\mathrm{mol\\,dm^{-3}}$. If $[\\ce{SO2}] = {cS}$ and $[\\ce{O2}] = {cO}$ at equilibrium, what is the concentration of $\\ce{SO3}$?',
      ],
      explanation:
        'Rearrange $K_\\mathrm{c} = [\\ce{SO3}]^2 \\div ([\\ce{SO2}]^2[\\ce{O2}])$ to $[\\ce{SO3}] = \\sqrt{K_\\mathrm{c} \\times [\\ce{SO2}]^2 \\times [\\ce{O2}]}$. Each concentration is relative to $c^\\circ = 1\\,\\mathrm{mol\\,dm^{-3}}$, so the root is $[\\ce{SO3}]$ in $\\mathrm{mol\\,dm^{-3}}$.',
    },
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-kp-mole-fractions',
    topic: 'equilibrium',
    title: 'Kp from equilibrium amounts and total pressure',
    difficulty: 3,
    params: {
      n1: { unit: 'mol', min: 0.2, max: 1.5, sig: 3 },
      n2: { unit: 'mol', min: 0.2, max: 1.5, sig: 3 },
      p: { unit: 'kPa', min: 100, max: 400, sig: 3 },
    },
    given: [
      { key: 'n1', label: 'n(N₂O₄)', from: 'p.n1' },
      { key: 'n2', label: 'n(NO₂)', from: 'p.n2' },
      { key: 'p', label: 'p(total)', from: 'p.p' },
    ],
    reference: [
      { id: 'nt', label: 'Total moles', op: 'add', inputs: ['g.n1', 'g.n2'] },
      { id: 'x1', label: 'x(N₂O₄)', op: 'div', inputs: ['g.n1', 'n.nt'] },
      { id: 'x2', label: 'x(NO₂)', op: 'div', inputs: ['g.n2', 'n.nt'] },
      { id: 'p1', label: 'p(N₂O₄)', formula: 'partial-pressure', solveFor: 'p', inputs: { x: 'n.x1', ptot: 'g.p' } },
      { id: 'p2', label: 'p(NO₂)', formula: 'partial-pressure', solveFor: 'p', inputs: { x: 'n.x2', ptot: 'g.p' } },
      { id: 'K', label: 'Kp = p(NO₂)² / p(N₂O₄)', formula: 'kp', solveFor: 'K', inputs: { nu1: '#-1', X1: 'n.p1', nu2: '#2', X2: 'n.p2' } },
    ],
    answer: { node: 'K', label: 'Kp', unit: 'kPa' },
    // Four rounded steps, one of them squared.
    tolerance: 0.02,
    misconceptions: [
      {
        reference: [
          { id: 'nt', op: 'add', inputs: ['g.n1', 'g.n2'] },
          { id: 'x1', op: 'div', inputs: ['g.n1', 'n.nt'] },
          { id: 'x2', op: 'div', inputs: ['g.n2', 'n.nt'] },
          { id: 'p1', formula: 'partial-pressure', solveFor: 'p', inputs: { x: 'n.x1', ptot: 'g.p' } },
          { id: 'p2', formula: 'partial-pressure', solveFor: 'p', inputs: { x: 'n.x2', ptot: 'g.p' } },
          { id: 'K', formula: 'kp', solveFor: 'K', inputs: { nu1: '#-1', X1: 'n.p1', nu2: '#1', X2: 'n.p2' } },
        ],
        answer: 'K',
        message: 'N₂O₄ ⇌ 2NO₂: square the partial pressure of NO₂.',
      },
    ],
    wordings: [
      'Dinitrogen tetroxide dissociates: $\\ce{N2O4(g) <=> 2NO2(g)}$. An equilibrium mixture contains {n1} of $\\ce{N2O4}$ and {n2} of $\\ce{NO2}$ at a total pressure of {p}. Calculate $K_\\mathrm{p}$ and give its units.',
      'At equilibrium, $\\ce{N2O4 <=> 2NO2}$ has {n1} $\\ce{N2O4}$ and {n2} $\\ce{NO2}$, with total pressure {p}. Find the mole fractions, the partial pressures and hence $K_\\mathrm{p}$ (with units).',
    ],
    approachText: 'Equilibrium amounts and total pressure; mole fractions, then partial pressures, then Kp.',
    explanation:
      'Mole fraction $x = n \\div n(\\text{total})$; partial pressure $p = x \\times p(\\text{total})$. Then $K_\\mathrm{p} = p(\\ce{NO2})^2 \\div p(\\ce{N2O4})$, with units $\\mathrm{kPa^2/kPa} = \\mathrm{kPa}$.',
    standardK: {
      relativeTo: 'p°',
      wordings: [
        'Dinitrogen tetroxide dissociates: $\\ce{N2O4(g) <=> 2NO2(g)}$. An equilibrium mixture contains {n1} of $\\ce{N2O4}$ and {n2} of $\\ce{NO2}$ at a total pressure of {p}. Calculate $K_\\mathrm{p}$, taking $p^\\circ = 1\\,\\mathrm{bar}$.',
        'At equilibrium, $\\ce{N2O4 <=> 2NO2}$ has {n1} $\\ce{N2O4}$ and {n2} $\\ce{NO2}$, with total pressure {p}. Find the mole fractions, the partial pressures and hence $K_\\mathrm{p}$, relative to $p^\\circ = 1\\,\\mathrm{bar}$.',
      ],
      explanation:
        'Mole fraction $x = n \\div n(\\text{total})$; partial pressure $p = x \\times p(\\text{total})$. Then $K_\\mathrm{p} = (p(\\ce{NO2})/p^\\circ)^2 \\div (p(\\ce{N2O4})/p^\\circ)$ with $p^\\circ = 1\\,\\mathrm{bar} = 100\\,\\mathrm{kPa}$, so $K_\\mathrm{p}$ has no units.',
    },
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-kp-haber',
    topic: 'equilibrium',
    title: 'Kp and its units for the Haber process',
    difficulty: 1,
    params: {
      pN: { unit: 'kPa', min: 2000, max: 6000, sig: 3 },
      pH: { unit: 'kPa', min: 6000, max: 15000, sig: 3 },
      pA: { unit: 'kPa', min: 500, max: 4000, sig: 3 },
    },
    given: [
      { key: 'pN', label: 'p(N₂)', from: 'p.pN' },
      { key: 'pH', label: 'p(H₂)', from: 'p.pH' },
      { key: 'pA', label: 'p(NH₃)', from: 'p.pA' },
    ],
    reference: [
      {
        id: 'K',
        label: 'Kp = p(NH₃)² / (p(N₂) p(H₂)³)',
        formula: 'kp',
        solveFor: 'K',
        inputs: { nu1: '#-1', X1: 'g.pN', nu2: '#-3', X2: 'g.pH', nu3: '#2', X3: 'g.pA' },
      },
    ],
    answer: { node: 'K', label: 'Kp', unit: '1/kPa2' },
    misconceptions: [
      {
        reference: [
          { id: 'K', formula: 'kp', solveFor: 'K', inputs: { nu1: '#1', X1: 'g.pN', nu2: '#3', X2: 'g.pH', nu3: '#-2', X3: 'g.pA' } },
        ],
        answer: 'K',
        message: 'Products go on top: Kp = p(NH₃)² ÷ (p(N₂) × p(H₂)³).',
      },
    ],
    wordings: [
      'In an ammonia plant, the equilibrium partial pressures are $p(\\ce{N2}) = {pN}$, $p(\\ce{H2}) = {pH}$ and $p(\\ce{NH3}) = {pA}$. Calculate $K_\\mathrm{p}$ for $\\ce{N2(g) + 3H2(g) <=> 2NH3(g)}$, with units.',
      'Find $K_\\mathrm{p}$, including units, for $\\ce{N2 + 3H2 <=> 2NH3}$ when the equilibrium partial pressures are $\\ce{N2}$ {pN}, $\\ce{H2}$ {pH} and $\\ce{NH3}$ {pA}.',
    ],
    approachText: 'Equilibrium partial pressures of every gas known; write Kp and work out its units.',
    explanation:
      '$K_\\mathrm{p} = p(\\ce{NH3})^2 \\div (p(\\ce{N2})\\, p(\\ce{H2})^3)$. Units: $\\mathrm{kPa^2} \\div \\mathrm{kPa^4} = \\mathrm{kPa^{-2}}$. The number depends on the pressure unit: in Pa it would be $10^6$ times smaller.',
    standardK: {
      relativeTo: 'p°',
      title: 'Kp for the Haber process',
      wordings: [
        'In an ammonia plant, the equilibrium partial pressures are $p(\\ce{N2}) = {pN}$, $p(\\ce{H2}) = {pH}$ and $p(\\ce{NH3}) = {pA}$. Calculate $K_\\mathrm{p}$ for $\\ce{N2(g) + 3H2(g) <=> 2NH3(g)}$, taking $p^\\circ = 1\\,\\mathrm{bar}$.',
        'Find $K_\\mathrm{p}$, relative to $p^\\circ = 1\\,\\mathrm{bar}$, for $\\ce{N2 + 3H2 <=> 2NH3}$ when the equilibrium partial pressures are $\\ce{N2}$ {pN}, $\\ce{H2}$ {pH} and $\\ce{NH3}$ {pA}.',
      ],
      approachText: 'Equilibrium partial pressures of every gas known; write Kp relative to p°.',
      explanation:
        'Divide each partial pressure by $p^\\circ = 1\\,\\mathrm{bar} = 100\\,\\mathrm{kPa}$, then $K_\\mathrm{p} = p(\\ce{NH3})^2 \\div (p(\\ce{N2})\\, p(\\ce{H2})^3)$. $K_\\mathrm{p}$ has no units, and it does not depend on the unit the pressures were given in.',
    },
    levels: ['alevel'],
    reviewed: false,
  },
];
