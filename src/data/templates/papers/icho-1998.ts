import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 30th IChO, Melbourne 1998: the calculation tasks of the theoretical paper, adapted from Volume 2 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1998,
    number: 1,
    title: 'Analysing an alloy of tin and lead',
    topic: 'stoich',
    intro:
      'An alloy contains both tin and lead. A sample is dissolved in hot hydrochloric and nitric acids, which gives $\\ce{Pb^2+}$ and tin(IV). A measured excess of $\\ce{Na2H2EDTA}$ is added, and one $\\ce{H2EDTA^2-}$ binds each metal ion. The solution is made up to the mark in a volumetric flask. An aliquot is buffered at pH 6 with hexamine and titrated with $\\ce{Pb(NO3)2}$ solution, with xylenol orange as the indicator, to find the EDTA left over. Solid $\\ce{NaF}$ is then added. Fluoride takes all the tin(IV), but not the lead, out of its EDTA complex. The EDTA set free is titrated with the same $\\ce{Pb(NO3)2}$ solution.',
    tasks: [
      {
        id: 'icho-1998-1-10a',
        task: '1.10a',
        title: 'Percentage of tin in the alloy',
        difficulty: 2,
        data: {
          m: { label: 'm(alloy)', value: 0.4062, unit: 'g', sig: 4 },
          Vf: { label: 'V(flask)', value: 250.0, unit: 'cm3', sig: 4 },
          Va: { label: 'V(aliquot)', value: 25.0, unit: 'cm3', sig: 4 },
          c: { label: 'c(Pb(NO₃)₂)', value: 0.00997, unit: 'mol/dm3', sig: 4 },
          V2: { label: 'V(Pb(NO₃)₂) after NaF', value: 15.0, unit: 'cm3', sig: 4 },
        },
        masses: { MSn: 'Sn' },
        text: 'The solution from {m} of the alloy was made up to {Vf}, and an aliquot of {Va} was titrated with {c} $\\ce{Pb(NO3)2}$. After the $\\ce{NaF}$ was added, a further {V2} of the $\\ce{Pb(NO3)2}$ solution was needed to reach the endpoint again. Calculate the percentage by mass of tin in the alloy.',
        reference: [
          { id: 'n', label: 'n(Sn) in the aliquot', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V2' } },
          { id: 'f', label: 'V(flask)/V(aliquot)', op: 'div', inputs: ['g.Vf', 'g.Va'] },
          { id: 'nt', label: 'n(Sn) in the sample', op: 'mul', inputs: ['n.n', 'n.f'] },
          { id: 'mSn', label: 'm(Sn)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nt', M: 'g.MSn' } },
          { id: 'w', label: 'w(Sn)', op: 'div', inputs: ['n.mSn', 'g.m'] },
        ],
        answer: { node: 'w', label: 'w(Sn)', unit: '%' },
        misconceptions: [
          {
            reference: [
              { id: 'n', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V2' } },
              { id: 'mSn', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.MSn' } },
              { id: 'w', op: 'div', inputs: ['n.mSn', 'g.m'] },
            ],
            answer: 'w',
            message: 'Only one aliquot was titrated. Scale up to the whole flask.',
          },
        ],
        explanation:
          'Fluoride sets free one EDTA for each tin ion, so the second titre gives the tin directly: $1.496\\times10^{-4}\\,\\mathrm{mol}$ in the aliquot, and ten times as much, 0.1775 g, in the sample.',
        reviewed: false,
        official: { value: 43.7 },
      },
      {
        id: 'icho-1998-1-10b',
        task: '1.10b',
        title: 'Percentage of lead in the alloy',
        difficulty: 3,
        data: {
          m: { label: 'm(alloy)', value: 0.4062, unit: 'g', sig: 4 },
          Ve: { label: 'V(Na₂H₂EDTA)', value: 25.0, unit: 'cm3', sig: 4 },
          ce: { label: 'c(Na₂H₂EDTA)', value: 0.2, unit: 'mol/dm3', sig: 4 },
          Vf: { label: 'V(flask)', value: 250.0, unit: 'cm3', sig: 4 },
          Va: { label: 'V(aliquot)', value: 25.0, unit: 'cm3', sig: 4 },
          c: { label: 'c(Pb(NO₃)₂)', value: 0.00997, unit: 'mol/dm3', sig: 4 },
          V1: { label: 'V(Pb(NO₃)₂) before NaF', value: 24.05, unit: 'cm3', sig: 4 },
          V2: { label: 'V(Pb(NO₃)₂) after NaF', value: 15.0, unit: 'cm3', sig: 4 },
        },
        masses: { MPb: 'Pb' },
        text: 'To the solution from {m} of the alloy, {Ve} of {ce} $\\ce{Na2H2EDTA}$ was added, and the mixture was made up to {Vf}. An aliquot of {Va} needed {V1} of {c} $\\ce{Pb(NO3)2}$ before the $\\ce{NaF}$ was added, and a further {V2} after it. Calculate the percentage by mass of lead in the alloy.',
        reference: [
          { id: 'n0', label: 'n(EDTA) added', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.ce', V: 'g.Ve' } },
          { id: 'f', label: 'V(flask)/V(aliquot)', op: 'div', inputs: ['g.Vf', 'g.Va'] },
          { id: 'na', label: 'n(EDTA) in the aliquot', op: 'div', inputs: ['n.n0', 'n.f'] },
          { id: 'n1', label: 'n(EDTA) left over', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V1' } },
          { id: 'n2', label: 'n(Sn)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V2' } },
          { id: 'n', label: 'n(Pb) in the aliquot', op: 'sum', inputs: ['n.na', 'n.n1', 'n.n2'], coefs: [1, -1, -1] },
          { id: 'nt', label: 'n(Pb) in the sample', op: 'mul', inputs: ['n.n', 'n.f'] },
          { id: 'mPb', label: 'm(Pb)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nt', M: 'g.MPb' } },
          { id: 'w', label: 'w(Pb)', op: 'div', inputs: ['n.mPb', 'g.m'] },
        ],
        answer: { node: 'w', label: 'w(Pb)', unit: '%' },
        misconceptions: [
          {
            reference: [
              { id: 'n1', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V1' } },
              { id: 'n0', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.ce', V: 'g.Ve' } },
              { id: 'f', op: 'div', inputs: ['g.Vf', 'g.Va'] },
              { id: 'na', op: 'div', inputs: ['n.n0', 'n.f'] },
              { id: 'n', op: 'sub', inputs: ['n.na', 'n.n1'] },
              { id: 'nt', op: 'mul', inputs: ['n.n', 'n.f'] },
              { id: 'mPb', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nt', M: 'g.MPb' } },
              { id: 'w', op: 'div', inputs: ['n.mPb', 'g.m'] },
            ],
            answer: 'w',
            message: 'The EDTA used up in the first titration bound tin as well as lead. Take off the tin.',
          },
        ],
        explanation:
          'The aliquot holds $5.000\\times10^{-4}\\,\\mathrm{mol}$ of EDTA. The first titre gives the part left over, so $2.602\\times10^{-4}\\,\\mathrm{mol}$ is bound to tin and lead together. Taking off the tin, found from the second titre, leaves $1.106\\times10^{-4}\\,\\mathrm{mol}$ of lead.',
        reviewed: false,
        official: { value: 56.4 },
      },
    ],
  }),
  definePaperProblem({
    year: 1998,
    number: 2,
    title: 'Dating trees with lead-210',
    topic: 'kinetics',
    intro:
      'Nathan Thompson, one of the first inhabitants of Lord Howe Island, planted some European deciduous trees in his garden, but the date is not known. Pollen from the oak and elm built up at the bottom of a lake nearby, along with very small amounts of radioactive $\\ce{^{210}Pb}$. These trees pollinate in their first year of growth. In 1995, a team of researchers took a core of the sediment from the bottom of the lake.',
    tasks: [
      {
        id: 'icho-1998-2-1',
        task: '2.1',
        title: 'Age of the first pollen',
        difficulty: 1,
        data: {
          A0: { label: 'A(top)', value: 356, unit: 'Bq/kg', sig: 3 },
          A: { label: 'A(first pollen)', value: 1.4, unit: 'Bq/kg', sig: 3 },
          th: { label: 't½(²¹⁰Pb)', value: 22.0, unit: 'yr', sig: 3 },
          d: { label: 'depth', value: 50, unit: 'cm', sig: 2 },
        },
        text: 'Oak and elm pollen first occurs at a depth of {d}. The $\\ce{^{210}Pb}$ activity of the sediment is {A0} at the top of the core and {A} at this depth. The half-life of $\\ce{^{210}Pb}$ is {th}. How many years before the core was taken were the seeds planted?',
        reference: [
          {
            id: 't',
            label: 't',
            formula: 'radioactive-decay',
            solveFor: 't',
            inputs: { N0: 'g.A0', N: 'g.A', thalf: 'g.th' },
          },
        ],
        answer: { node: 't', label: 't', unit: 'yr' },
        explanation:
          'The activity has fallen by a factor of 254, which is almost exactly $2^8$, so eight half-lives have passed. The seeds were planted in about 1819. This assumes that fresh sediment has always had the same activity as the top of the core has now.',
        reviewed: false,
        official: { value: 176 },
      },
    ],
  }),
  definePaperProblem({
    year: 1998,
    number: 5,
    title: 'Extracting gold with cyanide',
    topic: 'electro',
    intro:
      'Gold finely dispersed in rock can be extracted by treating the crushed rock with aerated sodium cyanide solution, which slowly turns the metal into soluble $\\ce{[Au(CN)2]-}$. The solution is pumped off, and zinc is added to recover the gold: the zinc becomes $\\ce{[Zn(CN)4]^2-}$. Gold in nature is often alloyed with silver, which the cyanide solution also oxidises, to $\\ce{[Ag(CN)2]-}$.',
    tasks: [
      {
        id: 'icho-1998-5-2a',
        task: '5.2a',
        title: 'Gold left in solution',
        difficulty: 3,
        data: {
          V: { label: 'V₀', value: 500, unit: 'dm3', sig: 3 },
          cAu: { label: 'c₀([Au(CN)₂]⁻)', value: 0.01, unit: 'mol/dm3', sig: 3 },
          cAg: { label: 'c₀([Ag(CN)₂]⁻)', value: 0.003, unit: 'mol/dm3', sig: 2 },
          m: { label: 'm(Zn)', value: 40, unit: 'g', sig: 2 },
          EZn: { label: 'E°([Zn(CN)₄]²⁻/Zn)', value: -1.26, unit: 'V', sig: 3 },
          EAu: { label: 'E°([Au(CN)₂]⁻/Au)', value: -0.6, unit: 'V', sig: 2 },
          EAg: { label: 'E°([Ag(CN)₂]⁻/Ag)', value: -0.31, unit: 'V', sig: 2 },
        },
        masses: { MZn: 'Zn' },
        text: 'A volume of {V} of a solution with {cAu} $\\ce{[Au(CN)2]-}$ and {cAg} $\\ce{[Ag(CN)2]-}$ was evaporated to one third of its volume and treated with {m} of zinc. The standard electrode potentials are {EZn} for $\\ce{[Zn(CN)4]^2- + 2e- -> Zn + 4CN-}$, {EAu} for $\\ce{[Au(CN)2]- + e- -> Au + 2CN-}$ and {EAg} for $\\ce{[Ag(CN)2]- + e- -> Ag + 2CN-}$. Assume that deviation from standard conditions does not matter and that the redox reactions go essentially to completion. Calculate the concentration of $\\ce{[Au(CN)2]-}$ after the reaction has stopped.',
        reference: [
          { id: 'n', label: 'n([Au(CN)₂]⁻)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cAu', V: 'g.V' } },
          { id: 'V2', label: 'V after evaporation', op: 'div', inputs: ['g.V', '#3'] },
          { id: 'c', label: 'c([Au(CN)₂]⁻)', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.n', V: 'n.V2' } },
        ],
        answer: { node: 'c', label: 'c([Au(CN)₂]⁻)', unit: 'mol/dm3' },
        misconceptions: [
          {
            reference: [
              { id: 'nZ', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.MZn' } },
              { id: 'n', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cAu', V: 'g.V' } },
              { id: 'l', op: 'sum', inputs: ['n.n', 'n.nZ'], coefs: [1, -2] },
              { id: 'V2', op: 'div', inputs: ['g.V', '#3'] },
              { id: 'c', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.l', V: 'n.V2' } },
            ],
            answer: 'c',
            message: 'Zinc reduces the silver complex first, because its electrode potential is higher.',
          },
        ],
        explanation:
          'The silver complex is reduced first: $E^\\circ$ for its reaction with zinc is $0.95\\,\\mathrm{V}$, against $0.66\\,\\mathrm{V}$ for gold. There is 0.612 mol of zinc, enough for 1.22 mol of silver, but the solution holds 1.5 mol. The zinc runs out before any gold is reduced, so evaporation alone sets the gold concentration.',
        reviewed: false,
        official: { value: 0.03 },
      },
      {
        id: 'icho-1998-5-2b',
        task: '5.2b',
        title: 'Silver left in solution',
        difficulty: 3,
        data: {
          V: { label: 'V₀', value: 500, unit: 'dm3', sig: 3 },
          cAu: { label: 'c₀([Au(CN)₂]⁻)', value: 0.01, unit: 'mol/dm3', sig: 3 },
          cAg: { label: 'c₀([Ag(CN)₂]⁻)', value: 0.003, unit: 'mol/dm3', sig: 2 },
          m: { label: 'm(Zn)', value: 40, unit: 'g', sig: 2 },
          EZn: { label: 'E°([Zn(CN)₄]²⁻/Zn)', value: -1.26, unit: 'V', sig: 3 },
          EAu: { label: 'E°([Au(CN)₂]⁻/Au)', value: -0.6, unit: 'V', sig: 2 },
          EAg: { label: 'E°([Ag(CN)₂]⁻/Ag)', value: -0.31, unit: 'V', sig: 2 },
        },
        masses: { MZn: 'Zn' },
        text: 'A volume of {V} of a solution with {cAu} $\\ce{[Au(CN)2]-}$ and {cAg} $\\ce{[Ag(CN)2]-}$ was evaporated to one third of its volume and treated with {m} of zinc. The standard electrode potentials are {EZn} for $\\ce{[Zn(CN)4]^2- + 2e- -> Zn + 4CN-}$, {EAu} for $\\ce{[Au(CN)2]- + e- -> Au + 2CN-}$ and {EAg} for $\\ce{[Ag(CN)2]- + e- -> Ag + 2CN-}$. Assume that deviation from standard conditions does not matter and that the redox reactions go essentially to completion. Calculate the concentration of $\\ce{[Ag(CN)2]-}$ after the reaction has stopped.',
        reference: [
          { id: 'n', label: 'n([Ag(CN)₂]⁻) at the start', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cAg', V: 'g.V' } },
          { id: 'nZ', label: 'n(Zn)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.MZn' } },
          { id: 'r', label: 'n([Ag(CN)₂]⁻) reduced', op: 'scale', inputs: ['n.nZ'], coef: 2 },
          { id: 'l', label: 'n([Ag(CN)₂]⁻) left', op: 'sub', inputs: ['n.n', 'n.r'] },
          { id: 'V2', label: 'V after evaporation', op: 'div', inputs: ['g.V', '#3'] },
          { id: 'c', label: 'c([Ag(CN)₂]⁻)', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.l', V: 'n.V2' } },
        ],
        answer: { node: 'c', label: 'c([Ag(CN)₂]⁻)', unit: 'mol/dm3' },
        misconceptions: [
          {
            reference: [
              { id: 'n', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cAg', V: 'g.V' } },
              { id: 'nZ', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.MZn' } },
              { id: 'l', op: 'sub', inputs: ['n.n', 'n.nZ'] },
              { id: 'V2', op: 'div', inputs: ['g.V', '#3'] },
              { id: 'c', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.l', V: 'n.V2' } },
            ],
            answer: 'c',
            message: 'Each zinc atom gives two electrons, so it reduces two silver ions.',
          },
        ],
        explanation:
          'Silver is reduced before gold, because its electrode potential is higher. The 0.612 mol of zinc reduces 1.224 of the 1.5 mol of $\\ce{[Ag(CN)2]-}$ and leaves 0.276 mol in a third of the volume. The official solution rounds this to 0.3 mol early on, and so prints $0.002\\,\\mathrm{mol\\,dm^{-3}}$.',
        reviewed: false,
        official: {
          value: 0.002,
          within: 0.18,
          note: 'The book rounds the silver left to 0.3 mol (it is 0.276 mol), then the answer to one figure.',
        },
      },
      {
        id: 'icho-1998-5-3',
        task: '5.3',
        title: 'Cyanide needed to hold the gold in solution',
        topic: 'equilibrium',
        difficulty: 2,
        data: {
          x: { label: 'gold as [Au(CN)₂]⁻', value: 99, unit: '%', sig: 2 },
          K: { label: 'Kf([Au(CN)₂]⁻)', value: 4e28, unit: '1', sig: 1 },
        },
        text: 'What concentration of sodium cyanide is needed to keep {x} of the gold in solution, by moles, in the form of the cyanide complex? For $\\ce{Au+ + 2CN- <=> [Au(CN)2]-}$, $K_\\mathrm{f} = {K}$.',
        reference: [
          { id: 'f', label: 'fraction as Au⁺', op: 'sub', inputs: ['#1', 'g.x'] },
          { id: 'r', label: '[Au(CN)₂⁻]/[Au⁺]', op: 'div', inputs: ['g.x', 'n.f'] },
          { id: 'q', label: '[CN⁻]²', op: 'div', inputs: ['n.r', 'g.K'] },
          { id: 's', label: '[CN⁻]/c°', op: 'pow', inputs: ['n.q'], exponent: 0.5 },
          { id: 'c', label: '[CN⁻]', op: 'mul', inputs: ['n.s', '#1@mol/dm3'] },
        ],
        answer: { node: 'c', label: '[CN⁻]', unit: 'mol/dm3' },
        explanation:
          'At this point $[\\ce{Au(CN)2-}]/[\\ce{Au+}] = 99$, so $K_\\mathrm{f} = 99/[\\ce{CN-}]^2$. The constant is so large that a tiny concentration of free cyanide is enough.',
        reviewed: false,
        official: { value: 5e-14 },
      },
    ],
  }),
  definePaperProblem({
    year: 1998,
    number: 6,
    title: 'Tin halide ions in a mass spectrometer',
    topic: 'other',
    intro:
      'Tin(IV) chloride and bromide take up halide ions to form $\\ce{SnCl6^2-}$ and $\\ce{SnBr6^2-}$. Solutions of their tetrabutylammonium salts were examined by negative-ion electrospray mass spectrometry, which can change the number of halide ions bound to the tin. All the ions detected contain one tin atom and have a charge of $1-$. Assume that the only isotopes present are $\\ce{^{120}Sn}$, $\\ce{^{35}Cl}$ and $\\ce{^{79}Br}$.',
    tasks: [
      {
        id: 'icho-1998-6-6',
        task: '6.6',
        title: 'Chlorine atoms in the ion detected',
        difficulty: 1,
        data: {
          mz: { label: 'm/z', value: 295, unit: '1', sig: 3 },
          Sn: { label: 'A(Sn)', value: 120, unit: '1', sig: 3 },
          Cl: { label: 'A(Cl)', value: 35, unit: '1', sig: 2 },
        },
        text: 'The spectrum of a solution of $\\ce{SnCl6^2-}$ has a single peak, at $m/z = {mz}$. The mass numbers are {Sn} for tin and {Cl} for chlorine. How many chlorine atoms does the ion detected contain?',
        reference: [
          { id: 'd', label: 'mass of the Cl atoms', op: 'sub', inputs: ['g.mz', 'g.Sn'] },
          { id: 'x', label: 'Cl atoms', op: 'div', inputs: ['n.d', 'g.Cl'] },
        ],
        answer: { node: 'x', label: 'Cl atoms', unit: '1' },
        explanation:
          'The charge is $1-$, so $m/z$ is the mass of the ion. Taking off the tin leaves 175 for the chlorine. The ion is $\\ce{SnCl5-}$: $\\ce{SnCl6^2-}$ has lost a chloride ion.',
        reviewed: false,
        official: { value: 5 },
      },
      {
        id: 'icho-1998-6-8',
        task: '6.8',
        title: 'Bromine atoms in a mixed ion',
        difficulty: 2,
        data: {
          mz: { label: 'm/z (mixed ion)', value: 427, unit: '1', sig: 3 },
          m0: { label: 'm/z (chloride only)', value: 295, unit: '1', sig: 3 },
          Sn: { label: 'A(Sn)', value: 120, unit: '1', sig: 3 },
          Cl: { label: 'A(Cl)', value: 35, unit: '1', sig: 2 },
          Br: { label: 'A(Br)', value: 79, unit: '1', sig: 2 },
        },
        text: 'A solution of $\\ce{SnCl6^2-}$ alone gives one peak, at $m/z = {m0}$. When equal amounts of $\\ce{SnCl6^2-}$ and $\\ce{SnBr6^2-}$ are mixed, new ions appear that contain both halogens, with the same total number of halogen atoms as that ion. One of them has $m/z = {mz}$. The mass numbers are {Sn} for tin, {Cl} for chlorine and {Br} for bromine. How many bromine atoms does this ion contain?',
        reference: [
          { id: 'd', label: 'gain in mass', op: 'sub', inputs: ['g.mz', 'g.m0'] },
          { id: 'e', label: 'gain for each Cl replaced', op: 'sub', inputs: ['g.Br', 'g.Cl'] },
          { id: 'x', label: 'Br atoms', op: 'div', inputs: ['n.d', 'n.e'] },
        ],
        answer: { node: 'x', label: 'Br atoms', unit: '1' },
        explanation:
          'Each bromine atom that takes the place of a chlorine atom adds 44 to the mass. The gain is 132, so three have been replaced and the ion is $\\ce{SnCl2Br3-}$. The other new peaks, at 339, 383 and 471, have one, two and four bromine atoms.',
        reviewed: false,
        official: { value: 3 },
      },
    ],
  }),
];

export default papers;
