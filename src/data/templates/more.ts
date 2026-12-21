/** Further feed templates across thermodynamics, equilibrium, electrochemistry and spectroscopy. */
import type { CalcTemplate } from '@/engine/template';

export const moreTemplates: CalcTemplate[] = [
  {
    id: 'calc-kirchhoff',
    topic: 'thermo',
    title: 'ΔH at another temperature (Kirchhoff)',
    difficulty: 2,
    params: {
      dH1: { unit: 'kJ/mol', min: -300, max: 200 },
      dCp: { unit: 'J/(K mol)', min: -60, max: 60 },
      T1: { unit: 'K', choices: [298], decimals: 0 },
      T2: { unit: 'K', min: 350, max: 1000, decimals: 0 },
    },
    given: [
      { key: 'dH1', label: 'ΔH(T₁)', from: 'p.dH1' },
      { key: 'dCp', label: 'ΔCₚ', from: 'p.dCp' },
      { key: 'T1', label: 'T₁', from: 'p.T1' },
      { key: 'T2', label: 'T₂', from: 'p.T2' },
    ],
    constraint: (v) => Math.abs(v.dCp!) > 5,
    reference: [{ id: 'dH2', formula: 'kirchhoff', solveFor: 'dH2', inputs: { dH1: 'g.dH1', dCp: 'g.dCp', T1: 'g.T1', T2: 'g.T2' } }],
    answer: { node: 'dH2', label: 'ΔH(T₂)', unit: 'kJ/mol' },
    tolerance: 0.005,
    misconceptions: [
      {
        reference: [
          { id: 'x', op: 'mul', inputs: ['g.dCp', 'g.T2'] },
          { id: 'dH2', op: 'add', inputs: ['g.dH1', 'n.x'] },
        ],
        answer: 'dH2',
        message: 'ΔCₚ multiplies the temperature change (T₂ − T₁), not T₂ itself.',
      },
    ],
    wordings: [
      '$\\Delta H = {dH1}$ at {T1} and $\\Delta C_p = {dCp}$ (assumed constant). Find $\\Delta H$ at {T2}.',
      'A reaction has $\\Delta_\\mathrm{r} H = {dH1}$ at {T1}. Given $\\Delta_\\mathrm{r} C_p = {dCp}$, what is $\\Delta_\\mathrm{r} H$ at {T2}?',
    ],
    explanation:
      '$\\Delta H(T_2) = \\Delta H(T_1) + \\Delta C_p(T_2 - T_1)$. $\\Delta C_p$ is in J, $\\Delta H$ in kJ: watch the factor of 1000.',
    levels: ['ukcho2', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-clausius-bp',
    topic: 'thermo',
    title: 'Boiling point at reduced pressure',
    difficulty: 2,
    params: {
      T1: { unit: 'K', min: 320, max: 420, decimals: 0 },
      dS: { unit: 'J/(K mol)', min: 80, max: 100 },
      p1: { unit: 'kPa', choices: [101.325], sig: 6 },
      p2: { unit: 'kPa', min: 10, max: 90, sig: 2 },
    },
    // Trouton-like ΔvapH ≈ Tb·ΔvapS keeps the data realistic.
    setup: [{ id: 'dvapH', op: 'mul', inputs: ['p.T1', 'p.dS'] }],
    given: [
      { key: 'T1', label: 'T_b', from: 'p.T1' },
      { key: 'p1', label: 'p₁', from: 'p.p1' },
      { key: 'dvapH', label: 'ΔvapH', from: 'n.dvapH', unit: 'kJ/mol', sig: 3 },
      { key: 'p2', label: 'p₂', from: 'p.p2' },
    ],
    reference: [
      { id: 'T2', formula: 'clausius-clapeyron', solveFor: 'T2', inputs: { p1: 'g.p1', p2: 'g.p2', T1: 'g.T1', dvapH: 'g.dvapH' } },
    ],
    answer: { node: 'T2', label: 'T₂', unit: 'K' },
    tolerance: 0.003,
    wordings: [
      'A liquid boils at {T1} under {p1} and has $\\Delta_\\mathrm{vap} H = {dvapH}$. At what temperature does it boil when the pressure is {p2}?',
      'With $\\Delta_\\mathrm{vap} H = {dvapH}$ and a normal boiling point of {T1} (at {p1}), estimate the boiling point at {p2}.',
    ],
    explanation:
      'Clausius–Clapeyron: $1/T_2 = 1/T_1 - R \\ln(p_2/p_1)/\\Delta_\\mathrm{vap} H$. Lower pressure gives a lower boiling point.',
    levels: ['ukcho2', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-entropy-heating',
    topic: 'thermo',
    title: 'Entropy change on heating',
    difficulty: 1,
    params: {
      n: { unit: 'mol', min: 0.5, max: 5, sig: 2 },
      Cp: { unit: 'J/(K mol)', min: 20, max: 150 },
      T1: { unit: 'K', min: 273, max: 350, decimals: 0 },
      dT: { unit: 'K', kind: 'delta-temp', min: 20, max: 200, decimals: 0 },
    },
    setup: [{ id: 'T2', op: 'add', inputs: ['p.T1', 'p.dT'] }],
    given: [
      { key: 'n', label: 'n', from: 'p.n' },
      { key: 'Cp', label: 'Cₚ', from: 'p.Cp' },
      { key: 'T1', label: 'T₁', from: 'p.T1', decimals: 0, displayUnits: ['K', 'degC'] },
      { key: 'T2', label: 'T₂', from: 'n.T2', decimals: 0, displayUnits: ['K', 'degC'] },
    ],
    reference: [{ id: 'dS', formula: 'entropy-heating', solveFor: 'dS', inputs: { n: 'g.n', Cp: 'g.Cp', T1: 'g.T1', T2: 'g.T2' } }],
    answer: { node: 'dS', label: 'ΔS', unit: 'J/K' },
    wordings: [
      '{n} of a substance ($C_p = {Cp}$) is heated at constant pressure from {T1} to {T2}. Find $\\Delta S$.',
      'Calculate the entropy change when {n} of a liquid with $C_p = {Cp}$ is warmed from {T1} to {T2}.',
    ],
    explanation: '$\\Delta S = nC_p \\ln(T_2/T_1)$, with both temperatures in kelvin (a ratio of Celsius values is meaningless).',
    levels: ['ukcho2', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-hess',
    topic: 'thermo',
    title: "Hess's law from enthalpies of formation",
    difficulty: 1,
    params: {
      A: { unit: 'kJ/mol', min: -500, max: 100 },
      B: { unit: 'kJ/mol', min: -500, max: 100 },
      C: { unit: 'kJ/mol', min: -500, max: 100 },
      D: { unit: 'kJ/mol', min: -500, max: 100 },
    },
    given: [
      { key: 'A', label: 'ΔfH(A)', from: 'p.A' },
      { key: 'B', label: 'ΔfH(B)', from: 'p.B' },
      { key: 'C', label: 'ΔfH(C)', from: 'p.C' },
      { key: 'D', label: 'ΔfH(D)', from: 'p.D' },
    ],
    constraint: (v) => Math.abs(v.answer!) > 5000,
    reference: [{ id: 'dH', label: 'ΔrH', op: 'sum', inputs: ['g.C', 'g.D', 'g.A', 'g.B'], coefs: [3, 1, -2, -1] }],
    answer: { node: 'dH', label: 'ΔrH', unit: 'kJ/mol' },
    misconceptions: [
      {
        reference: [{ id: 'dH', op: 'sum', inputs: ['g.C', 'g.D', 'g.A', 'g.B'], coefs: [1, 1, -1, -1] }],
        answer: 'dH',
        message: 'Each ΔfH must be multiplied by its stoichiometric coefficient (3 for C, 2 for A).',
      },
    ],
    wordings: [
      'For $\\ce{2A + B -> 3C + D}$: $\\Delta_\\mathrm{f} H(\\mathrm{A}) = {A}$, $\\Delta_\\mathrm{f} H(\\mathrm{B}) = {B}$, $\\Delta_\\mathrm{f} H(\\mathrm{C}) = {C}$, $\\Delta_\\mathrm{f} H(\\mathrm{D}) = {D}$. Find $\\Delta_\\mathrm{r} H$.',
      "Use Hess's law to find $\\Delta_\\mathrm{r} H$ for $\\ce{2A + B -> 3C + D}$, given $\\Delta_\\mathrm{f} H$: A {A}, B {B}, C {C}, D {D}.",
    ],
    approachText: 'Reaction 2A + B → 3C + D with ΔfH known for every species.',
    explanation:
      '$\\Delta_\\mathrm{r} H = \\sum \\nu \\Delta_\\mathrm{f} H(\\text{products}) - \\sum \\nu \\Delta_\\mathrm{f} H(\\text{reactants}) = 3\\Delta_\\mathrm{f} H(\\mathrm{C}) + \\Delta_\\mathrm{f} H(\\mathrm{D}) - 2\\Delta_\\mathrm{f} H(\\mathrm{A}) - \\Delta_\\mathrm{f} H(\\mathrm{B})$.',
    levels: ['alevel', 'c3l6', 'ukcho1', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-dh-du',
    topic: 'thermo',
    title: 'ΔH from a bomb-calorimeter ΔU',
    difficulty: 1,
    params: {
      dU: { unit: 'kJ/mol', min: -3000, max: -200, sig: 4 },
      dn: { unit: '1', choices: [-3, -2, -1.5, -1, -0.5, 0.5, 1, 2], decimals: 1 },
      T: { unit: 'K', choices: [298], decimals: 0 },
    },
    given: [
      { key: 'dU', label: 'ΔU', from: 'p.dU' },
      { key: 'dn', label: 'Δn_gas', from: 'p.dn' },
      { key: 'T', label: 'T', from: 'p.T' },
    ],
    reference: [{ id: 'dH', formula: 'dh-du', solveFor: 'dH', inputs: { dU: 'g.dU', dn: 'g.dn', T: 'g.T' } }],
    answer: { node: 'dH', label: 'ΔH', unit: 'kJ/mol' },
    tolerance: 0.0003,
    wordings: [
      'A combustion in a bomb calorimeter gives $\\Delta U = {dU}$ at {T}. The moles of gas change by $\\Delta n_\\mathrm{gas} = {dn}$ per mole of reaction. Find $\\Delta H$.',
      'Convert $\\Delta_\\mathrm{c} U = {dU}$ into $\\Delta_\\mathrm{c} H$ at {T}, given $\\Delta n_\\mathrm{gas} = {dn}$.',
    ],
    explanation:
      '$\\Delta H = \\Delta U + \\Delta n_\\mathrm{gas} RT$. The correction is only a few $\\mathrm{kJ\\,mol^{-1}}$, so keep 4 significant figures.',
    levels: ['ukcho1', 'ukcho2', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-kp-kc',
    topic: 'equilibrium',
    title: 'Kp from Kc',
    difficulty: 1,
    params: {
      Kc: { unit: '1', min: 1e-3, max: 1e3, log: true, sig: 2 },
      T: { unit: 'K', min: 300, max: 1000, decimals: 0 },
      dn: { unit: '1', choices: [-2, -1, 1, 2], decimals: 0 },
    },
    given: [
      { key: 'Kc', label: 'K_c', from: 'p.Kc' },
      { key: 'T', label: 'T', from: 'p.T' },
      { key: 'dn', label: 'Δn_gas', from: 'p.dn' },
    ],
    reference: [{ id: 'Kp', formula: 'kp-kc', solveFor: 'Kp', inputs: { Kc: 'g.Kc', T: 'g.T', dn: 'g.dn' } }],
    answer: { node: 'Kp', label: 'K_p', unit: '1' },
    misconceptions: [
      {
        reference: [{ id: 'Kp', formula: 'kp-kc', solveFor: 'Kc', inputs: { Kp: 'g.Kc', T: 'g.T', dn: 'g.dn' } }],
        answer: 'Kp',
        message: 'The exponent is upside down: Kp = Kc(c°RT/p°)^Δn with Δn = gaseous products − reactants.',
      },
    ],
    wordings: [
      'A gas-phase equilibrium has $K_\\mathrm{c} = {Kc}$ at {T} and $\\Delta n_\\mathrm{gas} = {dn}$. Find $K_\\mathrm{p}$ (standard states $1\\,\\mathrm{mol\\,dm^{-3}}$ and $1\\,\\mathrm{bar}$).',
      'Convert $K_\\mathrm{c} = {Kc}$ to $K_\\mathrm{p}$ at {T} for a reaction with $\\Delta n_\\mathrm{gas} = {dn}$.',
    ],
    explanation:
      '$K_\\mathrm{p} = K_\\mathrm{c}(c^\\circ RT/p^\\circ)^{\\Delta n}$; with $c^\\circ = 1\\,\\mathrm{mol\\,dm^{-3}}$ and $p^\\circ = 1\\,\\mathrm{bar}$, $c^\\circ R/p^\\circ = 0.08314\\,\\mathrm{K^{-1}}$.',
    levels: ['ukcho1', 'ukcho2', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-ksp',
    topic: 'equilibrium',
    title: 'Solubility from Ksp',
    difficulty: 2,
    params: {
      Ksp: { unit: '1', min: 1e-15, max: 1e-5, log: true, sig: 2 },
      x: { unit: '1', choices: [1, 1, 2], decimals: 0 },
      y: { unit: '1', choices: [1, 2, 3], decimals: 0 },
    },
    given: [
      { key: 'Ksp', label: 'K_sp', from: 'p.Ksp' },
      { key: 'x', label: 'x', from: 'p.x' },
      { key: 'y', label: 'y', from: 'p.y' },
    ],
    reference: [{ id: 's', formula: 'ksp-solubility', solveFor: 's', inputs: { Ksp: 'g.Ksp', x: 'g.x', y: 'g.y' } }],
    answer: { node: 's', label: 's', unit: 'mol/dm3' },
    wordings: [
      'A salt $\\mathrm{M}_x\\mathrm{X}_y$ with $x = {x}$ and $y = {y}$ has $K_\\mathrm{sp} = {Ksp}$. Find its molar solubility in pure water.',
      '$K_\\mathrm{sp} = {Ksp}$ for a sparingly soluble salt $\\mathrm{M}_x\\mathrm{X}_y$ ($x = {x}$, $y = {y}$). What is $s$?',
    ],
    explanation: '$K_\\mathrm{sp} = (xs)^x(ys)^y = x^x y^y s^{x+y}$. Do not forget the $x^x y^y$ factor (e.g. $4s^3$ for $\\ce{MX2}$).',
    levels: ['c3l6', 'ukcho1', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-weak-base-ph',
    topic: 'equilibrium',
    title: 'pH of a weak base',
    difficulty: 2,
    params: {
      Kb: { unit: '1', min: 1e-6, max: 1e-3, log: true, sig: 2 },
      c: { unit: 'mol/dm3', min: 0.01, max: 0.5, sig: 2 },
      pKw: { unit: '1', choices: [14], decimals: 2 },
    },
    given: [
      { key: 'Kb', label: 'K_b', from: 'p.Kb' },
      { key: 'c', label: 'c', from: 'p.c' },
      { key: 'pKw', label: 'pK_w', from: 'p.pKw' },
    ],
    constraint: (v) => v.Kb! / (v.c! / 1000) < 0.0025,
    reference: [
      { id: 'OH', formula: 'weak-base-approx', solveFor: 'OH', inputs: { Kb: 'g.Kb', c: 'g.c' } },
      { id: 'pOH', formula: 'poh', solveFor: 'pOH', inputs: { OH: 'n.OH' } },
      { id: 'pH', formula: 'pkw', solveFor: 'pH', inputs: { pOH: 'n.pOH', pKw: 'g.pKw' } },
    ],
    answer: { node: 'pH', label: 'pH', unit: '1' },
    tolerance: { abs: 0.02 },
    misconceptions: [
      {
        reference: [
          { id: 'OH', formula: 'weak-base-approx', solveFor: 'OH', inputs: { Kb: 'g.Kb', c: 'g.c' } },
          { id: 'pOH', formula: 'poh', solveFor: 'pOH', inputs: { OH: 'n.OH' } },
        ],
        answer: 'pOH',
        message: 'That is the pOH. pH = pKw − pOH.',
      },
    ],
    wordings: [
      'Calculate the $\\mathrm{pH}$ of a {c} solution of a weak base B ($K_\\mathrm{b} = {Kb}$) at $25\\,^\\circ\\mathrm{C}$ ($\\mathrm{p}K_\\mathrm{w} = {pKw}$).',
      'A weak base has $K_\\mathrm{b} = {Kb}$. What is the $\\mathrm{pH}$ of a {c} solution? ($\\mathrm{p}K_\\mathrm{w} = {pKw}$)',
    ],
    explanation:
      '$[\\ce{OH-}] \\approx \\sqrt{K_\\mathrm{b} c}$, $\\mathrm{pOH} = -\\log_{10}[\\ce{OH-}]$, then $\\mathrm{pH} = \\mathrm{p}K_\\mathrm{w} - \\mathrm{pOH}$.',
    levels: ['ukcho1', 'ukcho2', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-electrolysis-mass',
    topic: 'electro',
    title: 'Mass deposited by electrolysis',
    difficulty: 2,
    params: {
      I: { unit: 'A', min: 0.2, max: 5, sig: 2 },
      t: { unit: 'min', min: 10, max: 120, sig: 2 },
      z: { unit: '1', choices: [1, 2, 3], decimals: 0 },
      M: { unit: 'g/mol', min: 20, max: 210, sig: 4 },
    },
    given: [
      { key: 'I', label: 'I', from: 'p.I' },
      { key: 't', label: 't', from: 'p.t' },
      { key: 'z', label: 'z', from: 'p.z' },
      { key: 'M', label: 'M', from: 'p.M' },
    ],
    reference: [
      { id: 'Q', formula: 'charge', solveFor: 'Q', inputs: { I: 'g.I', t: 'g.t' } },
      { id: 'n', formula: 'faraday', solveFor: 'n', inputs: { Q: 'n.Q', z: 'g.z' } },
      { id: 'm', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.M' } },
    ],
    answer: { node: 'm', label: 'm', unit: 'g' },
    misconceptions: [
      {
        reference: [
          { id: 'Q', formula: 'charge', solveFor: 'Q', inputs: { I: 'g.I', t: 'g.t' } },
          { id: 'n', formula: 'faraday', solveFor: 'n', inputs: { Q: 'n.Q', z: '#1' } },
          { id: 'm', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.M' } },
        ],
        answer: 'm',
        message: 'Each metal ion needs z electrons: n = Q/(zF).',
      },
    ],
    wordings: [
      'A current of {I} passes for {t} through a solution of $\\ce{M^{z+}}$ ($z = {z}$; $M = {M}$). What mass of metal is deposited?',
      'How much metal ($M = {M}$) plates out when {I} flows for {t} through a solution of its {z}+ ion ($z = {z}$)?',
    ],
    approachText: 'Electrolysis: current, time, ion charge z and molar mass known. Find the mass deposited.',
    explanation: '$Q = It$, $n = Q/(zF)$, $m = nM$. Time must be in seconds for coulombs.',
    levels: ['c3l6', 'ukcho1', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-ecell',
    topic: 'electro',
    title: 'E°cell from reduction potentials',
    difficulty: 1,
    params: {
      Ecat: { unit: 'V', min: -0.5, max: 1.8, decimals: 2 },
      Ean: { unit: 'V', min: -2.5, max: 0.5, decimals: 2 },
    },
    given: [
      { key: 'Ecat', label: 'E°(cathode)', from: 'p.Ecat' },
      { key: 'Ean', label: 'E°(anode)', from: 'p.Ean' },
    ],
    constraint: (v) => v.Ecat! - v.Ean! > 0.1 && Math.abs(v.Ean!) > 0.02,
    reference: [{ id: 'Ecell', formula: 'ecell', solveFor: 'Ecell', inputs: { Ecat: 'g.Ecat', Ean: 'g.Ean' } }],
    answer: { node: 'Ecell', label: 'E°cell', unit: 'V' },
    tolerance: { abs: 0.005 },
    misconceptions: [
      {
        reference: [{ id: 'E', op: 'add', inputs: ['g.Ecat', 'g.Ean'] }],
        answer: 'E',
        message: 'Both values are reduction potentials: subtract, E°cell = E°(cathode) − E°(anode). Do not flip and add.',
      },
    ],
    wordings: [
      'The cathode half-cell has $E^\\circ = {Ecat}$ and the anode half-cell $E^\\circ = {Ean}$ (both reduction potentials). Find $E^\\circ_\\mathrm{cell}$.',
      'Standard reduction potentials: cathode {Ecat}, anode {Ean}. What is the standard cell potential?',
    ],
    explanation: '$E^\\circ_\\mathrm{cell} = E^\\circ(\\text{cathode}) - E^\\circ(\\text{anode})$, using reduction potentials for both.',
    levels: ['alevel', 'c3l6', 'ukcho1', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-beer-lambert',
    topic: 'other',
    title: 'Concentration from absorbance',
    difficulty: 1,
    params: {
      A: { unit: '1', min: 0.1, max: 1.5, decimals: 2 },
      eps: { unit: 'dm3/(mol cm)', min: 1e2, max: 5e4, log: true, sig: 2 },
      l: { unit: 'cm', choices: [0.5, 1, 1, 2], decimals: 1 },
    },
    given: [
      { key: 'A', label: 'A', from: 'p.A' },
      { key: 'eps', label: 'ε', from: 'p.eps' },
      { key: 'l', label: 'l', from: 'p.l' },
    ],
    reference: [{ id: 'c', formula: 'beer-lambert', solveFor: 'c', inputs: { A: 'g.A', eps: 'g.eps', l: 'g.l' } }],
    answer: { node: 'c', label: 'c', unit: 'mol/dm3' },
    wordings: [
      'A solution has absorbance {A} in a {l} cell. If $\\varepsilon = {eps}$, what is its concentration?',
      'Find $c$ from $A = {A}$, $\\varepsilon = {eps}$ and a path length of {l}.',
    ],
    explanation: '$c = A/(\\varepsilon l)$. Keep $\\varepsilon$ and $l$ in matching length units (cm here).',
    levels: ['c3l6', 'ukcho1', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-bond-wavelength',
    topic: 'other',
    title: 'Wavelength to break a bond',
    difficulty: 1,
    params: {
      Em: { unit: 'kJ/mol', min: 150, max: 500 },
    },
    given: [{ key: 'Em', label: 'D(X–Y)', from: 'p.Em' }],
    reference: [{ id: 'lambda', formula: 'photon-molar', solveFor: 'lambda', inputs: { Em: 'g.Em' } }],
    answer: { node: 'lambda', label: 'λ', unit: 'nm' },
    wordings: [
      'A bond has a dissociation energy of {Em}. What is the longest wavelength of light that can break it?',
      'Find the maximum photon wavelength able to cleave a bond of energy {Em}.',
    ],
    explanation: 'Per photon $E = D/N_\\mathrm{A}$, so $\\lambda = N_\\mathrm{A} hc / D$. Higher bond energy needs shorter wavelength.',
    levels: ['c3l6', 'ukcho1', 'icho'],
    reviewed: false,
  },
];
