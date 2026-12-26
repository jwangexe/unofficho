import type { GraphNode } from '@/engine/graph';
import { definePaperProblem, type PaperDatum, type PaperProblem } from '@/engine/paper';

/** From the constants sheet of the paper; it is not one of the app's constants. */
const ELECTRON: PaperDatum = { label: 'mₑ', value: 9.1093e-31, unit: 'kg', sig: 5 };

/** h²/8mₑ, the factor in every particle-in-a-box energy. */
const BOX_FACTOR: GraphNode[] = [
  { id: 'h2', label: 'h²', op: 'pow', inputs: ['c.h'], exponent: 2 },
  { id: 'h2m', label: 'h²/mₑ', op: 'div', inputs: ['n.h2', 'g.me'] },
  { id: 'k', label: 'h²/8mₑ', op: 'scale', inputs: ['n.h2m'], coef: 1 / 8 },
];

const BOX_1D =
  'Although it is highly unrealistic, assume that the conjugated segment is linear and treat it with the particle in a one-dimensional box model. The energies of the levels of an electron in the box are $E_n = \\dfrac{n^2h^2}{8m_\\mathrm{e}L^2}$, where $n = 1, 2, 3, \\ldots$ and $L$ is the box length.';
const BOX_LENGTH =
  ' The length of the box can be approximated as $L = {d} \\times n_\\mathrm{C}$, where $n_\\mathrm{C} = {nC}$ is the number of carbon atoms in the conjugated segment. The mass of the electron is $m_\\mathrm{e} = {me}$.';
const BOX_1D_DATA: Record<string, PaperDatum> = {
  d: { label: 'length per C', value: 0.14, unit: 'nm', sig: 3 },
  nC: { label: 'n(C)', value: 22, unit: '1', sig: 2 },
  me: ELECTRON,
};
const E1_STEPS: GraphNode[] = [
  { id: 'L', label: 'L', op: 'mul', inputs: ['g.d', 'g.nC'] },
  { id: 'L2', label: 'L²', op: 'pow', inputs: ['n.L'], exponent: 2 },
  ...BOX_FACTOR,
  { id: 'E1', label: 'E₁', op: 'div', inputs: ['n.k', 'n.L2'] },
];

const BOX_2D =
  'Now assume that the conjugated bonds are all-trans to each other, and study the motion of the $\\pi$-electrons in a two-dimensional rectangular box. Its energy levels are $E_{n_x,n_y} = \\left[\\dfrac{n_x^2}{L_x^2} + \\dfrac{n_y^2}{L_y^2}\\right]\\dfrac{h^2}{8m_\\mathrm{e}}$, where $n_x$ and $n_y$ are positive integers. ';
const BOX_2D_SIZE = 'The dimensions are $L_x = {Lx}$ and $L_y = {Ly}$, and the mass of the electron is $m_\\mathrm{e} = {me}$. ';
const BOX_2D_DATA: Record<string, PaperDatum> = {
  Lx: { label: 'L_x', value: 2.6, unit: 'nm', sig: 3 },
  Ly: { label: 'L_y', value: 0.3, unit: 'nm', sig: 2 },
  me: ELECTRON,
};
/** E(nx, 1) in the two-dimensional box. */
const box2D = (nx: number): GraphNode[] => [
  ...BOX_FACTOR,
  { id: 'ix', label: '1/L_x²', op: 'pow', inputs: ['g.Lx'], exponent: -2 },
  { id: 'iy', label: '1/L_y²', op: 'pow', inputs: ['g.Ly'], exponent: -2 },
  { id: 's', label: 'n_x²/L_x² + n_y²/L_y²', op: 'sum', inputs: ['n.ix', 'n.iy'], coefs: [nx ** 2, 1] },
  { id: 'E', label: `E(${nx},1)`, op: 'mul', inputs: ['n.s', 'n.k'] },
];

const COMBUSTION =
  'Interstellar journeys can be done by using diborane as rocket fuel. Its combustion is $\\ce{B2H6(g) + 3O2(g) -> B2O3(s) + 3H2O(g)}$. ';
const KP_TEXT =
  COMBUSTION +
  'The reaction was carried out in a closed container ({V}). At {T} the equilibrium amounts were {nB} of $\\ce{B2H6(g)}$ and {nW} of $\\ce{H2O(g)}$. The partial pressure of $\\ce{O2(g)}$ was kept constant at {pO}. All the gases behave as ideal gases. Calculate $K_p$ (the pressure based equilibrium constant, with a standard pressure of $1\\ \\mathrm{bar}$) at this temperature.';
const kpData = (T: number, nB: number): Record<string, PaperDatum> => ({
  V: { label: 'V', value: 100, unit: 'dm3', sig: 3 },
  T: { label: 'T', value: T, unit: 'K', sig: 4 },
  nB: { label: 'n(B₂H₆)', value: nB, unit: 'mol', sig: 2 },
  nW: { label: 'n(H₂O)', value: 0.2, unit: 'mol', sig: 2 },
  pO: { label: 'p(O₂)', value: 1, unit: 'bar', sig: 1 },
});
const KP_STEPS: GraphNode[] = [
  { id: 'pB', label: 'p(B₂H₆)', formula: 'ideal-gas', solveFor: 'p', inputs: { n: 'g.nB', V: 'g.V', T: 'g.T' } },
  { id: 'pW', label: 'p(H₂O)', formula: 'ideal-gas', solveFor: 'p', inputs: { n: 'g.nW', V: 'g.V', T: 'g.T' } },
  {
    id: 'K',
    label: 'Kp',
    formula: 'kp-std',
    solveFor: 'K',
    inputs: { nu1: '#-1', X1: 'n.pB', nu2: '#-3', X2: 'g.pO', nu3: '#3', X3: 'n.pW' },
  },
];

const TWO_G_TEXT =
  COMBUSTION +
  'Its standard Gibbs energy change $\\Delta_\\mathrm{r}G^\\circ$ was found from $K_p$ to be {G1} at {T1} and {G2} at {T2}. Assume that $\\Delta_\\mathrm{r}S^\\circ$ and $\\Delta_\\mathrm{r}H^\\circ$ are independent of temperature. ';
const TWO_G: Record<string, PaperDatum> = {
  G1: { label: 'ΔrG°(T₁)', value: -10.956, unit: 'kJ/mol', sig: 5 },
  T1: { label: 'T₁', value: 8930, unit: 'K', sig: 4 },
  G2: { label: 'ΔrG°(T₂)', value: 6.488, unit: 'kJ/mol', sig: 4 },
  T2: { label: 'T₂', value: 9005, unit: 'K', sig: 4 },
};
const S_STEPS: GraphNode[] = [
  { id: 'dG', label: 'ΔrG°(T₁) − ΔrG°(T₂)', op: 'sub', inputs: ['g.G1', 'g.G2'] },
  { id: 'dT', label: 'T₂ − T₁', op: 'sub', inputs: ['g.T2', 'g.T1'] },
  { id: 'S', label: 'ΔrS°', op: 'div', inputs: ['n.dG', 'n.dT'] },
];
const H_STEPS: GraphNode[] = [
  ...S_STEPS,
  { id: 'H', label: 'ΔrH°', formula: 'gibbs', solveFor: 'dH', inputs: { dG: 'g.G1', T: 'g.T1', dS: 'n.S' } },
];

