/**
 * Hand-authored multi-step problems (olympiad style, 3–6 operations each).
 * Same schema as feed templates; numbers still vary per instance.
 */
import type { CalcTemplate } from '@/engine/template';

export const problems: CalcTemplate[] = [
  {
    id: 'ms-no-oxidation',
    topic: 'kinetics',
    title: '2NO + O₂: pre-equilibrium with bimolecular steps',
    difficulty: 3,
    params: {
      k1: { unit: 'dm3/(mol s)', min: 1e6, max: 1e9, log: true, sig: 2 },
      km1: { unit: '1/s', min: 1e9, max: 1e11, log: true, sig: 2 },
      k2: { unit: 'dm3/(mol s)', min: 1e3, max: 1e6, log: true, sig: 2 },
      NO: { unit: 'mol/dm3', min: 1e-4, max: 1e-2, log: true, sig: 2 },
      O2: { unit: 'mol/dm3', min: 1e-4, max: 1e-2, log: true, sig: 2 },
    },
    given: [
      { key: 'k1', label: 'k₁', from: 'p.k1' },
      { key: 'km1', label: 'k₋₁', from: 'p.km1' },
      { key: 'k2', label: 'k₂', from: 'p.k2' },
      { key: 'NO', label: '[NO]', from: 'p.NO' },
      { key: 'O2', label: '[O₂]', from: 'p.O2' },
    ],
    reference: [
      { id: 'K1', label: 'K₁', op: 'div', inputs: ['g.k1', 'g.km1'] },
      { id: 'kobs', label: 'K₁k₂', op: 'mul', inputs: ['n.K1', 'g.k2'] },
      { id: 'NO2', label: '[NO]²', op: 'pow', inputs: ['g.NO'], exponent: 2 },
      { id: 'r1', label: 'K₁k₂[NO]²', op: 'mul', inputs: ['n.kobs', 'n.NO2'] },
      { id: 'r2', label: 'rate of step 2', op: 'mul', inputs: ['n.r1', 'g.O2'] },
      { id: 'rate', label: 'd[NO₂]/dt', op: 'scale', inputs: ['n.r2'], coef: 2 },
    ],
    answer: { node: 'rate', label: 'd[NO₂]/dt', unit: 'mol/(dm3 s)' },
    misconceptions: [
      {
        reference: [
          { id: 'K1', op: 'div', inputs: ['g.k1', 'g.km1'] },
          { id: 'kobs', op: 'mul', inputs: ['n.K1', 'g.k2'] },
          { id: 'NO2', op: 'pow', inputs: ['g.NO'], exponent: 2 },
          { id: 'r1', op: 'mul', inputs: ['n.kobs', 'n.NO2'] },
          { id: 'r2', op: 'mul', inputs: ['n.r1', 'g.O2'] },
        ],
        answer: 'r2',
        message: 'That is the rate of the slow step. Each N₂O₂ + O₂ event makes two NO₂, so d[NO₂]/dt is twice it.',
      },
    ],
    wordings: [
      'The oxidation $\\ce{2NO + O2 -> 2NO2}$ is proposed to go by a fast pre-equilibrium $\\ce{2NO <=> N2O2}$ ($k_1 = {k1}$, $k_{-1} = {km1}$) followed by a slow step $\\ce{N2O2 + O2 -> 2NO2}$ ($k_2 = {k2}$). Using the pre-equilibrium approximation, find the initial rate of formation of $\\ce{NO2}$ when $[\\ce{NO}] = {NO}$ and $[\\ce{O2}] = {O2}$.',
      'Mechanism: $\\ce{2NO <=> N2O2}$ (fast; $k_1 = {k1}$, $k_{-1} = {km1}$); $\\ce{N2O2 + O2 -> 2NO2}$ (slow; $k_2 = {k2}$). Calculate $\\mathrm{d}[\\ce{NO2}]/\\mathrm{d}t$ at $[\\ce{NO}] = {NO}$, $[\\ce{O2}] = {O2}$.',
    ],
    approachText:
      'Fast pre-equilibrium 2NO ⇌ N₂O₂ then slow N₂O₂ + O₂ → 2NO₂; rate constants and initial concentrations known. Find d[NO₂]/dt.',
    explanation:
      '$K_1 = k_1/k_{-1}$ gives $[\\ce{N2O2}] = K_1[\\ce{NO}]^2$. The slow step has rate $k_2[\\ce{N2O2}][\\ce{O2}] = K_1k_2[\\ce{NO}]^2[\\ce{O2}]$, and it forms two $\\ce{NO2}$, so $\\mathrm{d}[\\ce{NO2}]/\\mathrm{d}t = 2K_1k_2[\\ce{NO}]^2[\\ce{O2}]$. Overall third order.',
    levels: ['ukcho2', 'icho'],
    reviewed: false,
  },
  {
    id: 'ms-lindemann-pressure',
    topic: 'kinetics',
    title: 'Lindemann mechanism at a given pressure',
    difficulty: 3,
    params: {
      k1: { unit: 'dm3/(mol s)', min: 1e5, max: 1e8, log: true, sig: 2 },
      km1: { unit: 'dm3/(mol s)', min: 1e9, max: 1e10, log: true, sig: 2 },
      k2: { unit: '1/s', min: 1e4, max: 1e8, log: true, sig: 2 },
      p: { unit: 'kPa', min: 0.1, max: 100, log: true, sig: 2 },
      T: { unit: 'K', min: 300, max: 800, decimals: 0 },
    },
    given: [
      { key: 'k1', label: 'k₁', from: 'p.k1' },
      { key: 'km1', label: 'k₋₁', from: 'p.km1' },
      { key: 'k2', label: 'k₂', from: 'p.k2' },
      { key: 'p', label: 'p', from: 'p.p' },
      { key: 'T', label: 'T', from: 'p.T' },
    ],
    // Near the high-pressure limit, its simpler expression gives the right answer too.
    constraint: (v) => v.k2! / ((v.km1! * v.p!) / (8.314 * v.T!)) > 0.05,
    reference: [
      { id: 'RT', label: 'RT', op: 'mul', inputs: ['c.R', 'g.T'] },
      { id: 'M', label: '[M]', op: 'div', inputs: ['g.p', 'n.RT'] },
      { id: 'kM', label: 'k₋₁[M]', op: 'mul', inputs: ['g.km1', 'n.M'] },
      { id: 'den', label: 'k₋₁[M] + k₂', op: 'add', inputs: ['n.kM', 'g.k2'] },
      { id: 'k1M', label: 'k₁[M]', op: 'mul', inputs: ['g.k1', 'n.M'] },
      { id: 'num', label: 'k₁k₂[M]', op: 'mul', inputs: ['n.k1M', 'g.k2'] },
      { id: 'kuni', label: 'k_uni', op: 'div', inputs: ['n.num', 'n.den'] },
      { id: 'thalf', formula: 'half-life-first', solveFor: 'thalf', inputs: { k: 'n.kuni' } },
    ],
    answer: { node: 'thalf', label: 't½', unit: 's' },
    // Eight steps: rounding each to 3 figures can add up to just over 1%.
    tolerance: 0.02,
    misconceptions: [
      {
        reference: [
          { id: 'k12', op: 'mul', inputs: ['g.k1', 'g.k2'] },
          { id: 'kinf', op: 'div', inputs: ['n.k12', 'g.km1'] },
          { id: 'thalf', formula: 'half-life-first', solveFor: 'thalf', inputs: { k: 'n.kinf' } },
        ],
        answer: 'thalf',
        message: 'That uses the high-pressure limit k₁k₂/k₋₁. At this pressure you need the full Lindemann expression.',
      },
    ],
    wordings: [
      'A gas A isomerises to P by the Lindemann mechanism: $\\ce{A + M <=> A^{*} + M}$ ($k_1 = {k1}$, $k_{-1} = {km1}$), then $\\ce{A^{*} -> P}$ ($k_2 = {k2}$). M is any gas molecule, so $[\\mathrm{M}]$ is the total gas concentration. The total pressure is {p} at {T}. Treating the gas as ideal and $\\ce{A^{*}}$ as in steady state, find the half-life of A.',
      'A reacts by $\\ce{A + M <=> A^{*} + M}$ ($k_1 = {k1}$, $k_{-1} = {km1}$) and $\\ce{A^{*} -> P}$ ($k_2 = {k2}$), where M is any molecule of the gas. Use the steady-state approximation for $\\ce{A^{*}}$ to find the half-life of A at {T} and a total pressure of {p}. Assume an ideal gas.',
    ],
    approachText: 'Lindemann mechanism with rate constants known; the gas pressure and temperature are given. Find the half-life.',
    explanation:
      '$[\\mathrm{M}] = p/RT$. Steady state on $\\mathrm{A^*}$ gives $[\\mathrm{A^*}] = k_1[\\mathrm{A}][\\mathrm{M}]/(k_{-1}[\\mathrm{M}] + k_2)$, so $\\text{rate} = k_2[\\mathrm{A^*}] = k_\\mathrm{uni}[\\mathrm{A}]$ with $k_\\mathrm{uni} = k_1k_2[\\mathrm{M}]/(k_{-1}[\\mathrm{M}] + k_2)$. This is first order in A, so $t_{1/2} = \\ln 2/k_\\mathrm{uni}$.',
    levels: ['ukcho2', 'icho'],
    reviewed: false,
  },
  {
    id: 'ms-methanol-k',
    topic: 'thermo',
    title: 'Methanol synthesis: K from tabulated data',
    difficulty: 3,
    params: {
      fHCO: { unit: 'kJ/mol', choices: [-110.5], decimals: 1 },
      fHM: { unit: 'kJ/mol', choices: [-201.0], decimals: 1 },
      SCO: { unit: 'J/(K mol)', choices: [197.7], decimals: 1 },
      SH2: { unit: 'J/(K mol)', choices: [130.7], decimals: 1 },
      SM: { unit: 'J/(K mol)', choices: [239.9], decimals: 1 },
      T: { unit: 'K', min: 350, max: 700, decimals: 0 },
    },
    given: [
      { key: 'fHCO', label: 'ΔfH°(CO)', from: 'p.fHCO' },
      { key: 'fHM', label: 'ΔfH°(CH₃OH)', from: 'p.fHM' },
      { key: 'SCO', label: 'S°(CO)', from: 'p.SCO' },
      { key: 'SH2', label: 'S°(H₂)', from: 'p.SH2' },
      { key: 'SM', label: 'S°(CH₃OH)', from: 'p.SM' },
      { key: 'T', label: 'T', from: 'p.T' },
    ],
    reference: [
      { id: 'dH', label: 'ΔrH°', op: 'sum', inputs: ['g.fHM', 'g.fHCO'], coefs: [1, -1] },
      { id: 'dS', label: 'ΔrS°', op: 'sum', inputs: ['g.SM', 'g.SCO', 'g.SH2'], coefs: [1, -1, -2] },
      { id: 'dG', formula: 'gibbs', solveFor: 'dG', inputs: { dH: 'n.dH', dS: 'n.dS', T: 'g.T' } },
      { id: 'K', formula: 'gibbs-k', solveFor: 'K', inputs: { dG0: 'n.dG', T: 'g.T' } },
    ],
    answer: { node: 'K', label: 'K', unit: '1' },
    // K = exp(−ΔG°/RT) magnifies rounding: ΔS° and ΔG° to 3 figures move K by up to 4%.
    tolerance: 0.05,
    misconceptions: [
      {
        reference: [
          { id: 'dH', op: 'sum', inputs: ['g.fHM', 'g.fHCO'], coefs: [1, -1] },
          { id: 'dS', op: 'sum', inputs: ['g.SM', 'g.SCO', 'g.SH2'], coefs: [1, -1, -1] },
          { id: 'dG', formula: 'gibbs', solveFor: 'dG', inputs: { dH: 'n.dH', dS: 'n.dS', T: 'g.T' } },
          { id: 'K', formula: 'gibbs-k', solveFor: 'K', inputs: { dG0: 'n.dG', T: 'g.T' } },
        ],
        answer: 'K',
        message: 'There are two moles of H₂: ΔrS° = S°(CH₃OH) − S°(CO) − 2S°(H₂).',
      },
      {
        reference: [
          { id: 'dH', op: 'sum', inputs: ['g.fHM', 'g.fHCO'], coefs: [1, -1] },
          { id: 'dS', op: 'sum', inputs: ['g.SM', 'g.SCO', 'g.SH2'], coefs: [1, -1, -2] },
          { id: 'dSx', op: 'scale', inputs: ['n.dS'], coef: 0 },
          { id: 'dG', formula: 'gibbs', solveFor: 'dG', inputs: { dH: 'n.dH', dS: 'n.dSx', T: 'g.T' } },
          { id: 'K', formula: 'gibbs-k', solveFor: 'K', inputs: { dG0: 'n.dG', T: 'g.T' } },
        ],
        answer: 'K',
        message: 'That uses ΔG° ≈ ΔH° and ignores the large negative ΔS° (three moles of gas become one).',
      },
    ],
    wordings: [
      'For $\\ce{CO(g) + 2H2(g) <=> CH3OH(g)}$, use $\\Delta_\\mathrm{f} H^\\circ(\\ce{CO}) = {fHCO}$, $\\Delta_\\mathrm{f} H^\\circ(\\ce{CH3OH}) = {fHM}$, $S^\\circ(\\ce{CO}) = {SCO}$, $S^\\circ(\\ce{H2}) = {SH2}$ and $S^\\circ(\\ce{CH3OH}) = {SM}$. Assuming $\\Delta_\\mathrm{r} H^\\circ$ and $\\Delta_\\mathrm{r} S^\\circ$ do not vary with temperature, calculate $K$ at {T}.',
      'Methanol is made by $\\ce{CO(g) + 2H2(g) <=> CH3OH(g)}$. From the data ($\\Delta_\\mathrm{f} H^\\circ$: $\\ce{CO}$ {fHCO}, $\\ce{CH3OH}$ {fHM}; $S^\\circ$: $\\ce{CO}$ {SCO}, $\\ce{H2}$ {SH2}, $\\ce{CH3OH}$ {SM}), estimate the equilibrium constant at {T}.',
    ],
    approachText: 'CO + 2H₂ ⇌ CH₃OH with standard ΔfH° and S° tabulated; find K at a given temperature.',
    explanation:
      '$\\Delta_\\mathrm{r} H^\\circ = \\Delta_\\mathrm{f} H^\\circ(\\ce{CH3OH}) - \\Delta_\\mathrm{f} H^\\circ(\\ce{CO})$ ($\\ce{H2}$ is an element, $\\Delta_\\mathrm{f} H^\\circ = 0$). $\\Delta_\\mathrm{r} S^\\circ = S^\\circ(\\ce{CH3OH}) - S^\\circ(\\ce{CO}) - 2S^\\circ(\\ce{H2})$. Then $\\Delta_\\mathrm{r} G^\\circ = \\Delta_\\mathrm{r} H^\\circ - T\\Delta_\\mathrm{r} S^\\circ$ and $K = \\exp(-\\Delta_\\mathrm{r} G^\\circ/RT)$. $K$ falls steeply with $T$ because the reaction is exothermic.',
    levels: ['ukcho1', 'ukcho2', 'icho'],
    reviewed: false,
    todoVerify: ['Gas-phase data: ΔfH°(CO) −110.5, ΔfH°(CH₃OH,g) −201.0 kJ/mol; S° CO 197.7, H₂ 130.7, CH₃OH(g) 239.9 J/K/mol'],
  },
  {
    id: 'ms-daniell-nernst',
    topic: 'electro',
    title: 'Daniell cell away from standard conditions',
    difficulty: 3,
    params: {
      Ecu: { unit: 'V', choices: [0.34], decimals: 2 },
      Ezn: { unit: 'V', choices: [-0.76], decimals: 2 },
      cu: { unit: 'mol/dm3', min: 1e-4, max: 1, log: true, sig: 2 },
      zn: { unit: 'mol/dm3', min: 1e-4, max: 1, log: true, sig: 2 },
      n: { unit: '1', choices: [2], decimals: 0 },
      T: { unit: 'K', choices: [298], decimals: 0 },
    },
    given: [
      { key: 'Ecu', label: 'E°(Cu²⁺/Cu)', from: 'p.Ecu' },
      { key: 'Ezn', label: 'E°(Zn²⁺/Zn)', from: 'p.Ezn' },
      { key: 'cu', label: '[Cu²⁺]', from: 'p.cu' },
      { key: 'zn', label: '[Zn²⁺]', from: 'p.zn' },
      { key: 'n', label: 'n', from: 'p.n' },
      { key: 'T', label: 'T', from: 'p.T' },
    ],
    constraint: (v) => Math.abs(Math.log10(v.zn! / v.cu!)) > 0.5,
    reference: [
      { id: 'E0', formula: 'ecell', solveFor: 'Ecell', inputs: { Ecat: 'g.Ecu', Ean: 'g.Ezn' } },
      { id: 'Q', label: 'Q', op: 'div', inputs: ['g.zn', 'g.cu'] },
      { id: 'E', formula: 'nernst', solveFor: 'E', inputs: { E0: 'n.E0', T: 'g.T', n: 'g.n', Q: 'n.Q' } },
      { id: 'dG', formula: 'gibbs-emf', solveFor: 'dG0', inputs: { n: 'g.n', E0: 'n.E' } },
    ],
    answer: { node: 'dG', label: 'ΔrG', unit: 'kJ/mol' },
    misconceptions: [
      {
        reference: [
          { id: 'E0', formula: 'ecell', solveFor: 'Ecell', inputs: { Ecat: 'g.Ecu', Ean: 'g.Ezn' } },
          { id: 'Q', op: 'div', inputs: ['g.cu', 'g.zn'] },
          { id: 'E', formula: 'nernst', solveFor: 'E', inputs: { E0: 'n.E0', T: 'g.T', n: 'g.n', Q: 'n.Q' } },
          { id: 'dG', formula: 'gibbs-emf', solveFor: 'dG0', inputs: { n: 'g.n', E0: 'n.E' } },
        ],
        answer: 'dG',
        message: 'Q is upside down. For Zn + Cu²⁺ → Zn²⁺ + Cu, Q = [Zn²⁺]/[Cu²⁺].',
      },
      {
        reference: [
          { id: 'E0', formula: 'ecell', solveFor: 'Ecell', inputs: { Ecat: 'g.Ecu', Ean: 'g.Ezn' } },
          { id: 'dG', formula: 'gibbs-emf', solveFor: 'dG0', inputs: { n: 'g.n', E0: 'n.E0' } },
        ],
        answer: 'dG',
        message: 'That is ΔrG° (standard conditions). Correct E for the actual concentrations with the Nernst equation first.',
      },
    ],
    wordings: [
      'A Daniell cell ($\\ce{Zn | Zn^2+ || Cu^2+ | Cu}$) has $E^\\circ(\\ce{Cu^2+}/\\ce{Cu}) = {Ecu}$ and $E^\\circ(\\ce{Zn^2+}/\\ce{Zn}) = {Ezn}$. With $[\\ce{Zn^2+}] = {zn}$ and $[\\ce{Cu^2+}] = {cu}$ at {T} ($n = {n}$), find $\\Delta_\\mathrm{r} G$ for the cell reaction.',
      '$\\ce{Zn(s) + Cu^2+(aq) -> Zn^2+(aq) + Cu(s)}$ at {T}: $E^\\circ(\\ce{Cu^2+}/\\ce{Cu}) = {Ecu}$, $E^\\circ(\\ce{Zn^2+}/\\ce{Zn}) = {Ezn}$, $[\\ce{Cu^2+}] = {cu}$, $[\\ce{Zn^2+}] = {zn}$, $n = {n}$. Calculate $\\Delta_\\mathrm{r} G$ under these conditions.',
    ],
    approachText: 'Daniell cell with standard potentials and non-standard ion concentrations; find ΔrG under these conditions.',
    explanation:
      '$E^\\circ = 0.34 - (-0.76) = 1.10\\,\\mathrm{V}$. $Q = [\\ce{Zn^2+}]/[\\ce{Cu^2+}]$; $E = E^\\circ - (RT/2F) \\ln Q$; then $\\Delta_\\mathrm{r} G = -2FE$.',
    levels: ['ukcho2', 'icho'],
    reviewed: false,
  },
  {
    id: 'ms-benzoic-ph',
    topic: 'equilibrium',
    title: 'pH of benzoic acid from a weighed sample',
    difficulty: 3,
    params: {
      m: { unit: 'g', min: 0.01, max: 2, log: true, sig: 3 },
      Ka: { unit: '1', choices: [6.3e-5], sig: 2 },
      V: { unit: 'cm3', min: 50, max: 1000, sig: 3, displayUnits: ['cm3', 'cm3', 'dm3'] },
    },
    masses: { M: 'C6H5COOH' },
    given: [
      { key: 'm', label: 'm', from: 'p.m' },
      { key: 'Ka', label: 'Kₐ', from: 'p.Ka' },
      { key: 'V', label: 'V', from: 'p.V' },
    ],
    // Concentrated enough that water's own H⁺ stays negligible, but below the solubility (0.028 mol dm⁻³ at 25 °C).
    constraint: (v) => v.m! / 0.12212 / v.V! > 1 && v.m! / 0.12212 / v.V! < 25,
    reference: [
      { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
      { id: 'c', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.n', V: 'g.V' } },
      { id: 'H', formula: 'weak-acid-exact', solveFor: 'H', inputs: { Ka: 'g.Ka', c: 'n.c' } },
      { id: 'pH', formula: 'ph', solveFor: 'pH', inputs: { H: 'n.H' } },
    ],
    answer: { node: 'pH', label: 'pH', unit: '1' },
    tolerance: { abs: 0.01 },
    misconceptions: [
      {
        reference: [
          { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'c', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.n', V: 'g.V' } },
          { id: 'H', formula: 'weak-acid-approx', solveFor: 'H', inputs: { Ka: 'g.Ka', c: 'n.c' } },
          { id: 'pH', formula: 'ph', solveFor: 'pH', inputs: { H: 'n.H' } },
        ],
        answer: 'pH',
        message: 'That uses √(Kₐc). At this dilution the acid is appreciably dissociated, so solve the quadratic.',
      },
    ],
    wordings: [
      '{m} of benzoic acid, $\\ce{C6H5COOH}$ ($K_\\mathrm{a} = {Ka}$), is dissolved in water to make {V} of solution. Calculate the $\\mathrm{pH}$ without assuming the dissociation is small.',
      'A student weighs {m} of benzoic acid ($\\ce{C6H5COOH}$, $K_\\mathrm{a} = {Ka}$) into a {V} volumetric flask and makes up to the mark. Find the exact $\\mathrm{pH}$ (ignore water autoionisation).',
    ],
    approachText:
      'A weighed mass of a weak acid with known M and Kₐ is made up to a known volume; find the pH without the small-x approximation.',
    explanation:
      '$n = m/M$, $c = n/V$, then solve $K_\\mathrm{a} = x^2/(c - x)$ for $x = [\\ce{H+}]$ and take $\\mathrm{pH} = -\\log_{10} x$.',
    levels: ['c3l6', 'ukcho1', 'icho'],
    reviewed: false,
    todoVerify: ['Benzoic acid Ka = 6.3e-5 (pKa 4.20) at 25 °C'],
  },
  {
    id: 'ms-eyring-arrhenius',
    topic: 'kinetics',
    title: 'From ΔG‡ to a reaction time at another temperature',
    difficulty: 3,
    params: {
      dGa: { unit: 'kJ/mol', min: 70, max: 100 },
      T1: { unit: 'K', choices: [298], decimals: 0 },
      Ea: { unit: 'kJ/mol', min: 60, max: 120 },
      T2: { unit: 'K', min: 310, max: 370, decimals: 0, displayUnits: ['K', 'degC'] },
      A0: { unit: '1', choices: [1], decimals: 0 },
      f: { unit: '1', choices: [0.5, 0.25, 0.2, 0.1, 0.05], sig: 2 },
    },
    given: [
      { key: 'dGa', label: 'ΔG‡', from: 'p.dGa' },
      { key: 'T1', label: 'T₁', from: 'p.T1' },
      { key: 'Ea', label: 'Eₐ', from: 'p.Ea' },
      { key: 'T2', label: 'T₂', from: 'p.T2' },
      { key: 'A0', label: '[A]₀', from: 'p.A0' },
      { key: 'f', label: '[A]', from: 'p.f' },
    ],
    reference: [
      { id: 'k1', formula: 'eyring', solveFor: 'k', inputs: { T: 'g.T1', dGa: 'g.dGa' } },
      { id: 'k2', formula: 'arrhenius-two-point', solveFor: 'k2', inputs: { k1: 'n.k1', T1: 'g.T1', T2: 'g.T2', Ea: 'g.Ea' } },
      { id: 't', formula: 'first-order', solveFor: 't', inputs: { A: 'g.f', A0: 'g.A0', k: 'n.k2' } },
    ],
    answer: { node: 't', label: 't', unit: 'min' },
    misconceptions: [
      {
        reference: [
          { id: 'k1', formula: 'eyring', solveFor: 'k', inputs: { T: 'g.T1', dGa: 'g.dGa' } },
          { id: 't', formula: 'first-order', solveFor: 't', inputs: { A: 'g.f', A0: 'g.A0', k: 'n.k1' } },
        ],
        answer: 't',
        message: 'That is the time at T₁. Use the activation energy to get k at T₂ first.',
      },
    ],
    wordings: [
      'A unimolecular rearrangement has $\\Delta G^\\ddagger = {dGa}$ at {T1} and $E_\\mathrm{a} = {Ea}$. Taking $[\\mathrm{A}]_0 = {A0}$, how long does it take at {T2} for $[\\mathrm{A}]$ to fall to {f}?',
      '$\\Delta G^\\ddagger$ for a first-order isomerisation is {dGa} at {T1}; its Arrhenius activation energy is {Ea}. At {T2}, how long until $[\\mathrm{A}]/[\\mathrm{A}]_0 = {f}$? (Use $[\\mathrm{A}]_0 = {A0}$.)',
    ],
    approachText: 'First-order reaction: ΔG‡ known at T₁ and Eₐ known; find the time to reach a given fraction remaining at T₂.',
    explanation: 'Eyring gives $k$ at $T_1$; two-point Arrhenius moves it to $T_2$; then $t = \\ln([\\mathrm{A}]_0/[\\mathrm{A}])/k$.',
    levels: ['icho'],
    reviewed: false,
  },
  {
    id: 'ms-enzyme-ssa',
    topic: 'kinetics',
    title: 'Enzyme kinetics from elementary rate constants',
    difficulty: 3,
    params: {
      k1: { unit: 'dm3/(mol s)', min: 1e6, max: 1e8, log: true, sig: 2 },
      km1: { unit: '1/s', min: 1e2, max: 1e4, log: true, sig: 2 },
      r: { unit: '1', min: 0.3, max: 3, log: true },
      E0: { unit: 'mol/dm3', min: 1e-9, max: 1e-7, log: true, sig: 2 },
      rS: { unit: '1', min: 0.2, max: 5, log: true },
    },
    setup: [
      { id: 'k2', op: 'mul', inputs: ['p.r', 'p.km1'] },
      { id: 'sum', op: 'add', inputs: ['p.km1', 'n.k2'] },
      { id: 'Km', op: 'div', inputs: ['n.sum', 'p.k1'] },
      { id: 'S', op: 'mul', inputs: ['p.rS', 'n.Km'] },
    ],
    given: [
      { key: 'k1', label: 'k₁', from: 'p.k1' },
      { key: 'km1', label: 'k₋₁', from: 'p.km1' },
      { key: 'k2', label: 'k₂', from: 'n.k2', sig: 2 },
      { key: 'E0', label: '[E]₀', from: 'p.E0' },
      { key: 'S', label: '[S]', from: 'n.S', unit: 'mol/dm3', sig: 2 },
    ],
    reference: [
      { id: 'sum', label: 'k₋₁ + k₂', op: 'add', inputs: ['g.km1', 'g.k2'] },
      { id: 'Km', label: 'K_M', op: 'div', inputs: ['n.sum', 'g.k1'] },
      { id: 'Vmax', label: 'V_max', op: 'mul', inputs: ['g.k2', 'g.E0'] },
      { id: 'VS', label: 'V_max[S]', op: 'mul', inputs: ['n.Vmax', 'g.S'] },
      { id: 'den', label: 'K_M + [S]', op: 'add', inputs: ['n.Km', 'g.S'] },
      { id: 'v', label: 'v₀', op: 'div', inputs: ['n.VS', 'n.den'] },
    ],
    answer: { node: 'v', label: 'v₀', unit: 'mol/(dm3 s)' },
    misconceptions: [
      {
        reference: [
          { id: 'Ks', op: 'div', inputs: ['g.km1', 'g.k1'] },
          { id: 'Vmax', op: 'mul', inputs: ['g.k2', 'g.E0'] },
          { id: 'VS', op: 'mul', inputs: ['n.Vmax', 'g.S'] },
          { id: 'den', op: 'add', inputs: ['n.Ks', 'g.S'] },
          { id: 'v', op: 'div', inputs: ['n.VS', 'n.den'] },
        ],
        answer: 'v',
        message: 'That uses K_S = k₋₁/k₁ (pre-equilibrium). With k₂ comparable to k₋₁, the steady-state K_M = (k₋₁ + k₂)/k₁.',
      },
    ],
    wordings: [
      'An enzyme follows $\\ce{E + S <=> ES -> E + P}$ with $k_1 = {k1}$, $k_{-1} = {km1}$ and $k_2 = {k2}$. With $[\\mathrm{E}]_0 = {E0}$ and $[\\mathrm{S}] = {S}$ ($\\gg [\\mathrm{E}]_0$), use the steady-state approximation to find the initial rate.',
      'For $\\ce{E + S <=> ES}$ ($k_1 = {k1}$, $k_{-1} = {km1}$) and $\\ce{ES -> E + P}$ ($k_2 = {k2}$), find $v_0$ at $[\\mathrm{E}]_0 = {E0}$ and $[\\mathrm{S}] = {S}$.',
    ],
    approachText:
      'Enzyme mechanism with all three elementary rate constants, [E]₀ and [S] known; steady state on ES. Find the initial rate.',
    explanation:
      'Steady state on ES gives $K_\\mathrm{M} = (k_{-1} + k_2)/k_1$ and $V_\\mathrm{max} = k_2[\\mathrm{E}]_0$; then $v_0 = V_\\mathrm{max}[\\mathrm{S}]/(K_\\mathrm{M} + [\\mathrm{S}])$.',
    levels: ['ukcho2', 'icho'],
    reviewed: false,
  },
  {
    id: 'ms-hi-ice',
    topic: 'equilibrium',
    title: 'H₂ + I₂ ⇌ 2HI: equilibrium amounts',
    difficulty: 3,
    params: {
      K: { unit: '1', min: 40, max: 60, sig: 2 },
      nH2: { unit: 'mol', min: 0.05, max: 1, sig: 2 },
      nI2: { unit: 'mol', min: 0.05, max: 1, sig: 2 },
      V: { unit: 'dm3', min: 1, max: 10, sig: 2 },
    },
    given: [
      { key: 'K', label: 'Kc', from: 'p.K' },
      { key: 'nH2', label: 'n(H₂)', from: 'p.nH2' },
      { key: 'nI2', label: 'n(I₂)', from: 'p.nI2' },
      { key: 'V', label: 'V', from: 'p.V' },
    ],
    reference: [
      { id: 'cH2', label: '[H₂]₀', formula: 'concentration', solveFor: 'c', inputs: { n: 'g.nH2', V: 'g.V' } },
      { id: 'cI2', label: '[I₂]₀', formula: 'concentration', solveFor: 'c', inputs: { n: 'g.nI2', V: 'g.V' } },
      {
        id: 'xi',
        formula: 'ice',
        solveFor: 'xi',
        // H₂ + I₂ ⇌ 2HI: ν = −1, −1, +2; no HI at the start.
        inputs: { K: 'g.K', nu1: '#-1', X01: 'n.cH2', nu2: '#-1', X02: 'n.cI2', nu3: '#2', X03: '#0@mol/dm3' },
      },
      { id: 'cHI', label: '[HI]', op: 'scale', inputs: ['n.xi'], coef: 2 },
      { id: 'nHI', label: 'n(HI)', op: 'mul', inputs: ['n.cHI', 'g.V'] },
    ],
    answer: { node: 'nHI', label: 'n(HI)', unit: 'mol' },
    misconceptions: [
      {
        reference: [
          { id: 'cH2', formula: 'concentration', solveFor: 'c', inputs: { n: 'g.nH2', V: 'g.V' } },
          { id: 'cI2', formula: 'concentration', solveFor: 'c', inputs: { n: 'g.nI2', V: 'g.V' } },
          {
            id: 'xi',
            formula: 'ice',
            solveFor: 'xi',
            // H₂ + I₂ ⇌ 2HI: ν = −1, −1, +2; no HI at the start.
            inputs: { K: 'g.K', nu1: '#-1', X01: 'n.cH2', nu2: '#-1', X02: 'n.cI2', nu3: '#2', X03: '#0@mol/dm3' },
          },
          { id: 'nHI', op: 'mul', inputs: ['n.xi', 'g.V'] },
        ],
        answer: 'nHI',
        message: 'ξ is the extent of reaction; each unit of ξ makes 2 HI, so [HI] = 2ξ.',
      },
    ],
    wordings: [
      '$\\ce{H2(g) + I2(g) <=> 2HI(g)}$ has $K_\\mathrm{c} = {K}$ at the temperature of the experiment. {nH2} of $\\ce{H2}$ and {nI2} of $\\ce{I2}$ are sealed in a {V} flask. How many moles of HI are present at equilibrium?',
      '{nH2} $\\ce{H2}$ and {nI2} $\\ce{I2}$ are heated in a sealed {V} vessel until equilibrium is reached ($K_\\mathrm{c} = {K}$). Find the amount of HI formed.',
    ],
    approachText:
      'H₂ + I₂ ⇌ 2HI in a sealed flask with Kc and initial amounts known; find the equilibrium amount of HI using the ICE helper.',
    explanation:
      'Convert to concentrations, solve $K_\\mathrm{c} = (2\\xi)^2/(([\\ce{H2}]_0 - \\xi)([\\ce{I2}]_0 - \\xi))$ for $\\xi$ with every concentration positive, then $n(\\ce{HI}) = 2\\xi V$. ($\\Delta n_\\mathrm{gas} = 0$, so the volume actually cancels.)',
    levels: ['c3l6', 'ukcho1', 'icho'],
    reviewed: false,
  },
];
