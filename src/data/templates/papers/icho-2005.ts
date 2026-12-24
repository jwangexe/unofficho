import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 37th IChO, Taipei 2005: the calculation tasks of the theoretical paper, adapted from Volume 2 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 2005,
    number: 2,
    title: 'Organic synthesis and stereochemistry',
    topic: 'other',
    intro:
      'Natural carbohydrates are mostly made by photosynthesis in plants, but unnatural ones can be prepared by organic synthesis. In a synthesis of the unnatural sugar L-ribose, pig liver esterase, an enzyme that hydrolyses esters to carboxylic acids, turns the diester C into a mixture of two enantiomers, D (minor) and E (major).',
    tasks: [
      {
        id: 'icho-2005-2-3',
        task: '2.3',
        title: 'Ratio of two enantiomers',
        difficulty: 2,
        data: {
          a: { label: '[α] of the mixture', value: -37.1, unit: '1', sig: 3 },
          a0: { label: '[α] of pure E', value: -49.0, unit: '1', sig: 3 },
        },
        text: 'The mixture of D and E had a specific optical rotation $[\\alpha]_D^{20}$ of {a} degrees. Recrystallisation gave pure E, with $[\\alpha]_D^{20}$ of {a0} degrees. What was the molar ratio D/E in the mixture before the recrystallisation?',
        reference: [
          { id: 'ee', label: 'x(E) − x(D)', op: 'div', inputs: ['g.a', 'g.a0'] },
          { id: 'd', label: '2x(D)', op: 'sub', inputs: ['#1', 'n.ee'] },
          { id: 'e', label: '2x(E)', op: 'add', inputs: ['#1', 'n.ee'] },
          { id: 'r', label: 'n(D)/n(E)', op: 'div', inputs: ['n.d', 'n.e'] },
        ],
        answer: { node: 'r', label: 'n(D)/n(E)', unit: '1' },
        misconceptions: [
          {
            reference: [
              { id: 'ee', op: 'div', inputs: ['g.a', 'g.a0'] },
              { id: 'd', op: 'sub', inputs: ['#1', 'n.ee'] },
              { id: 'r', op: 'div', inputs: ['n.d', 'n.ee'] },
            ],
            answer: 'r',
            message: 'The ratio of the rotations is the enantiomeric excess, x(E) − x(D), not the fraction of E.',
          },
        ],
        explanation:
          'Enantiomers rotate light equally but in opposite directions, so the ratio of the rotations is the enantiomeric excess, 75.7%. With $x_E - x_D = 0.757$ and $x_E + x_D = 1$, the mixture is 12.1% D and 87.9% E.',
        reviewed: false,
        official: { value: 0.1377, note: 'The book gives the ratio as 12.1 : 87.9.' },
      },
    ],
  }),
  definePaperProblem({
    year: 2005,
    number: 4,
    title: 'Gold capital of Asia',
    topic: 'electro',
    intro:
      'Chiufen, an old mining town in the hills of north-east Taiwan, had one of the largest gold mines in Asia. Potassium cyanide, $\\ce{KCN}$, is traditionally used to extract gold from its ore, and aqua regia, a mixture of concentrated hydrochloric and nitric acids, dissolves gold as $\\ce{AuCl4^-}$. Gold is also studied today as nanoparticles.',
    tasks: [
      {
        id: 'icho-2005-4-A2',
        task: '4.A-2',
        title: 'Potassium cyanide needed to extract gold',
        topic: 'stoich',
        difficulty: 1,
        data: { m: { label: 'm(Au)', value: 20, unit: 'g', sig: 2 } },
        masses: { MA: 'Au', MK: 'KCN' },
        text: 'Gold dissolves in cyanide solutions in the presence of air: $\\ce{4 Au(s) + 8 CN^-(aq) + O2(g) + 2 H2O(l) -> 4 Au(CN)2^-(aq) + 4 OH^-(aq)}$. What mass of $\\ce{KCN}$ is needed to extract {m} of gold from ore?',
        reference: [
          { id: 'nA', label: 'n(Au)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.MA' } },
          { id: 'nK', label: 'n(KCN)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nA', a: '#4', b: '#8' } },
          { id: 'mK', label: 'm(KCN)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nK', M: 'g.MK' } },
        ],
        answer: { node: 'mK', label: 'm(KCN)', unit: 'g' },
        misconceptions: [
          {
            reference: [
              { id: 'nA', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.MA' } },
              { id: 'mK', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nA', M: 'g.MK' } },
            ],
            answer: 'mK',
            message: 'Each gold atom takes two cyanide ions, not one.',
          },
        ],
        explanation:
          'Each mole of gold needs two moles of $\\ce{KCN}$. The book prints 13.0 g because it rounds the amount of gold, 0.1015 mol, to 0.10 mol.',
        reviewed: false,
        official: { value: 13.024 },
      },
      {
        id: 'icho-2005-4-A5',
        task: '4.A-5',
        title: 'Formation constant of the tetrachloridoaurate ion',
        difficulty: 2,
        data: {
          E1: { label: 'E°(Au³⁺/Au)', value: 1.5, unit: 'V', sig: 3 },
          E2: { label: 'E°(AuCl₄⁻/Au)', value: 1.0, unit: 'V', sig: 3 },
          T: { label: 'T', value: 25, unit: 'degC', sig: 2 },
        },
        text: 'Gold does not react with nitric acid alone, but it does with aqua regia, because $\\ce{AuCl4^-}$ forms. The standard potential is {E1} for $\\ce{Au^3+(aq) + 3 e^- -> Au(s)}$ and {E2} for $\\ce{AuCl4^-(aq) + 3 e^- -> Au(s) + 4 Cl^-(aq)}$. Calculate the formation constant of $\\ce{AuCl4^-}$ at {T}, $K = \\dfrac{[\\ce{AuCl4^-}]}{[\\ce{Au^3+}][\\ce{Cl^-}]^4}$, to two significant figures.',
        reference: [
          { id: 'E', label: 'E°(cell)', formula: 'ecell', solveFor: 'Ecell', inputs: { Ecat: 'g.E1', Ean: 'g.E2' } },
          { id: 'dG', label: 'ΔG°', formula: 'gibbs-emf', solveFor: 'dG0', inputs: { n: '#3', E0: 'n.E' } },
          { id: 'K', label: 'K', formula: 'gibbs-k', solveFor: 'K', inputs: { dG0: 'n.dG', T: 'g.T' } },
        ],
        answer: { node: 'K', label: 'K', unit: '1' },
        tolerance: 0.15,
        explanation:
          'Subtracting the second half-reaction from the first gives $\\ce{Au^3+ + 4 Cl^- -> AuCl4^-}$, with three electrons passed and $E^\\circ = 0.50\\,\\mathrm{V}$. Then $\\ln K = 3FE^\\circ/RT = 58.4$. $K$ depends so steeply on the potential that the book, using the rounded $0.059\\,\\mathrm{V}$ for $2.303RT/F$, gets $2.6\\times10^{25}$; both values are accepted.',
        reviewed: false,
        official: { value: 2.6e25, within: 0.15, note: 'The book rounds 2.303RT/F to 0.059 V, which changes K by 14%.' },
      },
      {
        id: 'icho-2005-4-B4',
        task: '4.B-4',
        title: 'Number of atoms in a gold nanoparticle',
        topic: 'other',
        difficulty: 2,
        data: {
          d: { label: 'd(particle)', value: 3, unit: 'nm', sig: 1 },
          r: { label: 'r(Au)', value: 0.144, unit: 'nm', sig: 3 },
        },
        text: 'The average diameter of a gold nanoparticle is {d}, and the atomic radius of gold is {r}. Take the particle and the atoms as spheres, and ignore the gaps between the atoms. Estimate the number of gold atoms in each nanoparticle, to at least two significant figures.',
        reference: [
          { id: 'R', label: 'r(particle)', op: 'scale', inputs: ['g.d'], coef: 0.5 },
          { id: 'q', label: 'r(particle)/r(Au)', op: 'div', inputs: ['n.R', 'g.r'] },
          { id: 'N', label: 'N(Au)', op: 'pow', inputs: ['n.q'], exponent: 3 },
        ],
        answer: { node: 'N', label: 'N(Au)', unit: '1' },
        tolerance: 0.12,
        misconceptions: [
          {
            reference: [
              { id: 'q', op: 'div', inputs: ['g.d', 'g.r'] },
              { id: 'N', op: 'pow', inputs: ['n.q'], exponent: 3 },
            ],
            answer: 'N',
            message: 'You divided a diameter by a radius. Compare radius with radius.',
          },
        ],
        explanation:
          'The number of atoms is the ratio of the volumes, $(1.5/0.144)^3 \\approx 1130$. The paper asks only for the power of ten, $10^3$. Close-packed spheres fill 74% of the space, so a better estimate is about 840 atoms, still of the same order.',
        reviewed: false,
        official: { value: 1000, within: 0.12, note: 'A multiple-choice task: the book rounds its (15/1.44)³ = 1130 to 1000.' },
      },
      {
        id: 'icho-2005-4-B5',
        task: '4.B-5',
        title: 'Share of the atoms on the surface',
        topic: 'other',
        difficulty: 3,
        data: {
          d: { label: 'd(particle)', value: 3, unit: 'nm', sig: 1 },
          r: { label: 'r(Au)', value: 0.144, unit: 'nm', sig: 3 },
        },
        text: 'A gold nanoparticle has a diameter of {d}, and the atomic radius of gold is {r}. Estimate the percentage of the gold atoms that are on its surface. Take the surface atoms as a shell one atom thick around a spherical core, and assume that the atoms are packed equally densely throughout.',
        reference: [
          { id: 'R', label: 'r(particle)', op: 'scale', inputs: ['g.d'], coef: 0.5 },
          { id: 'c', label: 'r(core)', op: 'sum', inputs: ['n.R', 'g.r'], coefs: [1, -2] },
          { id: 'q', label: 'r(core)/r(particle)', op: 'div', inputs: ['n.c', 'n.R'] },
          { id: 'v', label: 'V(core)/V(particle)', op: 'pow', inputs: ['n.q'], exponent: 3 },
          { id: 'P', label: 'atoms on the surface', op: 'sub', inputs: ['#1', 'n.v'] },
        ],
        answer: { node: 'P', label: 'atoms on the surface', unit: '%' },
        misconceptions: [
          {
            reference: [
              { id: 'R', op: 'scale', inputs: ['g.d'], coef: 0.5 },
              { id: 'c', op: 'sub', inputs: ['n.R', 'g.r'] },
              { id: 'q', op: 'div', inputs: ['n.c', 'n.R'] },
              { id: 'v', op: 'pow', inputs: ['n.q'], exponent: 3 },
              { id: 'P', op: 'sub', inputs: ['#1', 'n.v'] },
            ],
            answer: 'P',
            message: 'The shell is one whole atom thick: a diameter, not a radius.',
          },
        ],
        explanation:
          'The core has a radius of $1.5 - 2 \\times 0.144 = 1.212\\,\\mathrm{nm}$ and holds 53% of the volume. The rest is the surface shell. A cruder method in the book, dividing the surface area by $\\pi r^2$ for each atom, gives about 40%. Both fall in the paper’s choice of 40 to 50%.',
        reviewed: false,
        official: { value: 47 },
      },
    ],
  }),
  definePaperProblem({
    year: 2005,
    number: 6,
    title: 'Alkalinity of water and solubility of carbon dioxide',
    topic: 'equilibrium',
    intro:
      'The capacity of water to accept $\\ce{H+}$ ions is called alkalinity. It matters in water treatment and in the chemistry and biology of natural waters. When $\\ce{HCO3^-}$, $\\ce{CO3^2-}$ and $\\ce{OH^-}$ are the only contributors, $\\text{alkalinity} = [\\ce{HCO3^-}] + 2[\\ce{CO3^2-}] + [\\ce{OH^-}] - [\\ce{H+}]$. The equilibria are $\\ce{CO2(g) <=> CO2(aq)}$ ($K_{\\ce{CO2}}$), $\\ce{CO2(aq) + H2O <=> H2CO3}$ ($K_{\\ce{H2CO3}}$), $\\ce{H2CO3 <=> HCO3^- + H+}$ ($K_{a1}$), $\\ce{HCO3^- <=> CO3^2- + H+}$ ($K_{a2}$) and $\\ce{CaCO3(s) <=> Ca^2+ + CO3^2-}$ ($K_{sp}$), all at 298 K.',
    tasks: [
      {
        id: 'icho-2005-6-1a',
        task: '6.1a',
        title: 'Carbonic acid and hydrogencarbonate in natural water',
        difficulty: 1,
        data: {
          h: { label: '[H⁺]', value: 1.0e-7, unit: 'mol/dm3', sig: 3 },
          K1: { label: 'Kₐ₁', value: 2.23e-4, unit: 'mol/dm3', sig: 3 },
        },
        text: 'River and lake water generally contains dissolved $\\ce{CO2}$. In a water with $[\\ce{H+}]$ of {h}, the ratio $[\\ce{H2CO3}] : [\\ce{HCO3^-}] : [\\ce{CO3^2-}]$ is $a : 1.00 : b$. $K_{a1}$ is {K1}. Calculate $a$.',
        reference: [{ id: 'a', label: 'a', op: 'div', inputs: ['g.h', 'g.K1'] }],
        answer: { node: 'a', label: 'a', unit: '1' },
        misconceptions: [
          {
            reference: [{ id: 'a', op: 'div', inputs: ['g.K1', 'g.h'] }],
            answer: 'a',
            message: 'That is [HCO₃⁻]/[H₂CO₃], the other way up.',
          },
        ],
        explanation:
          'From $K_{a1} = [\\ce{H+}][\\ce{HCO3^-}]/[\\ce{H2CO3}]$, the ratio $[\\ce{H2CO3}]/[\\ce{HCO3^-}]$ is $[\\ce{H+}]/K_{a1}$.',
        reviewed: false,
        official: { value: 4.48e-4 },
      },
      {
        id: 'icho-2005-6-1b',
        task: '6.1b',
        title: 'Carbonate and hydrogencarbonate in natural water',
        difficulty: 1,
        data: {
          h: { label: '[H⁺]', value: 1.0e-7, unit: 'mol/dm3', sig: 3 },
          K2: { label: 'Kₐ₂', value: 4.69e-11, unit: 'mol/dm3', sig: 3 },
        },
        text: 'River and lake water generally contains dissolved $\\ce{CO2}$. In a water with $[\\ce{H+}]$ of {h}, the ratio $[\\ce{H2CO3}] : [\\ce{HCO3^-}] : [\\ce{CO3^2-}]$ is $a : 1.00 : b$. $K_{a2}$ is {K2}. Calculate $b$.',
        reference: [{ id: 'b', label: 'b', op: 'div', inputs: ['g.K2', 'g.h'] }],
        answer: { node: 'b', label: 'b', unit: '1' },
        explanation:
          'From $K_{a2} = [\\ce{H+}][\\ce{CO3^2-}]/[\\ce{HCO3^-}]$, the ratio $[\\ce{CO3^2-}]/[\\ce{HCO3^-}]$ is $K_{a2}/[\\ce{H+}]$. At pH 7 almost all of the ionised carbonate is $\\ce{HCO3^-}$.',
        reviewed: false,
        official: { value: 4.69e-4 },
      },
      {
        id: 'icho-2005-6-2',
        task: '6.2',
        title: 'Carbon dioxide dissolved in pure water',
        difficulty: 2,
        data: {
          p: { label: 'p(air)', value: 101000, unit: 'Pa', sig: 3 },
          x: { label: 'x(CO₂)', value: 0.036, unit: '%', sig: 3 },
          p0: { label: 'p°', value: 101000, unit: 'Pa', sig: 3 },
          K: { label: 'K(CO₂)', value: 3.44e-2, unit: '1', sig: 3 },
        },
        text: 'Gaseous $\\ce{CO2}$ in the atmosphere can be regarded as a contributor to the alkalinity of water in equilibrium with air. Calculate the concentration of $\\ce{CO2(aq)}$ in pure water in equilibrium with unpolluted air at {p} and 298 K, in which the mole fraction of $\\ce{CO2}$ is {x}. The equilibrium constant for $\\ce{CO2(g) <=> CO2(aq)}$ is $K_{\\ce{CO2}} =$ {K}, for a standard pressure of {p0}.',
        reference: [
          { id: 'pc', label: 'p(CO₂)', op: 'mul', inputs: ['g.p', 'g.x'] },
          { id: 'q', label: 'p(CO₂)/p°', op: 'div', inputs: ['n.pc', 'g.p0'] },
          { id: 'a', label: '[CO₂]/c°', op: 'mul', inputs: ['g.K', 'n.q'] },
          { id: 'c', label: '[CO₂(aq)]', op: 'mul', inputs: ['n.a', '#1@mol/dm3'] },
        ],
        answer: { node: 'c', label: '[CO₂(aq)]', unit: 'mol/dm3' },
        misconceptions: [
          {
            reference: [
              { id: 'q', op: 'div', inputs: ['g.p', 'g.p0'] },
              { id: 'a', op: 'mul', inputs: ['g.K', 'n.q'] },
              { id: 'c', op: 'mul', inputs: ['n.a', '#1@mol/dm3'] },
            ],
            answer: 'c',
            message: 'Use the partial pressure of CO₂, not the pressure of all the air.',
          },
        ],
        explanation:
          'The partial pressure of $\\ce{CO2}$ is $36.4\\,\\mathrm{Pa}$, or $3.60\\times10^{-4}$ of the standard pressure. Multiply this by $K_{\\ce{CO2}}$ to get the concentration relative to $1\\,\\mathrm{mol\\,dm^{-3}}$.',
        reviewed: false,
        official: { value: 1.24e-5 },
      },
      {
        id: 'icho-2005-6-3',
        task: '6.3',
        title: 'Solubility of atmospheric carbon dioxide in pure water',
        difficulty: 3,
        data: {
          c: { label: '[CO₂(aq)]', value: 1.24e-5, unit: 'mol/dm3', sig: 3 },
          K: { label: 'K(H₂CO₃)', value: 2.0e-3, unit: '1', sig: 3 },
          K1: { label: 'Kₐ₁', value: 2.23e-4, unit: 'mol/dm3', sig: 3 },
          K2: { label: 'Kₐ₂', value: 4.69e-11, unit: 'mol/dm3', sig: 3 },
        },
        text: 'The solubility of $\\ce{CO2}$ in water can be defined as $S = [\\ce{CO2(aq)}] + [\\ce{H2CO3}] + [\\ce{HCO3^-}] + [\\ce{CO3^2-}]$. Pure water in equilibrium with unpolluted air at 298 K has $[\\ce{CO2(aq)}]$ of {c}. $K_{\\ce{H2CO3}}$ is {K}, $K_{a1}$ is {K1} and $K_{a2}$ is {K2}. Find the solubility of atmospheric $\\ce{CO2}$ in this water. Neglect the dissociation of water.',
        reference: [
          { id: 'a', label: '[H₂CO₃]', op: 'mul', inputs: ['g.K', 'g.c'] },
          { id: 's', label: '[H⁺][HCO₃⁻]', op: 'mul', inputs: ['g.K1', 'n.a'] },
          { id: 'b', label: '[HCO₃⁻]', op: 'pow', inputs: ['n.s'], exponent: 0.5 },
          { id: 'S', label: 'S', op: 'sum', inputs: ['g.c', 'n.a', 'n.b', 'g.K2'], coefs: [1, 1, 1, 1] },
        ],
        answer: { node: 'S', label: 'S', unit: 'mol/dm3' },
        misconceptions: [
          {
            reference: [
              { id: 'a', op: 'mul', inputs: ['g.K', 'g.c'] },
              { id: 'S', op: 'add', inputs: ['g.c', 'n.a'] },
            ],
            answer: 'S',
            message: 'Some of the carbonic acid ionises. Its HCO₃⁻ counts towards the solubility too.',
          },
        ],
        explanation:
          'Almost all the $\\ce{H+}$ comes from $\\ce{H2CO3}$, so $[\\ce{H+}] = [\\ce{HCO3^-}] = \\sqrt{K_{a1}K_{\\ce{H2CO3}}[\\ce{CO2}]} = 2.35\\times10^{-6}\\,\\mathrm{mol\\,dm^{-3}}$. This makes $[\\ce{CO3^2-}]$ equal to $K_{a2}$. It and $[\\ce{H2CO3}]$ are too small to matter.',
        reviewed: false,
        official: { value: 1.48e-5 },
      },
      {
        id: 'icho-2005-6-4',
        task: '6.4',
        title: 'Solubility of carbon dioxide in sodium hydroxide solution',
        difficulty: 3,
        data: {
          b: { label: 'c(NaOH)', value: 1.0e-3, unit: 'mol/dm3', sig: 3 },
          c: { label: '[CO₂(aq)]', value: 1.24e-5, unit: 'mol/dm3', sig: 3 },
          K: { label: 'K(H₂CO₃)', value: 2.0e-3, unit: '1', sig: 3 },
          K1: { label: 'Kₐ₁', value: 2.23e-4, unit: 'mol/dm3', sig: 3 },
          K2: { label: 'Kₐ₂', value: 4.69e-11, unit: 'mol/dm3', sig: 3 },
          Kw: { label: 'Kw', value: 1.0e-14, unit: 'mol2/dm6', sig: 3 },
        },
        text: 'The solubility of $\\ce{CO2}$ in water can be defined as $S = [\\ce{CO2(aq)}] + [\\ce{H2CO3}] + [\\ce{HCO3^-}] + [\\ce{CO3^2-}]$. A solution of $\\ce{NaOH}$ of {b} is left to reach equilibrium with unpolluted air at 298 K, which keeps $[\\ce{CO2(aq)}]$ at {c}. $K_{\\ce{H2CO3}}$ is {K}, $K_{a1}$ is {K1}, $K_{a2}$ is {K2} and $K_w$ is {Kw}. Find the solubility of atmospheric $\\ce{CO2}$ in this solution.',
        reference: [
          { id: 'a', label: '[H₂CO₃]', op: 'mul', inputs: ['g.K', 'g.c'] },
          { id: 'q', label: '[H₂CO₃]/[HCO₃⁻]', op: 'div', inputs: ['n.a', 'g.b'] },
          { id: 'h', label: '[H⁺]', op: 'mul', inputs: ['g.K1', 'n.q'] },
          { id: 'r', label: '[CO₃²⁻]/[HCO₃⁻]', op: 'div', inputs: ['g.K2', 'n.h'] },
          { id: 'd', label: '[CO₃²⁻]', op: 'mul', inputs: ['n.r', 'g.b'] },
          { id: 'S', label: 'S', op: 'sum', inputs: ['g.c', 'n.a', 'g.b', 'n.d'], coefs: [1, 1, 1, 1] },
        ],
        answer: { node: 'S', label: 'S', unit: 'mol/dm3' },
        explanation:
          'For $\\ce{CO2(aq) + OH^- <=> HCO3^-}$, $K = K_{\\ce{H2CO3}}K_{a1}/K_w = 4.5\\times10^{7}$, so nearly all the hydroxide becomes $\\ce{HCO3^-}$, and $[\\ce{HCO3^-}] \\approx 1.00\\times10^{-3}\\,\\mathrm{mol\\,dm^{-3}}$. Then $[\\ce{H+}] = 5.5\\times10^{-9}$ and $[\\ce{CO3^2-}] = 8.5\\times10^{-6}\\,\\mathrm{mol\\,dm^{-3}}$. A full charge balance gives $1.00\\times10^{-3}$ instead of $1.02\\times10^{-3}$, because each carbonate ion uses up two hydroxide ions.',
        reviewed: false,
        official: { value: 1.02e-3 },
      },
      {
        id: 'icho-2005-6-5',
        task: '6.5',
        title: 'Equilibrium constant for dissolving limestone',
        difficulty: 2,
        data: {
          Ks: { label: 'Ksp', value: 4.5e-9, unit: 'mol2/dm6', sig: 3 },
          K: { label: 'K(H₂CO₃)', value: 2.0e-3, unit: '1', sig: 3 },
          K1: { label: 'Kₐ₁', value: 2.23e-4, unit: 'mol/dm3', sig: 3 },
          K2: { label: 'Kₐ₂', value: 4.69e-11, unit: 'mol/dm3', sig: 3 },
        },
        text: 'At 298 K, unpolluted air is in equilibrium with natural water saturated with $\\ce{CaCO3}$. The main equilibrium is $\\ce{CaCO3(s) + CO2(aq) + H2O <=> Ca^2+ + 2 HCO3^-}$. $K_{sp}$ is {Ks}, $K_{\\ce{H2CO3}}$ is {K}, $K_{a1}$ is {K1} and $K_{a2}$ is {K2}. Calculate the equilibrium constant of this reaction.',
        reference: [
          { id: 'r', label: 'Kₐ₁/Kₐ₂', op: 'div', inputs: ['g.K1', 'g.K2'] },
          { id: 's', label: 'Ksp·K(H₂CO₃)', op: 'mul', inputs: ['g.Ks', 'g.K'] },
          { id: 'Q', label: 'K', op: 'mul', inputs: ['n.s', 'n.r'] },
        ],
        answer: { node: 'Q', label: 'K', unit: 'mol2/dm6' },
        misconceptions: [
          {
            reference: [
              { id: 's', op: 'mul', inputs: ['g.Ks', 'g.K1'] },
              { id: 'Q', op: 'div', inputs: ['n.s', 'g.K2'] },
            ],
            answer: 'Q',
            message: 'This leaves out the step in which CO₂ reacts with water to form H₂CO₃.',
          },
        ],
        explanation:
          'Add the equilibria for $K_{sp}$, $K_{\\ce{H2CO3}}$ and $K_{a1}$, then the reverse of the one for $K_{a2}$. The constants multiply, and the reversed one divides: $K = K_{sp}K_{\\ce{H2CO3}}K_{a1}/K_{a2}$.',
        reviewed: false,
        official: { value: 4.28e-5 },
      },
      {
        id: 'icho-2005-6-6',
        task: '6.6',
        title: 'Calcium in water saturated with limestone',
        difficulty: 3,
        data: {
          K: { label: 'K', value: 4.28e-5, unit: 'mol2/dm6', sig: 3 },
          c: { label: '[CO₂(aq)]', value: 1.24e-5, unit: 'mol/dm3', sig: 3 },
        },
        masses: { M: 'Ca' },
        text: 'In natural water saturated with $\\ce{CaCO3}$, the main equilibrium is $\\ce{CaCO3(s) + CO2(aq) + H2O <=> Ca^2+ + 2 HCO3^-}$, with $K$ of {K} at 298 K. Atmospheric $\\ce{CO2}$ keeps $[\\ce{CO2(aq)}]$ at {c}. Calculate the concentration of $\\ce{Ca^2+}$ in $\\mathrm{mg\\,dm^{-3}}$.',
        reference: [
          { id: 'a', label: 'K[CO₂]', op: 'mul', inputs: ['g.K', 'g.c'] },
          { id: 'b', label: '[Ca²⁺]³', op: 'scale', inputs: ['n.a'], coef: 0.25 },
          { id: 'x', label: '[Ca²⁺]', op: 'pow', inputs: ['n.b'], exponent: 1 / 3 },
          { id: 'm', label: 'ρ(Ca²⁺)', formula: 'mass-concentration', solveFor: 'rho', inputs: { c: 'n.x', M: 'g.M' } },
        ],
        answer: { node: 'm', label: 'ρ(Ca²⁺)', unit: 'mg/dm3' },
        misconceptions: [
          {
            reference: [
              { id: 'a', op: 'mul', inputs: ['g.K', 'g.c'] },
              { id: 'x', op: 'pow', inputs: ['n.a'], exponent: 1 / 3 },
              { id: 'm', formula: 'mass-concentration', solveFor: 'rho', inputs: { c: 'n.x', M: 'g.M' } },
            ],
            answer: 'm',
            message: 'There are two HCO₃⁻ for each Ca²⁺, so K = 4[Ca²⁺]³/[CO₂].',
          },
        ],
        explanation:
          'Each $\\ce{Ca^2+}$ comes with two $\\ce{HCO3^-}$, so $K = [\\ce{Ca^2+}](2[\\ce{Ca^2+}])^2/[\\ce{CO2}] = 4[\\ce{Ca^2+}]^3/[\\ce{CO2}]$. This gives $5.10\\times10^{-4}\\,\\mathrm{mol\\,dm^{-3}}$.',
        reviewed: false,
        official: { value: 20.5 },
      },
      {
        id: 'icho-2005-6-7',
        task: '6.7',
        title: 'Alkalinity of the saturated water',
        difficulty: 2,
        data: { r: { label: 'ρ(Ca²⁺)', value: 20.5, unit: 'mg/dm3', sig: 3 } },
        masses: { M: 'Ca' },
        text: 'Natural water saturated with $\\ce{CaCO3}$ and in equilibrium with atmospheric $\\ce{CO2}$ contains {r} of $\\ce{Ca^2+}$. The main equilibrium is $\\ce{CaCO3(s) + CO2(aq) + H2O <=> Ca^2+ + 2 HCO3^-}$, and $\\ce{HCO3^-}$ is by far the main contributor to the alkalinity. Find the alkalinity of this water.',
        reference: [
          { id: 'c', label: '[Ca²⁺]', formula: 'mass-concentration', solveFor: 'c', inputs: { rho: 'g.r', M: 'g.M' } },
          { id: 'A', label: 'alkalinity', op: 'scale', inputs: ['n.c'], coef: 2 },
        ],
        answer: { node: 'A', label: 'alkalinity', unit: 'mol/dm3' },
        misconceptions: [
          {
            reference: [{ id: 'c', formula: 'mass-concentration', solveFor: 'c', inputs: { rho: 'g.r', M: 'g.M' } }],
            answer: 'c',
            message: 'That is [Ca²⁺]. Two HCO₃⁻ form for each Ca²⁺.',
          },
        ],
        explanation:
          'The other terms are small, so the alkalinity is $[\\ce{HCO3^-}] = 2[\\ce{Ca^2+}]$. The charges must balance, so $2[\\ce{Ca^2+}]$ is in fact the whole alkalinity. The book takes the pH to be about 7, but in this water it is nearer 8.3; the answer does not depend on it.',
        reviewed: false,
        official: { value: 1.02e-3 },
      },
      {
        id: 'icho-2005-6-8',
        task: '6.8',
        title: 'Carbon dioxide above an underground lake',
        difficulty: 3,
        data: {
          r: { label: 'ρ(Ca²⁺)', value: 100, unit: 'mg/dm3', sig: 3 },
          K: { label: 'K', value: 4.28e-5, unit: 'mol2/dm6', sig: 3 },
          Kc: { label: 'K(CO₂)', value: 3.44e-2, unit: '1', sig: 3 },
          p0: { label: 'p°', value: 101000, unit: 'Pa', sig: 3 },
        },
        masses: { M: 'Ca' },
        text: 'In an underground lake saturated with $\\ce{CaCO3}$, the water has a high content of $\\ce{CO2}$, and the concentration of $\\ce{Ca^2+}$ is as high as {r}. The lake and the air above it are a closed system. For $\\ce{CaCO3(s) + CO2(aq) + H2O <=> Ca^2+ + 2 HCO3^-}$, $K$ is {K}. For $\\ce{CO2(g) <=> CO2(aq)}$, $K_{\\ce{CO2}}$ is {Kc}, for a standard pressure of {p0}. Calculate the pressure of $\\ce{CO2}$ in the air that is in equilibrium with this content of $\\ce{Ca^2+}$.',
        reference: [
          { id: 'c', label: '[Ca²⁺]', formula: 'mass-concentration', solveFor: 'c', inputs: { rho: 'g.r', M: 'g.M' } },
          { id: 'c3', label: '[Ca²⁺]³', op: 'pow', inputs: ['n.c'], exponent: 3 },
          { id: 'q', label: '4[Ca²⁺]³', op: 'scale', inputs: ['n.c3'], coef: 4 },
          { id: 'x', label: '[CO₂(aq)]', op: 'div', inputs: ['n.q', 'g.K'] },
          { id: 'y', label: '[CO₂]/c°', op: 'div', inputs: ['n.x', '#1@mol/dm3'] },
          { id: 'z', label: 'p(CO₂)/p°', op: 'div', inputs: ['n.y', 'g.Kc'] },
          { id: 'p', label: 'p(CO₂)', op: 'mul', inputs: ['n.z', 'g.p0'] },
        ],
        answer: { node: 'p', label: 'p(CO₂)', unit: 'Pa' },
        misconceptions: [
          {
            reference: [
              { id: 'c', formula: 'mass-concentration', solveFor: 'c', inputs: { rho: 'g.r', M: 'g.M' } },
              { id: 'c3', op: 'pow', inputs: ['n.c'], exponent: 3 },
              { id: 'x', op: 'div', inputs: ['n.c3', 'g.K'] },
              { id: 'y', op: 'div', inputs: ['n.x', '#1@mol/dm3'] },
              { id: 'z', op: 'div', inputs: ['n.y', 'g.Kc'] },
              { id: 'p', op: 'mul', inputs: ['n.z', 'g.p0'] },
            ],
            answer: 'p',
            message: 'There are two HCO₃⁻ for each Ca²⁺, so [Ca²⁺][HCO₃⁻]² = 4[Ca²⁺]³.',
          },
        ],
        explanation:
          'With $[\\ce{HCO3^-}] = 2[\\ce{Ca^2+}]$, the lake holds $[\\ce{CO2(aq)}] = 4[\\ce{Ca^2+}]^3/K = 1.45\\times10^{-3}\\,\\mathrm{mol\\,dm^{-3}}$. Divide by $K_{\\ce{CO2}}$ to get the pressure as a fraction of the standard one. It is over a hundred times that in ordinary air.',
        reviewed: false,
        official: { value: 4280 },
      },
    ],
  }),
  definePaperProblem({
    year: 2005,
    number: 7,
    title: 'Kinetic behaviour of ozone',
    topic: 'kinetics',
    intro:
      'Ozone, $\\ce{O3}$, is a natural component of the stratosphere, where it shields the Earth from harmful ultraviolet radiation. Overall it decomposes by $\\ce{2 O3 -> 3 O2}$. In the upper atmosphere this is catalysed by chlorine atoms, which form when ultraviolet light breaks down Freons such as $\\ce{CCl2F2}$.',
    tasks: [
      {
        id: 'icho-2005-7-5',
        task: '7.5',
        title: 'How much a chlorine catalyst speeds up ozone loss',
        difficulty: 2,
        data: {
          E1: { label: 'Eₐ(catalysed)', value: 2.1, unit: 'kJ/mol', sig: 2 },
          E2: { label: 'Eₐ(uncatalysed)', value: 14.0, unit: 'kJ/mol', sig: 3 },
          T: { label: 'T', value: 25, unit: 'degC', sig: 2 },
        },
        text: 'The activation energy for the destruction of ozone is {E1} when chlorine catalyses it and {E2} without a catalyst. Estimate the ratio of the rate constant of the catalysed reaction to that of the uncatalysed reaction at {T}. Assume that the frequency factor is the same for both.',
        reference: [
          { id: 'd', label: 'ΔEₐ', op: 'sub', inputs: ['g.E2', 'g.E1'] },
          { id: 'RT', label: 'RT', op: 'mul', inputs: ['c.R', 'g.T'] },
          { id: 'x', label: 'ΔEₐ/RT', op: 'div', inputs: ['n.d', 'n.RT'] },
          { id: 'q', label: 'k(cat)/k(uncat)', op: 'exp', inputs: ['n.x'] },
        ],
        answer: { node: 'q', label: 'k(cat)/k(uncat)', unit: '1' },
        explanation:
          'The frequency factors cancel in the ratio of the two Arrhenius equations, which leaves $e^{\\Delta E_a/RT}$, where $\\Delta E_a$ is the drop in activation energy, $11.9\\,\\mathrm{kJ\\,mol^{-1}}$.',
        reviewed: false,
        official: { value: 122 },
      },
    ],
  }),
];

export default papers;
