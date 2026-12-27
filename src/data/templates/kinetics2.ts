/** Steady-state, pre-equilibrium and other kinetics feed templates. */
import type { CalcTemplate } from '@/engine/template';

export const kineticsTemplates2: CalcTemplate[] = [
  {
    id: 'calc-ssa-keff',
    topic: 'kinetics',
    title: 'Steady state: A ⇌ I → P',
    difficulty: 2,
    params: {
      k1: { unit: '1/s', min: 1e-3, max: 10, log: true, sig: 2 },
      km1: { unit: '1/s', min: 10, max: 1e4, log: true, sig: 2 },
      r: { unit: '1', min: 0.2, max: 5, log: true },
    },
    setup: [{ id: 'k2', op: 'mul', inputs: ['p.r', 'p.km1'] }],
    given: [
      { key: 'k1', label: 'k₁', from: 'p.k1' },
      { key: 'km1', label: 'k₋₁', from: 'p.km1' },
      { key: 'k2', label: 'k₂', from: 'n.k2', sig: 2 },
    ],
    // With k₂ = k₋₁, both slips below give the same answer. Steady state needs I to stay scarce: k₁ ≪ k₋₁ + k₂.
    constraint: (v) => Math.abs(v.k2! / v.km1! - 1) > 0.05 && v.k1! < 0.1 * (v.km1! + v.k2!),
    // Derived, not looked up: steady state on I gives k_eff = k₁k₂/(k₋₁ + k₂).
    reference: [
      { id: 'k12', label: 'k₁k₂', op: 'mul', inputs: ['g.k1', 'g.k2'] },
      { id: 'den', label: 'k₋₁ + k₂', op: 'add', inputs: ['g.km1', 'g.k2'] },
      { id: 'keff', label: 'k_eff', op: 'div', inputs: ['n.k12', 'n.den'] },
    ],
    answer: { node: 'keff', label: 'k_eff', unit: '1/s' },
    misconceptions: [
      {
        reference: [
          { id: 'k12', op: 'mul', inputs: ['g.k1', 'g.k2'] },
          { id: 'kobs', op: 'div', inputs: ['n.k12', 'g.km1'] },
        ],
        answer: 'kobs',
        message:
          'That is the pre-equilibrium result k₁k₂/k₋₁, which needs k₋₁ ≫ k₂. Here they are comparable: use the steady-state expression.',
      },
      {
        reference: [{ id: 'k', op: 'scale', inputs: ['g.k1'], coef: 1 }],
        answer: 'k',
        message: 'That takes the first step as rate-determining, which only holds when k₂ ≫ k₋₁.',
      },
    ],
    wordings: [
      'For $\\ce{A <=> I -> P}$, $k_1 = {k1}$, $k_{-1} = {km1}$ and $k_2 = {k2}$. Using the steady-state approximation for I, find the effective first-order rate constant for loss of A.',
      'A reacts through an intermediate: $\\ce{A <=> I}$ ($k_1 = {k1}$, $k_{-1} = {km1}$), then $\\ce{I -> P}$ ($k_2 = {k2}$). Apply the steady-state approximation to I and find $k_\\mathrm{eff}$ in $\\text{rate} = k_\\mathrm{eff}[\\mathrm{A}]$.',
    ],
    approachText: 'A ⇌ I → P with all three rate constants known; steady state on I.',
    explanation:
      '$\\mathrm{d}[\\mathrm{I}]/\\mathrm{d}t = k_1[\\mathrm{A}] - k_{-1}[\\mathrm{I}] - k_2[\\mathrm{I}] = 0$ gives $[\\mathrm{I}] = k_1[\\mathrm{A}]/(k_{-1} + k_2)$, so $\\text{rate} = k_2[\\mathrm{I}] = k_1k_2[\\mathrm{A}]/(k_{-1} + k_2)$: $k_\\mathrm{eff} = k_1k_2/(k_{-1} + k_2)$.',
    levels: ['ukcho2', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-pre-eq-half-life',
    topic: 'kinetics',
    title: 'Pre-equilibrium then half-life',
    difficulty: 2,
    params: {
      k1: { unit: '1/s', min: 1e-2, max: 1e2, log: true, sig: 2 },
      km1: { unit: '1/s', min: 1e3, max: 1e6, log: true, sig: 2 },
      r: { unit: '1', min: 1e-4, max: 1e-2, log: true },
    },
    setup: [{ id: 'k2', op: 'mul', inputs: ['p.r', 'p.km1'] }],
    given: [
      { key: 'k1', label: 'k₁', from: 'p.k1' },
      { key: 'km1', label: 'k₋₁', from: 'p.km1' },
      { key: 'k2', label: 'k₂', from: 'n.k2', sig: 2 },
    ],
    reference: [
      { id: 'K1', label: 'K₁ = k₁/k₋₁', op: 'div', inputs: ['g.k1', 'g.km1'] },
      { id: 'kobs', label: 'k_obs', op: 'mul', inputs: ['n.K1', 'g.k2'] },
      { id: 'thalf', formula: 'half-life-first', solveFor: 'thalf', inputs: { k: 'n.kobs' } },
    ],
    answer: { node: 'thalf', label: 't½', unit: 's' },
    misconceptions: [
      {
        reference: [{ id: 'thalf', formula: 'half-life-first', solveFor: 'thalf', inputs: { k: 'g.k2' } }],
        answer: 'thalf',
        message: 'k₂ alone ignores how little I is present: the observed constant is K₁k₂ = k₁k₂/k₋₁.',
      },
    ],
    wordings: [
      'In the mechanism $\\ce{A <=> I}$ (fast; $k_1 = {k1}$, $k_{-1} = {km1}$) followed by $\\ce{I -> P}$ (slow; $k_2 = {k2}$), use the pre-equilibrium approximation to find the half-life of A.',
      'A rapidly equilibrates with I ($k_1 = {k1}$, $k_{-1} = {km1}$); I slowly gives P with $k_2 = {k2}$. What is the half-life of A?',
    ],
    approachText: 'A ⇌ I fast pre-equilibrium, then slow I → P; all rate constants known. Find the half-life of A.',
    explanation:
      'Pre-equilibrium: $k_1[\\mathrm{A}] = k_{-1}[\\mathrm{I}]$, so $[\\mathrm{I}] = K_1[\\mathrm{A}]$ with $K_1 = k_1/k_{-1}$. Then $\\text{rate} = k_2[\\mathrm{I}] = K_1k_2[\\mathrm{A}]$, first order with $k_\\mathrm{obs} = k_1k_2/k_{-1}$, and $t_{1/2} = \\ln 2/k_\\mathrm{obs}$.',
    levels: ['ukcho2', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-lindemann',
    topic: 'kinetics',
    title: 'Lindemann–Hinshelwood fall-off',
    difficulty: 2,
    params: {
      k1: { unit: 'dm3/(mol s)', min: 1e5, max: 1e8, log: true, sig: 2 },
      km1: { unit: 'dm3/(mol s)', min: 1e9, max: 1e10, log: true, sig: 2 },
      k2: { unit: '1/s', min: 1e5, max: 1e9, log: true, sig: 2 },
      M: { unit: 'mol/dm3', min: 1e-5, max: 1e-1, log: true, sig: 2 },
    },
    given: [
      { key: 'k1', label: 'k₁', from: 'p.k1' },
      { key: 'km1', label: 'k₋₁', from: 'p.km1' },
      { key: 'k2', label: 'k₂', from: 'p.k2' },
      { key: 'M', label: '[M]', from: 'p.M' },
    ],
    // Keep to the fall-off region, where neither limit applies. With k₋₁[M] = k₂, both limits are the same.
    constraint: (v) => {
      const x = (v.km1! * v.M!) / v.k2!;
      return x > 0.1 && x < 10 && Math.abs(x - 1) > 0.05;
    },
    // Steady state on A*: k_uni = k₁k₂[M]/(k₋₁[M] + k₂).
    reference: [
      { id: 'kM', label: 'k₋₁[M]', op: 'mul', inputs: ['g.km1', 'g.M'] },
      { id: 'den', label: 'k₋₁[M] + k₂', op: 'add', inputs: ['n.kM', 'g.k2'] },
      { id: 'k1M', label: 'k₁[M]', op: 'mul', inputs: ['g.k1', 'g.M'] },
      { id: 'num', label: 'k₁k₂[M]', op: 'mul', inputs: ['n.k1M', 'g.k2'] },
      { id: 'kuni', label: 'k_uni', op: 'div', inputs: ['n.num', 'n.den'] },
    ],
    answer: { node: 'kuni', label: 'k_uni', unit: '1/s' },
    misconceptions: [
      {
        reference: [
          { id: 'k12', op: 'mul', inputs: ['g.k1', 'g.k2'] },
          { id: 'kinf', op: 'div', inputs: ['n.k12', 'g.km1'] },
        ],
        answer: 'kinf',
        message: 'That is the high-pressure limit k₁k₂/k₋₁. At this [M], deactivation and reaction of A* compete.',
      },
      {
        reference: [{ id: 'k0', op: 'mul', inputs: ['g.k1', 'g.M'] }],
        answer: 'k0',
        message: 'That is the low-pressure limit k₁[M]. At this [M], deactivation of A* is not negligible.',
      },
    ],
    wordings: [
      'In the Lindemann mechanism, A is excited by collision with any molecule M, $\\ce{A + M <=> A^{*} + M}$ ($k_1 = {k1}$, $k_{-1} = {km1}$), and then $\\ce{A^{*} -> P}$ ($k_2 = {k2}$). The rate of formation of P can be written $k_\\mathrm{uni}[\\mathrm{A}]$. Apply the steady-state approximation to $\\ce{A^{*}}$ and find $k_\\mathrm{uni}$ when $[\\mathrm{M}] = {M}$.',
      'A gas A turns into P in two steps: $\\ce{A + M <=> A^{*} + M}$ ($k_1 = {k1}$, $k_{-1} = {km1}$), then $\\ce{A^{*} -> P}$ ($k_2 = {k2}$). M is any gas molecule, and $[\\mathrm{M}] = {M}$ stays constant. Using the steady-state approximation for the excited molecule $\\ce{A^{*}}$, find the effective first-order rate constant $k_\\mathrm{uni}$, defined by $\\text{rate} = k_\\mathrm{uni}[\\mathrm{A}]$.',
    ],
    approachText: 'Lindemann mechanism with k₁, k₋₁, k₂ and [M] known; find the effective unimolecular rate constant.',
    explanation:
      'Steady state on $\\mathrm{A^*}$: $\\mathrm{d}[\\mathrm{A^*}]/\\mathrm{d}t = k_1[\\mathrm{A}][\\mathrm{M}] - k_{-1}[\\mathrm{A^*}][\\mathrm{M}] - k_2[\\mathrm{A^*}] = 0$, so $[\\mathrm{A^*}] = k_1[\\mathrm{A}][\\mathrm{M}]/(k_{-1}[\\mathrm{M}] + k_2)$ and $\\text{rate} = k_2[\\mathrm{A^*}]$. Comparing this with $\\text{rate} = k_\\mathrm{uni}[\\mathrm{A}]$ gives $k_\\mathrm{uni} = k_1k_2[\\mathrm{M}]/(k_{-1}[\\mathrm{M}] + k_2)$. It tends to $k_1k_2/k_{-1}$ at high $[\\mathrm{M}]$ and $k_1[\\mathrm{M}]$ at low $[\\mathrm{M}]$.',
    levels: ['ukcho2', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-michaelis',
    topic: 'kinetics',
    title: 'Michaelis–Menten rate',
    difficulty: 1,
    params: {
      Vmax: { unit: 'mol/(dm3 s)', min: 1e-6, max: 1e-3, log: true, sig: 2 },
      Km: { unit: 'mol/dm3', min: 1e-5, max: 1e-2, log: true, sig: 2 },
      r: { unit: '1', min: 0.1, max: 10, log: true },
    },
    setup: [{ id: 'S', op: 'mul', inputs: ['p.r', 'p.Km'] }],
    given: [
      { key: 'Vmax', label: 'V_max', from: 'p.Vmax' },
      { key: 'Km', label: 'K_M', from: 'p.Km' },
      { key: 'S', label: '[S]', from: 'n.S', sig: 2 },
    ],
    // v = V_max[S]/(K_M + [S]), from steady state on ES (see Mechanisms).
    reference: [
      { id: 'VS', label: 'V_max[S]', op: 'mul', inputs: ['g.Vmax', 'g.S'] },
      { id: 'den', label: 'K_M + [S]', op: 'add', inputs: ['g.Km', 'g.S'] },
      { id: 'v', label: 'v', op: 'div', inputs: ['n.VS', 'n.den'] },
    ],
    answer: { node: 'v', label: 'v', unit: 'mol/(dm3 s)' },
    misconceptions: [
      {
        reference: [
          { id: 'VS', op: 'mul', inputs: ['g.Vmax', 'g.S'] },
          { id: 'v', op: 'div', inputs: ['n.VS', 'g.Km'] },
        ],
        answer: 'v',
        message: 'That ignores saturation: v = V_max[S]/(K_M + [S]), not V_max[S]/K_M.',
      },
    ],
    wordings: [
      'An enzyme has $V_\\mathrm{max} = {Vmax}$ and $K_\\mathrm{M} = {Km}$. What is the initial rate at $[\\mathrm{S}] = {S}$?',
      'Find the initial rate of an enzyme-catalysed reaction at $[\\mathrm{S}] = {S}$, given $K_\\mathrm{M} = {Km}$ and $V_\\mathrm{max} = {Vmax}$.',
    ],
    explanation:
      'Steady state on ES, with $[\\mathrm{E}] = [\\mathrm{E}]_0 - [\\mathrm{ES}]$, gives $v = k_2[\\mathrm{E}]_0[\\mathrm{S}]/(K_\\mathrm{M} + [\\mathrm{S}]) = V_\\mathrm{max}[\\mathrm{S}]/(K_\\mathrm{M} + [\\mathrm{S}])$. At $[\\mathrm{S}] = K_\\mathrm{M}$ the rate is exactly half of $V_\\mathrm{max}$.',
    levels: ['ukcho2', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-radioactive-time',
    topic: 'kinetics',
    title: 'Radioactive decay: elapsed time',
    difficulty: 1,
    params: {
      thalf: { unit: 'yr', min: 1, max: 1e4, log: true, sig: 3 },
      N0: { unit: 'mg', min: 1, max: 100, sig: 3 },
      f: { unit: '1', min: 0.05, max: 0.9 },
    },
    setup: [{ id: 'N', op: 'mul', inputs: ['p.f', 'p.N0'] }],
    given: [
      { key: 'thalf', label: 't½', from: 'p.thalf' },
      { key: 'N0', label: 'N₀', from: 'p.N0' },
      { key: 'N', label: 'N', from: 'n.N', sig: 3 },
    ],
    reference: [{ id: 't', formula: 'radioactive-decay', solveFor: 't', inputs: { N: 'g.N', N0: 'g.N0', thalf: 'g.thalf' } }],
    answer: { node: 't', label: 't', unit: 'yr' },
    wordings: [
      'A sample initially contains {N0} of a radioisotope with $t_{1/2} = {thalf}$. How long until only {N} remains?',
      'A radioisotope (half-life {thalf}) decays from {N0} to {N}. How much time has passed?',
    ],
    explanation: '$t = t_{1/2} \\cdot \\ln(N_0/N) / \\ln 2$.',
    levels: ['c3l6', 'ukcho1', 'icho'],
    reviewed: false,
  },
  {
    id: 'calc-eyring-dg',
    topic: 'kinetics',
    title: 'ΔG‡ from a rate constant',
    difficulty: 2,
    params: {
      k: { unit: '1/s', min: 1e-4, max: 1e3, log: true, sig: 2 },
      T: { unit: 'K', min: 273, max: 373, decimals: 0 },
    },
    given: [
      { key: 'k', label: 'k', from: 'p.k' },
      { key: 'T', label: 'T', from: 'p.T' },
    ],
    reference: [{ id: 'dGa', formula: 'eyring', solveFor: 'dGa', inputs: { k: 'g.k', T: 'g.T' } }],
    answer: { node: 'dGa', label: 'ΔG‡', unit: 'kJ/mol' },
    wordings: [
      'A unimolecular reaction has $k = {k}$ at {T}. Use the Eyring equation to find $\\Delta G^\\ddagger$.',
      'What is the Gibbs energy of activation for a first-order process with $k = {k}$ at {T}?',
    ],
    explanation:
      '$\\Delta G^\\ddagger = RT \\ln(k_\\mathrm{B}T / hk)$. At $298\\,\\mathrm{K}$, $k_\\mathrm{B}T/h \\approx 6.2 \\times 10^{12}\\,\\mathrm{s^{-1}}$.',
    levels: ['icho'],
    reviewed: false,
  },
];