/** 52nd IChO, Istanbul 2020 (remote): the calculation tasks of the theoretical paper, adapted from Volume 5 (see CONTENT.md). */
const papers: PaperProblem[] = [
  definePaperProblem({
    year: 2020,
    number: 5,
    title: 'Konya, carrot, beta-carotene, vitamin A, immune system, vision',
    topic: 'other',
    intro:
      'Konya provides 65% of the carrot production of Turkey. Carrot is an important source of $\\beta$-carotene, a red-orange pigment that is converted to vitamin A in the body. $\\beta$-Carotene has an extended polyene chain of 22 carbon atoms, C1 to C22. It is a conjugated $\\pi$-system, having alternating single and double bonds, with 22 $\\pi$-electrons. Its experimental maximum absorption wavelength is 455 nm. To a crude approximation, the electrons in the C-$2p_z$ orbitals are assumed to move along the entire molecule without interacting with each other, like independent particles confined in a box.',
    tasks: [
      {
        id: 'icho-2020-5-2a',
        task: '5.2a',
        title: 'Lowest energy level in a one-dimensional box',
        difficulty: 2,
        data: BOX_1D_DATA,
        text: BOX_1D + BOX_LENGTH + ' Calculate the energy (in J) of the lowest energy level.',
        reference: E1_STEPS,
        answer: { node: 'E1', label: 'E₁', unit: 'J' },
        explanation:
          'The box is $22 \\times 0.140 = 3.08$ nm long. Putting $n = 1$ into the energy expression, with the length in metres, gives the lowest level.',
        reviewed: false,
        official: { value: 6.351e-21 },
      },
      {
        id: 'icho-2020-5-2b',
        task: '5.2b',
        title: 'Second energy level in a one-dimensional box',
        difficulty: 2,
        data: BOX_1D_DATA,
        text: BOX_1D + BOX_LENGTH + ' Calculate the energy (in J) of the second lowest energy level.',
        reference: [...E1_STEPS, { id: 'E2', label: 'E₂', op: 'scale', inputs: ['n.E1'], coef: 2 ** 2 }],
        answer: { node: 'E2', label: 'E₂', unit: 'J' },
        misconceptions: [
          {
            reference: [...E1_STEPS, { id: 'E2', op: 'scale', inputs: ['n.E1'], coef: 2 }],
            answer: 'E2',
            message: 'The energy depends on n², not on n, so the second level is not simply twice the first.',
          },
        ],
        explanation:
          'The energy is proportional to $n^2$, so the second level ($n = 2$) has four times the energy of the first. The box length is $22 \\times 0.140 = 3.08$ nm.',
        reviewed: false,
        official: { value: 2.54e-20 },
      },
      {
        id: 'icho-2020-5-5',
        task: '5.5',
        title: 'Total π-energy of the molecule',
        difficulty: 2,
        data: { E1: { label: 'E₁', value: 6.351e-21, unit: 'J', sig: 4 } },
        text:
          BOX_1D +
          ' For this molecule the lowest level has the energy $E_1 = {E1}$. What is the total $\\pi$-energy (in J) of the molecule?',
        reference: [
          {
            id: 'E',
            label: 'E(total)',
            op: 'scale',
            inputs: ['g.E1'],
            coef: 2 * (1 + 4 + 9 + 16 + 25 + 36 + 49 + 64 + 81 + 100 + 121),
          },
        ],
        answer: { node: 'E', label: 'E(total)', unit: 'J' },
        misconceptions: [
          {
            reference: [{ id: 'E', op: 'scale', inputs: ['g.E1'], coef: 1 + 4 + 9 + 16 + 25 + 36 + 49 + 64 + 81 + 100 + 121 }],
            answer: 'E',
            message: 'Each occupied level holds two electrons, so every level counts twice.',
          },
        ],
        explanation:
          'The 22 $\\pi$-electrons fill the lowest 11 levels in pairs. Level $n$ has the energy $n^2E_1$, so the total is $2(1^2 + 2^2 + \\ldots + 11^2)E_1 = 1012E_1$.',
        reviewed: false,
        official: { value: 6.427e-18 },
      },
      {
        id: 'icho-2020-5-6',
        task: '5.6',
        title: 'Transition wavelength in a one-dimensional box',
        difficulty: 2,
        data: { E1: { label: 'E₁', value: 6.351e-21, unit: 'J', sig: 4 } },
        text:
          BOX_1D +
          ' For this molecule the lowest level has the energy $E_1 = {E1}$. Calculate the wavelength (in nm) at which the transition between the highest occupied and lowest unoccupied energy levels occurs.',
        reference: [
          { id: 'dE', label: 'ΔE = E₁₂ − E₁₁', op: 'scale', inputs: ['g.E1'], coef: 12 ** 2 - 11 ** 2 },
          { id: 'lam', label: 'λ', formula: 'photon-wavelength', solveFor: 'lambda', inputs: { E: 'n.dE' } },
        ],
        answer: { node: 'lam', label: 'λ', unit: 'nm' },
        misconceptions: [
          {
            reference: [
              { id: 'dE', op: 'scale', inputs: ['g.E1'], coef: 23 ** 2 - 22 ** 2 },
              { id: 'lam', formula: 'photon-wavelength', solveFor: 'lambda', inputs: { E: 'n.dE' } },
            ],
            answer: 'lam',
            message: 'That puts one electron in each level. The 22 electrons go in pairs, so the highest occupied level is n = 11.',
          },
        ],
        explanation:
          'With 22 electrons in pairs, the highest occupied level is $n = 11$ and the lowest unoccupied is $n = 12$. The gap is $(12^2 - 11^2)E_1 = 23E_1$, and $\\lambda = hc/\\Delta E$.',
        reviewed: false,
        official: { value: 1360 },
      },
      {
        id: 'icho-2020-5-7a',
        task: '5.7a',
        title: 'Highest occupied level in a two-dimensional box',
        difficulty: 3,
        data: BOX_2D_DATA,
        text: BOX_2D + BOX_2D_SIZE + 'Calculate the energy (in J) of the highest occupied energy level.',
        reference: box2D(11),
        answer: { node: 'E', label: 'E(HOMO)', unit: 'J' },
        explanation:
          'The box is so narrow that every level with $n_y = 2$ lies above $n_x = 11$, $n_y = 1$. The 22 electrons therefore fill $n_x = 1$ to 11, all with $n_y = 1$, and the highest occupied level is $E_{11,1}$.',
        reviewed: false,
        official: { value: 17.48e-19 },
      },
      {
        id: 'icho-2020-5-7b',
        task: '5.7b',
        title: 'Lowest unoccupied level in a two-dimensional box',
        difficulty: 3,
        data: BOX_2D_DATA,
        text: BOX_2D + BOX_2D_SIZE + 'Calculate the energy (in J) of the lowest unoccupied energy level.',
        reference: box2D(12),
        answer: { node: 'E', label: 'E(LUMO)', unit: 'J' },
        explanation:
          'The 22 electrons fill $n_x = 1$ to 11 with $n_y = 1$. The next level up is $n_x = 12$, $n_y = 1$, which is still below the first level with $n_y = 2$, so the lowest unoccupied level is $E_{12,1}$.',
        reviewed: false,
        official: { value: 19.53e-19 },
      },
      {
        id: 'icho-2020-5-7c',
        task: '5.7c',
        title: 'Transition wavelength in a two-dimensional box',
        difficulty: 3,
        data: BOX_2D_DATA,
        text:
          BOX_2D +
          BOX_2D_SIZE +
          'Calculate the wavelength (in nm) at which the transition between the highest occupied and the lowest unoccupied energy levels occurs.',
        reference: [
          ...BOX_FACTOR,
          { id: 'ix', label: '1/L_x²', op: 'pow', inputs: ['g.Lx'], exponent: -2 },
          { id: 's', label: '(12² − 11²)/L_x²', op: 'scale', inputs: ['n.ix'], coef: 12 ** 2 - 11 ** 2 },
          { id: 'dE', label: 'ΔE', op: 'mul', inputs: ['n.s', 'n.k'] },
          { id: 'lam', label: 'λ', formula: 'photon-wavelength', solveFor: 'lambda', inputs: { E: 'n.dE' } },
        ],
        answer: { node: 'lam', label: 'λ', unit: 'nm' },
        explanation:
          'The transition is from $n_x = 11$ to $n_x = 12$, both with $n_y = 1$, so the $L_y$ terms cancel. The gap is $\\Delta E = 23h^2/(8m_\\mathrm{e}L_x^2)$, and $\\lambda = hc/\\Delta E$.',
        reviewed: false,
        official: { value: 969 },
      },
      {
        id: 'icho-2020-5-8',
        task: '5.8',
        title: 'Box length that matches the experiment',
        difficulty: 3,
        data: {
          lam: { label: 'λmax', value: 455, unit: 'nm', sig: 3 },
          Ly: { label: 'L_y', value: 0.3, unit: 'nm', sig: 2 },
          me: ELECTRON,
        },
        text:
          BOX_2D +
          'With $L_x = 2.60\\ \\mathrm{nm}$, the highest occupied level has $n_x = 11$, $n_y = 1$ and the lowest unoccupied level has $n_x = 12$, $n_y = 1$. What should be the $L_x$ value (in nm) in order for the molecule to absorb light at the experimental $\\lambda_\\mathrm{max} = {lam}$ if $L_y$ is kept constant at {Ly}? Assume that these quantum numbers stay the same. The mass of the electron is $m_\\mathrm{e} = {me}$.',
        reference: [
          { id: 'dE', label: 'ΔE', formula: 'photon-wavelength', solveFor: 'E', inputs: { lambda: 'g.lam' } },
          ...BOX_FACTOR,
          { id: 'k23', label: '(12² − 11²)h²/8mₑ', op: 'scale', inputs: ['n.k'], coef: 12 ** 2 - 11 ** 2 },
          { id: 'L2', label: 'L_x²', op: 'div', inputs: ['n.k23', 'n.dE'] },
          { id: 'L', label: 'L_x', op: 'pow', inputs: ['n.L2'], exponent: 0.5 },
        ],
        answer: { node: 'L', label: 'L_x', unit: 'nm' },
        explanation:
          'The photon energy $hc/\\lambda$ must equal the gap, $23h^2/(8m_\\mathrm{e}L_x^2)$; the $L_y$ terms cancel. Rearranging gives $L_x^2$, and its square root is the box length.',
        reviewed: false,
        official: { value: 1.782 },
      },
    ],
  }),

  definePaperProblem({
    year: 2020,
    number: 6,
    title: 'Thermodynamics through an interstellar journey',
    topic: 'thermo',
    intro:
      'In a hypothetical universe, an unknown amount of diborane reacts: $\\ce{B2H6(g) + 6H2O(l) -> 2H3BO3(s) + 6H2(g)}$. The $\\ce{H3BO3(s)}$ obtained is completely sublimed, using the work released by one cycle of an ideal heat engine. One mole of monatomic perfect gas flows through the cycle. $\\mathrm{A \\to B}$: isothermal reversible expansion at $T_\\mathrm{H}$, receiving heat $q_\\mathrm{H}$ from a hot source. $\\mathrm{B \\to D}$: reversible adiabatic expansion. $\\mathrm{D \\to C}$: isothermal reversible compression at $T_\\mathrm{C}$, releasing heat $q_\\mathrm{C}$ to a cold sink. $\\mathrm{C \\to A}$: reversible adiabatic compression. After the heat transfers, the remaining energy is released as work ($w$). Also, $\\dfrac{|q_\\mathrm{H}|}{|q_\\mathrm{C}|} = \\dfrac{T_\\mathrm{H}}{T_\\mathrm{C}}$.',
    tasks: [
      {
        id: 'icho-2020-6-1',
        task: '6.1',
        title: 'Enthalpy of sublimation of boric acid',
        difficulty: 2,
        data: {
          H1: { label: 'ΔrH(1)', value: -1326, unit: 'kJ/mol', sig: 4 },
          H2: { label: 'ΔrH(2)', value: -112.5, unit: 'kJ/mol', sig: 4 },
          H3: { label: 'ΔrH(3)', value: -493.4, unit: 'kJ/mol', sig: 4 },
          H4: { label: 'ΔrH(4)', value: -92.3, unit: 'kJ/mol', sig: 3 },
        },
        text: 'You are provided with the changes in enthalpy of the following reactions at 300 K. (1) $\\ce{B2H6(g) + 6Cl2(g) -> 2BCl3(g) + 6HCl(g)}$, $\\Delta_\\mathrm{r}H(1) = {H1}$. (2) $\\ce{BCl3(g) + 3H2O(l) -> H3BO3(g) + 3HCl(g)}$, $\\Delta_\\mathrm{r}H(2) = {H2}$. (3) $\\ce{B2H6(g) + 6H2O(l) -> 2H3BO3(s) + 6H2(g)}$, $\\Delta_\\mathrm{r}H(3) = {H3}$. (4) $\\ce{1/2H2(g) + 1/2Cl2(g) -> HCl(g)}$, $\\Delta_\\mathrm{r}H(4) = {H4}$. Calculate the molar enthalpy of sublimation (in kJ $\\mathrm{mol^{-1}}$) for $\\ce{H3BO3}$ at 300 K.',
        reference: [
          { id: 'two', label: '2ΔsubH', op: 'sum', inputs: ['g.H1', 'g.H2', 'g.H3', 'g.H4'], coefs: [1, 2, -1, -12] },
          { id: 'Hs', label: 'ΔsubH', op: 'scale', inputs: ['n.two'], coef: 1 / 2 },
        ],
        answer: { node: 'Hs', label: 'ΔsubH(H₃BO₃)', unit: 'kJ/mol' },
        misconceptions: [
          {
            reference: [{ id: 'two', op: 'sum', inputs: ['g.H1', 'g.H2', 'g.H3', 'g.H4'], coefs: [1, 2, -1, -12] }],
            answer: 'two',
            message: 'That is for subliming 2 mol of H₃BO₃, as the combined equation makes two.',
          },
        ],
        explanation:
          'Adding (1) and twice (2), then taking away (3) and twelve times (4), leaves $\\ce{2H3BO3(s) -> 2H3BO3(g)}$. The same combination of the enthalpy changes gives twice the enthalpy of sublimation, so halve it.',
        reviewed: false,
        official: { value: 25 },
      },
      {
        id: 'icho-2020-6-2a',
        task: '6.2a',
        title: 'Internal energy change of reaction (2)',
        difficulty: 2,
        data: {
          H: { label: 'ΔrH(2)', value: -112.5, unit: 'kJ/mol', sig: 4 },
          T: { label: 'T', value: 300, unit: 'K', sig: 3 },
        },
        text: 'For the reaction $\\ce{BCl3(g) + 3H2O(l) -> H3BO3(g) + 3HCl(g)}$, $\\Delta_\\mathrm{r}H = {H}$ at {T}. Calculate $\\Delta_\\mathrm{r}U$ (internal energy) in kJ $\\mathrm{mol^{-1}}$ at this temperature. Assume ideal gas behaviour for each gaseous species.',
        reference: [{ id: 'U', label: 'ΔrU(2)', formula: 'dh-du', solveFor: 'dU', inputs: { dH: 'g.H', dn: '#3', T: 'g.T' } }],
        answer: { node: 'U', label: 'ΔrU(2)', unit: 'kJ/mol' },
        misconceptions: [
          {
            reference: [{ id: 'U', formula: 'dh-du', solveFor: 'dU', inputs: { dH: 'g.H', dn: '#-3', T: 'g.T' } }],
            answer: 'U',
            message: 'The sign of the gas term is reversed: ΔH = ΔU + Δn(gas)RT, and the amount of gas increases here.',
          },
        ],
        explanation:
          'One mole of gas becomes four, as the water is a liquid, so $\\Delta n_\\mathrm{gas} = 3$. Then $\\Delta U = \\Delta H - \\Delta n_\\mathrm{gas}RT$, where $RT = 2.494$ kJ $\\mathrm{mol^{-1}}$ at 300 K.',
        reviewed: false,
        official: { value: -120 },
      },
      {
        id: 'icho-2020-6-3a',
        task: '6.3a',
        title: 'Work produced by the heat engine',
        difficulty: 1,
        data: {
          qH: { label: 'q_H', value: 250, unit: 'J', sig: 3 },
          TH: { label: 'T_H', value: 1000, unit: 'K', sig: 4 },
          TC: { label: 'T_C', value: 300, unit: 'K', sig: 3 },
        },
        text: 'In the step $\\mathrm{A \\to B}$ the gas receives {qH} by heat transfer ($q_\\mathrm{H}$) at a temperature of {TH} ($T_\\mathrm{H}$). The step $\\mathrm{D \\to C}$ takes place at {TC} ($T_\\mathrm{C}$). Calculate the amount of overall work produced by the heat engine ($|w|$) in J.',
        reference: [
          { id: 'r', label: 'T_C/T_H', op: 'div', inputs: ['g.TC', 'g.TH'] },
          { id: 'qC', label: '|q_C|', op: 'mul', inputs: ['g.qH', 'n.r'] },
          { id: 'w', label: '|w|', op: 'sub', inputs: ['g.qH', 'n.qC'] },
        ],
        answer: { node: 'w', label: '|w|', unit: 'J' },
        misconceptions: [
          {
            reference: [
              { id: 'r', op: 'div', inputs: ['g.TC', 'g.TH'] },
              { id: 'qC', op: 'mul', inputs: ['g.qH', 'n.r'] },
            ],
            answer: 'qC',
            message: 'That is the heat released to the cold sink. The work is what is left of the heat taken in.',
          },
        ],
        explanation:
          'The heat released to the cold sink is $|q_\\mathrm{C}| = q_\\mathrm{H}T_\\mathrm{C}/T_\\mathrm{H} = 75$ J. The rest of the heat taken in comes out as work.',
        reviewed: false,
        official: { value: 175 },
      },
      {
        id: 'icho-2020-6-3b',
        task: '6.3b',
        title: 'Heat released to the cold sink',
        difficulty: 1,
        data: {
          qH: { label: 'q_H', value: 250, unit: 'J', sig: 3 },
          TH: { label: 'T_H', value: 1000, unit: 'K', sig: 4 },
          TC: { label: 'T_C', value: 300, unit: 'K', sig: 3 },
        },
        text: 'In the step $\\mathrm{A \\to B}$ the gas receives {qH} by heat transfer ($q_\\mathrm{H}$) at a temperature of {TH} ($T_\\mathrm{H}$). The step $\\mathrm{D \\to C}$ takes place at {TC} ($T_\\mathrm{C}$). Calculate the amount of overall heat released to the cold sink ($|q_\\mathrm{C}|$) in J.',
        reference: [
          { id: 'r', label: 'T_C/T_H', op: 'div', inputs: ['g.TC', 'g.TH'] },
          { id: 'qC', label: '|q_C|', op: 'mul', inputs: ['g.qH', 'n.r'] },
        ],
        answer: { node: 'qC', label: '|q_C|', unit: 'J' },
        explanation:
          'In a reversible cycle the heats exchanged are in the same ratio as the temperatures of the two isothermal steps, so $|q_\\mathrm{C}| = q_\\mathrm{H}T_\\mathrm{C}/T_\\mathrm{H}$.',
        reviewed: false,
        official: { value: 75 },
      },
      {
        id: 'icho-2020-6-4',
        task: '6.4',
        title: 'Efficiency of the heat engine',
        difficulty: 1,
        data: {
          qH: { label: 'q_H', value: 250, unit: 'J', sig: 3 },
          w: { label: '|w|', value: 175, unit: 'J', sig: 3 },
        },
        text: 'The efficiency of the cycle can be found by the work released by the cycle ($w$) divided by the heat absorbed by the cycle ($q_\\mathrm{H}$). In one cycle the engine absorbs {qH} from the hot source and releases {w} of work. Calculate the efficiency of the heat engine.',
        reference: [{ id: 'e', label: 'efficiency', op: 'div', inputs: ['g.w', 'g.qH'] }],
        answer: { node: 'e', label: 'efficiency', unit: '1' },
        explanation:
          'Dividing the work by the heat absorbed gives the efficiency. It equals $1 - T_\\mathrm{C}/T_\\mathrm{H}$, the most that any engine working between these two temperatures can reach.',
        reviewed: false,
        official: { value: 0.7 },
      },
      {
        id: 'icho-2020-6-5a',
        task: '6.5a',
        title: 'Entropy change of the isothermal expansion',
        difficulty: 1,
        data: {
          qH: { label: 'q_H', value: 250, unit: 'J', sig: 3 },
          TH: { label: 'T_H', value: 1000, unit: 'K', sig: 4 },
        },
        text: 'In the step $\\mathrm{A \\to B}$ the gas receives {qH} by heat transfer at a temperature of {TH}. Calculate the entropy change ($\\Delta S$) for the $\\mathrm{A \\to B}$ process in J $\\mathrm{K^{-1}}$.',
        reference: [{ id: 'S', label: 'ΔS(A→B)', formula: 'entropy-qrev', solveFor: 'dS', inputs: { q: 'g.qH', T: 'g.TH' } }],
        answer: { node: 'S', label: 'ΔS(A→B)', unit: 'J/K' },
        explanation:
          'For a reversible isothermal step the entropy change is the heat divided by the temperature. The gas takes heat in, so its entropy rises.',
        reviewed: false,
        official: { value: 0.25 },
      },
      {
        id: 'icho-2020-6-5b',
        task: '6.5b',
        title: 'Entropy change of the isothermal compression',
        difficulty: 1,
        data: {
          qC: { label: '|q_C|', value: 75, unit: 'J', sig: 2 },
          TC: { label: 'T_C', value: 300, unit: 'K', sig: 3 },
        },
        text: 'In the step $\\mathrm{D \\to C}$ the gas releases {qC} of heat to the cold sink at a temperature of {TC}. Calculate the entropy change ($\\Delta S$) for the $\\mathrm{D \\to C}$ process in J $\\mathrm{K^{-1}}$.',
        reference: [
          { id: 'q', label: 'q(D→C)', op: 'scale', inputs: ['g.qC'], coef: -1 },
          { id: 'S', label: 'ΔS(D→C)', formula: 'entropy-qrev', solveFor: 'dS', inputs: { q: 'n.q', T: 'g.TC' } },
        ],
        answer: { node: 'S', label: 'ΔS(D→C)', unit: 'J/K' },
        misconceptions: [
          {
            reference: [{ id: 'S', formula: 'entropy-qrev', solveFor: 'dS', inputs: { q: 'g.qC', T: 'g.TC' } }],
            answer: 'S',
            message: 'The gas gives out this heat, so q is negative and its entropy falls.',
          },
        ],
        explanation:
          'The gas releases heat, so $q = -75$ J and its entropy falls. This change cancels that of the step $\\mathrm{A \\to B}$, as it must for a reversible cycle.',
        reviewed: false,
        official: { value: -0.25 },
      },
      {
        id: 'icho-2020-6-6a',
        task: '6.6a',
        title: 'Gibbs energy change of the isothermal expansion',
        difficulty: 2,
        data: {
          S: { label: 'ΔS(A→B)', value: 0.25, unit: 'J/K', sig: 2 },
          TH: { label: 'T_H', value: 1000, unit: 'K', sig: 4 },
        },
        text: 'The entropy change of the gas in the $\\mathrm{A \\to B}$ process, at {TH}, is {S}. Calculate the Gibbs energy change ($\\Delta G$) in J for the $\\mathrm{A \\to B}$ process.',
        reference: [{ id: 'G', label: 'ΔG(A→B)', formula: 'gibbs', solveFor: 'dG', inputs: { dH: '#0@J', T: 'g.TH', dS: 'g.S' } }],
        answer: { node: 'G', label: 'ΔG(A→B)', unit: 'J' },
        explanation:
          'The enthalpy of a perfect gas depends only on its temperature, so $\\Delta H = 0$ in an isothermal step. That leaves $\\Delta G = -T\\Delta S$.',
        reviewed: false,
        official: { value: -250 },
      },
      {
        id: 'icho-2020-6-6b',
        task: '6.6b',
        title: 'Gibbs energy change of the isothermal compression',
        difficulty: 2,
        data: {
          S: { label: 'ΔS(D→C)', value: -0.25, unit: 'J/K', sig: 2 },
          TC: { label: 'T_C', value: 300, unit: 'K', sig: 3 },
        },
        text: 'The entropy change of the gas in the $\\mathrm{D \\to C}$ process, at {TC}, is {S}. Calculate the Gibbs energy change ($\\Delta G$) in J for the $\\mathrm{D \\to C}$ process.',
        reference: [{ id: 'G', label: 'ΔG(D→C)', formula: 'gibbs', solveFor: 'dG', inputs: { dH: '#0@J', T: 'g.TC', dS: 'g.S' } }],
        answer: { node: 'G', label: 'ΔG(D→C)', unit: 'J' },
        explanation:
          'The temperature of the perfect gas is constant, so $\\Delta H = 0$ and $\\Delta G = -T\\Delta S$. The entropy change is negative, which makes $\\Delta G$ positive.',
        reviewed: false,
        official: { value: 75 },
      },
      {
        id: 'icho-2020-6-7',
        task: '6.7',
        title: 'Ratio of the pressures at A and B',
        difficulty: 2,
        data: {
          S: { label: 'ΔS(A→B)', value: 0.25, unit: 'J/K', sig: 2 },
          n: { label: 'n(gas)', value: 1, unit: 'mol', sig: 1 },
        },
        text: 'The entropy change of the gas ({n} of perfect gas) in the isothermal step $\\mathrm{A \\to B}$ is {S}. Calculate the ratio of the pressure at point A to the pressure at point B in the cycle.',
        reference: [
          { id: 'nR', label: 'nR', op: 'mul', inputs: ['g.n', 'c.R'] },
          { id: 'x', label: 'ln(V_B/V_A)', op: 'div', inputs: ['g.S', 'n.nR'] },
          { id: 'r', label: 'V_B/V_A = p_A/p_B', op: 'exp', inputs: ['n.x'] },
        ],
        answer: { node: 'r', label: 'p_A/p_B', unit: '1' },
        tolerance: 0.005,
        misconceptions: [
          {
            reference: [
              { id: 'nR', op: 'mul', inputs: ['g.n', 'c.R'] },
              { id: 'x', op: 'div', inputs: ['g.S', 'n.nR'] },
              { id: 'm', op: 'scale', inputs: ['n.x'], coef: -1 },
              { id: 'r', op: 'exp', inputs: ['n.m'] },
            ],
            answer: 'r',
            message: 'That is p(B)/p(A). The gas expands from A to B, so the pressure at A is the higher one.',
          },
        ],
        explanation:
          'For an isothermal change of a perfect gas, $\\Delta S = nR\\ln(V_\\mathrm{B}/V_\\mathrm{A})$. At constant temperature $pV$ is constant, so $p_\\mathrm{A}/p_\\mathrm{B} = V_\\mathrm{B}/V_\\mathrm{A}$.',
        reviewed: false,
        official: { value: 1.03 },
      },
      {
        id: 'icho-2020-6-8',
        task: '6.8',
        title: 'Hydrogen produced for one cycle of the engine',
        difficulty: 2,
        data: {
          w: { label: '|w|', value: 175, unit: 'J', sig: 3 },
          Hs: { label: 'ΔsubH(H₃BO₃)', value: 25, unit: 'kJ/mol', sig: 2 },
        },
        text: 'One cycle of the engine releases {w} of work, which is just enough to sublime all the $\\ce{H3BO3(s)}$ obtained in the reaction $\\ce{B2H6(g) + 6H2O(l) -> 2H3BO3(s) + 6H2(g)}$. The molar enthalpy of sublimation of $\\ce{H3BO3}$ is {Hs}. Calculate the amount of $\\ce{H2(g)}$ (in moles) produced by the reaction for one cycle of the engine.',
        reference: [
          { id: 'nA', label: 'n(H₃BO₃)', op: 'div', inputs: ['g.w', 'g.Hs'] },
          { id: 'nH', label: 'n(H₂)', formula: 'mole-ratio', solveFor: 'nB', inputs: { nA: 'n.nA', a: '#2', b: '#6' } },
        ],
        answer: { node: 'nH', label: 'n(H₂)', unit: 'mol' },
        misconceptions: [
          {
            reference: [{ id: 'nA', op: 'div', inputs: ['g.w', 'g.Hs'] }],
            answer: 'nA',
            message: 'That is the amount of H₃BO₃. The reaction makes 6 mol of H₂ for every 2 mol of H₃BO₃.',
          },
        ],
        explanation:
          'Dividing the work by the enthalpy of sublimation gives the amount of $\\ce{H3BO3}$. The equation gives three moles of $\\ce{H2}$ for each mole of $\\ce{H3BO3}$.',
        reviewed: false,
        official: { value: 0.021 },
      },
      {
        id: 'icho-2020-6-9a',
        task: '6.9a',
        title: 'Equilibrium constant at 8930 K',
        topic: 'equilibrium',
        difficulty: 2,
        data: kpData(8930, 0.38),
        text: KP_TEXT,
        reference: KP_STEPS,
        answer: { node: 'K', label: 'Kp', unit: '1' },
        explanation:
          'The ideal gas equation gives the partial pressures of $\\ce{B2H6}$ and $\\ce{H2O}$. Relative to 1 bar, $K_p = p(\\ce{H2O})^3/[p(\\ce{O2})^3p(\\ce{B2H6})]$; the solid $\\ce{B2O3}$ is left out.',
        reviewed: false,
        official: { value: 1.159 },
      },
      {
        id: 'icho-2020-6-9b',
        task: '6.9b',
        title: 'Equilibrium constant at 9005 K',
        topic: 'equilibrium',
        difficulty: 2,
        data: kpData(9005, 0.49),
        text: KP_TEXT,
        reference: KP_STEPS,
        answer: { node: 'K', label: 'Kp', unit: '1' },
        explanation:
          'Find the partial pressures of $\\ce{B2H6}$ and $\\ce{H2O}$ from the ideal gas equation. Relative to 1 bar, $K_p = p(\\ce{H2O})^3/[p(\\ce{O2})^3p(\\ce{B2H6})]$; the solid $\\ce{B2O3}$ is left out.',
        reviewed: false,
        official: { value: 0.917 },
      },
      {
        id: 'icho-2020-6-10a',
        task: '6.10a',
        title: 'Standard Gibbs energy change at 8930 K',
        difficulty: 1,
        data: {
          K: { label: 'Kp', value: 1.159, unit: '1', sig: 4 },
          T: { label: 'T', value: 8930, unit: 'K', sig: 4 },
        },
        text:
          COMBUSTION +
          'At {T}, $K_p = {K}$. Calculate $\\Delta_\\mathrm{r}G^\\circ$ of the reaction in kJ $\\mathrm{mol^{-1}}$ at this temperature.',
        reference: [{ id: 'G', label: 'ΔrG°', formula: 'gibbs-k', solveFor: 'dG0', inputs: { T: 'g.T', K: 'g.K' } }],
        answer: { node: 'G', label: 'ΔrG°(8930 K)', unit: 'kJ/mol' },
        explanation:
          'The standard Gibbs energy change follows from $\\Delta_\\mathrm{r}G^\\circ = -RT\\ln K_p$. As $K_p$ is above 1, it is negative.',
        reviewed: false,
        official: { value: -10.956 },
      },
      {
        id: 'icho-2020-6-10b',
        task: '6.10b',
        title: 'Standard Gibbs energy change at 9005 K',
        difficulty: 1,
        data: {
          K: { label: 'Kp', value: 0.917, unit: '1', sig: 3 },
          T: { label: 'T', value: 9005, unit: 'K', sig: 4 },
        },
        text:
          COMBUSTION +
          'At {T}, $K_p = {K}$. Calculate $\\Delta_\\mathrm{r}G^\\circ$ of the reaction in kJ $\\mathrm{mol^{-1}}$ at this temperature.',
        reference: [{ id: 'G', label: 'ΔrG°', formula: 'gibbs-k', solveFor: 'dG0', inputs: { T: 'g.T', K: 'g.K' } }],
        answer: { node: 'G', label: 'ΔrG°(9005 K)', unit: 'kJ/mol' },
        explanation:
          'The standard Gibbs energy change follows from $\\Delta_\\mathrm{r}G^\\circ = -RT\\ln K_p$. As $K_p$ is below 1, it is positive.',
        reviewed: false,
        official: { value: 6.488 },
      },
      {
        id: 'icho-2020-6-11a',
        task: '6.11a',
        title: 'Standard Gibbs energy change at 298 K',
        difficulty: 3,
        data: { ...TWO_G, T: { label: 'T', value: 298, unit: 'K', sig: 3 } },
        text: TWO_G_TEXT + 'Calculate $\\Delta_\\mathrm{r}G^\\circ$ (in kJ $\\mathrm{mol^{-1}}$) of the combustion reaction at {T}.',
        reference: [
          ...H_STEPS,
          { id: 'G', label: 'ΔrG°(298 K)', formula: 'gibbs', solveFor: 'dG', inputs: { dH: 'n.H', T: 'g.T', dS: 'n.S' } },
        ],
        answer: { node: 'G', label: 'ΔrG°(298 K)', unit: 'kJ/mol' },
        explanation:
          'Subtracting $\\Delta G^\\circ = \\Delta H^\\circ - T\\Delta S^\\circ$ at the two temperatures removes $\\Delta H^\\circ$ and gives $\\Delta S^\\circ$. Putting that back into either equation gives $\\Delta H^\\circ$. The two values then give $\\Delta G^\\circ$ at 298 K. The official solution prints $-2162.9\\ \\mathrm{kJ\\,mol^{-1}}$, from an entropy change that does not follow from these two values.',
        reviewed: false,
        official: {
          value: -2162.9,
          within: 0.07,
          note: 'The official entropy change does not follow from its own two Gibbs energies: (−10.956 − 6.488)/75 is −232.6 J K⁻¹ mol⁻¹, not −249.1.',
        },
      },
      {
        id: 'icho-2020-6-11b',
        task: '6.11b',
        title: 'Standard enthalpy change of the combustion',
        difficulty: 3,
        data: TWO_G,
        text: TWO_G_TEXT + 'Calculate $\\Delta_\\mathrm{r}H^\\circ$ (in kJ $\\mathrm{mol^{-1}}$) of the combustion reaction.',
        reference: H_STEPS,
        answer: { node: 'H', label: 'ΔrH°', unit: 'kJ/mol' },
        explanation:
          'Subtracting $\\Delta G^\\circ = \\Delta H^\\circ - T\\Delta S^\\circ$ at the two temperatures removes $\\Delta H^\\circ$ and gives $\\Delta S^\\circ$. Putting that back into either equation gives $\\Delta H^\\circ$. The official solution prints $-2237.1\\ \\mathrm{kJ\\,mol^{-1}}$, from an entropy change that does not follow from these two values.',
        reviewed: false,
        official: {
          value: -2237.1,
          within: 0.07,
          note: 'The official entropy change does not follow from its own two Gibbs energies: (−10.956 − 6.488)/75 is −232.6 J K⁻¹ mol⁻¹, not −249.1.',
        },
      },
      {
        id: 'icho-2020-6-11c',
        task: '6.11c',
        title: 'Standard entropy change of the combustion',
        difficulty: 2,
        data: TWO_G,
        text: TWO_G_TEXT + 'Calculate $\\Delta_\\mathrm{r}S^\\circ$ (in J $\\mathrm{mol^{-1}\\,K^{-1}}$) of the combustion reaction.',
        reference: S_STEPS,
        answer: { node: 'S', label: 'ΔrS°', unit: 'J/(K mol)' },
        misconceptions: [
          {
            reference: [
              { id: 'dG', op: 'sub', inputs: ['g.G2', 'g.G1'] },
              { id: 'dT', op: 'sub', inputs: ['g.T2', 'g.T1'] },
              { id: 'S', op: 'div', inputs: ['n.dG', 'n.dT'] },
            ],
            answer: 'S',
            message: 'The sign is reversed: ΔG° rises with temperature here, so ΔS° is negative.',
          },
        ],
        explanation:
          'Write $\\Delta G^\\circ = \\Delta H^\\circ - T\\Delta S^\\circ$ at both temperatures and subtract. The enthalpy term cancels, so $\\Delta S^\\circ$ is minus the change in $\\Delta G^\\circ$ divided by the change in temperature. The official solution prints $-249.1\\ \\mathrm{J\\,mol^{-1}\\,K^{-1}}$, which does not follow from these two values.',
        reviewed: false,
        official: {
          value: -249.1,
          within: 0.07,
          note: 'It does not follow from the official Gibbs energies: (−10.956 − 6.488)/75 is −232.6 J K⁻¹ mol⁻¹.',
        },
      },
      {
        id: 'icho-2020-6-13a',
        task: '6.13a',
        title: 'Enthalpy of formation of steam',
        difficulty: 2,
        data: {
          H: { label: 'ΔrH°', value: -2237.1, unit: 'kJ/mol', sig: 5 },
          Hd: { label: 'ΔfH(B₂H₆)', value: 36.4, unit: 'kJ/mol', sig: 4 },
          Ho: { label: 'ΔfH(B₂O₃)', value: -1273, unit: 'kJ/mol', sig: 4 },
        },
        text:
          COMBUSTION +
          'For this task take $\\Delta_\\mathrm{r}H^\\circ = {H}$ for the combustion. The enthalpies of formation at 298 K are {Hd} for $\\ce{B2H6(g)}$, $0.00\\ \\mathrm{kJ\\,mol^{-1}}$ for $\\ce{O2(g)}$ and {Ho} for $\\ce{B2O3(s)}$. Calculate $\\Delta_\\mathrm{f}H$ (in kJ $\\mathrm{mol^{-1}}$) of $\\ce{H2O(g)}$.',
        reference: [
          { id: 'three', label: '3ΔfH(H₂O)', op: 'sum', inputs: ['g.H', 'g.Ho', 'g.Hd'], coefs: [1, -1, 1] },
          { id: 'Hw', label: 'ΔfH(H₂O)', op: 'scale', inputs: ['n.three'], coef: 1 / 3 },
        ],
        answer: { node: 'Hw', label: 'ΔfH(H₂O, g)', unit: 'kJ/mol' },
        misconceptions: [
          {
            reference: [{ id: 'three', op: 'sum', inputs: ['g.H', 'g.Ho', 'g.Hd'], coefs: [1, -1, 1] }],
            answer: 'three',
            message: 'That is for 3 mol of H₂O, as the equation makes three.',
          },
        ],
        explanation:
          'The reaction enthalpy is the sum of the enthalpies of formation of the products minus that of the reactants. Rearranging gives $3\\Delta_\\mathrm{f}H(\\ce{H2O}) = \\Delta_\\mathrm{r}H^\\circ - \\Delta_\\mathrm{f}H(\\ce{B2O3}) + \\Delta_\\mathrm{f}H(\\ce{B2H6})$. Divide by three.',
        reviewed: false,
        official: { value: -309.2 },
      },
      {
        id: 'icho-2020-6-13b',
        task: '6.13b',
        title: 'Standard entropy of steam',
        difficulty: 2,
        data: {
          S: { label: 'ΔrS°', value: -249.1, unit: 'J/(K mol)', sig: 4 },
          Sd: { label: 'S°(B₂H₆)', value: 0.23, unit: 'kJ/(K mol)', sig: 2 },
          Sx: { label: 'S°(O₂)', value: 0.16, unit: 'kJ/(K mol)', sig: 2 },
          So: { label: 'S°(B₂O₃)', value: 0.05, unit: 'kJ/(K mol)', sig: 1 },
        },
        text:
          COMBUSTION +
          'For this task take $\\Delta_\\mathrm{r}S^\\circ = {S}$ for the combustion. The standard entropies at 298 K are {Sd} for $\\ce{B2H6(g)}$, {Sx} for $\\ce{O2(g)}$ and {So} for $\\ce{B2O3(s)}$. Calculate $S^\\circ$ (in kJ $\\mathrm{mol^{-1}\\,K^{-1}}$) of $\\ce{H2O(g)}$.',
        reference: [
          { id: 'three', label: '3S°(H₂O)', op: 'sum', inputs: ['g.S', 'g.So', 'g.Sd', 'g.Sx'], coefs: [1, -1, 1, 3] },
          { id: 'Sw', label: 'S°(H₂O)', op: 'scale', inputs: ['n.three'], coef: 1 / 3 },
        ],
        answer: { node: 'Sw', label: 'S°(H₂O, g)', unit: 'kJ/(K mol)' },
        misconceptions: [
          {
            reference: [
              { id: 'three', op: 'sum', inputs: ['g.S', 'g.So', 'g.Sd', 'g.Sx'], coefs: [1, -1, 1, 1] },
              { id: 'Sw', op: 'scale', inputs: ['n.three'], coef: 1 / 3 },
            ],
            answer: 'Sw',
            message: 'The reaction uses 3 mol of O₂, so its entropy counts three times.',
          },
        ],
        explanation:
          'The reaction entropy is the sum of the entropies of the products minus that of the reactants, each times its coefficient. Rearranging gives $3S^\\circ(\\ce{H2O})$. Put $\\Delta_\\mathrm{r}S^\\circ$ and the entropies in the same unit first.',
        reviewed: false,
        official: { value: 0.137 },
      },
    ],
  }),

  definePaperProblem({
    year: 2020,
    number: 7,
    title: 'Phthalocyanines',
    topic: 'other',
    intro:
      'Metal-free phthalocyanine ($\\ce{H2Pc}$) is a large planar macrocyclic compound with the formula $\\ce{(C8H4N2)4H2}$. Phthalocyanines are used as photosensitisers in the photodynamic therapy (PDT) of cancer due to their strong absorption in the visible spectrum and high molar absorption coefficients. PDT consists of three essential components: photosensitiser, light, and oxygen. None of these is individually toxic, but together they initiate a photochemical reaction resulting in the generation of cytotoxic singlet oxygen ($\\ce{^1O2}$) that can destroy cancer cells.',
    tasks: [
      {
        id: 'icho-2020-7-9',
        task: '7.9',
        title: 'Energy to excite triplet oxygen',
        difficulty: 1,
        data: { lam: { label: 'λ', value: 1270, unit: 'nm', sig: 4 } },
        text: 'If the wavelength of the light needed to excite triplet oxygen into singlet oxygen is {lam}, calculate the energy (in kJ $\\mathrm{mol^{-1}}$) needed for this transition process.',
        reference: [{ id: 'E', label: 'E', formula: 'photon-molar', solveFor: 'Em', inputs: { lambda: 'g.lam' } }],
        answer: { node: 'E', label: 'E', unit: 'kJ/mol' },
        explanation:
          'One photon has the energy $hc/\\lambda$. Multiplying by the Avogadro constant gives the energy for a mole of oxygen molecules, each absorbing one photon.',
        reviewed: false,
        official: { value: 94.19 },
      },
    ],
  }),

  definePaperProblem({
    year: 2020,
    number: 8,
    title: 'Boron compounds and hydrogen storage',
    topic: 'stoich',
    intro:
      'Sodium borohydride ($\\ce{NaBH4}$) and ammonia borane ($\\ce{BNH6}$) are the most studied chemical hydrogen storage materials. While $\\ce{NaBH4}$ is an ionic compound, ammonia borane is a Lewis acid–base adduct. The hydrogen stored in both compounds can be released via hydrolysis reactions in the presence of a suitable catalyst at room temperature. Upon hydrolysis, 4 and 3 moles of $\\ce{H2}$ gas are released from 1 mole of $\\ce{NaBH4}$ and $\\ce{BNH6}$, respectively, along with metaborate anion. Alloy nanoparticles of copper and platinum supported on carbon black (CuPt/C) are one such catalyst.',
    tasks: [
      {
        id: 'icho-2020-8-4a',
        task: '8.4a',
        title: 'Hydrogen content of sodium borohydride',
        difficulty: 1,
        data: {},
        masses: { H: 'H', M: 'NaBH4' },
        text: 'Calculate the hydrogen content of $\\ce{NaBH4}$ as a percentage by mass.',
        reference: [
          { id: 'm', label: '4M(H)', op: 'scale', inputs: ['g.H'], coef: 4 },
          { id: 'x', label: 'mass fraction of H', op: 'div', inputs: ['n.m', 'g.M'] },
        ],
        answer: { node: 'x', label: 'H content', unit: '%' },
        explanation:
          'One mole of $\\ce{NaBH4}$ contains four moles of hydrogen atoms. Divide their mass by the molar mass of the compound.',
        reviewed: false,
        official: { value: 10.65 },
      },
      {
        id: 'icho-2020-8-4b',
        task: '8.4b',
        title: 'Hydrogen content of ammonia borane',
        difficulty: 1,
        data: {},
        masses: { H: 'H', M: 'BNH6' },
        text: 'Calculate the hydrogen content of $\\ce{BNH6}$ as a percentage by mass.',
        reference: [
          { id: 'm', label: '6M(H)', op: 'scale', inputs: ['g.H'], coef: 6 },
          { id: 'x', label: 'mass fraction of H', op: 'div', inputs: ['n.m', 'g.M'] },
        ],
        answer: { node: 'x', label: 'H content', unit: '%' },
        explanation: 'One mole of $\\ce{BNH6}$ contains six moles of hydrogen atoms. Divide their mass by the molar mass of the compound.',
        reviewed: false,
        official: { value: 19.59 },
      },
      {
        id: 'icho-2020-8-14',
        task: '8.14',
        title: 'Turnover frequency of the catalyst',
        topic: 'kinetics',
        difficulty: 2,
        data: {
          Vw: { label: 'V(water)', value: 10, unit: 'cm3', sig: 3 },
          nB: { label: 'n(BNH₆)', value: 100, unit: 'mmol', sig: 4 },
          mcat: { label: 'm(CuPt/C)', value: 5, unit: 'mg', sig: 2 },
          w: { label: 'Pt content', value: 8.2, unit: '%', sig: 2 },
          V: { label: 'V(H₂)', value: 67.25, unit: 'cm3', sig: 4 },
          t: { label: 't', value: 5, unit: 'min', sig: 1 },
          p: { label: 'p', value: 1, unit: 'atm', sig: 1 },
          T: { label: 'T', value: 273.15, unit: 'K', sig: 5 },
        },
        masses: { M: 'Pt' },
        text: 'The catalytic activity of catalysts is generally determined by the turnover frequency (TOF), the molar amount of the product divided by the amount of active catalyst (in moles) and the time. A typical hydrolysis of $\\ce{BNH6}$ was carried out in {Vw} of water by using {nB} of $\\ce{BNH6}$ and {mcat} of CuPt/C catalyst containing {w} Pt by mass. The volume of hydrogen gas generated in {t} was {V}. Assuming that the catalytic reaction is performed under standard conditions ({p} and {T}), calculate the TOF ($\\mathrm{min^{-1}}$) of the CuPt/C catalyst in terms of only Pt atoms by considering the volume of the hydrogen gas generated.',
        reference: [
          { id: 'nH', label: 'n(H₂)', formula: 'ideal-gas', solveFor: 'n', inputs: { p: 'g.p', V: 'g.V', T: 'g.T' } },
          { id: 'mPt', label: 'm(Pt)', op: 'mul', inputs: ['g.mcat', 'g.w'] },
          { id: 'nPt', label: 'n(Pt)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'n.mPt', M: 'g.M' } },
          { id: 'r', label: 'n(H₂)/n(Pt)', op: 'div', inputs: ['n.nH', 'n.nPt'] },
          { id: 'TOF', label: 'TOF', op: 'div', inputs: ['n.r', 'g.t'] },
        ],
        answer: { node: 'TOF', label: 'TOF', unit: '1/min' },
        misconceptions: [
          {
            reference: [
              { id: 'nH', formula: 'ideal-gas', solveFor: 'n', inputs: { p: 'g.p', V: 'g.V', T: 'g.T' } },
              { id: 'nPt', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mcat', M: 'g.M' } },
              { id: 'r', op: 'div', inputs: ['n.nH', 'n.nPt'] },
              { id: 'TOF', op: 'div', inputs: ['n.r', 'g.t'] },
            ],
            answer: 'TOF',
            message: 'That treats the whole catalyst as platinum. Only part of its mass is Pt.',
          },
        ],
        explanation:
          'The ideal gas equation gives $3.00 \\times 10^{-3}$ mol of $\\ce{H2}$. The catalyst contains 8.2% of its mass as Pt, which is $2.10 \\times 10^{-6}$ mol. Divide the amount of $\\ce{H2}$ by the amount of Pt and by the time.',
        reviewed: false,
        official: { value: 286 },
      },
      {
        id: 'icho-2020-8-17',
        task: '8.17',
        title: 'Density of a copper–platinum alloy',
        topic: 'other',
        difficulty: 3,
        data: { a: { label: 'a', value: 380, unit: 'pm', sig: 3 } },
        masses: { MCu: 'Cu', MPt: 'Pt' },
        text: 'An alloy has a $\\ce{Cu2Pt1}$ composition. Assume that this alloy has a face-centred cubic (fcc) unit cell with an edge length of {a}, and that the Cu and Pt atoms are randomly distributed in the atomic positions. Calculate the density of this alloy in g $\\mathrm{cm^{-3}}$.',
        reference: [
          { id: 'f', label: 'M(Cu₂Pt)', op: 'sum', inputs: ['g.MCu', 'g.MPt'], coefs: [2, 1] },
          { id: 'M', label: 'mean M of an atom', op: 'scale', inputs: ['n.f'], coef: 1 / 3 },
          { id: 'rho', label: 'ρ', formula: 'unit-cell-density', solveFor: 'rho', inputs: { Z: '#4', M: 'n.M', a: 'g.a' } },
        ],
        answer: { node: 'rho', label: 'ρ', unit: 'g/cm3' },
        misconceptions: [
          {
            reference: [
              { id: 'f', op: 'sum', inputs: ['g.MCu', 'g.MPt'], coefs: [2, 1] },
              { id: 'rho', formula: 'unit-cell-density', solveFor: 'rho', inputs: { Z: '#4', M: 'n.f', a: 'g.a' } },
            ],
            answer: 'rho',
            message: 'That puts four Cu₂Pt units in the cell. An fcc cell holds four atoms, not four formula units.',
          },
        ],
        explanation:
          'An fcc cell holds four atoms, and on average two thirds of them are Cu and one third Pt. Four times the mean molar mass, divided by $N_\\mathrm{A}$, is the mass of the cell. Divide it by the volume $a^3$.',
        reviewed: false,
        official: { value: 12.97 },
      },
    ],
  }),

  definePaperProblem({
    year: 2020,
    number: 9,
    title: 'Quantification of heavy metal ions',
    topic: 'electro',
    intro:
      "Heavy metal ions in a factory's wastewater pool were analysed at 298 K. Samples from five different regions of the pool were mixed. Part of the mixture was put in an electrochemical cell with a Pt wire working electrode, a Ag/AgCl reference electrode and a Pt foil counter electrode. A constant potential of $-0.50\\ \\mathrm{V}$ vs. Ag/AgCl was applied for long enough to deposit all the nickel and copper on the Pt wire. The electrodes were rinsed and placed in dilute $\\ce{H2SO4}$ solution, and the potential was scanned to more positive values. The plot of current against potential showed two peaks: the oxidation of Ni, then the oxidation of Cu.",
    tasks: [
      {
        id: 'icho-2020-9-3',
        task: '9.3',
        title: 'Scan rate',
        difficulty: 1,
        data: {
          E1: { label: 'E(start)', value: -0.5, unit: 'V', sig: 2 },
          E2: { label: 'E(end)', value: 0.5, unit: 'V', sig: 2 },
          t: { label: 't', value: 2, unit: 'min', sig: 1 },
        },
        text: 'In the $\\ce{H2SO4}$ solution, the potential of the working electrode was scanned at a constant rate from {E1} to {E2} in {t}. Calculate the scan rate in mV $\\mathrm{s^{-1}}$.',
        reference: [
          { id: 'dE', label: 'ΔE', op: 'sub', inputs: ['g.E2', 'g.E1'] },
          { id: 'v', label: 'scan rate', op: 'div', inputs: ['n.dE', 'g.t'] },
        ],
        answer: { node: 'v', label: 'scan rate', unit: 'mV/s' },
        explanation: 'The potential changes by 1.00 V, or 1000 mV, in 120 s. The scan rate is the change in potential divided by the time.',
        reviewed: false,
        official: { value: 8.33 },
      },
      {
        id: 'icho-2020-9-4',
        task: '9.4',
        title: 'Standard potential of the silver chloride electrode',
        difficulty: 3,
        data: {
          E: { label: 'E(cell)', value: 0.437, unit: 'V', sig: 3 },
          p: { label: 'p(H₂)', value: 0.92, unit: 'bar', sig: 2 },
          c: { label: 'c(HCl)', value: 0.015, unit: 'mol/dm3', sig: 3 },
          T: { label: 'T', value: 298, unit: 'K', sig: 3 },
        },
        text: 'The potential of the following cell is measured as {E}. The cell: Pt, $\\ce{H2}$ ({p}) $|$ $\\ce{HCl}$ ({c}), $\\ce{AgCl}$ (saturated) $|$ Ag. Calculate the standard electrode potential (in V) of the half-cell $\\ce{AgCl(s) + e- -> Ag(s) + Cl-(aq)}$ at {T}.',
        reference: [
          { id: 'c1', label: '[HCl]/c°', op: 'div', inputs: ['g.c', 'c.cstd'] },
          { id: 'c2', label: '[H⁺][Cl⁻]', op: 'pow', inputs: ['n.c1'], exponent: 2 },
          { id: 'p1', label: 'p(H₂)/p°', op: 'div', inputs: ['g.p', 'c.pstd'] },
          { id: 'p2', label: '(p(H₂)/p°)^½', op: 'pow', inputs: ['n.p1'], exponent: 0.5 },
          { id: 'Q', label: 'Q', op: 'div', inputs: ['n.c2', 'n.p2'] },
          { id: 'E0', label: 'E°(AgCl/Ag)', formula: 'nernst', solveFor: 'E0', inputs: { E: 'g.E', T: 'g.T', n: '#1', Q: 'n.Q' } },
        ],
        answer: { node: 'E0', label: 'E°(AgCl/Ag)', unit: 'V' },
        misconceptions: [
          {
            reference: [
              { id: 'c1', op: 'div', inputs: ['g.c', 'c.cstd'] },
              { id: 'p1', op: 'div', inputs: ['g.p', 'c.pstd'] },
              { id: 'p2', op: 'pow', inputs: ['n.p1'], exponent: 0.5 },
              { id: 'Q', op: 'div', inputs: ['n.c1', 'n.p2'] },
              { id: 'E0', formula: 'nernst', solveFor: 'E0', inputs: { E: 'g.E', T: 'g.T', n: '#1', Q: 'n.Q' } },
            ],
            answer: 'E0',
            message: 'The cell reaction makes both H⁺ and Cl⁻, so the concentration of HCl counts twice in Q.',
          },
          {
            exact: true,
            reference: [
              { id: 'c1', op: 'div', inputs: ['g.c', 'c.cstd'] },
              { id: 'Q', op: 'pow', inputs: ['n.c1'], exponent: 2 },
              { id: 'E0', formula: 'nernst', solveFor: 'E0', inputs: { E: 'g.E', T: 'g.T', n: '#1', Q: 'n.Q' } },
            ],
            answer: 'E0',
            message: 'Q has the pressure of H₂ in it too. It is not 1 bar here, so divide by the square root of p(H₂)/p°.',
          },
        ],
        explanation:
          'The cell reaction is $\\ce{AgCl + 1/2H2 -> Ag + H+ + Cl-}$, so $Q = [\\ce{H+}][\\ce{Cl-}]/p(\\ce{H2})^{1/2}$ with one electron transferred. The Nernst equation then gives the standard cell potential. The standard hydrogen electrode is zero, so this is the potential of the silver chloride electrode.',
        reviewed: false,
        official: { value: 0.22 },
      },
      {
        id: 'icho-2020-9-7',
        task: '9.7',
        title: 'Concentration of nickel in the wastewater',
        topic: 'stoich',
        difficulty: 3,
        data: {
          Vs: { label: 'V(sample)', value: 10, unit: 'cm3', sig: 2 },
          VE: { label: 'V(EDTA)', value: 5, unit: 'cm3', sig: 1 },
          V1: { label: 'V(EDTA) for the BaCO₃', value: 1, unit: 'cm3', sig: 1 },
          mB: { label: 'm(BaCO₃)', value: 3.85, unit: 'mg', sig: 3 },
          cN: { label: 'c(Ni(NO₃)₂)', value: 0.001, unit: 'mol/dm3', sig: 2 },
          VN: { label: 'V(Ni(NO₃)₂)', value: 95.6, unit: 'cm3', sig: 4 },
        },
        masses: { MB: 'BaCO3', MN: 'Ni' },
        text: 'The metals from another {Vs} of the mixed wastewater were deposited on the Pt wire, and then only the nickel was dissolved from it, completely, into $\\ce{H2SO4}$ solution. This solution was evaporated to a dry solid, and {VE} of ethylenediaminetetraacetic acid (EDTA, $\\ce{H4Y}$) solution was added to dissolve the solid. It is known that {V1} of the EDTA solution is equivalent to {mB} of $\\ce{BaCO3}$. The pH was adjusted to 10.0, and the excess EDTA was titrated with standard $\\ce{Ni(NO3)2}$ solution ($c = {cN}$): {VN} was consumed up to the endpoint. EDTA binds $\\ce{Ba^2+}$ and $\\ce{Ni^2+}$ in the ratio 1 : 1, as in $\\ce{Ni^2+ + Y^4- -> NiY^2-}$. Calculate the mass concentration of $\\ce{Ni^2+}$ in mg $\\mathrm{dm^{-3}}$ in the wastewater of the factory.',
        reference: [
          { id: 'nB', label: 'n(BaCO₃)', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.mB', M: 'g.MB' } },
          { id: 'cE', label: 'c(EDTA)', formula: 'concentration', solveFor: 'c', inputs: { n: 'n.nB', V: 'g.V1' } },
          { id: 'nE', label: 'n(EDTA)', formula: 'concentration', solveFor: 'n', inputs: { c: 'n.cE', V: 'g.VE' } },
          { id: 'nx', label: 'n(excess EDTA)', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cN', V: 'g.VN' } },
          { id: 'nN', label: 'n(Ni²⁺)', op: 'sub', inputs: ['n.nE', 'n.nx'] },
          { id: 'mN', label: 'm(Ni²⁺)', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nN', M: 'g.MN' } },
          { id: 'rho', label: 'ρ(Ni²⁺)', op: 'div', inputs: ['n.mN', 'g.Vs'] },
        ],
        answer: { node: 'rho', label: 'ρ(Ni²⁺)', unit: 'mg/dm3' },
        misconceptions: [
          {
            reference: [
              { id: 'nx', formula: 'concentration', solveFor: 'n', inputs: { c: 'g.cN', V: 'g.VN' } },
              { id: 'mN', formula: 'moles-mass', solveFor: 'm', inputs: { n: 'n.nx', M: 'g.MN' } },
              { id: 'rho', op: 'div', inputs: ['n.mN', 'g.Vs'] },
            ],
            answer: 'rho',
            message: 'The titration measures the EDTA left over. The nickel in the sample took the rest of the EDTA.',
          },
        ],
        explanation:
          'The $\\ce{BaCO3}$ equivalent gives the concentration of the EDTA and so the amount added. The titration gives the amount left over, and the difference is the amount of $\\ce{Ni^2+}$. The difference is small, so keep plenty of figures until the end. Divide the mass of nickel by the volume of wastewater it came from. The official solution rounds on the way and prints $12.33\\ \\mathrm{mg\\,dm^{-3}}$.',
        reviewed: false,
        official: {
          value: 12.33,
          within: 0.08,
          note: 'The official solution rounds M(BaCO₃) to 197 g mol⁻¹ and n(Ni²⁺) to 0.0021 mmol; the small difference between two amounts magnifies this. Without rounding it is 11.4.',
        },
      },
      {
        id: 'icho-2020-9-8',
        task: '9.8',
        title: 'Lowest pH at which nickel sulfide precipitates',
        topic: 'equilibrium',
        difficulty: 3,
        data: {
          Vw: { label: 'V(wastewater)', value: 10, unit: 'cm3', sig: 2 },
          Va: { label: 'V(H₂SO₄)', value: 10, unit: 'cm3', sig: 2 },
          rho: { label: 'ρ(Ni²⁺)', value: 12.33, unit: 'mg/dm3', sig: 4 },
          cS: { label: '[H₂S]', value: 0.1, unit: 'mol/dm3', sig: 1 },
          Ksp: { label: 'Ksp(NiS)', value: 4e-20, unit: '1', sig: 2 },
          Ka1: { label: 'Ka1(H₂S)', value: 9.6e-8, unit: '1', sig: 2 },
          Ka2: { label: 'Ka2(H₂S)', value: 1.3e-14, unit: '1', sig: 2 },
        },
        masses: { M: 'Ni' },
        text: 'The nickel deposited from {Vw} of the wastewater was dissolved in {Va} of $\\ce{H2SO4}$ solution. For this task take the mass concentration of $\\ce{Ni^2+}$ in this solution as {rho}. Calculate the minimum pH value for starting the precipitation of $\\ce{Ni^2+}$ ions by passing $\\ce{H2S}$ gas into the solution until saturation. In water saturated with $\\ce{H2S}$, the equilibrium concentration of $\\ce{H2S}$ is {cS}. $K_\\mathrm{sp}(\\ce{NiS}) = {Ksp}$; $K_\\mathrm{a1}(\\ce{H2S}) = {Ka1}$; $K_\\mathrm{a2}(\\ce{H2S}) = {Ka2}$.',
        reference: [
          { id: 'c', label: 'c(Ni²⁺)', formula: 'mass-concentration', solveFor: 'c', inputs: { rho: 'g.rho', M: 'g.M' } },
          { id: 'x', label: '[Ni²⁺]/c°', op: 'div', inputs: ['n.c', 'c.cstd'] },
          { id: 'S', label: '[S²⁻]/c°', op: 'div', inputs: ['g.Ksp', 'n.x'] },
          { id: 'K', label: 'Ka1·Ka2', op: 'mul', inputs: ['g.Ka1', 'g.Ka2'] },
          { id: 'y', label: '[H₂S]/c°', op: 'div', inputs: ['g.cS', 'c.cstd'] },
          { id: 'Ky', label: 'Ka1·Ka2·[H₂S]', op: 'mul', inputs: ['n.K', 'n.y'] },
          { id: 'H2', label: '[H⁺]²', op: 'div', inputs: ['n.Ky', 'n.S'] },
          { id: 'h', label: '[H⁺]/c°', op: 'pow', inputs: ['n.H2'], exponent: 0.5 },
          { id: 'lg', label: 'log₁₀[H⁺]', op: 'log10', inputs: ['n.h'] },
          { id: 'pH', label: 'pH', op: 'scale', inputs: ['n.lg'], coef: -1 },
        ],
        answer: { node: 'pH', label: 'pH', unit: '1' },
        tolerance: { abs: 0.03 },
        explanation:
          'Precipitation starts when $[\\ce{Ni^2+}][\\ce{S^2-}]$ reaches $K_\\mathrm{sp}$, which gives the sulfide concentration needed. The two acid equilibria combine to $K_\\mathrm{a1}K_\\mathrm{a2} = [\\ce{H+}]^2[\\ce{S^2-}]/[\\ce{H2S}]$. Solve this for $[\\ce{H+}]$ and take the pH.',
        reviewed: false,
        official: { value: 3.09 },
      },
    ],
  }),
];

export default papers;
