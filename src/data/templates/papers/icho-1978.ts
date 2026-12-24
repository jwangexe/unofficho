import { definePaperProblem, type PaperProblem } from '@/engine/paper';

/** 10th IChO, Toruń 1978: calculation tasks of the theoretical paper, adapted from Volume 1 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 1978,
    number: 1,
    title: 'A chromium ore',
    topic: 'stoich',
    intro:
      'A chromium ore that contains no water consists of $\\ce{Fe(CrO2)2}$, $\\ce{Mg(CrO2)2}$, $\\ce{MgCO3}$ and $\\ce{CaSiO3}$. Concentrated hydrochloric acid does not react with the chromium compounds. It dissolves the $\\ce{MgCO3}$, and turns the $\\ce{CaSiO3}$ into $\\ce{CaCl2}$ and insoluble $\\ce{SiO2}$.',
    tasks: [
      {
        id: 'icho-1978-1-2a',
        task: '1.2a',
        title: 'Iron(II) chromite in the ore',
        difficulty: 2,
        data: { w: { label: 'w(Fe₂O₃)', value: 7.98, unit: '%', sig: 3 } },
        masses: { M: 'Fe(CrO2)2', MF: 'Fe2O3' },
        text: 'Analysis of the ore, with the metals reported as oxides, gives {w} of $\\ce{Fe2O3}$ by mass. Calculate the percentage by mass of $\\ce{Fe(CrO2)2}$ in the ore.',
        reference: [
          { id: 'r', label: 'M(Fe(CrO₂)₂)/M(Fe₂O₃)', op: 'div', inputs: ['g.M', 'g.MF'] },
          { id: 'x', label: 'w for one Fe', op: 'mul', inputs: ['g.w', 'n.r'] },
          { id: 'wF', label: 'w(Fe(CrO₂)₂)', op: 'scale', inputs: ['n.x'], coef: 2 },
        ],
        answer: { node: 'wF', label: 'w(Fe(CrO₂)₂)', unit: '%' },
        misconceptions: [
          {
            reference: [
              { id: 'r', op: 'div', inputs: ['g.M', 'g.MF'] },
              { id: 'x', op: 'mul', inputs: ['g.w', 'n.r'] },
            ],
            answer: 'x',
            message: 'One $\\ce{Fe2O3}$ holds two iron atoms, so it stands for two $\\ce{Fe(CrO2)2}$.',
          },
        ],
        explanation:
          'All the iron is in $\\ce{Fe(CrO2)2}$, and one $\\ce{Fe2O3}$ matches two of it: $w = \\frac{2M(\\ce{Fe(CrO2)2})}{M(\\ce{Fe2O3})} \\times 7.98\\%$.',
        reviewed: false,
        official: { value: 22.37 },
      },
      {
        id: 'icho-1978-1-2b',
        task: '1.2b',
        title: 'Magnesium chromite in the ore',
        difficulty: 3,
        data: {
          wC: { label: 'w(Cr₂O₃)', value: 45.6, unit: '%', sig: 3 },
          wF: { label: 'w(Fe(CrO₂)₂)', value: 22.37, unit: '%', sig: 4 },
        },
        masses: { MF: 'Fe(CrO2)2', MC: 'Cr2O3', MM: 'Mg(CrO2)2' },
        text: 'Analysis of the ore, with the metals reported as oxides, gives {wC} of $\\ce{Cr2O3}$ by mass. The ore contains {wF} of $\\ce{Fe(CrO2)2}$. Calculate the percentage by mass of $\\ce{Mg(CrO2)2}$ in the ore.',
        reference: [
          { id: 'rF', label: 'M(Cr₂O₃)/M(Fe(CrO₂)₂)', op: 'div', inputs: ['g.MC', 'g.MF'] },
          { id: 'c1', label: 'w(Cr₂O₃) in Fe(CrO₂)₂', op: 'mul', inputs: ['g.wF', 'n.rF'] },
          { id: 'c2', label: 'w(Cr₂O₃) in Mg(CrO₂)₂', op: 'sub', inputs: ['g.wC', 'n.c1'] },
          { id: 'rM', label: 'M(Mg(CrO₂)₂)/M(Cr₂O₃)', op: 'div', inputs: ['g.MM', 'g.MC'] },
          { id: 'w', label: 'w(Mg(CrO₂)₂)', op: 'mul', inputs: ['n.c2', 'n.rM'] },
        ],
        answer: { node: 'w', label: 'w(Mg(CrO₂)₂)', unit: '%' },
        explanation:
          'Each formula unit of either chromite holds one $\\ce{Cr2O3}$. Take away the $\\ce{Cr2O3}$ that belongs to $\\ce{Fe(CrO2)2}$, 15.2%, and turn the rest into $\\ce{Mg(CrO2)2}$.',
        reviewed: false,
        official: { value: 38.47 },
      },
      {
        id: 'icho-1978-1-2c',
        task: '1.2c',
        title: 'Magnesium carbonate in the ore',
        difficulty: 2,
        data: {
          wO: { label: 'w(MgO)', value: 16.12, unit: '%', sig: 4 },
          wM: { label: 'w(Mg(CrO₂)₂)', value: 38.47, unit: '%', sig: 4 },
        },
        masses: { MO: 'MgO', MM: 'Mg(CrO2)2', MC: 'MgCO3' },
        text: 'Analysis of the ore, with the metals reported as oxides, gives {wO} of $\\ce{MgO}$ by mass. The ore contains {wM} of $\\ce{Mg(CrO2)2}$. Calculate the percentage by mass of $\\ce{MgCO3}$ in the ore.',
        reference: [
          { id: 'r1', label: 'M(MgO)/M(Mg(CrO₂)₂)', op: 'div', inputs: ['g.MO', 'g.MM'] },
          { id: 'o1', label: 'w(MgO) in Mg(CrO₂)₂', op: 'mul', inputs: ['g.wM', 'n.r1'] },
          { id: 'o2', label: 'w(MgO) in MgCO₃', op: 'sub', inputs: ['g.wO', 'n.o1'] },
          { id: 'r2', label: 'M(MgCO₃)/M(MgO)', op: 'div', inputs: ['g.MC', 'g.MO'] },
          { id: 'w', label: 'w(MgCO₃)', op: 'mul', inputs: ['n.o2', 'n.r2'] },
        ],
        answer: { node: 'w', label: 'w(MgCO₃)', unit: '%' },
        explanation:
          'About half of the $\\ce{MgO}$, 8.06%, belongs to $\\ce{Mg(CrO2)2}$. The rest is in $\\ce{MgCO3}$, one $\\ce{MgO}$ for each.',
        reviewed: false,
        official: { value: 16.86 },
      },
      {
        id: 'icho-1978-1-3',
        task: '1.3',
        title: 'Chromium oxide in the dried residue',
        difficulty: 3,
        data: {
          wC: { label: 'w(Cr₂O₃)', value: 45.6, unit: '%', sig: 3 },
          w1: { label: 'w(MgCO₃)', value: 16.86, unit: '%', sig: 4 },
          w2: { label: 'w(CaSiO₃)', value: 22.3, unit: '%', sig: 4 },
        },
        masses: { MO: 'CaO', MS: 'CaSiO3' },
        text: 'The ore contains {w1} of $\\ce{MgCO3}$ and {w2} of $\\ce{CaSiO3}$ by mass, and its chromium content is {wC} as $\\ce{Cr2O3}$. It is treated with concentrated hydrochloric acid until the reaction is finished, then washed thoroughly and dried to constant mass. Calculate the percentage by mass of $\\ce{Cr2O3}$ in the dried residue.',
        reference: [
          { id: 'r', label: 'M(CaO)/M(CaSiO₃)', op: 'div', inputs: ['g.MO', 'g.MS'] },
          { id: 'ca', label: 'CaO dissolved', op: 'mul', inputs: ['g.w2', 'n.r'] },
          { id: 'f', label: 'fraction of the ore left', op: 'sum', inputs: ['#1', 'g.w1', 'n.ca'], coefs: [1, -1, -1] },
          { id: 'w', label: 'w(Cr₂O₃) in the residue', op: 'div', inputs: ['g.wC', 'n.f'] },
        ],
        answer: { node: 'w', label: 'w(Cr₂O₃) in the residue', unit: '%' },
        misconceptions: [
          {
            reference: [
              { id: 'f', op: 'sum', inputs: ['#1', 'g.w1', 'g.w2'], coefs: [1, -1, -1] },
              { id: 'w', op: 'div', inputs: ['g.wC', 'n.f'] },
            ],
            answer: 'w',
            message: 'Only the $\\ce{CaO}$ part of $\\ce{CaSiO3}$ dissolves. The $\\ce{SiO2}$ stays in the residue.',
          },
        ],
        explanation:
          'The acid removes all the $\\ce{MgCO3}$ and the $\\ce{CaO}$ part of $\\ce{CaSiO3}$. That leaves 72.4% of the ore, which still holds all the chromium.',
        reviewed: false,
        official: { value: 63.0 },
      },
      {
        id: 'icho-1978-1-4',
        task: '1.4',
        title: 'Mass of the absorption tube',
        difficulty: 2,
        data: {
          m: { label: 'm(ore)', value: 1, unit: 'kg', sig: 1 },
          w: { label: 'w(MgCO₃)', value: 16.86, unit: '%', sig: 4 },
          mt: { label: 'm(tube) at the start', value: 412.02, unit: 'g', sig: 5 },
        },
        masses: { MC: 'MgCO3', MO: 'CO2' },
        text: 'A glass tube filled with enough granulated $\\ce{CaO}$ has a total mass of {mt}. The gas formed when {m} of the ore, containing {w} of $\\ce{MgCO3}$ by mass, reacts with hydrochloric acid is dried and passed through the tube. Calculate the mass of the tube with its filling after the reaction is finished.',
        reference: [
          { id: 'mC', label: 'm(MgCO₃)', op: 'mul', inputs: ['g.m', 'g.w'] },
          { id: 'n', label: 'n(CO₂) = n(MgCO₃)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mC', M: 'g.MC' } },
          { id: 'mO', label: 'm(CO₂)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n', M: 'g.MO' } },
          { id: 'mf', label: 'm(tube) at the end', op: 'add', inputs: ['g.mt', 'n.mO'] },
        ],
        answer: { node: 'mf', label: 'm(tube) at the end', unit: 'g' },
        tolerance: 0.005,
        explanation:
          'Each mole of $\\ce{MgCO3}$ gives one mole of $\\ce{CO2}$, which the $\\ce{CaO}$ absorbs. The tube gains the mass of the $\\ce{CO2}$, 88 g.',
        reviewed: false,
        official: { value: 500 },
      },
    ],
  }),
  definePaperProblem({
    year: 1978,
    number: 2,
    title: 'Hard water',
    topic: 'stoich',
    intro:
      'The hardness of a sample of water was caused by $\\ce{Fe^2+}$ and $\\ce{Ca^2+}$ ions only. To find the iron, some of the water was oxidised with $\\ce{H2O2}$ solution and treated with aqueous ammonia. The brown precipitate was heated to give anhydrous $\\ce{Fe2O3}$.',
    tasks: [
      {
        id: 'icho-1978-2-1',
        task: '2.1',
        title: 'Molar ratio of iron to calcium',
        difficulty: 2,
        data: {
          h: { label: 'total hardness, as CaO', value: 200, unit: 'mg/dm3', sig: 3 },
          Vp: { label: 'V(portion)', value: 100, unit: 'cm3', sig: 5 },
          m: { label: 'm(Fe₂O₃)', value: 0.01432, unit: 'g', sig: 4 },
        },
        masses: { MO: 'Fe2O3', MC: 'CaO' },
        text: 'The water had 20 degrees of hardness in all. One degree is the hardness of $10\\,\\mathrm{mg}$ of $\\ce{CaO}$ in $1\\,\\mathrm{dm^3}$ of water, or the same amount in moles of $\\ce{FeO}$, so the total is equivalent to {h} of $\\ce{CaO}$. A portion of {Vp} gave {m} of $\\ce{Fe2O3}$. Calculate the molar ratio $n(\\ce{Fe^2+})/n(\\ce{Ca^2+})$ in the water.',
        reference: [
          { id: 'nO', label: 'n(Fe₂O₃)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.MO' } },
          { id: 'nF', label: 'n(Fe²⁺)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nO', a: '#1', b: '#2' } },
          { id: 'mt', label: 'hardness of the portion, as CaO', op: 'mul', inputs: ['g.h', 'g.Vp'] },
          { id: 'nt', label: 'n(Fe²⁺) + n(Ca²⁺)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mt', M: 'g.MC' } },
          { id: 'nC', label: 'n(Ca²⁺)', op: 'sub', inputs: ['n.nt', 'n.nF'] },
          { id: 'r', label: 'n(Fe²⁺)/n(Ca²⁺)', op: 'div', inputs: ['n.nF', 'n.nC'] },
        ],
        answer: { node: 'r', label: 'n(Fe²⁺)/n(Ca²⁺)', unit: '1' },
        explanation:
          'The hardness gives the total amount of the two ions, and the $\\ce{Fe2O3}$ gives the iron, two ions for each formula unit. Half of the hardness is due to iron, so in integers the ratio is 1 : 1.',
        reviewed: false,
        official: { value: 1 },
      },
      {
        id: 'icho-1978-2-2',
        task: '2.2',
        title: 'Mass of the phosphate precipitate',
        difficulty: 3,
        data: {
          Vp: { label: 'V(portion)', value: 100, unit: 'cm3', sig: 5 },
          m: { label: 'm(Fe₂O₃)', value: 0.01432, unit: 'g', sig: 4 },
          V: { label: 'V(water)', value: 10, unit: 'dm3', sig: 4 },
        },
        masses: { MO: 'Fe2O3', M2: 'Fe3(PO4)2', M3: 'FePO4' },
        text: 'A portion of {Vp} of the water gave {m} of $\\ce{Fe2O3}$. In another experiment, the $\\ce{Ca^2+}$ ions were removed from {V} of the water, and the iron was then precipitated with $\\ce{Na3PO4}$. By this time one half of the $\\ce{Fe^2+}$ had been oxidised to $\\ce{Fe^3+}$, so both $\\ce{Fe3(PO4)2}$ and $\\ce{FePO4}$ formed. Calculate the total mass of the precipitate in its anhydrous form.',
        reference: [
          { id: 'nO', label: 'n(Fe₂O₃)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.MO' } },
          { id: 'np', label: 'n(Fe) in the portion', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nO', a: '#1', b: '#2' } },
          { id: 'r', label: 'V/V(portion)', op: 'div', inputs: ['g.V', 'g.Vp'] },
          { id: 'n', label: 'n(Fe) in the water', op: 'mul', inputs: ['n.np', 'n.r'] },
          { id: 'h', label: 'n(Fe²⁺) = n(Fe³⁺)', op: 'scale', inputs: ['n.n'], coef: 0.5 },
          { id: 'n2', label: 'n(Fe₃(PO₄)₂)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.h', a: '#3', b: '#1' } },
          { id: 'm2', label: 'm(Fe₃(PO₄)₂)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.n2', M: 'g.M2' } },
          { id: 'm3', label: 'm(FePO₄)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.h', M: 'g.M3' } },
          { id: 'mt', label: 'm(precipitate)', op: 'add', inputs: ['n.m2', 'n.m3'] },
        ],
        answer: { node: 'mt', label: 'm(precipitate)', unit: 'g' },
        explanation:
          'The water holds 0.0179 mol of iron, half as $\\ce{Fe^2+}$ and half as $\\ce{Fe^3+}$. Three $\\ce{Fe^2+}$ make one $\\ce{Fe3(PO4)2}$, and each $\\ce{Fe^3+}$ makes one $\\ce{FePO4}$.',
        reviewed: false,
        official: { value: 2.4241 },
      },
    ],
  }),
  definePaperProblem({
    year: 1978,
    number: 3,
    title: 'Chromium plating',
    topic: 'electro',
    intro:
      'Chromium plating is usually made by electrolysis of a solution of chromic acid. The object to be plated is the cathode, where chromium(VI) is reduced to the metal. The anode is an alloy that does not react.',
    tasks: [
      {
        id: 'icho-1978-3-1',
        task: '3.1',
        title: 'Charge used to deposit chromium',
        difficulty: 2,
        data: {
          I: { label: 'I', value: 1500, unit: 'A', sig: 4 },
          t: { label: 't', value: 10, unit: 'h', sig: 3 },
          m: { label: 'm(Cr)', value: 0.679, unit: 'kg', sig: 3 },
        },
        masses: { M: 'Cr' },
        text: 'A current of {I} passed through the electrolyte for {t}, and the mass of the cathode increased by {m}. What percentage of the total charge was used to deposit the chromium?',
        reference: [
          { id: 'Q', label: 'Q', formula: 'charge', solveFor: 'Q', inputs: { I: 'g.I', t: 'g.t' } },
          { id: 'nt', label: 'n(e⁻) passed', formula: 'faraday', solveFor: 'n', inputs: { Q: 'n.Q', z: '#1' } },
          { id: 'n', label: 'n(Cr)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.M' } },
          { id: 'ne', label: 'n(e⁻) for Cr', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.n', a: '#1', b: '#6' } },
          { id: 'f', label: 'η(Cr)', op: 'div', inputs: ['n.ne', 'n.nt'] },
        ],
        answer: { node: 'f', label: 'η(Cr)', unit: '%' },
        explanation: 'Each chromium atom takes six electrons, so the metal used 78.4 mol of electrons out of 560 mol.',
        reviewed: false,
        official: { value: 14.0 },
      },
      {
        id: 'icho-1978-3-2b',
        task: '3.2b',
        title: 'Current efficiency for hydrogen',
        difficulty: 3,
        data: {
          e1: { label: 'η(Cr)', value: 14, unit: '%', sig: 3 },
          r: { label: 'V(cathode gas)/V(anode gas)', value: 1.603, unit: '1', sig: 4 },
        },
        text: 'Depositing chromium used {e1} of the charge. Hydrogen was evolved at the cathode and oxygen at the anode, and at the same conditions their volumes were in the ratio $V(\\ce{H2})/V(\\ce{O2}) = {r}$. All the oxygen comes from the overall processes $\\ce{2CrO3 -> 2Cr + 3O2}$ and $\\ce{2H2O -> 2H2 + O2}$. Calculate the percentage of the charge that was used to evolve hydrogen.',
        reference: [
          { id: 'a', label: 'ratio × η(Cr)', op: 'mul', inputs: ['g.r', 'g.e1'] },
          { id: 'b', label: '2 − ratio', op: 'sub', inputs: ['#2', 'g.r'] },
          { id: 'e2', label: 'η(H₂)', op: 'div', inputs: ['n.a', 'n.b'] },
        ],
        answer: { node: 'e2', label: 'η(H₂)', unit: '%' },
        misconceptions: [
          {
            reference: [{ id: 'e2', op: 'sum', inputs: ['#1', 'g.e1'], coefs: [1, -1] }],
            answer: 'e2',
            message: 'Not all the remaining charge evolves hydrogen: with that, the gas ratio would not be 1.603.',
          },
        ],
        explanation:
          'Hydrogen takes 2 electrons per molecule and oxygen 4, so $n(\\ce{H2}) = \\frac{Q\\eta_2}{2F}$ and $n(\\ce{O2}) = \\frac{Q(\\eta_1 + \\eta_2)}{4F}$. Their ratio, $\\frac{2\\eta_2}{\\eta_1 + \\eta_2}$, is 1.603. The rest of the charge is lost in a cycle: chromium(VI) is reduced only to $\\ce{Cr^3+}$, which is oxidised back at the anode.',
        reviewed: false,
        official: { value: 56.5 },
      },
      {
        id: 'icho-1978-3-2a',
        task: '3.2a',
        title: 'Volume of hydrogen',
        difficulty: 2,
        data: {
          I: { label: 'I', value: 1500, unit: 'A', sig: 4 },
          t: { label: 't', value: 10, unit: 'h', sig: 3 },
          e: { label: 'η(H₂)', value: 56.5, unit: '%', sig: 3 },
          Vm: { label: 'V_m', value: 22.41, unit: 'dm3 per mol', sig: 4 },
        },
        text: 'A current of {I} passed through the electrolyte for {t}, and {e} of the charge was used to evolve hydrogen. Calculate the volume of hydrogen at standard temperature and pressure (molar volume {Vm}).',
        reference: [
          { id: 'Q', label: 'Q', formula: 'charge', solveFor: 'Q', inputs: { I: 'g.I', t: 'g.t' } },
          { id: 'q', label: 'charge for H₂', op: 'mul', inputs: ['n.Q', 'g.e'] },
          { id: 'n', label: 'n(H₂)', formula: 'faraday', solveFor: 'n', inputs: { Q: 'n.q', z: '#2' } },
          { id: 'V', label: 'V(H₂)', op: 'mul', inputs: ['n.n', 'g.Vm'] },
        ],
        answer: { node: 'V', label: 'V(H₂)', unit: 'dm3' },
        explanation:
          'Each molecule of $\\ce{H2}$ takes two electrons, so 560 mol of electrons at 56.5% efficiency gives 158 mol of hydrogen.',
        reviewed: false,
        official: { value: 3543 },
      },
    ],
  }),
  definePaperProblem({
    year: 1978,
    number: 4,
    title: 'Heating ethane',
    topic: 'equilibrium',
    intro:
      'A vessel of $5.0\\,\\mathrm{dm^3}$ was filled with ethane at $300\\,\\mathrm{K}$ and normal pressure, sealed and heated. At high temperatures the measured pressure was higher than the ideal gas law predicts, because ethane decomposes: $\\ce{C2H6 <=> C2H4 + H2}$.',
    tasks: [
      {
        id: 'icho-1978-4-1',
        task: '4.1',
        title: 'Pressure without decomposition',
        topic: 'other',
        difficulty: 1,
        data: {
          p1: { label: 'p at T₁', value: 101.325, unit: 'kPa', sig: 6 },
          T1: { label: 'T₁', value: 300, unit: 'K', sig: 3 },
          T2: { label: 'T₂', value: 1000, unit: 'K', sig: 4 },
        },
        text: "The pressure in the sealed vessel was {p1} at {T1}. Calculate the pressure $p'$ the ethane would have at {T2} according to the ideal gas law, if none of it decomposed.",
        reference: [
          { id: 'r', label: 'T₂/T₁', op: 'div', inputs: ['g.T2', 'g.T1'] },
          { id: 'p', label: "p'", op: 'mul', inputs: ['g.p1', 'n.r'] },
        ],
        answer: { node: 'p', label: "p'", unit: 'kPa' },
        explanation: 'At constant volume and amount, the pressure is proportional to the temperature in kelvin.',
        reviewed: false,
        official: { value: 337.412 },
      },
      {
        id: 'icho-1978-4-4a',
        task: '4.4a',
        title: 'Degree of conversion at 1000 K',
        difficulty: 2,
        data: {
          p: { label: 'p, measured', value: 500.748, unit: 'kPa', sig: 6 },
          pi: { label: "p', calculated", value: 337.412, unit: 'kPa', sig: 6 },
        },
        text: "At $1000\\,\\mathrm{K}$ the measured pressure in the vessel is $p = {p}$. Without decomposition it would be $p' = {pi}$. Calculate the degree of conversion of ethane, $\\alpha$.",
        reference: [
          { id: 'd', label: "p − p'", op: 'sub', inputs: ['g.p', 'g.pi'] },
          { id: 'a', label: 'α', op: 'div', inputs: ['n.d', 'g.pi'] },
        ],
        answer: { node: 'a', label: 'α', unit: '1' },
        misconceptions: [
          {
            reference: [
              { id: 'd', op: 'sub', inputs: ['g.p', 'g.pi'] },
              { id: 'a', op: 'div', inputs: ['n.d', 'g.p'] },
            ],
            answer: 'a',
            message: "Divide by $p'$, which stands for the ethane at the start, not by the measured pressure.",
          },
        ],
        explanation:
          "One mole of ethane becomes $1 - \\alpha$ of ethane, $\\alpha$ of ethene and $\\alpha$ of hydrogen: $1 + \\alpha$ in all. So $p = p'(1 + \\alpha)$.",
        reviewed: false,
        official: { value: 0.484 },
      },
      {
        id: 'icho-1978-4-4b',
        task: '4.4b',
        title: 'Equilibrium constant at 1000 K',
        difficulty: 2,
        data: {
          a: { label: 'α', value: 0.484, unit: '1', sig: 3 },
          pi: { label: "p'", value: 337.412, unit: 'kPa', sig: 6 },
        },
        text: "At $1000\\,\\mathrm{K}$ the degree of conversion of ethane is $\\alpha = {a}$, and the pressure without decomposition would be $p' = {pi}$. Calculate the equilibrium constant $K_p$ in kPa.",
        reference: [
          { id: 'px', label: 'p(C₂H₄) = p(H₂)', op: 'mul', inputs: ['g.a', 'g.pi'] },
          { id: 'pe', label: 'p(C₂H₆)', op: 'sub', inputs: ['g.pi', 'n.px'] },
          { id: 'p2', label: 'p(C₂H₄)p(H₂)', op: 'pow', inputs: ['n.px'], exponent: 2 },
          { id: 'K', label: 'Kₚ', op: 'div', inputs: ['n.p2', 'n.pe'] },
        ],
        answer: { node: 'K', label: 'Kₚ', unit: 'kPa' },
        explanation:
          "The partial pressures are $\\alpha p'$ for ethene, $\\alpha p'$ for hydrogen and $(1 - \\alpha)p'$ for ethane, so $K_p = \\frac{\\alpha^2 p'}{1 - \\alpha}$.",
        reviewed: false,
        official: { value: 153.18 },
      },
      {
        id: 'icho-1978-4-5',
        task: '4.5',
        title: 'Mean enthalpy of reaction',
        topic: 'thermo',
        difficulty: 2,
        data: {
          K1: { label: 'Kₚ at T₁', value: 0.146, unit: 'kPa', sig: 3 },
          T1: { label: 'T₁', value: 800, unit: 'K', sig: 3 },
          K2: { label: 'Kₚ at T₂', value: 153.18, unit: 'kPa', sig: 5 },
          T2: { label: 'T₂', value: 1000, unit: 'K', sig: 4 },
        },
        text: "The equilibrium constant $K_p$ is {K1} at {T1} and {K2} at {T2}. Use van 't Hoff's equation to calculate the mean value of $\\Delta H$ for the reaction in this temperature range.",
        reference: [
          { id: 'r', label: 'K₂/K₁', op: 'div', inputs: ['g.K2', 'g.K1'] },
          { id: 'l', label: 'ln(K₂/K₁)', op: 'ln', inputs: ['n.r'] },
          { id: 'i1', label: '1/T₁', op: 'div', inputs: ['#1', 'g.T1'] },
          { id: 'i2', label: '1/T₂', op: 'div', inputs: ['#1', 'g.T2'] },
          { id: 'd', label: '1/T₁ − 1/T₂', op: 'sub', inputs: ['n.i1', 'n.i2'] },
          { id: 'q', label: 'R ln(K₂/K₁)', op: 'mul', inputs: ['c.R', 'n.l'] },
          { id: 'dH', label: 'ΔH', op: 'div', inputs: ['n.q', 'n.d'] },
        ],
        answer: { node: 'dH', label: 'ΔH', unit: 'kJ/mol' },
        explanation:
          '$\\ln\\frac{K_2}{K_1} = \\frac{\\Delta H}{R}\\left(\\frac{1}{T_1} - \\frac{1}{T_2}\\right)$. The units of $K_p$ cancel in the ratio. $K_p$ rises with temperature, so the reaction is endothermic.',
        reviewed: false,
        official: { value: 231.36 },
      },
    ],
  }),
  definePaperProblem({
    year: 1978,
    number: 5,
    title: 'A compound from coal tar',
    topic: 'stoich',
    intro:
      'A liquid X from coal tar was treated with ozone, and the ozonides were hydrolysed. Mild oxidation of one of the products gave an acid, G. In acidic solution, permanganate oxidises G to carbon dioxide, and 2 mol of $\\ce{MnO4-}$ reacts with 5 mol of G.',
    tasks: [
      {
        id: 'icho-1978-5-1',
        task: '5.1',
        title: 'Carbon atoms in a molecule of X',
        difficulty: 2,
        data: {
          m: { label: 'm(X)', value: 1.06, unit: 'g', sig: 3 },
          mW: { label: 'm(H₂O)', value: 0.9, unit: 'g', sig: 2 },
          mC: { label: 'm(CO₂)', value: 3.52, unit: 'g', sig: 3 },
          d: { label: 'density relative to N₂', value: 3.79, unit: '1', sig: 3 },
        },
        masses: { MN: 'N2', MC: 'CO2' },
        text: 'Burning {m} of X produced {mW} of water and {mC} of carbon dioxide. The vapour of X is {d} times as dense as nitrogen. How many carbon atoms are there in a molecule of X?',
        reference: [
          { id: 'M', label: 'M(X)', op: 'mul', inputs: ['g.d', 'g.MN'] },
          { id: 'n', label: 'n(X)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'n.M' } },
          { id: 'c', label: 'n(CO₂) = n(C)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mC', M: 'g.MC' } },
          { id: 'r', label: 'n(C)/n(X)', op: 'div', inputs: ['n.c', 'n.n'] },
        ],
        answer: { node: 'r', label: 'C atoms', unit: '1' },
        explanation:
          'At the same temperature and pressure, densities of gases are in the ratio of their molar masses, so X has a molar mass of about $106\\,\\mathrm{g\\,mol^{-1}}$. In the same way the water gives 10 hydrogen atoms, so X is $\\ce{C8H10}$.',
        reviewed: false,
        official: { value: 8 },
      },
      {
        id: 'icho-1978-5-6',
        task: '5.6',
        title: 'Molar mass of G',
        difficulty: 2,
        data: {
          m: { label: 'm(G)', value: 0.288, unit: 'g', sig: 3 },
          V: { label: 'V(KMnO₄)', value: 25.6, unit: 'cm3', sig: 3 },
          c: { label: 'c(KMnO₄)', value: 0.05, unit: 'mol/dm3', sig: 1 },
        },
        text: 'A pure anhydrous sample of {m} of G was dissolved in dilute $\\ce{H2SO4}$ and titrated with {c} $\\ce{KMnO4}$ solution, of which {V} was needed. Calculate the molar mass of G.',
        reference: [
          { id: 'nK', label: 'n(KMnO₄)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.c', V: 'g.V' } },
          { id: 'n', label: 'n(G)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nK', a: '#2', b: '#5' } },
          { id: 'M', label: 'M(G)', formula: 'moles-mass', solveFor: 'M', inputs: { m: 'g.m', n: 'n.n' } },
        ],
        answer: { node: 'M', label: 'M(G)', unit: 'g/mol' },
        explanation:
          'The amount of G is $\\frac{5}{2}n(\\ce{KMnO4}) = 0.0032\\,\\mathrm{mol}$. A molar mass of $90\\,\\mathrm{g\\,mol^{-1}}$ fits oxalic acid, $\\ce{(COOH)2}$.',
        reviewed: false,
        official: { value: 90 },
      },
    ],
  }),
];

export default papers;
