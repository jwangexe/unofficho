import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 27th IChO, Beijing 1995: the calculation tasks of the theoretical paper, adapted from Volume 2 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1995,
    number: 1,
    title: 'Rust on ancient bronze bells',
    topic: 'thermo',
    intro:
      'A set of ancient Chinese bronze bells was found completely covered in rust, which contained $\\ce{CuCl}$, $\\ce{Cu2O}$ and $\\ce{Cu2(OH)3Cl}$. Experiments showed that $\\ce{CuCl}$ forms first, under the action of air and a solution containing $\\ce{Cl-}$. It then turns into $\\ce{Cu2(OH)3Cl}$ in two ways: through $\\ce{Cu2O}$, by reaction (a) and then reaction (b), or directly, by reaction (c).',
    tasks: [
      {
        id: 'icho-1995-1-1-ii-a',
        task: '1.1 ii (a)',
        title: 'Standard Gibbs energy of reaction (a)',
        difficulty: 1,
        data: {
          G1: { label: 'ΔfG°(Cu₂O)', value: -146, unit: 'kJ/mol', sig: 3 },
          G2: { label: 'ΔfG°(CuCl)', value: -120, unit: 'kJ/mol', sig: 3 },
          G3: { label: 'ΔfG°(Cl⁻)', value: -131, unit: 'kJ/mol', sig: 3 },
          G4: { label: 'ΔfG°(H₂O)', value: -237, unit: 'kJ/mol', sig: 3 },
          T: { label: 'T', value: 298, unit: 'K', sig: 3 },
        },
        text: 'Reaction (a) is $\\ce{2 CuCl(s) + H2O(l) -> Cu2O(s) + 2 H+(aq) + 2 Cl-(aq)}$. The standard Gibbs energies of formation at {T} are {G1} for $\\ce{Cu2O(s)}$, {G2} for $\\ce{CuCl(s)}$, {G3} for $\\ce{Cl-(aq)}$ and {G4} for $\\ce{H2O(l)}$. Calculate the standard Gibbs energy change of reaction (a).',
        reference: [{ id: 'G', label: 'ΔG°(a)', op: 'sum', inputs: ['g.G1', 'g.G3', 'g.G2', 'g.G4'], coefs: [1, 2, -2, -1] }],
        answer: { node: 'G', label: 'ΔG°(a)', unit: 'kJ/mol' },
        misconceptions: [
          {
            reference: [{ id: 'G', op: 'sum', inputs: ['g.G1', 'g.G3', 'g.G2', 'g.G4'], coefs: [1, 1, -1, -1] }],
            answer: 'G',
            message: 'Multiply each Gibbs energy of formation by its coefficient in the equation.',
          },
        ],
        explanation:
          'Add up the Gibbs energies of formation of the products, each times its coefficient, and subtract those of the reactants. $\\ce{H+(aq)}$ counts as zero.',
        reviewed: false,
        official: { value: 69 },
      },
      {
        id: 'icho-1995-1-1-ii-b',
        task: '1.1 ii (b)',
        title: 'Standard Gibbs energy of reaction (b)',
        difficulty: 1,
        data: {
          G1: { label: 'ΔfG°(Cu₂O)', value: -146, unit: 'kJ/mol', sig: 3 },
          G2: { label: 'ΔfG°(Cu₂(OH)₃Cl)', value: -1338, unit: 'kJ/mol', sig: 4 },
          G3: { label: 'ΔfG°(Cl⁻)', value: -131, unit: 'kJ/mol', sig: 3 },
          G4: { label: 'ΔfG°(H₂O)', value: -237, unit: 'kJ/mol', sig: 3 },
          T: { label: 'T', value: 298, unit: 'K', sig: 3 },
        },
        text: 'Reaction (b) is $\\ce{Cu2O(s) + 1/2 O2(g) + H2O(l) + H+(aq) + Cl-(aq) -> Cu2(OH)3Cl(s)}$. The standard Gibbs energies of formation at {T} are {G1} for $\\ce{Cu2O(s)}$, {G2} for $\\ce{Cu2(OH)3Cl(s)}$, {G3} for $\\ce{Cl-(aq)}$ and {G4} for $\\ce{H2O(l)}$. Calculate the standard Gibbs energy change of reaction (b).',
        reference: [{ id: 'G', label: 'ΔG°(b)', op: 'sum', inputs: ['g.G2', 'g.G1', 'g.G3', 'g.G4'], coefs: [1, -1, -1, -1] }],
        answer: { node: 'G', label: 'ΔG°(b)', unit: 'kJ/mol' },
        explanation: 'Take the products minus the reactants. $\\ce{O2(g)}$ and $\\ce{H+(aq)}$ both count as zero.',
        reviewed: false,
        official: { value: -824 },
      },
      {
        id: 'icho-1995-1-1-ii-c',
        task: '1.1 ii (c)',
        title: 'Standard Gibbs energy of reaction (c)',
        difficulty: 1,
        data: {
          G1: { label: 'ΔfG°(CuCl)', value: -120, unit: 'kJ/mol', sig: 3 },
          G2: { label: 'ΔfG°(Cu₂(OH)₃Cl)', value: -1338, unit: 'kJ/mol', sig: 4 },
          G3: { label: 'ΔfG°(Cl⁻)', value: -131, unit: 'kJ/mol', sig: 3 },
          G4: { label: 'ΔfG°(H₂O)', value: -237, unit: 'kJ/mol', sig: 3 },
          T: { label: 'T', value: 298, unit: 'K', sig: 3 },
        },
        text: 'Reaction (c) is $\\ce{2 CuCl(s) + 1/2 O2(g) + 2 H2O(l) -> Cu2(OH)3Cl(s) + H+(aq) + Cl-(aq)}$. The standard Gibbs energies of formation at {T} are {G1} for $\\ce{CuCl(s)}$, {G2} for $\\ce{Cu2(OH)3Cl(s)}$, {G3} for $\\ce{Cl-(aq)}$ and {G4} for $\\ce{H2O(l)}$. Calculate the standard Gibbs energy change of reaction (c).',
        reference: [{ id: 'G', label: 'ΔG°(c)', op: 'sum', inputs: ['g.G2', 'g.G3', 'g.G1', 'g.G4'], coefs: [1, 1, -2, -2] }],
        answer: { node: 'G', label: 'ΔG°(c)', unit: 'kJ/mol' },
        explanation:
          'Take the products minus the reactants, with $\\ce{O2(g)}$ and $\\ce{H+(aq)}$ as zero. Reaction (c) is the sum of (a) and (b), so its value is also $69 + (-824)\\,\\mathrm{kJ\\,mol^{-1}}$.',
        reviewed: false,
        official: { value: -755 },
      },
      {
        id: 'icho-1995-1-1-iii',
        task: '1.1 iii',
        title: 'Direction of reaction (a) in dilute acid',
        difficulty: 2,
        data: {
          G0: { label: 'ΔG°', value: 69, unit: 'kJ/mol', sig: 2 },
          c: { label: 'c(HCl)', value: 0.0001, unit: 'mol/dm3', sig: 2 },
          T: { label: 'T', value: 298, unit: 'K', sig: 3 },
        },
        text: 'The standard Gibbs energy change of $\\ce{2 CuCl(s) + H2O(l) -> Cu2O(s) + 2 H+(aq) + 2 Cl-(aq)}$ is {G0}. Calculate the Gibbs energy change at {T} in a solution with {c} $\\ce{HCl}$, to decide which way the reaction goes. Treat the dilute solution as ideal.',
        reference: [
          { id: 'x', label: 'c/c°', op: 'div', inputs: ['g.c', 'c.cstd'] },
          { id: 'Q', label: 'Q', op: 'pow', inputs: ['n.x'], exponent: 4 },
          { id: 'G', label: 'ΔG', formula: 'gibbs-q', solveFor: 'dG', inputs: { dG0: 'g.G0', T: 'g.T', Q: 'n.Q' } },
        ],
        answer: { node: 'G', label: 'ΔG', unit: 'kJ/mol' },
        misconceptions: [
          {
            reference: [
              { id: 'x', op: 'div', inputs: ['g.c', 'c.cstd'] },
              { id: 'Q', op: 'pow', inputs: ['n.x'], exponent: 2 },
              { id: 'G', formula: 'gibbs-q', solveFor: 'dG', inputs: { dG0: 'g.G0', T: 'g.T', Q: 'n.Q' } },
            ],
            answer: 'G',
            message: 'The reaction makes two of each ion, so both concentrations are squared in Q.',
          },
        ],
        explanation:
          '$Q = [\\ce{H+}]^2[\\ce{Cl-}]^2 = (1.0\\times10^{-4})^4 = 10^{-16}$. The term $RT\\ln Q$ is $-91.3\\,\\mathrm{kJ\\,mol^{-1}}$, which outweighs the positive $\\Delta G^\\circ$, so the reaction goes to the right.',
        reviewed: false,
        official: { value: -22.3 },
      },
      {
        id: 'icho-1995-1-2-i',
        task: '1.2 i',
        title: 'Activation energy of reaction (c)',
        topic: 'kinetics',
        difficulty: 1,
        data: {
          T1: { label: 'T₁', value: 25, unit: 'degC', sig: 2 },
          k1: { label: 'k₁', value: 0.000129, unit: 'mol/(dm3 s)', sig: 3 },
          T2: { label: 'T₂', value: 40, unit: 'degC', sig: 2 },
          k2: { label: 'k₂', value: 0.00025, unit: 'mol/(dm3 s)', sig: 3 },
        },
        text: 'The rate constant of reaction (c), $\\ce{2 CuCl(s) + 1/2 O2(g) + 2 H2O(l) -> Cu2(OH)3Cl(s) + H+(aq) + Cl-(aq)}$, is {k1} at {T1} and {k2} at {T2}. Calculate its activation energy.',
        reference: [
          {
            id: 'E',
            label: 'Eₐ',
            formula: 'arrhenius-two-point',
            solveFor: 'Ea',
            inputs: { k1: 'g.k1', k2: 'g.k2', T1: 'g.T1', T2: 'g.T2' },
          },
        ],
        answer: { node: 'E', label: 'Eₐ', unit: 'kJ/mol' },
        explanation:
          'Use the Arrhenius equation at two temperatures, in kelvin. The units of the rate constant show that the reaction is of zero order overall.',
        reviewed: false,
        official: { value: 34.2 },
      },
      {
        id: 'icho-1995-1-4',
        task: '1.4',
        title: 'Atomic radius in a copper–zinc alloy',
        topic: 'other',
        difficulty: 3,
        data: {
          x1: { label: 'x(Cu)', value: 0.75, unit: '1', sig: 3 },
          x2: { label: 'x(Zn)', value: 0.25, unit: '1', sig: 3 },
          d: { label: 'ρ', value: 8.51, unit: 'g/cm3', sig: 3 },
        },
        masses: { MCu: 'Cu', MZn: 'Zn' },
        text: 'In a copper–zinc alloy the mole fractions are {x1} for copper and {x2} for zinc. The alloy has the cubic close-packed (face-centred cubic) structure of pure copper, with zinc atoms replacing some copper atoms at random, so it can be treated as made of average atoms $\\ce{Cu}_x\\ce{Zn}_{1-x}$. Its density is {d}. Calculate the radius of these average atoms.',
        reference: [
          { id: 'a1', label: 'copper part', op: 'mul', inputs: ['g.x1', 'g.MCu'] },
          { id: 'a2', label: 'zinc part', op: 'mul', inputs: ['g.x2', 'g.MZn'] },
          { id: 'M', label: 'mean M', op: 'add', inputs: ['n.a1', 'n.a2'] },
          { id: 'a', label: 'a', formula: 'unit-cell-density', solveFor: 'a', inputs: { rho: 'g.d', Z: '#4', M: 'n.M' } },
          { id: 'r', label: 'r', op: 'scale', inputs: ['n.a'], coef: Math.SQRT2 / 4 },
        ],
        answer: { node: 'r', label: 'r', unit: 'pm' },
        misconceptions: [
          {
            reference: [
              { id: 'a1', op: 'mul', inputs: ['g.x1', 'g.MCu'] },
              { id: 'a2', op: 'mul', inputs: ['g.x2', 'g.MZn'] },
              { id: 'M', op: 'add', inputs: ['n.a1', 'n.a2'] },
              { id: 'a', formula: 'unit-cell-density', solveFor: 'a', inputs: { rho: 'g.d', Z: '#4', M: 'n.M' } },
              { id: 'r', op: 'scale', inputs: ['n.a'], coef: 0.5 },
            ],
            answer: 'r',
            message: 'In a face-centred cell the atoms touch along the diagonal of a face, not along the edge.',
          },
        ],
        explanation:
          'The average atom has a molar mass of $64.0\\,\\mathrm{g\\,mol^{-1}}$. A face-centred cell holds four atoms, which gives $a = 368\\,\\mathrm{pm}$. Atoms touch along a face diagonal, so $4r = \\sqrt{2}\\,a$.',
        reviewed: false,
        official: { value: 130 },
      },
    ],
  }),
  definePaperProblem({
    year: 1995,
    number: 2,
    title: 'Nitrate in milk serum',
    topic: 'equilibrium',
    intro:
      'The quality of milk serum, a dairy by-product, is controlled by measuring its concentration of $\\ce{NO3-}$ with an ion-selective electrode. Other ions interfere. The selectivity coefficient for an ion X is $K = c(\\ce{NO3-})/c(\\mathrm{X})$, where $c(\\ce{NO3-})$ is the concentration of nitrate that would affect the electrode as much as $c(\\mathrm{X})$ does.',
    tasks: [
      {
        id: 'icho-1995-2-2a',
        task: '2.2a',
        title: 'Chloride that can be tolerated',
        difficulty: 2,
        data: {
          c: { label: 'c(NO₃⁻)', value: 0.0014, unit: 'mol/dm3', sig: 3 },
          e: { label: 'largest error', value: 1, unit: '%', sig: 1 },
          K: { label: 'K(Cl⁻)', value: 0.049, unit: '1', sig: 2 },
        },
        text: 'The serum contains {c} $\\ce{NO3-}$. The selectivity coefficient for $\\ce{Cl-}$ is {K}. What is the highest concentration of $\\ce{Cl-}$ that keeps the error in the nitrate concentration within {e}?',
        reference: [
          { id: 'd', label: 'error in c(NO₃⁻)', op: 'mul', inputs: ['g.c', 'g.e'] },
          { id: 'Cl', label: '[Cl⁻]', op: 'div', inputs: ['n.d', 'g.K'] },
        ],
        answer: { node: 'Cl', label: '[Cl⁻]', unit: 'mol/dm3' },
        misconceptions: [
          {
            reference: [
              { id: 'd', op: 'mul', inputs: ['g.c', 'g.e'] },
              { id: 'Cl', op: 'mul', inputs: ['n.d', 'g.K'] },
            ],
            answer: 'Cl',
            message: 'The electrode responds less to chloride than to nitrate, so more chloride than that is allowed: divide by K.',
          },
        ],
        explanation:
          'Chloride may count as at most $1.4\\times10^{-5}\\,\\mathrm{mol\\,dm^{-3}}$ of nitrate. Dividing by $K$ gives the chloride that has this effect. The official solution misprints $K$ as $4.9\\times10^{-4}$ in this step, but its result uses $4.9\\times10^{-2}$.',
        reviewed: false,
        official: { value: 2.9e-4 },
      },
      {
        id: 'icho-1995-2-2b',
        task: '2.2b',
        title: 'Silver sulfate needed to remove chloride',
        topic: 'stoich',
        difficulty: 2,
        data: {
          c: { label: 'c(Cl⁻)', value: 0.016, unit: 'mol/dm3', sig: 3 },
          m: { label: '[Cl⁻] allowed', value: 0.00029, unit: 'mol/dm3', sig: 2 },
          V: { label: 'V(sample)', value: 1, unit: 'dm3', sig: 1 },
        },
        text: 'The serum contains {c} $\\ce{Cl-}$, and nitrate can be measured accurately enough only if this falls to {m}. Of the salts $\\ce{AgNO3}$, $\\ce{Ag2SO4}$ and $\\ce{AgClO4}$, the best one to precipitate the chloride as $\\ce{AgCl}$ is $\\ce{Ag2SO4}$. What amount of $\\ce{Ag2SO4}$ must be added to {V} of the sample?',
        reference: [
          { id: 'd', label: 'c(Cl⁻) to remove', op: 'sub', inputs: ['g.c', 'g.m'] },
          { id: 'n', label: 'n(Cl⁻) to remove', formula: 'concentration', solveFor: 'n', inputs: { c: 'n.d', V: 'g.V' } },
          { id: 's', label: 'n(Ag₂SO₄)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.n', a: '#2', b: '#1' } },
        ],
        answer: { node: 's', label: 'n(Ag₂SO₄)', unit: 'mol' },
        misconceptions: [
          {
            reference: [
              { id: 'd', op: 'sub', inputs: ['g.c', 'g.m'] },
              { id: 'n', formula: 'concentration', solveFor: 'n', inputs: { c: 'n.d', V: 'g.V' } },
            ],
            answer: 'n',
            message: 'Each formula unit of silver sulfate gives two silver ions.',
          },
        ],
        explanation:
          'Nearly all the chloride must go, about $1.6\\times10^{-2}\\,\\mathrm{mol}$, and each $\\ce{Ag2SO4}$ precipitates two $\\ce{Cl-}$. $\\ce{AgNO3}$ would add the ion being measured. The official solution prints the allowed chloride as $2.9\\times10^{-3}$ when it subtracts it, a slip that does not change its rounded answer.',
        reviewed: false,
        official: { value: 0.008 },
      },
      {
        id: 'icho-1995-2-3',
        task: '2.3',
        title: 'Nitrate by standard addition',
        topic: 'electro',
        difficulty: 3,
        data: {
          T: { label: 'T', value: 298, unit: 'K', sig: 3 },
          Vx: { label: 'V(sample)', value: 25, unit: 'cm3', sig: 4 },
          E1: { label: 'E₁', value: -160, unit: 'mV', sig: 3 },
          Vs: { label: 'V(standard)', value: 1, unit: 'cm3', sig: 3 },
          cs: { label: 'c(standard)', value: 0.1, unit: 'mol/dm3', sig: 3 },
          E2: { label: 'E₂', value: -130, unit: 'mV', sig: 3 },
        },
        text: 'The nitrate concentration is measured at {T}. In {Vx} of the sample solution the potential of the electrode is {E1}. After {Vs} of a standard solution with {cs} $\\ce{NO3-}$ is added, it is {E2}. The potential $E$ of this electrode rises with the nitrate concentration $c$: $E = \\text{constant} + (RT/F)\\ln c$. Find $\\mathrm{pNO_3} = -\\log_{10} c$ for the sample.',
        reference: [
          { id: 'dE', label: 'ΔE', op: 'sub', inputs: ['g.E2', 'g.E1'] },
          { id: 'FE', label: 'FΔE', op: 'mul', inputs: ['c.F', 'n.dE'] },
          { id: 'RT', label: 'RT', op: 'mul', inputs: ['c.R', 'g.T'] },
          { id: 'u', label: 'FΔE/RT', op: 'div', inputs: ['n.FE', 'n.RT'] },
          { id: 'r', label: 'c₂/c₁', op: 'exp', inputs: ['n.u'] },
          { id: 'ns', label: 'n(NO₃⁻) added', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cs', V: 'g.Vs' } },
          { id: 'Vt', label: 'V(total)', op: 'add', inputs: ['g.Vx', 'g.Vs'] },
          { id: 'rV', label: '(c₂/c₁)·V(total)', op: 'mul', inputs: ['n.r', 'n.Vt'] },
          { id: 'W', label: '(c₂/c₁)·V(total) − V(sample)', op: 'sub', inputs: ['n.rV', 'g.Vx'] },
          { id: 'cx', label: 'c(sample)', op: 'div', inputs: ['n.ns', 'n.W'] },
          { id: 'x', label: 'c/c°', op: 'div', inputs: ['n.cx', 'c.cstd'] },
          { id: 'p', label: 'pNO₃', formula: 'p-function', solveFor: 'pX', inputs: { X: 'n.x' } },
        ],
        answer: { node: 'p', label: 'pNO₃', unit: '1' },
        tolerance: 0.005,
        explanation:
          'The potential rises by 30 mV, so the concentration rises 3.22 times: $\\frac{25.00c + 1.00c_\\mathrm{s}}{26.00c} = 3.22$. This gives $c = 1.71\\times10^{-3}\\,\\mathrm{mol\\,dm^{-3}}$. The book prints the standard as $1.00\\times10^{-3}\\,\\mathrm{mol\\,dm^{-3}}$, which must be a misprint: so weak a standard could not raise the potential by 30 mV in serum, which holds about this much nitrate already. The official solution uses $0.100\\,\\mathrm{mol\\,dm^{-3}}$, as here.',
        reviewed: false,
        official: { value: 2.77 },
      },
      {
        id: 'icho-1995-2-4',
        task: '2.4',
        title: 'Upper limit of the pH with silver ethanoate',
        difficulty: 3,
        data: {
          c: { label: 'c(NO₃⁻)', value: 0.0014, unit: 'mol/dm3', sig: 3 },
          Cl: { label: 'c(Cl⁻)', value: 0.016, unit: 'mol/dm3', sig: 3 },
          e: { label: 'largest error', value: 1, unit: '%', sig: 1 },
          K: { label: 'K(CH₃COO⁻)', value: 0.0027, unit: '1', sig: 2 },
          Ka: { label: 'Kₐ', value: 0.000022, unit: 'mol/dm3', sig: 2 },
        },
        text: 'The serum contains {c} $\\ce{NO3-}$ and {Cl} $\\ce{Cl-}$. Practically all the chloride is precipitated by adding an equal amount of silver ethanoate, $\\ce{CH3COOAg}$. The selectivity coefficient for $\\ce{CH3COO-}$ is {K}, and the acid constant of $\\ce{CH3COOH}$ is {Ka}. Below what pH does ethanoate cause an error of no more than {e} in the nitrate concentration?',
        reference: [
          { id: 'd', label: 'error in c(NO₃⁻)', op: 'mul', inputs: ['g.c', 'g.e'] },
          { id: 'A', label: '[CH₃COO⁻]', op: 'div', inputs: ['n.d', 'g.K'] },
          { id: 'HA', label: '[CH₃COOH]', op: 'sub', inputs: ['g.Cl', 'n.A'] },
          { id: 'r', label: '[CH₃COOH]/[CH₃COO⁻]', op: 'div', inputs: ['n.HA', 'n.A'] },
          { id: 'H', label: '[H⁺]', op: 'mul', inputs: ['g.Ka', 'n.r'] },
          { id: 'pH', label: 'pH', formula: 'ph', solveFor: 'pH', inputs: { H: 'n.H' } },
        ],
        answer: { node: 'pH', label: 'pH', unit: '1' },
        tolerance: 0.015,
        explanation:
          'At most $5.2\\times10^{-3}\\,\\mathrm{mol\\,dm^{-3}}$ of ethanoate ions can be tolerated. The other $1.08\\times10^{-2}\\,\\mathrm{mol\\,dm^{-3}}$ must be in the form of ethanoic acid, so $[\\ce{H+}]$ must be at least $4.6\\times10^{-5}\\,\\mathrm{mol\\,dm^{-3}}$, which is pH 4.34. The official solution makes a small slip here: its own figures also give $4.6\\times10^{-5}$, but it prints $4.3\\times10^{-5}$ and so pH 4.4.',
        reviewed: false,
        official: { value: 4.4 },
      },
    ],
  }),
];

export default papers;
