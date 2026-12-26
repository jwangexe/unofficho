import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 38th IChO, Gyeongsan 2006: the calculation tasks of the theoretical paper, adapted from Volume 2 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 2006,
    number: 1,
    title: 'Avogadro’s number',
    topic: 'other',
    intro:
      'Spherical water droplets are dispersed in argon gas and undergo collisions with the argon atoms. Assume that the droplets do not collide with each other. At thermal equilibrium the average kinetic energy is the same whatever the mass of the particle (the equipartition theorem).',
    tasks: [
      {
        id: 'icho-2006-1-1',
        task: '1.1',
        title: 'Average kinetic energy of a water droplet',
        difficulty: 2,
        data: {
          d: { label: 'd(droplet)', value: 1.0, unit: 'um', sig: 2 },
          v: { label: 'v(rms)', value: 0.5, unit: 'cm/s', sig: 2 },
          r: { label: 'ρ(water)', value: 1.0, unit: 'g/cm3', sig: 2 },
          T: { label: 'T', value: 27, unit: 'degC', sig: 2 },
        },
        text: 'At {T} each droplet is {d} in diameter, and the root-mean-square speed of the droplets is {v}. The density of a droplet is {r}. Calculate the average kinetic energy, $mv^2/2$, of a droplet at this temperature. The volume of a sphere is $4\\pi r^3/3$, where $r$ is its radius.',
        reference: [
          { id: 'a', label: 'r', op: 'scale', inputs: ['g.d'], coef: 0.5 },
          { id: 'a3', label: 'r³', op: 'pow', inputs: ['n.a'], exponent: 3 },
          { id: 'V', label: 'V', op: 'scale', inputs: ['n.a3'], coef: (4 / 3) * Math.PI },
          { id: 'm', label: 'm', op: 'mul', inputs: ['g.r', 'n.V'] },
          { id: 'v2', label: 'v²', op: 'pow', inputs: ['g.v'], exponent: 2 },
          { id: 'mv', label: 'mv²', op: 'mul', inputs: ['n.m', 'n.v2'] },
          { id: 'E', label: 'E(kinetic)', op: 'scale', inputs: ['n.mv'], coef: 0.5 },
        ],
        answer: { node: 'E', label: 'E(kinetic)', unit: 'J' },
        misconceptions: [
          {
            reference: [
              { id: 'a3', op: 'pow', inputs: ['g.d'], exponent: 3 },
              { id: 'V', op: 'scale', inputs: ['n.a3'], coef: (4 / 3) * Math.PI },
              { id: 'm', op: 'mul', inputs: ['g.r', 'n.V'] },
              { id: 'v2', op: 'pow', inputs: ['g.v'], exponent: 2 },
              { id: 'mv', op: 'mul', inputs: ['n.m', 'n.v2'] },
              { id: 'E', op: 'scale', inputs: ['n.mv'], coef: 0.5 },
            ],
            answer: 'E',
            message: 'The size given is the diameter. Halve it to get the radius.',
          },
        ],
        explanation:
          'A droplet has a mass of $5.2\\times10^{-16}\\,\\mathrm{kg}$, so its kinetic energy is $6.5\\times10^{-21}\\,\\mathrm{J}$. The book prints $6.9\\times10^{-21}\\,\\mathrm{J}$, which is wrong. Its solution uses a speed of $0.51\\,\\mathrm{cm\\,s^{-1}}$ instead of the $0.50\\,\\mathrm{cm\\,s^{-1}}$ in the question, and even that gives only $6.8\\times10^{-21}\\,\\mathrm{J}$.',
        reviewed: false,
        official: {
          value: 6.9e-21,
          within: 0.06,
          note: 'The book’s solution uses 0.51 cm/s, but the question gives 0.50 cm/s. Even 0.51 cm/s gives 6.8e-21 J, not 6.9e-21 J.',
        },
      },
      {
        id: 'icho-2006-1-2',
        task: '1.2',
        title: 'Avogadro’s number from a heat capacity',
        difficulty: 3,
        data: {
          E: { label: 'E(kinetic)', value: 6.54e-21, unit: 'J', sig: 3 },
          T: { label: 'T', value: 27, unit: 'degC', sig: 2 },
          c: { label: 'c(Ar)', value: 0.31, unit: 'J/(g K)', sig: 2 },
        },
        masses: { M: 'Ar' },
        text: 'The average kinetic energy of a droplet is a linear function of temperature between $0$ and $100\\,{}^\\circ\\mathrm{C}$. Assume that it stays linear below this range and reaches zero at absolute zero. At {T} it is {E}. The specific heat capacity of argon gas at constant volume is {c}. Calculate Avogadro’s number without using the ideal gas law, the gas constant or the Boltzmann constant.',
        reference: [
          { id: 'a', label: 'E per kelvin, one atom', op: 'div', inputs: ['g.E', 'g.T'] },
          { id: 'C', label: 'C(Ar), per mole', op: 'mul', inputs: ['g.c', 'g.M'] },
          { id: 'N', label: 'N_A', op: 'div', inputs: ['n.C', 'n.a'] },
        ],
        answer: { node: 'N', label: 'N_A', unit: '1/mol' },
        explanation:
          'An argon atom has the same average kinetic energy as a droplet. It rises by $E/T = 2.18\\times10^{-23}\\,\\mathrm{J}$ for each kelvin, and in a monatomic gas all the heat at constant volume goes into it. Dividing the molar heat capacity by this rise gives the number of atoms in a mole. The book starts from its value of $6.9\\times10^{-21}\\,\\mathrm{J}$ for the energy, and rounds along the way to $5.6\\times10^{23}$.',
        reviewed: false,
        official: { value: 5.6e23 },
      },
    ],
  }),
  definePaperProblem({
    year: 2006,
    number: 2,
    title: 'Detection of hydrogen',
    topic: 'other',
    intro:
      'Hydrogen is prevalent in the universe, and life in the universe is ultimately based on it. In the 1920s Cecilia Payne discovered by spectral analysis of starlight that hydrogen is the most abundant element in most stars.',
    tasks: [
      {
        id: 'icho-2006-2-1',
        task: '2.1',
        title: 'Number of protons in the stars',
        topic: 'stoich',
        difficulty: 3,
        data: {
          S: { label: 'N(stars)', value: 1e23, unit: '1', sig: 1 },
          R: { label: 'r(star)', value: 700000, unit: 'km', sig: 1 },
          d: { label: 'ρ(star)', value: 1.4, unit: 'g/cm3', sig: 2 },
          wH: { label: 'w(H)', value: 75, unit: '%', sig: 2 },
          wHe: { label: 'w(He)', value: 25, unit: '%', sig: 2 },
        },
        masses: { MH: 'H', MHe: 'He' },
        text: 'There are about {S} stars in the universe. Assume that they are all like our Sun, with a radius of {R}, a density of {d}, and a composition of {wH} hydrogen and {wHe} helium by mass. Estimate the number of protons in all the stars of the universe, to one significant figure.',
        reference: [
          { id: 'R3', label: 'r³', op: 'pow', inputs: ['g.R'], exponent: 3 },
          { id: 'V', label: 'V(star)', op: 'scale', inputs: ['n.R3'], coef: (4 / 3) * Math.PI },
          { id: 'm', label: 'm(star)', op: 'mul', inputs: ['g.d', 'n.V'] },
          { id: 'mH', label: 'm(H)', op: 'mul', inputs: ['n.m', 'g.wH'] },
          { id: 'mHe', label: 'm(He)', op: 'mul', inputs: ['n.m', 'g.wHe'] },
          { id: 'nH', label: 'n(H)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mH', M: 'g.MH' } },
          { id: 'nHe', label: 'n(He)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mHe', M: 'g.MHe' } },
          { id: 'n', label: 'n(protons)', op: 'sum', inputs: ['n.nH', 'n.nHe'], coefs: [1, 2] },
          { id: 'N1', label: 'N(protons), one star', formula: 'particles', solveFor: 'N', inputs: { n: 'n.n' } },
          { id: 'N', label: 'N(protons)', op: 'mul', inputs: ['n.N1', 'g.S'] },
        ],
        answer: { node: 'N', label: 'N(protons)', unit: '1' },
        tolerance: 0.06,
        explanation:
          'One star has a mass of $2.0\\times10^{33}\\,\\mathrm{g}$. All the hydrogen is protons, but only half the mass of helium is, as its nucleus has two protons and two neutrons. That makes about $1\\times10^{57}$ protons in a star. To one significant figure the answer is $1\\times10^{80}$.',
        reviewed: false,
        official: { value: 1e80, within: 0.06, note: 'The book gives one significant figure.' },
      },
      {
        id: 'icho-2006-2-2',
        task: '2.2',
        title: 'Wavelength of the n = 1 to n = 2 line',
        difficulty: 2,
        data: { L: { label: 'λ(3 → 2)', value: 656.3, unit: 'nm', sig: 4 } },
        text: 'The energy of an electronic transition of the hydrogen atom is $\\Delta E(n_i \\to n_f) = -C\\left(\\dfrac{1}{n_f^2} - \\dfrac{1}{n_i^2}\\right)$, where $n$ is the principal quantum number and $C$ is a constant. For the transition from $n = 3$ to $n = 2$ to be seen, at {L} in the Balmer series, the electron in the ground state must first be excited to $n = 2$. Calculate the wavelength of the absorption line in starlight that corresponds to the transition from $n = 1$ to $n = 2$.',
        reference: [
          { id: 'a', label: '1/2² − 1/3²', op: 'div', inputs: ['#5', '#36'] },
          { id: 'b', label: '1/1² − 1/2²', op: 'div', inputs: ['#3', '#4'] },
          { id: 'q', label: 'ΔE(2,3)/ΔE(1,2)', op: 'div', inputs: ['n.a', 'n.b'] },
          { id: 'l', label: 'λ(1 → 2)', op: 'mul', inputs: ['g.L', 'n.q'] },
        ],
        answer: { node: 'l', label: 'λ(1 → 2)', unit: 'nm' },
        misconceptions: [
          {
            reference: [
              { id: 'q', op: 'div', inputs: ['#27', '#5'] },
              { id: 'l', op: 'mul', inputs: ['g.L', 'n.q'] },
            ],
            answer: 'l',
            message: 'Wavelength and energy are inversely related, so the larger energy has the shorter wavelength.',
          },
        ],
        explanation:
          'The energies are $\\frac{5}{36}C$ and $\\frac{3}{4}C$. The wavelength is inversely proportional to the energy, so it falls by the factor $\\frac{5}{36} \\div \\frac{3}{4} = \\frac{5}{27}$. The line is in the ultraviolet.',
        reviewed: false,
        official: { value: 121.5 },
      },
      {
        id: 'icho-2006-2-3',
        task: '2.3',
        title: 'Surface temperature of a star',
        difficulty: 1,
        data: {
          L: { label: 'λ(1 → 2)', value: 121.5, unit: 'nm', sig: 4 },
          b: { label: 'λT', value: 2.9e-3, unit: 'm K', sig: 2 },
        },
        text: 'According to Wien’s law, the wavelength $\\lambda$ of maximum light intensity from a blackbody at temperature $T$ is given by $\\lambda T =$ {b}. Calculate the surface temperature of a star whose blackbody radiation has its peak at {L}, the wavelength that excites hydrogen from $n = 1$ to $n = 2$.',
        reference: [{ id: 'T', label: 'T', op: 'div', inputs: ['g.b', 'g.L'] }],
        answer: { node: 'T', label: 'T', unit: 'K' },
        explanation: 'Divide Wien’s constant by the wavelength in metres. The Sun’s surface is about four times cooler.',
        reviewed: false,
        official: { value: 24000 },
      },
      {
        id: 'icho-2006-2-4',
        task: '2.4',
        title: 'Blackbody temperature for the 1420 MHz line',
        difficulty: 2,
        data: {
          f: { label: 'ν', value: 1420, unit: 'MHz', sig: 4 },
          b: { label: 'λT', value: 2.9e-3, unit: 'm K', sig: 2 },
        },
        text: 'The ground state of hydrogen is split into two hyperfine levels by the interaction between the magnetic moments of the proton and the electron. In 1951 Purcell discovered a spectral line at {f} from this transition in interstellar space. By Wien’s law, $\\lambda T =$ {b}, where $\\lambda$ is the wavelength of maximum light intensity from a blackbody at temperature $T$. Calculate the temperature of a blackbody whose peak intensity corresponds to this transition.',
        reference: [
          { id: 'l', label: 'λ', op: 'div', inputs: ['c.c', 'g.f'] },
          { id: 'T', label: 'T', op: 'div', inputs: ['g.b', 'n.l'] },
        ],
        answer: { node: 'T', label: 'T', unit: 'K' },
        explanation:
          'The wavelength is $c/\\nu = 0.21\\,\\mathrm{m}$. The cosmic background radiation, at $2.7\\,\\mathrm{K}$, is much warmer than this, so it can cause the transition.',
        reviewed: false,
        official: { value: 0.014 },
      },
    ],
  }),
  definePaperProblem({
    year: 2006,
    number: 3,
    title: 'Interstellar chemistry',
    topic: 'kinetics',
    intro:
      'Early interstellar chemistry is thought to have been a prelude to life on Earth. Molecules can form in space by reactions on the surface of dust particles, often called interstellar ice grains (IIGs). When H and C atoms form $\\ce{CH}$ on an IIG, the $\\ce{CH}$ can leave the surface for good (desorption) or jump to a new position on it (migration) and react further. The rates of both follow the Arrhenius equation, $k = Ae^{-E/RT}$, where $A$ is the jumping frequency and $E$ is the activation energy of the event.',
    tasks: [
      {
        id: 'icho-2006-3-1',
        task: '3.1',
        title: 'Residence time of CH on a dust grain',
        difficulty: 2,
        data: {
          A: { label: 'A', value: 1e12, unit: '1/s', sig: 1 },
          E: { label: 'E(des)', value: 12, unit: 'kJ/mol', sig: 2 },
          T: { label: 'T', value: 20, unit: 'K', sig: 2 },
        },
        text: 'Desorption of $\\ce{CH}$ from the surface of an IIG follows first-order kinetics, with $A$ of {A} and an activation energy of {E}. Calculate the average residence time of $\\ce{CH}$ on the surface at {T}, to two significant figures.',
        reference: [
          { id: 'k', label: 'k(des)', formula: 'arrhenius', solveFor: 'k', inputs: { A: 'g.A', Ea: 'g.E', T: 'g.T' } },
          { id: 't', label: 't(residence)', op: 'div', inputs: ['#1', 'n.k'] },
        ],
        answer: { node: 't', label: 't(residence)', unit: 's' },
        tolerance: 0.06,
        // The paper gave full credit for the half-life.
        accept: [
          {
            reference: [
              { id: 'k', formula: 'arrhenius', solveFor: 'k', inputs: { A: 'g.A', Ea: 'g.E', T: 'g.T' } },
              { id: 't', formula: 'half-life-first', solveFor: 'thalf', inputs: { k: 'n.k' } },
            ],
            answer: 't',
          },
        ],
        explanation:
          'The rate constant is $4.6\\times10^{-20}\\,\\mathrm{s^{-1}}$, and the average time before a first-order event is $1/k$. This is about $7\\times10^{11}$ years, far longer than the age of the universe. The book rounds $k$ to $5\\times10^{-20}\\,\\mathrm{s^{-1}}$ and gets $2\\times10^{19}\\,\\mathrm{s}$. The half-life, $\\ln 2/k$, was given full credit too.',
        reviewed: false,
        official: { value: 2e19, within: 0.1, note: 'The book works to one significant figure.' },
      },
      {
        id: 'icho-2006-3-2',
        task: '3.2',
        title: 'Time to cross to the far side of a grain',
        difficulty: 3,
        data: {
          A: { label: 'A', value: 1e12, unit: '1/s', sig: 1 },
          E: { label: 'E(mig)', value: 6, unit: 'kJ/mol', sig: 1 },
          T: { label: 'T', value: 20, unit: 'K', sig: 2 },
          r: { label: 'r(IIG)', value: 0.1, unit: 'um', sig: 1 },
          d: { label: 'length of a jump', value: 0.3, unit: 'nm', sig: 1 },
        },
        text: 'Consider the shortest time it would take one $\\ce{CH}$ unit to move from its first position to the opposite side of an IIG by successive migratory jumps at {T}. $A$ is {A}, and the activation energy for migration is {E}. The IIG is a sphere with a radius of {r}, and each jump moves the molecule {d} along the surface. Calculate this time, to two significant figures.',
        reference: [
          { id: 'k', label: 'k(mig)', formula: 'arrhenius', solveFor: 'k', inputs: { A: 'g.A', Ea: 'g.E', T: 'g.T' } },
          { id: 's', label: 'distance', op: 'scale', inputs: ['g.r'], coef: Math.PI },
          { id: 'N', label: 'number of jumps', op: 'div', inputs: ['n.s', 'g.d'] },
          { id: 't', label: 't', op: 'div', inputs: ['n.N', 'n.k'] },
        ],
        answer: { node: 't', label: 't', unit: 's' },
        tolerance: 0.03,
        misconceptions: [
          {
            reference: [
              { id: 'k', formula: 'arrhenius', solveFor: 'k', inputs: { A: 'g.A', Ea: 'g.E', T: 'g.T' } },
              { id: 's', op: 'scale', inputs: ['g.r'], coef: 2 },
              { id: 'N', op: 'div', inputs: ['n.s', 'g.d'] },
              { id: 't', op: 'div', inputs: ['n.N', 'n.k'] },
            ],
            answer: 't',
            message: 'The molecule moves over the surface, half the circumference, not straight through the grain.',
          },
        ],
        explanation:
          'Half the circumference is $\\pi r = 314\\,\\mathrm{nm}$, about 1050 jumps. Each takes $1/k = 4.7\\times10^{3}\\,\\mathrm{s}$ on average. The total is nearly two months; the paper offered a choice of ranges, and this falls in 10 days to 100 years. A random walk would take longer.',
        reviewed: false,
        official: { value: 5e6, within: 0.03, note: 'The book rounds the distance and the rate constant to one significant figure.' },
      },
      {
        id: 'icho-2006-3-3',
        task: '3.3',
        title: 'Formaldehyde formation in deep cold',
        difficulty: 2,
        data: {
          E: { label: 'Eₐ', value: 20, unit: 'kJ/mol', sig: 2 },
          k1: { label: 'rate at T₁', value: 1, unit: '1/s', sig: 1 },
          T1: { label: 'T₁', value: 300, unit: 'K', sig: 3 },
          T2: { label: 'T₂', value: 20, unit: 'K', sig: 2 },
        },
        text: '$\\ce{CO}$ reacts with $\\ce{H2}$ to form formaldehyde, $\\ce{H2CO}$. On a metal catalyst the activation energy is {E}, and at {T1} each site makes formaldehyde at a rate of {k1}, that is, one molecule per second. Estimate the rate of formation at each site, in molecules per second, if the reaction takes place at {T2}. Give two significant figures.',
        reference: [
          {
            id: 'k2',
            label: 'rate at T₂',
            formula: 'arrhenius-two-point',
            solveFor: 'k2',
            inputs: { k1: 'g.k1', Ea: 'g.E', T1: 'g.T1', T2: 'g.T2' },
          },
        ],
        answer: { node: 'k2', label: 'rate at T₂', unit: '1/s' },
        tolerance: 0.06,
        explanation:
          'The exponent is $-\\frac{E_a}{R}\\left(\\frac{1}{20} - \\frac{1}{300}\\right) = -112$, which gives about $1.8\\times10^{-49}$ molecules per second. The book gives only the power of ten, $10^{-49}$. Even in the age of the universe, not one molecule would form at a site.',
        reviewed: false,
        official: { value: 1e-49, within: 0.5, note: 'The book gives only the order of magnitude, ~1×10⁻⁴⁹.' },
      },
    ],
  }),
  definePaperProblem({
    year: 2006,
    number: 4,
    title: 'The chemistry of DNA',
    topic: 'stoich',
    intro:
      'In 1944 Oswald Avery isolated a genetic material and showed by elemental analysis that it was a sodium salt of deoxyribonucleic acid, DNA. Each unit of its chain has one phosphate group, one deoxyribose and one of the four bases adenine, guanine, cytosine and thymine.',
    tasks: [
      {
        id: 'icho-2006-4-1',
        task: '4.1',
        title: 'Hydrogen content of DNA',
        difficulty: 2,
        data: {},
        masses: { M: 'C39H45N15O24P4Na4', H: 'H' },
        text: 'In the sodium salt of DNA, the unit of the chain is $\\ce{C10H11N5O5PNa}$ with adenine, $\\ce{C10H11N5O6PNa}$ with guanine, $\\ce{C9H11N3O6PNa}$ with cytosine and $\\ce{C10H12N2O7PNa}$ with thymine. Assume that DNA contains equimolar amounts of the four bases. Calculate the theoretical percentage by mass of hydrogen expected from the elemental analysis of DNA.',
        reference: [
          { id: 'h', label: 'mass of H per mole', op: 'scale', inputs: ['g.H'], coef: 45 },
          { id: 'w', label: 'w(H)', op: 'div', inputs: ['n.h', 'g.M'] },
        ],
        answer: { node: 'w', label: 'w(H)', unit: '%' },
        explanation:
          'Four units, one with each base, add up to $\\ce{C39H45N15O24P4Na4}$. That is 45 H atoms for 4 P atoms, or 11.3 for each P, the other number the paper asks for.',
        reviewed: false,
        official: { value: 3.43 },
      },
    ],
  }),
  definePaperProblem({
    year: 2006,
    number: 5,
    title: 'Acid-base chemistry',
    topic: 'equilibrium',
    intro:
      'Acid-base equilibria decide the composition of very dilute acids and of buffers, and how well the body absorbs a drug. All the constants are for $25\\,{}^\\circ\\mathrm{C}$.',
    tasks: [
      {
        id: 'icho-2006-5-1a',
        task: '5.1a',
        title: 'Hydrogen ions in very dilute sulfuric acid',
        difficulty: 3,
        data: {
          c: { label: 'c(H₂SO₄)', value: 1.0e-7, unit: 'mol/dm3', sig: 2 },
          Kw: { label: 'Kw', value: 1.0e-14, unit: 'mol2/dm6', sig: 2 },
          K2: { label: 'K₂', value: 1.2e-2, unit: 'mol/dm3', sig: 2 },
        },
        text: 'Calculate $[\\ce{H+}]$ in a {c} solution of sulfuric acid. $K_w$ is {Kw} and $K_2$, for $\\ce{HSO4^- <=> H+ + SO4^2-}$, is {K2}. You may use mass balance and charge balance equations.',
        reference: [
          { id: 'b', label: '2c', op: 'scale', inputs: ['g.c'], coef: 2 },
          { id: 'b2', label: '(2c)²', op: 'pow', inputs: ['n.b'], exponent: 2 },
          { id: 'D', label: '(2c)² + 4Kw', op: 'sum', inputs: ['n.b2', 'g.Kw'], coefs: [1, 4] },
          { id: 's', label: '√((2c)² + 4Kw)', op: 'pow', inputs: ['n.D'], exponent: 0.5 },
          { id: 'h', label: '[H⁺]', op: 'sum', inputs: ['n.b', 'n.s'], coefs: [0.5, 0.5] },
        ],
        answer: { node: 'h', label: '[H⁺]', unit: 'mol/dm3' },
        misconceptions: [
          {
            reference: [{ id: 'h', op: 'scale', inputs: ['g.c'], coef: 2 }],
            answer: 'h',
            message: 'In an acid this dilute, the H⁺ from water itself cannot be ignored.',
          },
        ],
        explanation:
          'Here $[\\ce{H+}]$ is far below $K_2$, so both protons are fully ionised and $[\\ce{SO4^2-}] = 1.0\\times10^{-7}\\,\\mathrm{mol\\,dm^{-3}}$. The charge balance is $[\\ce{H+}] = 2c + K_w/[\\ce{H+}]$, a quadratic equation.',
        reviewed: false,
        official: { value: 2.4e-7 },
      },
      {
        id: 'icho-2006-5-1b',
        task: '5.1b',
        title: 'Hydroxide ions in very dilute sulfuric acid',
        difficulty: 1,
        data: {
          h: { label: '[H⁺]', value: 2.41e-7, unit: 'mol/dm3', sig: 3 },
          Kw: { label: 'Kw', value: 1.0e-14, unit: 'mol2/dm6', sig: 2 },
        },
        text: 'In a very dilute solution of sulfuric acid, $[\\ce{H+}]$ is {h}. $K_w$ is {Kw}. Calculate $[\\ce{OH^-}]$.',
        reference: [{ id: 'o', label: '[OH⁻]', op: 'div', inputs: ['g.Kw', 'g.h'] }],
        answer: { node: 'o', label: '[OH⁻]', unit: 'mol/dm3' },
        explanation:
          'Use $K_w = [\\ce{H+}][\\ce{OH^-}]$. The hydroxide is one sixth of the $\\ce{H+}$, which is why water’s own ionisation has to be counted in this solution.',
        reviewed: false,
        official: { value: 4.1e-8 },
      },
      {
        id: 'icho-2006-5-1c',
        task: '5.1c',
        title: 'Hydrogensulfate ions in very dilute sulfuric acid',
        difficulty: 2,
        data: {
          c: { label: 'c(H₂SO₄)', value: 1.0e-7, unit: 'mol/dm3', sig: 2 },
          h: { label: '[H⁺]', value: 2.41e-7, unit: 'mol/dm3', sig: 3 },
          K2: { label: 'K₂', value: 1.2e-2, unit: 'mol/dm3', sig: 2 },
        },
        text: 'In a {c} solution of sulfuric acid, $[\\ce{H+}]$ is {h}. $K_2$, for $\\ce{HSO4^- <=> H+ + SO4^2-}$, is {K2}. Calculate $[\\ce{HSO4^-}]$.',
        reference: [
          { id: 'q', label: '[HSO₄⁻]/[SO₄²⁻]', op: 'div', inputs: ['g.h', 'g.K2'] },
          { id: 'f', label: 'c/[SO₄²⁻]', op: 'add', inputs: ['#1', 'n.q'] },
          { id: 's', label: '[SO₄²⁻]', op: 'div', inputs: ['g.c', 'n.f'] },
          { id: 'b', label: '[HSO₄⁻]', op: 'mul', inputs: ['n.s', 'n.q'] },
        ],
        answer: { node: 'b', label: '[HSO₄⁻]', unit: 'mol/dm3' },
        explanation:
          'From $K_2$, $[\\ce{HSO4^-}]/[\\ce{SO4^2-}] = [\\ce{H+}]/K_2 = 2\\times10^{-5}$. Practically all the sulfur is sulfate, so $[\\ce{SO4^2-}] = 1.0\\times10^{-7}\\,\\mathrm{mol\\,dm^{-3}}$, the last of the four values the paper asks for.',
        reviewed: false,
        official: { value: 2.0e-12 },
      },
      {
        id: 'icho-2006-5-2',
        task: '5.2',
        title: 'Sodium hydroxide for a phosphate buffer',
        difficulty: 3,
        data: {
          cb: { label: 'c(NaOH)', value: 0.8, unit: 'mol/dm3', sig: 2 },
          V0: { label: 'V(solution)', value: 250, unit: 'cm3', sig: 3 },
          Va: { label: 'V(acid)', value: 3.48, unit: 'cm3', sig: 3 },
          pH: { label: 'pH', value: 7.4, unit: '1', sig: 2 },
          w: { label: 'w(H₃PO₄)', value: 85, unit: '%', sig: 2 },
          d: { label: 'ρ(acid)', value: 1.69, unit: 'g/cm3', sig: 3 },
          pK1: { label: 'pK₁', value: 2.15, unit: '1', sig: 3 },
          pK2: { label: 'pK₂', value: 7.2, unit: '1', sig: 3 },
          pK3: { label: 'pK₃', value: 12.44, unit: '1', sig: 4 },
        },
        masses: { M: 'H3PO4' },
        text: 'An aqueous solution of {V0} contains {Va} of concentrated phosphoric acid, which is {w} $\\ce{H3PO4}$ by mass and has a density of {d}. What volume of {cb} $\\ce{NaOH}$ solution should be added to it to prepare a buffer of pH {pH}? For $\\ce{H3PO4}$, $\\mathrm{p}K_1$ is {pK1}, $\\mathrm{p}K_2$ is {pK2} and $\\mathrm{p}K_3$ is {pK3}.',
        reference: [
          { id: 'ma', label: 'm(acid)', op: 'mul', inputs: ['g.d', 'g.Va'] },
          { id: 'mp', label: 'm(H₃PO₄)', op: 'mul', inputs: ['n.ma', 'g.w'] },
          { id: 'n', label: 'n(H₃PO₄)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mp', M: 'g.M' } },
          { id: 'e', label: 'pH − pK₂', op: 'sub', inputs: ['g.pH', 'g.pK2'] },
          { id: 'r', label: '[HPO₄²⁻]/[H₂PO₄⁻]', op: 'pow10', inputs: ['n.e'] },
          { id: 'r1', label: '1 + ratio', op: 'add', inputs: ['#1', 'n.r'] },
          { id: 'f', label: 'fraction as HPO₄²⁻', op: 'div', inputs: ['n.r', 'n.r1'] },
          { id: 'x', label: 'n(HPO₄²⁻)', op: 'mul', inputs: ['n.n', 'n.f'] },
          { id: 'nb', label: 'n(NaOH)', op: 'add', inputs: ['n.n', 'n.x'] },
          { id: 'V', label: 'V(NaOH)', formula: 'concentration', solveFor: 'V', inputs: { n: 'n.nb', c: 'g.cb' } },
        ],
        answer: { node: 'V', label: 'V(NaOH)', unit: 'cm3' },
        misconceptions: [
          {
            reference: [
              { id: 'ma', op: 'mul', inputs: ['g.d', 'g.Va'] },
              { id: 'mp', op: 'mul', inputs: ['n.ma', 'g.w'] },
              { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mp', M: 'g.M' } },
              { id: 'e', op: 'sub', inputs: ['g.pH', 'g.pK2'] },
              { id: 'r', op: 'pow10', inputs: ['n.e'] },
              { id: 'r1', op: 'add', inputs: ['#1', 'n.r'] },
              { id: 'f', op: 'div', inputs: ['n.r', 'n.r1'] },
              { id: 'x', op: 'mul', inputs: ['n.n', 'n.f'] },
              { id: 'V', formula: 'concentration', solveFor: 'V', inputs: { n: 'n.x', c: 'g.cb' } },
            ],
            answer: 'V',
            message: 'The NaOH must first turn all the H₃PO₄ into H₂PO₄⁻, before it makes any HPO₄²⁻.',
          },
        ],
        explanation:
          'There are 51.0 mmol of $\\ce{H3PO4}$. The first 51.0 mmol of $\\ce{OH^-}$ turn it into $\\ce{H2PO4^-}$. For pH 7.4, $[\\ce{HPO4^2-}]/[\\ce{H2PO4^-}] = 10^{0.20} = 1.58$, which takes another 31.3 mmol. The volume of the solution does not matter, as only the ratio counts.',
        reviewed: false,
        official: { value: 103 },
      },
      {
        id: 'icho-2006-5-3',
        task: '5.3',
        title: 'Aspirin in the blood and in the stomach',
        difficulty: 2,
        data: {
          pK: { label: 'pK', value: 3.52, unit: '1', sig: 3 },
          p1: { label: 'pH(blood)', value: 7.4, unit: '1', sig: 2 },
          p2: { label: 'pH(stomach)', value: 2.0, unit: '1', sig: 2 },
        },
        text: 'How well a drug works depends greatly on how well it is absorbed into the blood. Assume that the ionic form $\\ce{A^-}$ of a weakly acidic drug does not pass through the membrane between the stomach and the blood, but the neutral form $\\ce{HA}$ crosses it freely. At equilibrium the concentration of $\\ce{HA}$ is then the same on both sides. The pH is {p2} in the stomach and {p1} in the blood. Calculate the ratio of the total concentration, $[\\ce{HA}] + [\\ce{A^-}]$, of aspirin (acetylsalicylic acid, $\\mathrm{p}K$ {pK}) in the blood to that in the stomach.',
        reference: [
          { id: 'e1', label: 'pH − pK, blood', op: 'sub', inputs: ['g.p1', 'g.pK'] },
          { id: 'r1', label: '[A⁻]/[HA], blood', op: 'pow10', inputs: ['n.e1'] },
          { id: 't1', label: 'total/[HA], blood', op: 'add', inputs: ['#1', 'n.r1'] },
          { id: 'e2', label: 'pH − pK, stomach', op: 'sub', inputs: ['g.p2', 'g.pK'] },
          { id: 'r2', label: '[A⁻]/[HA], stomach', op: 'pow10', inputs: ['n.e2'] },
          { id: 't2', label: 'total/[HA], stomach', op: 'add', inputs: ['#1', 'n.r2'] },
          { id: 'q', label: 'c(blood)/c(stomach)', op: 'div', inputs: ['n.t1', 'n.t2'] },
        ],
        answer: { node: 'q', label: 'c(blood)/c(stomach)', unit: '1' },
        misconceptions: [
          {
            reference: [
              { id: 'e', op: 'sub', inputs: ['g.p1', 'g.p2'] },
              { id: 'q', op: 'pow10', inputs: ['n.e'] },
            ],
            answer: 'q',
            message: 'That is the ratio of [A⁻] alone. In the stomach most of the aspirin is HA, so count both forms.',
          },
        ],
        explanation:
          'For each unit of $\\ce{HA}$ there are $10^{3.88} = 7586$ of $\\ce{A^-}$ in the blood, but only 0.030 in the stomach. The totals are 7587 and 1.03. The ionised drug is trapped in the blood.',
        reviewed: false,
        official: { value: 7400 },
      },
    ],
  }),
  definePaperProblem({
    year: 2006,
    number: 6,
    title: 'Electrochemistry',
    topic: 'electro',
    intro:
      'Soon after the invention of the voltaic cell in 1800, Nicholson and Carlisle decomposed water into hydrogen and oxygen by electrolysis. With copper electrodes, copper itself takes part. The potential of the $\\ce{Cu^2+}/\\ce{Cu}$ electrode is affected by other reactions around it: in a solution of $\\ce{Cu^2+}$ it changes as $\\ce{Cu(OH)2}$ precipitates.',
    tasks: [
      {
        id: 'icho-2006-6-5',
        task: '6.5',
        title: 'Solubility product of copper(II) hydroxide',
        topic: 'equilibrium',
        difficulty: 2,
        data: {
          c: { label: '[Cu²⁺]', value: 0.1, unit: 'mol/dm3', sig: 3 },
          pH: { label: 'pH', value: 4.84, unit: '1', sig: 3 },
          Kw: { label: 'Kw', value: 1.0e-14, unit: 'mol2/dm6', sig: 3 },
        },
        text: 'In a {c} solution of $\\ce{Cu^2+}$ at $25\\,{}^\\circ\\mathrm{C}$, precipitation of $\\ce{Cu(OH)2}$ begins at pH {pH}. $K_w$ is {Kw}. Determine the solubility product of $\\ce{Cu(OH)2}$.',
        reference: [
          { id: 'h', label: '[H⁺]', formula: 'ph', solveFor: 'H', inputs: { pH: 'g.pH' } },
          { id: 'o', label: '[OH⁻]', op: 'div', inputs: ['g.Kw', 'n.h'] },
          { id: 'o2', label: '[OH⁻]²', op: 'pow', inputs: ['n.o'], exponent: 2 },
          { id: 'K', label: 'Ksp', op: 'mul', inputs: ['g.c', 'n.o2'] },
        ],
        answer: { node: 'K', label: 'Ksp', unit: 'mol3/dm9' },
        misconceptions: [
          {
            reference: [
              { id: 'h', formula: 'ph', solveFor: 'H', inputs: { pH: 'g.pH' } },
              { id: 'o', op: 'div', inputs: ['g.Kw', 'n.h'] },
              { id: 'd', op: 'scale', inputs: ['n.o'], coef: 2 },
              { id: 'o2', op: 'pow', inputs: ['n.d'], exponent: 2 },
              { id: 'K', op: 'mul', inputs: ['g.c', 'n.o2'] },
            ],
            answer: 'K',
            message: 'Use the actual [OH⁻] in the solution, which the pH gives. Do not double it.',
          },
        ],
        explanation:
          'At pH 4.84, $[\\ce{OH^-}] = 6.92\\times10^{-10}\\,\\mathrm{mol\\,dm^{-3}}$. Then $K_{sp} = [\\ce{Cu^2+}][\\ce{OH^-}]^2$.',
        reviewed: false,
        official: { value: 4.79e-20 },
      },
      {
        id: 'icho-2006-6-6',
        task: '6.6',
        title: 'Standard potential of the copper(II) hydroxide electrode',
        difficulty: 3,
        data: {
          E0: { label: 'E°(Cu²⁺/Cu)', value: 0.34, unit: 'V', sig: 3 },
          K: { label: 'Ksp', value: 4.79e-20, unit: '1', sig: 3 },
          T: { label: 'T', value: 25, unit: 'degC', sig: 2 },
        },
        text: 'The standard reduction potential of $\\ce{Cu^2+}$ to copper is {E0}, and the solubility product of $\\ce{Cu(OH)2}$ is {K}. Calculate the standard reduction potential for $\\ce{Cu(OH)2(s) + 2 e^- -> Cu(s) + 2 OH^-}$ at {T}.',
        reference: [
          { id: 'Q', label: '1/[Cu²⁺]', op: 'div', inputs: ['#1', 'g.K'] },
          { id: 'E', label: 'E°(Cu(OH)₂/Cu)', formula: 'nernst', solveFor: 'E', inputs: { E0: 'g.E0', T: 'g.T', n: '#2', Q: 'n.Q' } },
        ],
        answer: { node: 'E', label: 'E°(Cu(OH)₂/Cu)', unit: 'V' },
        misconceptions: [
          {
            reference: [{ id: 'E', formula: 'nernst', solveFor: 'E', inputs: { E0: 'g.E0', T: 'g.T', n: '#2', Q: 'g.K' } }],
            answer: 'E',
            message: 'The sign is wrong. Less free Cu²⁺ makes reduction harder, so the potential falls.',
          },
        ],
        explanation:
          'The standard potential is the potential when $[\\ce{OH^-}] = 1\\,\\mathrm{mol\\,dm^{-3}}$. Then $[\\ce{Cu^2+}]$ is numerically equal to $K_{sp}$, and the Nernst equation lowers the potential by $0.572\\,\\mathrm{V}$.',
        reviewed: false,
        official: { value: -0.232 },
      },
      {
        id: 'icho-2006-6-7',
        task: '6.7',
        title: 'Copper electrode potential in acid',
        difficulty: 2,
        data: {
          E0: { label: 'E°(Cu²⁺/Cu)', value: 0.34, unit: 'V', sig: 3 },
          c: { label: '[Cu²⁺]', value: 0.1, unit: 'mol/dm3', sig: 3 },
          p1: { label: 'pH(precipitation)', value: 4.84, unit: '1', sig: 3 },
          p2: { label: 'pH', value: 1.0, unit: '1', sig: 3 },
          T: { label: 'T', value: 25, unit: 'degC', sig: 2 },
        },
        text: 'The standard reduction potential of $\\ce{Cu^2+}$ to copper is {E0}. In a {c} solution of $\\ce{Cu^2+}$, precipitation of $\\ce{Cu(OH)2}$ begins at pH {p1}. Calculate the potential of the $\\ce{Cu^2+}/\\ce{Cu}$ electrode in this solution at pH {p2} and {T}.',
        reference: [
          { id: 'Q', label: 'Q', op: 'div', inputs: ['#1@mol/dm3', 'g.c'] },
          { id: 'E', label: 'E', formula: 'nernst', solveFor: 'E', inputs: { E0: 'g.E0', T: 'g.T', n: '#2', Q: 'n.Q' } },
        ],
        answer: { node: 'E', label: 'E', unit: 'V' },
        misconceptions: [
          {
            reference: [
              { id: 'q', op: 'div', inputs: ['g.c', '#1@mol/dm3'] },
              { id: 'E', formula: 'nernst', solveFor: 'E', inputs: { E0: 'g.E0', T: 'g.T', n: '#2', Q: 'n.q' } },
            ],
            answer: 'E',
            message: 'For the reduction of Cu²⁺, Q = 1/[Cu²⁺]. A lower concentration lowers the potential.',
          },
        ],
        explanation:
          'The solution is too acidic for $\\ce{Cu(OH)2}$ to precipitate, so the pH has no effect. All the copper is $\\ce{Cu^2+}$, which lowers the potential by $0.0296\\,\\mathrm{V}$.',
        reviewed: false,
        official: { value: 0.31 },
      },
      {
        id: 'icho-2006-6-8',
        task: '6.8',
        title: 'Charge capacity of graphite in a lithium battery',
        difficulty: 2,
        data: { m: { label: 'm(graphite)', value: 1.0, unit: 'g', sig: 3 } },
        masses: { M: 'C' },
        text: 'In a rechargeable lithium battery, lithium goes between the layers of the carbon electrode: $\\ce{C} + x\\,\\ce{Li+} + x\\,\\ce{e^-} \\rightleftharpoons \\ce{CLi_x}$. The charge a battery can store is rated in $\\mathrm{mA\\,h}$: one rated at $1500\\,\\mathrm{mA\\,h}$ can power a device drawing $100\\,\\mathrm{mA}$ for 15 hours. Assume that graphite takes in at most one lithium for every six carbon atoms. Calculate the theoretical charge capacity of {m} of graphite in $\\mathrm{mA\\,h}$.',
        reference: [
          { id: 'n', label: 'n(C)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'l', label: 'n(Li)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.n', a: '#6', b: '#1' } },
          { id: 'Q', label: 'Q', formula: 'faraday', solveFor: 'Q', inputs: { n: 'n.l', z: '#1' } },
        ],
        answer: { node: 'Q', label: 'Q', unit: 'mA h' },
        misconceptions: [
          {
            reference: [
              { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
              { id: 'Q', formula: 'faraday', solveFor: 'Q', inputs: { n: 'n.n', z: '#1' } },
            ],
            answer: 'Q',
            message: 'Only one lithium goes in for every six carbon atoms.',
          },
        ],
        explanation: 'One gram of graphite takes in 0.0139 mol of lithium, which carries 1340 C. One $\\mathrm{mA\\,h}$ is 3.6 C.',
        reviewed: false,
        official: { value: 372 },
      },
    ],
  }),
  definePaperProblem({
    year: 2006,
    number: 7,
    title: 'Hydrogen economy',
    topic: 'thermo',
    intro:
      'By mass, hydrogen holds more energy than carbon. Over time there has been a move towards fuels with more hydrogen: from coal to oil, natural gas and then hydrogen. Cheap production and safe storage of hydrogen are two major hurdles for a hydrogen economy.',
    tasks: [
      {
        id: 'icho-2006-7-1',
        task: '7.1',
        title: 'Density of compressed hydrogen',
        topic: 'stoich',
        difficulty: 1,
        data: {
          p: { label: 'p', value: 80, unit: 'MPa', sig: 2 },
          T: { label: 'T', value: 25, unit: 'degC', sig: 2 },
        },
        masses: { M: 'H2' },
        text: 'Consider hydrogen in a cylinder at {p} and {T}. Using the ideal gas law, estimate the density of the hydrogen in the cylinder in $\\mathrm{kg\\,m^{-3}}$.',
        reference: [
          { id: 'RT', label: 'RT', op: 'mul', inputs: ['c.R', 'g.T'] },
          { id: 'c', label: 'n/V', op: 'div', inputs: ['g.p', 'n.RT'] },
          { id: 'd', label: 'ρ(H₂)', formula: 'mass-concentration', solveFor: 'rho', inputs: { c: 'n.c', M: 'g.M' } },
        ],
        answer: { node: 'd', label: 'ρ(H₂)', unit: 'kg/m3' },
        explanation:
          'From $pV = nRT$, there are 32 mol of $\\ce{H2}$ in each $\\mathrm{dm^3}$. The book rounds its amount and molar mass to get 64. At this pressure real hydrogen is less dense, as its molecules take up much of the space.',
        reviewed: false,
        official: { value: 64 },
      },
      {
        id: 'icho-2006-7-2',
        task: '7.2',
        title: 'Heat from hydrogen and from carbon',
        difficulty: 2,
        data: {
          H1: { label: 'ΔHf(H₂O)', value: -286, unit: 'kJ/mol', sig: 3 },
          H2: { label: 'ΔHf(CO₂)', value: -394, unit: 'kJ/mol', sig: 3 },
        },
        masses: { MH: 'H2', MC: 'C' },
        text: 'Calculate the ratio of the heat released when hydrogen is burned to the heat released when the same mass of carbon is burned. The standard enthalpies of formation are {H1} for $\\ce{H2O(l)}$ and {H2} for $\\ce{CO2(g)}$.',
        reference: [
          { id: 'h', label: 'ΔH per gram of H₂', op: 'div', inputs: ['g.H1', 'g.MH'] },
          { id: 'c', label: 'ΔH per gram of C', op: 'div', inputs: ['g.H2', 'g.MC'] },
          { id: 'q', label: 'q(H₂)/q(C)', op: 'div', inputs: ['n.h', 'n.c'] },
        ],
        answer: { node: 'q', label: 'q(H₂)/q(C)', unit: '1' },
        misconceptions: [
          {
            reference: [{ id: 'q', op: 'div', inputs: ['g.H1', 'g.H2'] }],
            answer: 'q',
            message: 'That compares equal amounts in moles. The question compares equal masses.',
          },
        ],
        explanation:
          'Each gram of hydrogen gives 142 kJ and each gram of carbon 33 kJ. Hydrogen gives less heat per mole, but a mole of it is six times lighter.',
        reviewed: false,
        official: { value: 4.3 },
      },
      {
        id: 'icho-2006-7-3a',
        task: '7.3a',
        title: 'Maximum work from a hydrogen fuel cell',
        difficulty: 3,
        data: {
          m: { label: 'm(H₂)', value: 1, unit: 'kg', sig: 2 },
          H: { label: 'ΔHf(H₂O)', value: -286, unit: 'kJ/mol', sig: 3 },
          S1: { label: 'S°(H₂)', value: 131, unit: 'J/(K mol)', sig: 3 },
          S2: { label: 'S°(O₂)', value: 205, unit: 'J/(K mol)', sig: 3 },
          S3: { label: 'S°(H₂O)', value: 70, unit: 'J/(K mol)', sig: 2 },
          T: { label: 'T', value: 298, unit: 'K', sig: 3 },
        },
        masses: { M: 'H2' },
        text: 'An electric motor runs on a hydrogen fuel cell at {T}, where $\\ce{H2(g) + 1/2 O2(g) -> H2O(l)}$. The standard enthalpy of formation of $\\ce{H2O(l)}$ is {H}. The standard entropies are {S1} for $\\ce{H2(g)}$, {S2} for $\\ce{O2(g)}$ and {S3} for $\\ce{H2O(l)}$. Calculate the theoretical maximum work produced by the combustion of {m} of hydrogen in this way, as a positive number.',
        reference: [
          { id: 'S', label: 'ΔS°', op: 'sum', inputs: ['g.S3', 'g.S1', 'g.S2'], coefs: [1, -1, -0.5] },
          { id: 'G', label: 'ΔG°', formula: 'gibbs', solveFor: 'dG', inputs: { dH: 'g.H', T: 'g.T', dS: 'n.S' } },
          { id: 'w1', label: 'work per mole', op: 'scale', inputs: ['n.G'], coef: -1 },
          { id: 'n', label: 'n(H₂)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'w', label: 'w(max)', op: 'mul', inputs: ['n.n', 'n.w1'] },
        ],
        answer: { node: 'w', label: 'w(max)', unit: 'kJ' },
        misconceptions: [
          {
            reference: [
              { id: 'w1', op: 'scale', inputs: ['g.H'], coef: -1 },
              { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
              { id: 'w', op: 'mul', inputs: ['n.n', 'n.w1'] },
            ],
            answer: 'w',
            message: 'That is the heat of combustion. The most work a cell can do is −ΔG, not −ΔH.',
          },
        ],
        explanation:
          'The entropy change is $-163.5\\,\\mathrm{J\\,K^{-1}\\,mol^{-1}}$, so $\\Delta G^\\circ = -237\\,\\mathrm{kJ\\,mol^{-1}}$. The maximum electrical work is $-\\Delta G$ for the 496 mol of hydrogen.',
        reviewed: false,
        official: { value: 1.2e5 },
      },
      {
        id: 'icho-2006-7-3b',
        task: '7.3b',
        title: 'Maximum work from a hydrogen heat engine',
        difficulty: 2,
        data: {
          m: { label: 'm(H₂)', value: 1, unit: 'kg', sig: 2 },
          H: { label: 'ΔHf(H₂O)', value: -286, unit: 'kJ/mol', sig: 3 },
          Tc: { label: 'T(cold)', value: 25, unit: 'degC', sig: 2 },
          Th: { label: 'T(hot)', value: 300, unit: 'degC', sig: 3 },
        },
        masses: { M: 'H2' },
        text: 'The efficiency (work done divided by heat absorbed) of an ideal heat engine is $1 - T_{cold}/T_{hot}$. A heat engine works between {Tc} and {Th} with the heat from burning hydrogen: $\\ce{H2(g) + 1/2 O2(g) -> H2O(l)}$. The standard enthalpy of formation of $\\ce{H2O(l)}$ is {H}. Calculate the theoretical maximum work produced by the combustion of {m} of hydrogen, as a positive number.',
        reference: [
          { id: 'n', label: 'n(H₂)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'h1', label: 'heat per mole', op: 'scale', inputs: ['g.H'], coef: -1 },
          { id: 'q', label: 'heat released', op: 'mul', inputs: ['n.n', 'n.h1'] },
          { id: 't', label: 'T(cold)/T(hot)', op: 'div', inputs: ['g.Tc', 'g.Th'] },
          { id: 'e', label: 'efficiency', op: 'sub', inputs: ['#1', 'n.t'] },
          { id: 'w', label: 'w(max)', op: 'mul', inputs: ['n.q', 'n.e'] },
        ],
        answer: { node: 'w', label: 'w(max)', unit: 'kJ' },
        misconceptions: [
          {
            reference: [
              { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
              { id: 'h1', op: 'scale', inputs: ['g.H'], coef: -1 },
              { id: 'q', op: 'mul', inputs: ['n.n', 'n.h1'] },
              { id: 'e', op: 'div', inputs: ['#11', '#12'] },
              { id: 'w', op: 'mul', inputs: ['n.q', 'n.e'] },
            ],
            answer: 'w',
            message: 'Use temperatures in kelvin in the efficiency, not in °C.',
          },
        ],
        explanation:
          'The heat released is $1.42\\times10^{5}\\,\\mathrm{kJ}$, and the efficiency is $1 - 298/573 = 0.48$. A fuel cell could do much more work with the same hydrogen, as it does not turn the energy into heat first.',
        reviewed: false,
        official: { value: 6.9e4 },
      },
      {
        id: 'icho-2006-7-3c',
        task: '7.3c',
        title: 'Running time of the electric motor',
        difficulty: 1,
        data: {
          w: { label: 'w(max)', value: 119, unit: 'MJ', sig: 3 },
          P: { label: 'P', value: 1, unit: 'W', sig: 2 },
        },
        text: 'A tank of hydrogen can do up to {w} of electrical work in a fuel cell. If the fuel cell works at {P}, how long will the electric motor run?',
        reference: [{ id: 't', label: 't', op: 'div', inputs: ['g.w', 'g.P'] }],
        answer: { node: 't', label: 't', unit: 's' },
        explanation:
          'One watt is one joule per second, so the motor runs for about 3.8 years. In the paper, this is the work from a single kilogram of hydrogen.',
        reviewed: false,
        official: { value: 1.2e8 },
      },
      {
        id: 'icho-2006-7-3d',
        task: '7.3d',
        title: 'Current from the fuel cell',
        topic: 'electro',
        difficulty: 2,
        data: {
          G: { label: 'ΔG°', value: -237, unit: 'kJ/mol', sig: 3 },
          P: { label: 'P', value: 1, unit: 'W', sig: 2 },
        },
        text: 'For the reaction in a hydrogen fuel cell, $\\ce{H2(g) + 1/2 O2(g) -> H2O(l)}$, $\\Delta G^\\circ$ is {G}. The cell works at {P} and at its standard potential difference. What current does it give?',
        reference: [
          { id: 'E', label: 'E°(cell)', formula: 'gibbs-emf', solveFor: 'E0', inputs: { dG0: 'g.G', n: '#2' } },
          { id: 'I', label: 'I', op: 'div', inputs: ['g.P', 'n.E'] },
        ],
        answer: { node: 'I', label: 'I', unit: 'A' },
        misconceptions: [
          {
            reference: [
              { id: 'E', formula: 'gibbs-emf', solveFor: 'E0', inputs: { dG0: 'g.G', n: '#4' } },
              { id: 'I', op: 'div', inputs: ['g.P', 'n.E'] },
            ],
            answer: 'I',
            message: 'Four electrons go with a whole O₂. The equation here has half an O₂, so n = 2.',
          },
        ],
        explanation: 'Two electrons pass for each $\\ce{H2}$, so $E^\\circ = -\\Delta G^\\circ/2F = 1.23\\,\\mathrm{V}$. Then $I = P/E$.',
        reviewed: false,
        official: { value: 0.81 },
      },
    ],
  }),
  definePaperProblem({
    year: 2006,
    number: 8,
    title: 'Chemistry of iron oxides',
    topic: 'thermo',
    intro:
      'The nucleus of iron is the most stable of all, so iron builds up at the core of massive red giant stars. It is also abundant on Earth, and learning to reduce iron oxide to iron was a key step in human civilisation. In a blast furnace, carbon burns to $\\ce{CO2}$, which reacts with more carbon to give the $\\ce{CO}$ that reduces the ore.',
    tasks: [
      {
        id: 'icho-2006-8-2',
        task: '8.2',
        title: 'Equilibrium constant for reducing iron oxide',
        difficulty: 3,
        data: {
          H1: { label: 'ΔH°(1)', value: -393.51, unit: 'kJ/mol', sig: 5 },
          H2: { label: 'ΔH°(2)', value: 172.46, unit: 'kJ/mol', sig: 5 },
          Hf: { label: 'ΔHf(Fe₂O₃)', value: -824.2, unit: 'kJ/mol', sig: 4 },
          S1: { label: 'S°(Fe)', value: 27.28, unit: 'J/(K mol)', sig: 4 },
          S2: { label: 'S°(Fe₂O₃)', value: 87.4, unit: 'J/(K mol)', sig: 4 },
          S3: { label: 'S°(C)', value: 5.74, unit: 'J/(K mol)', sig: 3 },
          S4: { label: 'S°(CO)', value: 197.674, unit: 'J/(K mol)', sig: 6 },
          S5: { label: 'S°(CO₂)', value: 213.74, unit: 'J/(K mol)', sig: 5 },
          T: { label: 'T', value: 1200, unit: 'degC', sig: 4 },
        },
        text: 'Key reactions in the blast furnace are (1) $\\ce{C(s) + O2(g) -> CO2(g)}$, with $\\Delta H^\\circ$ of {H1}; (2) $\\ce{CO2(g) + C(s) -> 2 CO(g)}$, with $\\Delta H^\\circ$ of {H2}; and (3) $\\ce{Fe2O3(s) + 3 CO(g) -> 2 Fe(s) + 3 CO2(g)}$. The enthalpy of formation of $\\ce{Fe2O3(s)}$ is {Hf}. The standard entropies are {S1} for $\\ce{Fe(s)}$, {S2} for $\\ce{Fe2O3(s)}$, {S3} for $\\ce{C(s)}$, {S4} for $\\ce{CO(g)}$ and {S5} for $\\ce{CO2(g)}$. Calculate the equilibrium constant of reaction (3) at {T}. Take the enthalpies and entropies as independent of temperature.',
        reference: [
          { id: 'Hc', label: 'ΔHf(CO)', op: 'sum', inputs: ['g.H1', 'g.H2'], coefs: [0.5, 0.5] },
          { id: 'H', label: 'ΔH°(3)', op: 'sum', inputs: ['g.H1', 'g.Hf', 'n.Hc'], coefs: [3, -1, -3] },
          { id: 'S', label: 'ΔS°(3)', op: 'sum', inputs: ['g.S1', 'g.S5', 'g.S2', 'g.S4'], coefs: [2, 3, -1, -3] },
          { id: 'G', label: 'ΔG°(3)', formula: 'gibbs', solveFor: 'dG', inputs: { dH: 'n.H', T: 'g.T', dS: 'n.S' } },
          { id: 'K', label: 'K', formula: 'gibbs-k', solveFor: 'K', inputs: { dG0: 'n.G', T: 'g.T' } },
        ],
        answer: { node: 'K', label: 'K', unit: '1' },
        misconceptions: [
          {
            reference: [
              { id: 'H', op: 'sum', inputs: ['g.H1', 'g.Hf', 'g.H2'], coefs: [3, -1, -1.5] },
              { id: 'S', op: 'sum', inputs: ['g.S1', 'g.S5', 'g.S2', 'g.S4'], coefs: [2, 3, -1, -3] },
              { id: 'G', formula: 'gibbs', solveFor: 'dG', inputs: { dH: 'n.H', T: 'g.T', dS: 'n.S' } },
              { id: 'K', formula: 'gibbs-k', solveFor: 'K', inputs: { dG0: 'n.G', T: 'g.T' } },
            ],
            answer: 'K',
            message: 'Reaction (2) starts from CO₂, not from the elements. Add reaction (1) to it to get the enthalpy of formation of CO.',
          },
        ],
        explanation:
          'Half of reactions (1) and (2) added together forms CO from its elements, at $-110.5\\,\\mathrm{kJ\\,mol^{-1}}$. For reaction (3), $\\Delta H^\\circ = -24.8\\,\\mathrm{kJ\\,mol^{-1}}$ and $\\Delta S^\\circ = 15.4\\,\\mathrm{J\\,K^{-1}\\,mol^{-1}}$, so $\\Delta G^\\circ = -47.4\\,\\mathrm{kJ\\,mol^{-1}}$ at 1473 K.',
        reviewed: false,
        official: { value: 48 },
      },
    ],
  }),
  definePaperProblem({
    year: 2006,
    number: 11,
    title: 'Enzyme reaction',
    topic: 'kinetics',
    intro:
      'Shikimic acid is on the pathway by which nature makes several amino acids and alkaloids. A cascade of enzymes turns it into chorismic acid. The enzyme chorismate mutase then converts chorismic acid into prephenic acid, by a Claisen rearrangement, on the way to amino acids such as tyrosine and phenylalanine. The same reaction also takes place slowly on heating, without the enzyme.',
    tasks: [
      {
        id: 'icho-2006-11-5a',
        task: '11.5a',
        title: 'How far an enzyme lowers the activation energy',
        difficulty: 2,
        data: {
          f: { label: 'k(cat)/k(uncat)', value: 1.0e6, unit: '1', sig: 2 },
          T: { label: 'T', value: 25, unit: 'degC', sig: 2 },
        },
        text: 'Compared with the uncatalysed thermal conversion, chorismate mutase makes the conversion of chorismic acid to prephenic acid {f} times faster at {T}, by lowering the activation energy. Calculate the decrease in the activation energy. Assume that the pre-exponential factor does not change.',
        reference: [
          { id: 'l', label: 'ln(ratio)', op: 'ln', inputs: ['g.f'] },
          { id: 'RT', label: 'RT', op: 'mul', inputs: ['c.R', 'g.T'] },
          { id: 'E', label: 'decrease in Eₐ', op: 'mul', inputs: ['n.RT', 'n.l'] },
        ],
        answer: { node: 'E', label: 'decrease in Eₐ', unit: 'kJ/mol' },
        misconceptions: [
          {
            reference: [
              { id: 'l', op: 'log10', inputs: ['g.f'] },
              { id: 'RT', op: 'mul', inputs: ['c.R', 'g.T'] },
              { id: 'E', op: 'mul', inputs: ['n.RT', 'n.l'] },
            ],
            answer: 'E',
            message: 'The Arrhenius equation needs the natural logarithm, not log₁₀.',
          },
        ],
        explanation:
          'Dividing the two Arrhenius equations leaves $k_{cat}/k_{uncat} = e^{\\Delta E_a/RT}$, so the decrease is $RT\\ln(10^6)$.',
        reviewed: false,
        official: { value: 34.3 },
      },
      {
        id: 'icho-2006-11-5b',
        task: '11.5b',
        title: 'Temperature at which heat matches the enzyme',
        difficulty: 3,
        data: {
          f: { label: 'k(cat)/k(uncat)', value: 1.0e6, unit: '1', sig: 2 },
          T: { label: 'T₁', value: 25, unit: 'degC', sig: 2 },
          H: { label: 'ΔH‡(uncat)', value: 86900, unit: 'J/mol', sig: 3 },
        },
        text: 'At {T} chorismate mutase makes the conversion of chorismic acid to prephenic acid {f} times faster than the uncatalysed thermal conversion, for which $\\Delta H^\\ddagger$ is {H}. At what temperature will the rate of the uncatalysed conversion be the same as that of the enzyme-catalysed conversion at {T}? Assume that $E_a = \\Delta H^\\ddagger$.',
        reference: [
          { id: 'l', label: 'ln(ratio)', op: 'ln', inputs: ['g.f'] },
          { id: 'a', label: 'R·ln(ratio)', op: 'mul', inputs: ['c.R', 'n.l'] },
          { id: 'b', label: '1/T₁ − 1/T₂', op: 'div', inputs: ['n.a', 'g.H'] },
          { id: 'i', label: '1/T₁', op: 'div', inputs: ['#1', 'g.T'] },
          { id: 'j', label: '1/T₂', op: 'sub', inputs: ['n.i', 'n.b'] },
          { id: 'T2', label: 'T₂', op: 'div', inputs: ['#1', 'n.j'] },
        ],
        answer: { node: 'T2', label: 'T₂', unit: 'K' },
        explanation:
          'The uncatalysed rate constant must rise by the same factor of $10^6$, so $\\ln(10^6) = 13.8 = \\frac{E_a}{R}\\left(\\frac{1}{T_1} - \\frac{1}{T_2}\\right)$. The answer is about $219\\,{}^\\circ\\mathrm{C}$. One line of the book prints the ratio of the rate constants as 13.8; that is its logarithm, but the final answer is right.',
        reviewed: false,
        official: { value: 491 },
      },
    ],
  }),
];

export default papers;
