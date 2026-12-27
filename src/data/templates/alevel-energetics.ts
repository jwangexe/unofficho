import type { CalcTemplate } from '@/engine/template';

/**
 * A-Level energetics: calorimetry, Hess cycles, mean bond enthalpies, Born–Haber cycles,
 * entropy and ΔG. Written in the style of A-level exam questions, within the specification.
 * Data values are typical data-book values; small ranges keep the numbers fresh.
 */
export const alevelEnergeticsTemplates: CalcTemplate[] = [
  {
    id: 'calc-al-calorimetry-combustion',
    topic: 'thermo',
    title: 'Enthalpy of combustion from a calorimetry experiment',
    difficulty: 2,
    params: {
      mw: { unit: 'g', min: 100, max: 250, decimals: 0 },
      c: { unit: 'J/(g K)', choices: [4.18], decimals: 2 },
      dT: { unit: 'K', kind: 'delta-temp', min: 12, max: 35, decimals: 1 },
      // The experimental value, well short of the data-book −1367 kJ/mol because of heat loss.
      dHexp: { unit: 'kJ/mol', min: -1100, max: -650 },
    },
    masses: { M: 'C2H5OH' },
    setup: [
      { id: 'q', formula: 'heat-mass', solveFor: 'q', inputs: { m: 'p.mw', c: 'p.c', dT: 'p.dT' } },
      { id: 'per', op: 'scale', inputs: ['p.dHexp'], coef: -1 },
      { id: 'n', op: 'div', inputs: ['n.q', 'n.per'] },
      { id: 'mf', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'p.M' } },
    ],
    given: [
      { key: 'mw', label: 'm(water)', from: 'p.mw' },
      { key: 'c', label: 'c', from: 'p.c' },
      { key: 'dT', label: 'ΔT', from: 'p.dT' },
      { key: 'mf', label: 'm(ethanol)', from: 'n.mf', unit: 'g', decimals: 2 },
    ],
    reference: [
      { id: 'q', label: 'Heat absorbed by the water', formula: 'heat-mass', solveFor: 'q', inputs: { m: 'g.mw', c: 'g.c', dT: 'g.dT' } },
      { id: 'n', label: 'Moles of ethanol burned', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mf', M: 'g.M' } },
      { id: 'qn', label: 'Heat released per mole', op: 'div', inputs: ['n.q', 'n.n'] },
      { id: 'dH', label: 'ΔcH (negative: exothermic)', op: 'scale', inputs: ['n.qn'], coef: -1 },
    ],
    answer: { node: 'dH', label: 'ΔcH', unit: 'kJ/mol' },
    misconceptions: [
      {
        reference: [
          { id: 'q', formula: 'heat-mass', solveFor: 'q', inputs: { m: 'g.mw', c: 'g.c', dT: 'g.dT' } },
          { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mf', M: 'g.M' } },
          { id: 'qn', op: 'div', inputs: ['n.q', 'n.n'] },
        ],
        answer: 'qn',
        message: 'Combustion is exothermic, so ΔcH is negative.',
      },
      {
        reference: [
          { id: 'q', formula: 'heat-mass', solveFor: 'q', inputs: { m: 'g.mf', c: 'g.c', dT: 'g.dT' } },
          { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mf', M: 'g.M' } },
          { id: 'qn', op: 'div', inputs: ['n.q', 'n.n'] },
          { id: 'dH', op: 'scale', inputs: ['n.qn'], coef: -1 },
        ],
        answer: 'dH',
        message: 'In q = mcΔT, m is the mass of the water being heated, not the mass of fuel burned.',
      },
    ],
    wordings: [
      'A spirit burner containing ethanol, $\\ce{C2H5OH}$, heated {mw} of water ($c = {c}$). The temperature of the water rose by {dT} and the mass of the burner fell by {mf}. Calculate the enthalpy of combustion of ethanol from these results.',
      'Burning {mf} of ethanol, $\\ce{C2H5OH}$, raised the temperature of {mw} of water by {dT}. Using $c = {c}$, calculate an experimental value for $\\Delta_\\mathrm{c} H$ of ethanol.',
    ],
    approachText: 'Fuel burned under a beaker of water; temperature rise and mass of fuel used are known.',
    explanation:
      '$q = mc\\Delta T$ uses the mass of water. Divide by the moles of ethanol burned ($n = m/M$) to get the heat released per mole, then give it a negative sign because combustion is exothermic. The value is much less negative than the data-book $-1367\\,\\mathrm{kJ\\,mol^{-1}}$, mainly because of heat lost to the surroundings and incomplete combustion.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-neutralisation',
    topic: 'thermo',
    title: 'Enthalpy of neutralisation',
    difficulty: 2,
    params: {
      V: { unit: 'cm3', choices: [20, 25, 30, 40, 50], decimals: 1 },
      conc: { unit: 'mol/dm3', min: 0.5, max: 2, decimals: 2 },
      rho: { unit: 'g/cm3', choices: [1.0], decimals: 2 },
      c: { unit: 'J/(g K)', choices: [4.18], decimals: 2 },
      dHtrue: { unit: 'kJ/mol', min: -59, max: -53 },
    },
    setup: [
      { id: 'n', formula: 'concentration', solveFor: 'n', inputs: { c: 'p.conc', V: 'p.V' } },
      { id: 'qneg', op: 'mul', inputs: ['n.n', 'p.dHtrue'] },
      { id: 'q', op: 'scale', inputs: ['n.qneg'], coef: -1 },
      { id: 'Vt', op: 'scale', inputs: ['p.V'], coef: 2 },
      { id: 'm', op: 'mul', inputs: ['n.Vt', 'p.rho'] },
      { id: 'dT', formula: 'heat-mass', solveFor: 'dT', inputs: { q: 'n.q', m: 'n.m', c: 'p.c' } },
    ],
    given: [
      { key: 'V', label: 'V(each solution)', from: 'p.V' },
      { key: 'conc', label: 'c(HCl) = c(NaOH)', from: 'p.conc' },
      { key: 'dT', label: 'ΔT', from: 'n.dT', unit: 'K', decimals: 1 },
      { key: 'rho', label: 'density', from: 'p.rho' },
      { key: 'c', label: 'c', from: 'p.c' },
    ],
    reference: [
      { id: 'Vt', label: 'Total volume of the mixture', op: 'scale', inputs: ['g.V'], coef: 2 },
      { id: 'm', label: 'Mass of the mixture', op: 'mul', inputs: ['n.Vt', 'g.rho'] },
      { id: 'q', label: 'Heat released', formula: 'heat-mass', solveFor: 'q', inputs: { m: 'n.m', c: 'g.c', dT: 'g.dT' } },
      { id: 'n', label: 'Moles of water formed', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.conc', V: 'g.V' } },
      { id: 'qn', op: 'div', inputs: ['n.q', 'n.n'] },
      { id: 'dH', label: 'ΔneutH', op: 'scale', inputs: ['n.qn'], coef: -1 },
    ],
    answer: { node: 'dH', label: 'ΔneutH', unit: 'kJ/mol' },
    misconceptions: [
      {
        reference: [
          { id: 'm', op: 'mul', inputs: ['g.V', 'g.rho'] },
          { id: 'q', formula: 'heat-mass', solveFor: 'q', inputs: { m: 'n.m', c: 'g.c', dT: 'g.dT' } },
          { id: 'n', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.conc', V: 'g.V' } },
          { id: 'qn', op: 'div', inputs: ['n.q', 'n.n'] },
          { id: 'dH', op: 'scale', inputs: ['n.qn'], coef: -1 },
        ],
        answer: 'dH',
        message:
          'That is half the right size. Check two things: both solutions are heated, so the mass in q = mcΔT is that of the whole mixture; and one mole of each makes one mole of water, so do not add the moles of HCl and NaOH together.',
      },
      {
        reference: [
          { id: 'Vt', op: 'scale', inputs: ['g.V'], coef: 2 },
          { id: 'm', op: 'mul', inputs: ['n.Vt', 'g.rho'] },
          { id: 'q', formula: 'heat-mass', solveFor: 'q', inputs: { m: 'n.m', c: 'g.c', dT: 'g.dT' } },
          { id: 'n', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.conc', V: 'g.V' } },
          { id: 'qn', op: 'div', inputs: ['n.q', 'n.n'] },
        ],
        answer: 'qn',
        message: 'The temperature rose, so the reaction released heat: ΔH is negative.',
      },
    ],
    wordings: [
      '{V} of hydrochloric acid was mixed with {V} of sodium hydroxide solution; both had concentration {conc}. The temperature rose by {dT}. Assume the mixture has density {rho} and specific heat capacity {c}. Calculate the enthalpy change of neutralisation.',
      'Equal volumes ({V} each) of HCl and NaOH, both {conc}, were mixed in a polystyrene cup and the temperature increased by {dT}. Taking the density of the mixture as {rho} and $c = {c}$, find $\\Delta_\\mathrm{neut} H$.',
    ],
    approachText: 'Equal volumes of acid and alkali of the same concentration mixed; temperature rise measured.',
    explanation:
      'The mass heated is the whole mixture: $2V \\times \\text{density}$. $q = mc\\Delta T$. The moles of water formed equal the moles of HCl ($=$ moles of NaOH), $n = cV$. $\\Delta_\\mathrm{neut} H = -q/n$, negative because heat is released.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-hess-combustion',
    topic: 'thermo',
    title: 'ΔfH from enthalpies of combustion',
    difficulty: 2,
    params: {
      cC: { unit: 'kJ/mol', choices: [-393.5], decimals: 1 },
      cH: { unit: 'kJ/mol', choices: [-285.8], decimals: 1 },
      cP: { unit: 'kJ/mol', min: -2230, max: -2200, decimals: 1 },
    },
    given: [
      { key: 'cC', label: 'ΔcH(C)', from: 'p.cC' },
      { key: 'cH', label: 'ΔcH(H₂)', from: 'p.cH' },
      { key: 'cP', label: 'ΔcH(C₃H₈)', from: 'p.cP' },
    ],
    reference: [{ id: 'dH', label: 'ΔfH(C₃H₈)', op: 'sum', inputs: ['g.cC', 'g.cH', 'g.cP'], coefs: [3, 4, -1] }],
    answer: { node: 'dH', label: 'ΔfH(C₃H₈)', unit: 'kJ/mol' },
    misconceptions: [
      {
        reference: [{ id: 'dH', op: 'sum', inputs: ['g.cC', 'g.cH', 'g.cP'], coefs: [-3, -4, 1] }],
        answer: 'dH',
        message:
          'From combustion data, ΔfH = Σ ΔcH(reactants) − Σ ΔcH(products): the elements minus the compound, not the other way round.',
      },
      {
        reference: [{ id: 'dH', op: 'sum', inputs: ['g.cC', 'g.cH', 'g.cP'], coefs: [1, 1, -1] }],
        answer: 'dH',
        message: 'Forming one C₃H₈ needs 3 C and 4 H₂, so multiply their combustion enthalpies by 3 and 4.',
      },
    ],
    wordings: [
      'Use the enthalpies of combustion $\\Delta_\\mathrm{c} H(\\text{C, graphite}) = {cC}$, $\\Delta_\\mathrm{c} H(\\ce{H2}) = {cH}$ and $\\Delta_\\mathrm{c} H(\\ce{C3H8}) = {cP}$ to calculate the enthalpy of formation of propane, $\\ce{3C(s) + 4H2(g) -> C3H8(g)}$.',
      'Calculate $\\Delta_\\mathrm{f} H$ for propane from these enthalpies of combustion: carbon {cC}, hydrogen {cH}, propane {cP}.',
    ],
    approachText: 'Enthalpy of formation of a hydrocarbon from the combustion enthalpies of it and its elements.',
    explanation:
      'Both the elements and propane burn to the same products ($\\ce{CO2}$ and $\\ce{H2O}$), so $\\Delta_\\mathrm{f} H = 3\\Delta_\\mathrm{c} H(\\ce{C}) + 4\\Delta_\\mathrm{c} H(\\ce{H2}) - \\Delta_\\mathrm{c} H(\\ce{C3H8})$. Draw the cycle with the combustion products at the bottom if in doubt.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-bond-enthalpy',
    topic: 'thermo',
    title: 'ΔH from mean bond enthalpies',
    difficulty: 1,
    params: {
      CH: { unit: 'kJ/mol', min: 410, max: 415, decimals: 0 },
      OO: { unit: 'kJ/mol', min: 495, max: 498, decimals: 0 },
      CO: { unit: 'kJ/mol', min: 799, max: 805, decimals: 0 },
      OH: { unit: 'kJ/mol', min: 459, max: 464, decimals: 0 },
    },
    given: [
      { key: 'CH', label: 'C–H', from: 'p.CH' },
      { key: 'OO', label: 'O=O', from: 'p.OO' },
      { key: 'CO', label: 'C=O', from: 'p.CO' },
      { key: 'OH', label: 'O–H', from: 'p.OH' },
    ],
    reference: [
      { id: 'broken', label: 'Bonds broken', op: 'sum', inputs: ['g.CH', 'g.OO'], coefs: [4, 2] },
      { id: 'made', label: 'Bonds made', op: 'sum', inputs: ['g.CO', 'g.OH'], coefs: [2, 4] },
      { id: 'dH', label: 'ΔH = broken − made', op: 'sub', inputs: ['n.broken', 'n.made'] },
    ],
    answer: { node: 'dH', label: 'ΔcH', unit: 'kJ/mol' },
    // Both totals are in the thousands, so rounding them to 3 figures shows in the difference.
    tolerance: 0.02,
    misconceptions: [
      {
        reference: [
          { id: 'broken', op: 'sum', inputs: ['g.CH', 'g.OO'], coefs: [4, 2] },
          { id: 'made', op: 'sum', inputs: ['g.CO', 'g.OH'], coefs: [2, 4] },
          { id: 'dH', op: 'sub', inputs: ['n.made', 'n.broken'] },
        ],
        answer: 'dH',
        message: 'ΔH = Σ(bonds broken) − Σ(bonds made). Breaking bonds takes in energy; making them releases it.',
      },
      {
        reference: [
          { id: 'broken', op: 'sum', inputs: ['g.CH', 'g.OO'], coefs: [4, 2] },
          { id: 'made', op: 'sum', inputs: ['g.CO', 'g.OH'], coefs: [2, 2] },
          { id: 'dH', op: 'sub', inputs: ['n.broken', 'n.made'] },
        ],
        answer: 'dH',
        message: 'Each H₂O has two O–H bonds and two H₂O form, so four O–H bonds are made.',
      },
    ],
    wordings: [
      'Use the mean bond enthalpies $\\ce{C-H}$ {CH}, $\\ce{O=O}$ {OO}, $\\ce{C=O}$ {CO} and $\\ce{O-H}$ {OH} to calculate the enthalpy change for $\\ce{CH4(g) + 2O2(g) -> CO2(g) + 2H2O(g)}$.',
      'Estimate $\\Delta_\\mathrm{c} H$ of methane, with all species gaseous, from these mean bond enthalpies: $\\ce{C-H}$ {CH}, $\\ce{O=O}$ {OO}, $\\ce{C=O}$ {CO}, $\\ce{O-H}$ {OH}.',
    ],
    approachText: 'Combustion of methane (all gases) with mean bond enthalpies for every bond involved.',
    explanation:
      'Bonds broken: 4 $\\ce{C-H}$ and 2 $\\ce{O=O}$. Bonds made: 2 $\\ce{C=O}$ and 4 $\\ce{O-H}$. $\\Delta H = \\sum \\text{broken} - \\sum \\text{made}$. The answer differs from the data-book $\\Delta_\\mathrm{c} H$ ($-890\\,\\mathrm{kJ\\,mol^{-1}}$) because mean bond enthalpies are averages over many compounds and because water is a liquid under standard conditions.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-bond-enthalpy-unknown',
    topic: 'thermo',
    title: 'An unknown bond enthalpy from ΔH',
    difficulty: 1,
    params: {
      dH: { unit: 'kJ/mol', min: -190, max: -180, decimals: 0 },
      HH: { unit: 'kJ/mol', min: 434, max: 437, decimals: 0 },
      ClCl: { unit: 'kJ/mol', min: 242, max: 244, decimals: 0 },
    },
    given: [
      { key: 'dH', label: 'ΔrH', from: 'p.dH' },
      { key: 'HH', label: 'H–H', from: 'p.HH' },
      { key: 'ClCl', label: 'Cl–Cl', from: 'p.ClCl' },
    ],
    reference: [{ id: 'HCl', label: 'H–Cl', op: 'sum', inputs: ['g.HH', 'g.ClCl', 'g.dH'], coefs: [0.5, 0.5, -0.5] }],
    answer: { node: 'HCl', label: 'E(H–Cl)', unit: 'kJ/mol' },
    misconceptions: [
      {
        reference: [{ id: 'HCl', op: 'sum', inputs: ['g.HH', 'g.ClCl', 'g.dH'], coefs: [1, 1, -1] }],
        answer: 'HCl',
        message: 'Two H–Cl bonds form, so the total for bonds made must be shared between two bonds.',
      },
      {
        reference: [{ id: 'HCl', op: 'sum', inputs: ['g.HH', 'g.ClCl', 'g.dH'], coefs: [0.5, 0.5, 0.5] }],
        answer: 'HCl',
        message: 'ΔH = broken − made, so made = broken − ΔH. With ΔH negative, the bonds made total more than the bonds broken.',
      },
    ],
    wordings: [
      'For $\\ce{H2(g) + Cl2(g) -> 2HCl(g)}$, $\\Delta H = {dH}$. Given the bond enthalpies $\\ce{H-H}$ {HH} and $\\ce{Cl-Cl}$ {ClCl}, calculate the $\\ce{H-Cl}$ bond enthalpy.',
      'Hydrogen and chlorine react: $\\ce{H2(g) + Cl2(g) -> 2HCl(g)}$, $\\Delta_\\mathrm{r} H = {dH}$. Use $E(\\ce{H-H}) = {HH}$ and $E(\\ce{Cl-Cl}) = {ClCl}$ to find $E(\\ce{H-Cl})$.',
    ],
    approachText: 'H₂ + Cl₂ → 2HCl with ΔH and two of the three bond enthalpies known.',
    explanation:
      '$\\Delta H = [E(\\ce{H-H}) + E(\\ce{Cl-Cl})] - 2E(\\ce{H-Cl})$, so $E(\\ce{H-Cl}) = [E(\\ce{H-H}) + E(\\ce{Cl-Cl}) - \\Delta H]/2$.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-born-haber-nacl',
    topic: 'thermo',
    title: 'Born–Haber cycle: lattice enthalpy of NaCl',
    difficulty: 2,
    params: {
      fH: { unit: 'kJ/mol', min: -413, max: -409, decimals: 0 },
      atNa: { unit: 'kJ/mol', min: 106, max: 109, decimals: 0 },
      ie: { unit: 'kJ/mol', min: 494, max: 498, decimals: 0 },
      atCl: { unit: 'kJ/mol', min: 120, max: 123, decimals: 0 },
      ea: { unit: 'kJ/mol', min: -351, max: -347, decimals: 0 },
    },
    given: [
      { key: 'fH', label: 'ΔfH(NaCl)', from: 'p.fH' },
      { key: 'atNa', label: 'ΔatH(Na)', from: 'p.atNa' },
      { key: 'ie', label: 'IE₁(Na)', from: 'p.ie' },
      { key: 'atCl', label: 'ΔatH(Cl)', from: 'p.atCl' },
      { key: 'ea', label: 'EA₁(Cl)', from: 'p.ea' },
    ],
    reference: [
      {
        id: 'L',
        label: 'Lattice formation enthalpy',
        op: 'sum',
        inputs: ['g.fH', 'g.atNa', 'g.ie', 'g.atCl', 'g.ea'],
        coefs: [1, -1, -1, -1, -1],
      },
    ],
    answer: { node: 'L', label: 'ΔLH (formation)', unit: 'kJ/mol' },
    misconceptions: [
      {
        reference: [{ id: 'L', op: 'sum', inputs: ['g.fH', 'g.atNa', 'g.ie', 'g.atCl', 'g.ea'], coefs: [-1, 1, 1, 1, 1] }],
        answer: 'L',
        message: 'That is the lattice dissociation enthalpy. Lattice formation (gaseous ions → solid) is exothermic, so it is negative.',
      },
    ],
    wordings: [
      'Use the data to calculate the enthalpy of lattice formation of sodium chloride: $\\Delta_\\mathrm{f} H(\\ce{NaCl}) = {fH}$, $\\Delta_\\mathrm{at} H(\\ce{Na}) = {atNa}$, first ionisation energy of Na $= {ie}$, $\\Delta_\\mathrm{at} H(\\ce{Cl}) = {atCl}$, first electron affinity of Cl $= {ea}$.',
      'Construct a Born–Haber cycle for NaCl and find the lattice formation enthalpy. Data: $\\Delta_\\mathrm{f} H(\\ce{NaCl})$ {fH}; atomisation of Na {atNa}; $\\mathrm{IE}_1(\\ce{Na})$ {ie}; atomisation of chlorine (per mole of Cl atoms) {atCl}; $\\mathrm{EA}_1(\\ce{Cl})$ {ea}.',
    ],
    approachText: 'Born–Haber cycle for NaCl with every step except the lattice enthalpy known.',
    explanation:
      'Going round the cycle: $\\Delta_\\mathrm{f} H = \\Delta_\\mathrm{at} H(\\ce{Na}) + \\mathrm{IE}_1 + \\Delta_\\mathrm{at} H(\\ce{Cl}) + \\mathrm{EA}_1 + \\Delta_\\mathrm{L} H(\\text{formation})$. Rearranging, $\\Delta_\\mathrm{L} H = \\Delta_\\mathrm{f} H - (\\Delta_\\mathrm{at} H(\\ce{Na}) + \\mathrm{IE}_1 + \\Delta_\\mathrm{at} H(\\ce{Cl}) + \\mathrm{EA}_1)$.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-born-haber-mgcl2',
    topic: 'thermo',
    title: 'Born–Haber cycle: lattice enthalpy of MgCl₂',
    difficulty: 3,
    params: {
      fH: { unit: 'kJ/mol', min: -644, max: -639, decimals: 0 },
      atMg: { unit: 'kJ/mol', min: 146, max: 150, decimals: 0 },
      ie1: { unit: 'kJ/mol', min: 736, max: 740, decimals: 0 },
      ie2: { unit: 'kJ/mol', min: 1448, max: 1453, decimals: 0 },
      atCl: { unit: 'kJ/mol', min: 120, max: 123, decimals: 0 },
      ea: { unit: 'kJ/mol', min: -351, max: -347, decimals: 0 },
    },
    given: [
      { key: 'fH', label: 'ΔfH(MgCl₂)', from: 'p.fH' },
      { key: 'atMg', label: 'ΔatH(Mg)', from: 'p.atMg' },
      { key: 'ie1', label: 'IE₁(Mg)', from: 'p.ie1' },
      { key: 'ie2', label: 'IE₂(Mg)', from: 'p.ie2' },
      { key: 'atCl', label: 'ΔatH(Cl)', from: 'p.atCl' },
      { key: 'ea', label: 'EA₁(Cl)', from: 'p.ea' },
    ],
    reference: [
      {
        id: 'L',
        label: 'Lattice formation enthalpy',
        op: 'sum',
        inputs: ['g.fH', 'g.atMg', 'g.ie1', 'g.ie2', 'g.atCl', 'g.ea'],
        coefs: [1, -1, -1, -1, -2, -2],
      },
    ],
    answer: { node: 'L', label: 'ΔLH (formation)', unit: 'kJ/mol' },
    misconceptions: [
      {
        reference: [{ id: 'L', op: 'sum', inputs: ['g.fH', 'g.atMg', 'g.ie1', 'g.ie2', 'g.atCl', 'g.ea'], coefs: [1, -1, -1, -1, -1, -1] }],
        answer: 'L',
        message: 'MgCl₂ has two chloride ions: atomise chlorine twice and add two electron affinities.',
      },
      {
        reference: [{ id: 'L', op: 'sum', inputs: ['g.fH', 'g.atMg', 'g.ie1', 'g.ie2', 'g.atCl', 'g.ea'], coefs: [1, -1, -1, 0, -2, -2] }],
        answer: 'L',
        message: 'Mg²⁺ needs both the first and the second ionisation energies.',
      },
      {
        reference: [{ id: 'L', op: 'sum', inputs: ['g.fH', 'g.atMg', 'g.ie1', 'g.ie2', 'g.atCl', 'g.ea'], coefs: [-1, 1, 1, 1, 2, 2] }],
        answer: 'L',
        message: 'That is the lattice dissociation enthalpy. Lattice formation is exothermic, so it is negative.',
      },
    ],
    wordings: [
      'Calculate the enthalpy of lattice formation of magnesium chloride. $\\Delta_\\mathrm{f} H(\\ce{MgCl2}) = {fH}$; $\\Delta_\\mathrm{at} H(\\ce{Mg}) = {atMg}$; first and second ionisation energies of Mg $=$ {ie1} and {ie2}; $\\Delta_\\mathrm{at} H(\\ce{Cl})$, per mole of Cl atoms, $=$ {atCl}; first electron affinity of Cl $= {ea}$.',
      'Use a Born–Haber cycle to find the lattice formation enthalpy of $\\ce{MgCl2}$ from: $\\Delta_\\mathrm{f} H$ {fH}, atomisation of Mg {atMg}, $\\mathrm{IE}_1(\\ce{Mg})$ {ie1}, $\\mathrm{IE}_2(\\ce{Mg})$ {ie2}, atomisation of Cl (per mole of Cl atoms) {atCl}, $\\mathrm{EA}_1(\\ce{Cl})$ {ea}.',
    ],
    approachText: 'Born–Haber cycle for MgCl₂: a 2+ ion and two chloride ions.',
    explanation:
      '$\\Delta_\\mathrm{L} H = \\Delta_\\mathrm{f} H - [\\Delta_\\mathrm{at} H(\\ce{Mg}) + \\mathrm{IE}_1 + \\mathrm{IE}_2 + 2\\Delta_\\mathrm{at} H(\\ce{Cl}) + 2\\mathrm{EA}_1(\\ce{Cl})]$. The $\\times 2$ terms are because one formula unit contains two $\\ce{Cl-}$ ions; $\\Delta_\\mathrm{at} H(\\ce{Cl})$ is defined per mole of Cl atoms formed.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-entropy-change',
    topic: 'thermo',
    title: 'ΔS from standard entropies',
    difficulty: 1,
    params: {
      // Data books differ slightly; small ranges around N₂ 191.6, H₂ 130.7, NH₃ 192.5.
      SN2: { unit: 'J/(K mol)', min: 191, max: 192.2, decimals: 1 },
      SH2: { unit: 'J/(K mol)', min: 130.4, max: 131, decimals: 1 },
      SNH3: { unit: 'J/(K mol)', min: 192, max: 193, decimals: 1 },
    },
    given: [
      { key: 'SN2', label: 'S(N₂)', from: 'p.SN2' },
      { key: 'SH2', label: 'S(H₂)', from: 'p.SH2' },
      { key: 'SNH3', label: 'S(NH₃)', from: 'p.SNH3' },
    ],
    reference: [{ id: 'dS', label: 'ΔS', op: 'sum', inputs: ['g.SNH3', 'g.SN2', 'g.SH2'], coefs: [2, -1, -3] }],
    answer: { node: 'dS', label: 'ΔS', unit: 'J/(K mol)' },
    misconceptions: [
      {
        reference: [{ id: 'dS', op: 'sum', inputs: ['g.SNH3', 'g.SN2', 'g.SH2'], coefs: [1, -1, -1] }],
        answer: 'dS',
        message: 'Multiply each entropy by its coefficient in the equation: 2 NH₃ and 3 H₂.',
      },
      {
        reference: [{ id: 'dS', op: 'sum', inputs: ['g.SNH3', 'g.SN2', 'g.SH2'], coefs: [2, 0, 0] }],
        answer: 'dS',
        message: 'Unlike ΔfH, the entropy of an element is not zero: N₂ and H₂ must be included.',
      },
    ],
    wordings: [
      'Calculate the entropy change for $\\ce{N2(g) + 3H2(g) -> 2NH3(g)}$. $S$ values: $\\ce{N2}$ {SN2}, $\\ce{H2}$ {SH2}, $\\ce{NH3}$ {SNH3}.',
      'Use the standard entropies $S(\\ce{N2}) = {SN2}$, $S(\\ce{H2}) = {SH2}$ and $S(\\ce{NH3}) = {SNH3}$ to find $\\Delta S$ for the Haber process, $\\ce{N2 + 3H2 -> 2NH3}$.',
    ],
    approachText: 'Haber process with the standard entropy of each species.',
    explanation:
      '$\\Delta S = \\sum S(\\text{products}) - \\sum S(\\text{reactants}) = 2S(\\ce{NH3}) - S(\\ce{N2}) - 3S(\\ce{H2})$. It is negative because four moles of gas become two.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-feasibility-temperature',
    topic: 'thermo',
    title: 'Temperature at which a reaction becomes feasible',
    difficulty: 1,
    params: {
      dH: { unit: 'kJ/mol', min: 175, max: 181, decimals: 1 },
      dS: { unit: 'J/(K mol)', min: 158, max: 165, decimals: 0 },
    },
    given: [
      { key: 'dH', label: 'ΔH', from: 'p.dH' },
      { key: 'dS', label: 'ΔS', from: 'p.dS' },
    ],
    reference: [{ id: 'T', label: 'T where ΔG = 0', formula: 'gibbs', solveFor: 'T', inputs: { dG: '#0@kJ/mol', dH: 'g.dH', dS: 'g.dS' } }],
    answer: { node: 'T', label: 'T', unit: 'K' },
    wordings: [
      'For the thermal decomposition $\\ce{CaCO3(s) -> CaO(s) + CO2(g)}$, $\\Delta H = {dH}$ and $\\Delta S = {dS}$. Calculate the minimum temperature at which the reaction is feasible.',
      'Calcium carbonate decomposes: $\\ce{CaCO3 -> CaO + CO2}$, with $\\Delta H = {dH}$ and $\\Delta S = {dS}$. Above what temperature is the decomposition feasible?',
    ],
    approachText: 'Endothermic decomposition with positive ΔS: find where ΔG changes sign.',
    explanation:
      'A reaction is feasible when $\\Delta G \\le 0$. Setting $\\Delta G = \\Delta H - T\\Delta S = 0$ gives $T = \\Delta H/\\Delta S$. Convert $\\Delta H$ to $\\mathrm{J\\,mol^{-1}}$ first (or $\\Delta S$ to $\\mathrm{kJ\\,K^{-1}\\,mol^{-1}}$); dividing the two numbers as they stand gives a meaningless $1.1\\,\\mathrm{K}$.',
    levels: ['alevel'],
    reviewed: false,
  },
  {
    id: 'calc-al-dg-from-data',
    topic: 'thermo',
    title: 'ΔG from enthalpies of formation and entropies',
    difficulty: 2,
    params: {
      fSO2: { unit: 'kJ/mol', choices: [-296.8], decimals: 1 },
      fSO3: { unit: 'kJ/mol', choices: [-395.7], decimals: 1 },
      SSO2: { unit: 'J/(K mol)', choices: [248.2], decimals: 1 },
      SO2: { unit: 'J/(K mol)', choices: [205.2], decimals: 1 },
      SSO3: { unit: 'J/(K mol)', choices: [256.8], decimals: 1 },
      T: { unit: 'K', min: 400, max: 1100, decimals: 0 },
    },
    given: [
      { key: 'fSO2', label: 'ΔfH(SO₂)', from: 'p.fSO2' },
      { key: 'fSO3', label: 'ΔfH(SO₃)', from: 'p.fSO3' },
      { key: 'SSO2', label: 'S(SO₂)', from: 'p.SSO2' },
      { key: 'SO2', label: 'S(O₂)', from: 'p.SO2' },
      { key: 'SSO3', label: 'S(SO₃)', from: 'p.SSO3' },
      { key: 'T', label: 'T', from: 'p.T' },
    ],
    constraint: (v) => Math.abs(v.answer!) > 3000,
    reference: [
      { id: 'dH', label: 'ΔH', op: 'sum', inputs: ['g.fSO3', 'g.fSO2'], coefs: [2, -2] },
      { id: 'dS', label: 'ΔS', op: 'sum', inputs: ['g.SSO3', 'g.SSO2', 'g.SO2'], coefs: [2, -2, -1] },
      { id: 'dG', formula: 'gibbs', solveFor: 'dG', inputs: { dH: 'n.dH', dS: 'n.dS', T: 'g.T' } },
    ],
    answer: { node: 'dG', label: 'ΔG', unit: 'kJ/mol' },
    // In J/mol. ΔH to 3 figures is 0.2 kJ/mol out, which is a lot of a small ΔG.
    tolerance: { abs: 800 },
    misconceptions: [
      {
        reference: [
          { id: 'dH', op: 'sum', inputs: ['g.fSO3', 'g.fSO2'], coefs: [2, -2] },
          { id: 'dS', op: 'sum', inputs: ['g.SSO3', 'g.SSO2'], coefs: [2, -2] },
          { id: 'dG', formula: 'gibbs', solveFor: 'dG', inputs: { dH: 'n.dH', dS: 'n.dS', T: 'g.T' } },
        ],
        answer: 'dG',
        message: 'O₂ has ΔfH = 0 because it is an element, but its entropy is not zero: include S(O₂) in ΔS.',
      },
      {
        reference: [
          { id: 'dH', op: 'sum', inputs: ['g.fSO3', 'g.fSO2'], coefs: [1, -1] },
          { id: 'dS', op: 'sum', inputs: ['g.SSO3', 'g.SSO2', 'g.SO2'], coefs: [1, -1, -1] },
          { id: 'dG', formula: 'gibbs', solveFor: 'dG', inputs: { dH: 'n.dH', dS: 'n.dS', T: 'g.T' } },
        ],
        answer: 'dG',
        message: 'The equation has 2SO₂ and 2SO₃: multiply their values by 2.',
      },
    ],
    wordings: [
      'For $\\ce{2SO2(g) + O2(g) -> 2SO3(g)}$, use $\\Delta_\\mathrm{f} H(\\ce{SO2}) = {fSO2}$, $\\Delta_\\mathrm{f} H(\\ce{SO3}) = {fSO3}$, $S(\\ce{SO2}) = {SSO2}$, $S(\\ce{O2}) = {SO2}$ and $S(\\ce{SO3}) = {SSO3}$ to calculate $\\Delta G$ at {T}.',
      'In the Contact process, $\\ce{2SO2 + O2 -> 2SO3}$. From the data ($\\Delta_\\mathrm{f} H$: $\\ce{SO2}$ {fSO2}, $\\ce{SO3}$ {fSO3}; $S$: $\\ce{SO2}$ {SSO2}, $\\ce{O2}$ {SO2}, $\\ce{SO3}$ {SSO3}), find $\\Delta G$ at {T} and decide whether the reaction is feasible there.',
    ],
    approachText: 'Contact process with ΔfH and S tabulated; find ΔG at a given temperature.',
    explanation:
      '$\\Delta H = 2\\Delta_\\mathrm{f} H(\\ce{SO3}) - 2\\Delta_\\mathrm{f} H(\\ce{SO2})$. $\\Delta S = 2S(\\ce{SO3}) - 2S(\\ce{SO2}) - S(\\ce{O2})$. Then $\\Delta G = \\Delta H - T\\Delta S$, with $\\Delta S$ converted to $\\mathrm{kJ\\,K^{-1}\\,mol^{-1}}$. $\\Delta S$ is negative, so $\\Delta G$ rises with temperature and becomes positive above about $1050\\,\\mathrm{K}$.',
    levels: ['alevel'],
    reviewed: false,
  },
];
