import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 14th IChO, Stockholm 1982: calculation tasks of the theoretical paper, adapted from Volume 1 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1982,
    number: 1,
    title: 'Four short calculations',
    topic: 'equilibrium',
    intro: 'These come from a set of short questions. In the paper each of these four had five answers to choose from.',
    tasks: [
      {
        id: 'icho-1982-1-f',
        task: '1.F',
        title: 'Protolysis of acetic acid',
        difficulty: 1,
        data: { c: { label: 'c', value: 0.25, unit: 'mol/dm3', sig: 2 }, K: { label: 'Kₐ', value: 1.8e-5, unit: 'mol/dm3', sig: 2 } },
        text: 'Calculate the degree of protolysis of acetic acid with a concentration of {c}. $K_\\mathrm{a}$ is {K}.',
        reference: [
          { id: 'q', label: 'Kₐ/c', op: 'div', inputs: ['g.K', 'g.c'] },
          { id: 'a', label: 'α', op: 'pow', inputs: ['n.q'], exponent: 0.5 },
        ],
        answer: { node: 'a', label: 'α', unit: '%' },
        explanation:
          '$K_\\mathrm{a} = \\dfrac{\\alpha^2c}{1 - \\alpha}$. The acid is weak, so $1 - \\alpha$ is close to 1 and $\\alpha = \\sqrt{K_\\mathrm{a}/c}$.',
        reviewed: false,
        official: { value: 0.84 },
      },
      {
        id: 'icho-1982-1-g',
        task: '1.G',
        title: 'Solubility product of lead iodide',
        difficulty: 1,
        data: { V: { label: 'V(solution)', value: 1, unit: 'dm3', sig: 3 }, I: { label: '[I⁻]', value: 2.7e-3, unit: 'mol/dm3', sig: 2 } },
        text: 'A solution with a volume of {V} is saturated with lead iodide, $\\ce{PbI2}$. The concentration of iodide ions is {I}. Determine the solubility product of $\\ce{PbI2}$.',
        reference: [
          { id: 'P', label: '[Pb²⁺]', op: 'scale', inputs: ['g.I'], coef: 0.5 },
          { id: 'I2', label: '[I⁻]²', op: 'pow', inputs: ['g.I'], exponent: 2 },
          { id: 'K', label: 'Ksp', op: 'mul', inputs: ['n.P', 'n.I2'] },
        ],
        answer: { node: 'K', label: 'Ksp', unit: 'mol3/dm9' },
        misconceptions: [
          {
            reference: [{ id: 'K', op: 'pow', inputs: ['g.I'], exponent: 3 }],
            answer: 'K',
            message: 'There are two iodide ions for each lead ion, so the lead concentration is half that of iodide.',
          },
        ],
        explanation:
          '$K_\\mathrm{sp} = [\\ce{Pb^2+}][\\ce{I-}]^2$, and $[\\ce{Pb^2+}]$ is half of $[\\ce{I-}]$. The book prints the iodide concentration as $2.7\\,\\mathrm{mol\\,dm^{-3}}$, but its answer, $9.8 \\times 10^{-9}$, needs $2.7 \\times 10^{-3}$, which is used here.',
        reviewed: false,
        official: { value: 9.8e-9 },
      },
      {
        id: 'icho-1982-1-h',
        task: '1.H',
        title: 'Enthalpy of combustion of acetic acid',
        topic: 'thermo',
        difficulty: 1,
        data: {
          A: { label: 'ΔH°f(CH₃COOH)', value: -500, unit: 'kJ/mol', sig: 2 },
          C: { label: 'ΔH°f(CO₂)', value: -400, unit: 'kJ/mol', sig: 2 },
          W: { label: 'ΔH°f(H₂O)', value: -300, unit: 'kJ/mol', sig: 2 },
        },
        text: 'The following standard enthalpies of formation are given, to two figures: acetic acid {A}, carbon dioxide {C} and water {W}. Calculate $\\Delta H^\\circ$ of combustion of acetic acid.',
        reference: [{ id: 'H', label: 'ΔH°(combustion)', op: 'sum', inputs: ['g.C', 'g.W', 'g.A'], coefs: [2, 2, -1] }],
        answer: { node: 'H', label: 'ΔH°', unit: 'kJ/mol' },
        explanation:
          '$\\ce{CH3COOH + 2O2 -> 2CO2 + 2H2O}$. Take the enthalpies of formation of the products less that of the acid. Oxygen is an element, so it counts as zero.',
        reviewed: false,
        official: { value: -900 },
      },
      {
        id: 'icho-1982-1-k',
        task: '1.K',
        title: 'Combining electrode potentials',
        topic: 'electro',
        difficulty: 2,
        data: { E1: { label: 'E°(M²⁺/M⁺)', value: -0.6, unit: 'V', sig: 2 }, E2: { label: 'E°(M⁴⁺/M²⁺)', value: 0.4, unit: 'V', sig: 2 } },
        text: 'For a metal M, $E^\\circ$ is {E1} for $\\ce{M^2+(aq) + e- -> M+(aq)}$ and {E2} for $\\ce{M^4+(aq) + 2e- -> M^2+(aq)}$. Calculate $E^\\circ$ for $\\ce{M^4+(aq) + 3e- -> M+(aq)}$.',
        reference: [{ id: 'E', label: 'E°(M⁴⁺/M⁺)', op: 'sum', inputs: ['g.E1', 'g.E2'], coefs: [1 / 3, 2 / 3] }],
        answer: { node: 'E', label: 'E°', unit: 'V' },
        misconceptions: [
          {
            reference: [{ id: 'E', op: 'add', inputs: ['g.E1', 'g.E2'] }],
            answer: 'E',
            message: 'Potentials do not add. Add the Gibbs energies, which depend on the number of electrons.',
          },
        ],
        explanation:
          '$\\Delta G^\\circ = -zFE^\\circ$ values add, so $3E^\\circ = 1 \\times (-0.60) + 2 \\times 0.40 = 0.20$. The paper rounds the answer to 0.07 V.',
        reviewed: false,
        official: { value: 0.07, within: 0.05, note: 'The book rounds 0.067 V to 0.07 V.' },
      },
    ],
  }),
  definePaperProblem({
    year: 1982,
    number: 2,
    title: "Combustion analysis by Liebig's method",
    topic: 'stoich',
    intro:
      'Quantitative analysis for carbon and hydrogen was originally carried out using a technique and apparatus developed in 1831 by the famous chemist Justus Liebig. A carefully weighed sample of an organic compound (C) is vaporised in a combustion tube and swept by a stream of oxygen over heated copper oxide, which ensures that all the carbon and hydrogen are oxidised to carbon dioxide and water. The water vapour is absorbed in a weighed tube containing magnesium perchlorate, and the carbon dioxide in another weighed tube containing sodium hydroxide. The compound contains only carbon, hydrogen and oxygen.',
    tasks: [
      {
        id: 'icho-1982-2-1a',
        task: '2.1a',
        title: 'Carbon in the compound',
        difficulty: 1,
        data: {
          b: { label: 'm(boat)', value: 0.57148, unit: 'g', sig: 5 },
          s: { label: 'm(boat + sample)', value: 0.61227, unit: 'g', sig: 5 },
          t1: { label: 'CO₂ tube before', value: 5.46311, unit: 'g', sig: 6 },
          t2: { label: 'CO₂ tube after', value: 5.54466, unit: 'g', sig: 6 },
        },
        masses: { MC: 'C', MO: 'CO2' },
        text: 'A pure liquid sample is placed in a {b} platinum boat, which on reweighing weighs {s}. The sample is burned, and the mass of the carbon dioxide tube increases from {t1} to {t2}. Calculate the mass percentage of carbon in the compound.',
        reference: [
          { id: 'm', label: 'm(sample)', op: 'sub', inputs: ['g.s', 'g.b'] },
          { id: 'mO', label: 'm(CO₂)', op: 'sub', inputs: ['g.t2', 'g.t1'] },
          { id: 'n', label: 'n(CO₂)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mO', M: 'g.MO' } },
          { id: 'mC', label: 'm(C)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.MC' } },
          { id: 'w', label: 'w(C)', op: 'div', inputs: ['n.mC', 'n.m'] },
        ],
        answer: { node: 'w', label: 'w(C)', unit: '%' },
        explanation:
          'All the carbon ends up as $\\ce{CO2}$, so $n(\\ce{C}) = n(\\ce{CO2})$. The mass of carbon divided by the mass of the sample is the percentage.',
        reviewed: false,
        official: { value: 54.56 },
      },
      {
        id: 'icho-1982-2-1b',
        task: '2.1b',
        title: 'Hydrogen in the compound',
        difficulty: 1,
        data: {
          b: { label: 'm(boat)', value: 0.57148, unit: 'g', sig: 5 },
          s: { label: 'm(boat + sample)', value: 0.61227, unit: 'g', sig: 5 },
          t1: { label: 'water tube before', value: 6.47002, unit: 'g', sig: 6 },
          t2: { label: 'water tube after', value: 6.50359, unit: 'g', sig: 6 },
        },
        masses: { MH: 'H', MW: 'H2O' },
        text: 'A pure liquid sample is placed in a {b} platinum boat, which on reweighing weighs {s}. The sample is burned, and the mass of the water absorption tube increases from {t1} to {t2}. Calculate the mass percentage of hydrogen in the compound.',
        reference: [
          { id: 'm', label: 'm(sample)', op: 'sub', inputs: ['g.s', 'g.b'] },
          { id: 'mW', label: 'm(H₂O)', op: 'sub', inputs: ['g.t2', 'g.t1'] },
          { id: 'n', label: 'n(H₂O)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mW', M: 'g.MW' } },
          { id: 'nH', label: 'n(H)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.n', a: '#1', b: '#2' } },
          { id: 'mH', label: 'm(H)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nH', M: 'g.MH' } },
          { id: 'w', label: 'w(H)', op: 'div', inputs: ['n.mH', 'n.m'] },
        ],
        answer: { node: 'w', label: 'w(H)', unit: '%' },
        misconceptions: [
          {
            reference: [
              { id: 'm', op: 'sub', inputs: ['g.s', 'g.b'] },
              { id: 'mW', op: 'sub', inputs: ['g.t2', 'g.t1'] },
              { id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mW', M: 'g.MW' } },
              { id: 'mH', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.MH' } },
              { id: 'w', op: 'div', inputs: ['n.mH', 'n.m'] },
            ],
            answer: 'w',
            message: 'Each water molecule holds two hydrogen atoms.',
          },
        ],
        explanation:
          'Each mole of water holds two moles of hydrogen atoms. The rest of the sample, 36.23%, is oxygen, and the empirical formula is $\\ce{C2H4O}$.',
        reviewed: false,
        official: { value: 9.21 },
      },
      {
        id: 'icho-1982-2-3',
        task: '2.3',
        title: 'Molar mass from the vapour',
        difficulty: 1,
        data: {
          m: { label: 'm', value: 1.0045, unit: 'g', sig: 5 },
          T: { label: 'T', value: 350, unit: 'K', sig: 3 },
          p: { label: 'p', value: 35, unit: 'kPa', sig: 3 },
          V: { label: 'V', value: 0.95, unit: 'dm3', sig: 2 },
        },
        text: 'To estimate the molar mass of the compound, {m} was gasified. The volume, measured at a temperature of {T} and a pressure of {p}, was {V}. Give the molar mass of the compound.',
        reference: [
          { id: 'n', label: 'n', formula: 'ideal-gas', solveFor: 'n', inputs: { p: 'g.p', V: 'g.V', T: 'g.T' } },
          { id: 'M', label: 'M', formula: 'moles-mass', solveFor: 'M', inputs: { m: 'g.m', n: 'n.n' } },
        ],
        answer: { node: 'M', label: 'M', unit: 'g/mol' },
        explanation:
          'Find the amount of vapour from $pV = nRT$, then divide the mass by it. The empirical formula $\\ce{C2H4O}$ has half this molar mass, so the molecular formula is $\\ce{C4H8O2}$.',
        reviewed: false,
        official: { value: 88 },
      },
      {
        id: 'icho-1982-2-6',
        task: '2.6',
        title: 'Molar mass of the acid',
        difficulty: 1,
        data: {
          m: { label: 'm(acid)', value: 0.1005, unit: 'g', sig: 4 },
          c: { label: 'c(NaOH)', value: 0.1, unit: 'mol/dm3', sig: 4 },
          V: { label: 'V(NaOH)', value: 16.75, unit: 'cm3', sig: 4 },
        },
        text: 'When the compound C, $\\ce{C4H8O2}$, is heated with a sodium hydroxide solution, two products are formed; one of them, purified by distillation after acidification, is an acid with one carboxyl group. {m} of the acid is dissolved in water and titrated with a sodium hydroxide solution of concentration {c}. The indicator changes colour on addition of {V} of hydroxide solution. Calculate the molar mass of the acid, and so decide which ester C is.',
        reference: [
          { id: 'n', label: 'n(NaOH) = n(acid)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
          { id: 'M', label: 'M(acid)', formula: 'moles-mass', solveFor: 'M', inputs: { m: 'g.m', n: 'n.n' } },
        ],
        answer: { node: 'M', label: 'M(acid)', unit: 'g/mol' },
        explanation:
          'The acid and $\\ce{NaOH}$ react 1 : 1. The molar mass is that of ethanoic acid, so C is ethyl ethanoate, $\\ce{CH3COOCH2CH3}$.',
        reviewed: false,
        official: {
          value: 60.05,
          note: 'The book gives only the identity of C, ethyl ethanoate; this is the molar mass of ethanoic acid.',
        },
      },
    ],
  }),
  definePaperProblem({
    year: 1982,
    number: 3,
    title: 'Analysis of methanol and formaldehyde',
    topic: 'stoich',
    intro:
      'In a chemical factory in which formaldehyde is produced by oxidation of methanol, aqueous solutions containing methanol and formaldehyde are to be analysed. In acid, dichromate ions oxidise both compounds to $\\ce{CO2}$ and become $\\ce{Cr^3+}$; the excess dichromate is titrated with iron(II) ions. In alkaline solution, iodine oxidises formaldehyde to methanoate but does not react with methanol; after neutralisation, the excess iodine is titrated with thiosulfate.',
    tasks: [
      {
        id: 'icho-1982-3-3a',
        task: '3.3a',
        title: 'Formaldehyde in the mixture',
        difficulty: 2,
        data: {
          Vs: { label: 'V(sample)', value: 10, unit: 'cm3', sig: 4 },
          VI: { label: 'V(I₂)', value: 50, unit: 'cm3', sig: 4 },
          cI: { label: 'c(I₂)', value: 0.1, unit: 'mol/dm3', sig: 4 },
          cT: { label: 'c(S₂O₃²⁻)', value: 0.2, unit: 'mol/dm3', sig: 4 },
          VT: { label: 'V(S₂O₃²⁻)', value: 16.5, unit: 'cm3', sig: 4 },
        },
        masses: { M: 'HCHO' },
        text: 'A sample of {Vs} of a solution containing both methanol and formaldehyde is mixed with {VI} of {cI} iodine solution and made alkaline. After neutralisation, the excess iodine consumes {VT} of {cT} thiosulfate solution. Calculate the content of formaldehyde in the solution as a mass concentration.',
        reference: [
          { id: 'n0', label: 'n(I₂) added', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cI', V: 'g.VI' } },
          { id: 'nT', label: 'n(S₂O₃²⁻)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cT', V: 'g.VT' } },
          { id: 'nx', label: 'n(I₂) left', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nT', a: '#2', b: '#1' } },
          { id: 'n', label: 'n(HCHO)', op: 'sub', inputs: ['n.n0', 'n.nx'] },
          { id: 'm', label: 'm(HCHO)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.M' } },
          { id: 'rho', label: 'ρ(HCHO)', op: 'div', inputs: ['n.m', 'g.Vs'] },
        ],
        answer: { node: 'rho', label: 'ρ(HCHO)', unit: 'g/dm3' },
        explanation:
          'Each $\\ce{I2}$ left over takes two thiosulfate ions. The iodine used up reacted 1 : 1 with formaldehyde: $\\ce{HCHO + I2 + 3OH- -> HCOO- + 2I- + 2H2O}$. The book prints this with $\\ce{2OH-}$ and one $\\ce{H2O}$, which does not balance.',
        reviewed: false,
        official: { value: 10.1 },
      },
      {
        id: 'icho-1982-3-3b',
        task: '3.3b',
        title: 'Methanol in the mixture',
        difficulty: 3,
        data: {
          Vs: { label: 'V(sample)', value: 10, unit: 'cm3', sig: 4 },
          VC: { label: 'V(Cr₂O₇²⁻)', value: 100, unit: 'cm3', sig: 5 },
          cC: { label: 'c(Cr₂O₇²⁻)', value: 0.03, unit: 'mol/dm3', sig: 1 },
          cF: { label: 'c(Fe²⁺)', value: 0.2, unit: 'mol/dm3', sig: 4 },
          VF: { label: 'V(Fe²⁺)', value: 4.8, unit: 'cm3', sig: 2 },
          nH: { label: 'n(HCHO)', value: 3.35, unit: 'mmol', sig: 3 },
        },
        masses: { M: 'CH3OH' },
        text: 'Another sample of {Vs} of the same solution is mixed with {VC} of {cC} potassium dichromate solution and concentrated sulfuric acid. The excess dichromate ions consume {VF} of {cF} iron(II) solution. The iodine titration shows that the sample contains {nH} of formaldehyde. Calculate the content of methanol in the solution as a mass concentration.',
        reference: [
          { id: 'n0', label: 'n(Cr₂O₇²⁻) added', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cC', V: 'g.VC' } },
          { id: 'nF', label: 'n(Fe²⁺)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cF', V: 'g.VF' } },
          { id: 'nx', label: 'n(Cr₂O₇²⁻) left', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nF', a: '#6', b: '#1' } },
          { id: 'nh', label: 'n(Cr₂O₇²⁻) for HCHO', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'g.nH', a: '#3', b: '#2' } },
          { id: 'n', label: 'n(CH₃OH)', op: 'sum', inputs: ['n.n0', 'n.nx', 'n.nh'], coefs: [1, -1, -1] },
          { id: 'm', label: 'm(CH₃OH)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.M' } },
          { id: 'rho', label: 'ρ(CH₃OH)', op: 'div', inputs: ['n.m', 'g.Vs'] },
        ],
        answer: { node: 'rho', label: 'ρ(CH₃OH)', unit: 'g/dm3' },
        misconceptions: [
          {
            reference: [
              { id: 'n0', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cC', V: 'g.VC' } },
              { id: 'nF', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cF', V: 'g.VF' } },
              { id: 'nx', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nF', a: '#6', b: '#1' } },
              { id: 'n', op: 'sub', inputs: ['n.n0', 'n.nx'] },
              { id: 'm', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.M' } },
              { id: 'rho', op: 'div', inputs: ['n.m', 'g.Vs'] },
            ],
            answer: 'rho',
            message: 'Dichromate also oxidises the formaldehyde. Take off the dichromate it used first.',
          },
        ],
        explanation:
          'Dichromate gains 6 electrons. Methanol loses 6 on the way to $\\ce{CO2}$, so they react 1 : 1; formaldehyde loses 4, so 3 mol need 2 mol of dichromate. Take the dichromate left over and the part used by formaldehyde from the amount added; the rest reacted with methanol.',
        reviewed: false,
        official: {
          value: 1.9,
          within: 0.03,
          note: 'The book prints two significant figures; unrounded, its data give 1.94.',
        },
      },
    ],
  }),
  definePaperProblem({
    year: 1982,
    number: 4,
    title: 'A chloride complex of chromium',
    topic: 'stoich',
    intro:
      'A coordination compound of chromium was analysed and found to have the following mass composition: 19.5% Cr, 40.0% Cl, 4.5% H and 36.0% O. Its empirical formula is therefore $\\ce{CrCl3H12O6}$. Further experiments show how the ligands are arranged.',
    tasks: [
      {
        id: 'icho-1982-4-4a',
        task: '4.4a',
        title: 'Free chloride ions',
        difficulty: 2,
        data: {
          m: { label: 'm(compound)', value: 0.533, unit: 'g', sig: 3 },
          mp: { label: 'm(AgCl)', value: 0.287, unit: 'g', sig: 3 },
        },
        masses: { M: 'CrCl3H12O6', MA: 'AgCl' },
        text: 'A {m} sample of the compound $\\ce{CrCl3H12O6}$ was dissolved in water, and nitric acid was added. An excess of silver nitrate solution was then added, and the precipitate formed was filtered, washed, dried and weighed. Its mass was found to be {mp}. How many moles of chloride ions are precipitated for each mole of the compound?',
        reference: [
          { id: 'n', label: 'n(compound)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'nA', label: 'n(AgCl)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mp', M: 'g.MA' } },
          { id: 'r', label: 'n(Cl⁻)/n(compound)', op: 'div', inputs: ['n.nA', 'n.n'] },
        ],
        answer: { node: 'r', label: 'n(Cl⁻)/n(compound)', unit: '1' },
        explanation:
          'Only free chloride ions are precipitated by $\\ce{Ag+}$. One of the three chlorines is free, so the other two are bound to the chromium ion as ligands.',
        reviewed: false,
        official: { value: 1 },
      },
      {
        id: 'icho-1982-4-4b',
        task: '4.4b',
        title: 'Water lost on gentle heating',
        difficulty: 1,
        data: {
          m: { label: 'm(compound)', value: 1.06, unit: 'g', sig: 3 },
          mw: { label: 'm(H₂O)', value: 0.144, unit: 'g', sig: 3 },
        },
        masses: { M: 'CrCl3H12O6', MW: 'H2O' },
        text: 'When a {m} sample of the compound $\\ce{CrCl3H12O6}$ was gently heated to 100 $^\\circ\\mathrm{C}$ in a stream of dry air, {mw} of water was driven off. How many moles of water are lost by each mole of the compound?',
        reference: [
          { id: 'n', label: 'n(compound)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'nW', label: 'n(H₂O)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mw', M: 'g.MW' } },
          { id: 'r', label: 'n(H₂O)/n(compound)', op: 'div', inputs: ['n.nW', 'n.n'] },
        ],
        answer: { node: 'r', label: 'n(H₂O)/n(compound)', unit: '1' },
        explanation:
          'Two of the six water molecules leave easily, so they are water of crystallisation and the other four are ligands. With two chloride ligands and one free chloride ion, the compound is $\\ce{[CrCl2(H2O)4]Cl.2H2O}$.',
        reviewed: false,
        official: { value: 2 },
      },
    ],
  }),
  definePaperProblem({
    year: 1982,
    number: 5,
    title: 'Solubility of iodine in iodide solutions',
    topic: 'equilibrium',
    intro:
      'Iodine is soluble to a certain extent in pure water. It is, however, more soluble in solutions containing iodide ions. The equilibria are $\\ce{I2(s) <=> I2(aq)}$ with constant $k_1$, $\\ce{I2(s) + I-(aq) <=> I3-(aq)}$ with constant $k_2$, and $\\ce{I2(aq) + I-(aq) <=> I3-(aq)}$ with constant $k_3$. Solutions of known total iodide concentration $[\\ce{I-}]_\\mathrm{tot}$ were equilibrated with solid iodine, and titration with sodium thiosulfate solution gave the total solubility of iodine, $[\\ce{I2}]_\\mathrm{tot}$.',
    tasks: [
      {
        id: 'icho-1982-5-4a',
        task: '5.4a',
        title: 'Constant for solid iodine and iodide',
        difficulty: 3,
        data: {
          i1: { label: '[I⁻]tot, first', value: 10, unit: 'mmol/dm3', sig: 4 },
          i2: { label: '[I⁻]tot, last', value: 50, unit: 'mmol/dm3', sig: 4 },
          s1: { label: '[I₂]tot, first', value: 5.85, unit: 'mmol/dm3', sig: 3 },
          s2: { label: '[I₂]tot, last', value: 24.82, unit: 'mmol/dm3', sig: 4 },
        },
        text: 'The total solubility of iodine is {s1} when the total iodide concentration is {i1}, and {s2} when it is {i2}; the points between lie on a straight line, $[\\ce{I2}]_\\mathrm{tot} = k_1 + \\dfrac{k_2}{1 + k_2}[\\ce{I-}]_\\mathrm{tot}$. Use these two points to determine the equilibrium constant $k_2$.',
        reference: [
          { id: 'ds', label: 'rise in [I₂]tot', op: 'sub', inputs: ['g.s2', 'g.s1'] },
          { id: 'di', label: 'rise in [I⁻]tot', op: 'sub', inputs: ['g.i2', 'g.i1'] },
          { id: 'g', label: 'gradient', op: 'div', inputs: ['n.ds', 'n.di'] },
          { id: 'r', label: '1 − gradient', op: 'sub', inputs: ['#1', 'n.g'] },
          { id: 'k2', label: 'k₂', op: 'div', inputs: ['n.g', 'n.r'] },
        ],
        answer: { node: 'k2', label: 'k₂', unit: '1' },
        explanation:
          'The gradient is $g = k_2/(1 + k_2)$, the fraction of the iodide present as $\\ce{I3-}$. Rearranged, $k_2 = g/(1 - g)$. The book fits a line to all five points and gets the same value.',
        reviewed: false,
        official: { value: 0.9 },
      },
      {
        id: 'icho-1982-5-4b',
        task: '5.4b',
        title: 'Constant for dissolved iodine and iodide',
        difficulty: 1,
        data: {
          k1: { label: 'k₁', value: 1.04e-3, unit: 'mol/dm3', sig: 3 },
          k2: { label: 'k₂', value: 0.9, unit: '1', sig: 2 },
        },
        text: 'A straight-line fit to the solubility data gives $k_1 = {k1}$ and $k_2 = {k2}$. Determine the equilibrium constant $k_3$.',
        reference: [{ id: 'k3', label: 'k₃', op: 'div', inputs: ['g.k2', 'g.k1'] }],
        answer: { node: 'k3', label: 'k₃', unit: 'dm3/mol' },
        explanation:
          'Reaction 2 is reaction 1 followed by reaction 3, so $k_2 = k_1k_3$ and $k_3 = k_2/k_1$. The large value shows that most dissolved iodine is held as $\\ce{I3-}$ when iodide is present.',
        reviewed: false,
        official: { value: 860 },
      },
    ],
  }),
];

export default papers;
