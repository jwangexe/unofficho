/** Formulas for GCSE and IGCSE courses. Only GCSE lists them (GCSE_ONLY in src/data/levels/courses.ts). */
import { D, divDim, mulDim } from '../dims';
import { defineFormula, type VarSpec } from '../formula';
import { getUnit, unitForDim } from '../units';
import { tr } from '@/i18n';
import { dimensionless, molarEnergy, time } from './vars';

/** Volume of one mole of any gas at room temperature and pressure, 24 dm³, in SI (m³/mol). */
const MOLAR_VOLUME = 0.024;

const mass = (sym: string, latex: string, name: string): VarSpec => ({ sym, label: name, latex, name, dim: D.mass, unit: 'g' });
const relMass = (sym: string, label: string, latex: string, name: string): VarSpec => ({
  sym,
  label,
  latex,
  name,
  dim: D.molarMass,
  unit: 'rel',
});
const percentage = (sym: string, label: string, latex: string, name: string): VarSpec => ({
  sym,
  label,
  latex,
  name,
  dim: D.none,
  unit: '%',
});
const amount: VarSpec = { sym: 'n', label: 'n', latex: 'n', name: 'Amount', dim: D.amount, unit: 'mol' };
const volume: VarSpec = { sym: 'V', label: 'V', latex: 'V', name: 'Volume', dim: D.volume, unit: 'dm3' };
const distance = (sym: string, latex: string, name: string): VarSpec => ({ sym, label: name, latex, name, dim: D.length, unit: 'cm' });

export const gcse = [
  defineFormula({
    id: 'percentage-by-mass',
    name: 'Percentage by mass',
    topic: 'stoich',
    latex: '\\% = \\dfrac{N \\times A_\\mathrm{r}}{M_\\mathrm{r}}',
    vars: [
      percentage('P', '% by mass', '\\%', 'Percentage by mass of the element'),
      { ...dimensionless('N', 'N', 'N', 'Atoms of the element in the formula'), solvable: false, stepper: { min: 1, max: 12, initial: 1 } },
      relMass('A', 'Ar', 'A_\\mathrm{r}', 'Relative atomic mass of the element'),
      relMass('M', 'Mr', 'M_\\mathrm{r}', 'Relative formula mass of the compound'),
    ],
    relation: (v) => [v.P! * v.M!, v.N! * v.A!],
    rearranged: {
      P: '\\% = \\dfrac{N \\times A_\\mathrm{r}}{M_\\mathrm{r}} \\times 100\\%',
      A: 'A_\\mathrm{r} = \\dfrac{\\% \\times M_\\mathrm{r}}{N}',
      M: 'M_\\mathrm{r} = \\dfrac{N \\times A_\\mathrm{r}}{\\%}',
    },
    constraint: (v) => (v.P! > 1 ? tr('the element would be more than 100 % of the compound') : null),
    // Nitrogen in ammonium nitrate, NH₄NO₃: 35 %.
    examples: [{ N: 2, A: 14, M: 80 }],
    reviewed: false,
  }),

  defineFormula({
    id: 'mass-per-volume',
    name: 'Concentration in g/dm³',
    topic: 'stoich',
    latex: 'c = \\dfrac{m}{V}',
    vars: [
      { sym: 'c', label: 'c', latex: 'c', name: 'Concentration', dim: D.massConcentration, unit: 'g/dm3' },
      { sym: 'm', label: 'm', latex: 'm', name: 'Mass of solute', dim: D.mass, unit: 'g' },
      { ...volume, name: 'Volume of solution' },
    ],
    relation: (v) => [v.c! * v.V!, v.m!],
    rearranged: { c: 'c = \\dfrac{m}{V}', m: 'm = cV', V: 'V = \\dfrac{m}{c}' },
    examples: [{ m: 5, V: 0.25 }],
    reviewed: false,
  }),

  defineFormula({
    id: 'gas-volume',
    name: 'Gas volume at room temperature and pressure',
    topic: 'stoich',
    latex: 'V = n \\times 24\\,\\mathrm{dm^3\\,mol^{-1}}',
    vars: [volume, amount],
    relation: (v) => [v.V!, v.n! * MOLAR_VOLUME],
    rearranged: { V: 'V = n \\times 24\\,\\mathrm{dm^3\\,mol^{-1}}', n: 'n = \\dfrac{V}{24\\,\\mathrm{dm^3\\,mol^{-1}}}' },
    notes: 'One mole of any gas takes up 24 dm³ (24 000 cm³) at room temperature and pressure.',
    examples: [{ n: 0.5 }],
    reviewed: false,
  }),

  defineFormula({
    id: 'atom-economy',
    name: 'Atom economy',
    topic: 'stoich',
    latex: '\\text{AE} = \\dfrac{\\text{desired}}{\\text{all reactants}}',
    vars: [
      percentage('AE', 'Atom economy', '\\text{AE}', 'Atom economy (%)'),
      relMass('want', 'desired product', '\\text{desired}', 'Mr of the desired product, times its number in the equation'),
      relMass('all', 'all reactants', '\\text{all reactants}', 'Mr of every reactant, times its number in the equation, added up'),
    ],
    relation: (v) => [v.AE! * v.all!, v.want!],
    rearranged: {
      AE: '\\text{AE} = \\dfrac{\\text{desired}}{\\text{all reactants}} \\times 100\\%',
      want: '\\text{desired} = \\text{AE} \\times \\text{all reactants}',
      all: '\\text{all reactants} = \\dfrac{\\text{desired}}{\\text{AE}}',
    },
    constraint: (v) => (v.AE! > 1 ? tr('the product would have more mass than the reactants') : null),
    // Iron from Fe₂O₃ + 3CO: 112 of 244.
    examples: [{ want: 112, all: 244 }],
    reviewed: false,
  }),

  defineFormula({
    id: 'percentage-purity',
    name: 'Percentage purity',
    topic: 'stoich',
    latex: '\\text{purity} = \\dfrac{\\text{pure}}{\\text{sample}}',
    vars: [
      percentage('P', 'Purity', '\\text{purity}', 'Percentage purity (%)'),
      mass('pure', '\\text{pure}', 'Mass of pure substance'),
      mass('all', '\\text{sample}', 'Mass of the whole sample'),
    ],
    relation: (v) => [v.P! * v.all!, v.pure!],
    rearranged: {
      P: '\\text{purity} = \\dfrac{\\text{pure}}{\\text{sample}} \\times 100\\%',
      pure: '\\text{pure} = \\text{purity} \\times \\text{sample}',
      all: '\\text{sample} = \\dfrac{\\text{pure}}{\\text{purity}}',
    },
    constraint: (v) => (v.P! > 1 ? tr('the pure substance would have more mass than the sample') : null),
    examples: [{ pure: 4, all: 5 }],
    reviewed: false,
  }),

  defineFormula({
    id: 'solubility',
    name: 'Solubility',
    topic: 'stoich',
    latex: 'S = \\dfrac{\\text{solute}}{\\text{water}} \\times 100',
    vars: [
      { sym: 'S', label: 'Solubility', latex: 'S', name: 'Solubility', dim: D.none, unit: 'g/100g' },
      mass('m', '\\text{solute}', 'Mass of solute in a saturated solution'),
      mass('w', '\\text{water}', 'Mass of water'),
    ],
    relation: (v) => [v.S! * v.w!, v.m!],
    rearranged: {
      S: 'S = \\dfrac{\\text{solute}}{\\text{water}} \\times 100',
      m: '\\text{solute} = \\dfrac{S}{100} \\times \\text{water}',
      w: '\\text{water} = \\dfrac{\\text{solute}}{S} \\times 100',
    },
    notes: 'The most that dissolves in 100 g of water at one temperature. Use the mass of water, not of solution.',
    examples: [{ m: 9, w: 25 }],
    reviewed: false,
  }),

  defineFormula({
    id: 'molar-enthalpy',
    name: 'Molar enthalpy change from heat',
    topic: 'thermo',
    latex: '\\Delta H = -\\dfrac{Q}{n}',
    vars: [
      molarEnergy('dH', 'ΔH', '\\Delta H', 'Molar enthalpy change'),
      { sym: 'Q', label: 'Q', latex: 'Q', name: 'Heat given out (negative if taken in)', dim: D.energy, unit: 'kJ', sign: 'signed' },
      amount,
    ],
    relation: (v) => [v.dH! * v.n!, -v.Q!],
    rearranged: { dH: '\\Delta H = -\\dfrac{Q}{n}', Q: 'Q = -n\\Delta H', n: 'n = -\\dfrac{Q}{\\Delta H}' },
    notes: 'Heat given out means an exothermic reaction, so ΔH is negative.',
    // Neutralisation: 2.8 kJ from 0.050 mol of water formed.
    examples: [{ Q: 2.8, n: 0.05 }],
    reviewed: false,
  }),

  defineFormula({
    id: 'mean-rate',
    name: 'Mean rate of reaction',
    topic: 'kinetics',
    latex: '\\text{rate} = \\dfrac{\\text{amount}}{\\text{time}}',
    vars: [
      { sym: 'rate', label: 'Mean rate', latex: '\\text{rate}', name: 'Mean rate', dim: { any: 'rate' }, unit: 'g/s' },
      {
        sym: 'Q',
        label: 'amount used or formed',
        latex: '\\text{amount}',
        name: 'Mass or gas volume used or formed',
        dim: { any: 'quantity' },
        unit: 'g',
      },
      time('t', 't', '\\text{time}', { name: 'Time taken' }),
    ],
    relation: (v) => [v.rate! * v.t!, v.Q!],
    rearranged: {
      rate: '\\text{rate} = \\dfrac{\\text{amount}}{\\text{time}}',
      Q: '\\text{amount} = \\text{rate} \\times \\text{time}',
      t: '\\text{time} = \\dfrac{\\text{amount}}{\\text{rate}}',
    },
    // The rate's units follow the quantity's: a gas volume in cm³ over seconds gives cm³ s⁻¹.
    anyDim: (sym, { rate, Q, t }) => {
      if (sym === 'rate' && Q) {
        const dim = divDim(Q.dim, D.time);
        const per = getUnitOr(`${Q.unit}/${t?.unit ?? 's'}`);
        return { dim, unit: per ?? unitForDim(dim).id };
      }
      if (sym === 'Q' && rate) {
        const dim = mulDim(rate.dim, D.time);
        const top = getUnitOr(rate.unit.split('/')[0]!);
        return { dim, unit: top ?? unitForDim(dim).id };
      }
      return undefined;
    },
    examples: [{ Q: 1.2, t: 60 }],
    reviewed: false,
  }),

  defineFormula({
    id: 'rate-from-time',
    name: 'Rate from the time taken',
    topic: 'kinetics',
    latex: '\\text{rate} = \\dfrac{1}{\\text{time}}',
    vars: [
      { sym: 'rate', label: 'Rate', latex: '\\text{rate}', name: 'Rate', dim: D.frequency, unit: '1/s' },
      time('t', 't', '\\text{time}', { name: 'Time taken' }),
    ],
    relation: (v) => [v.rate! * v.t!, 1],
    rearranged: { rate: '\\text{rate} = \\dfrac{1}{\\text{time}}', t: '\\text{time} = \\dfrac{1}{\\text{rate}}' },
    examples: [{ t: 40 }],
    reviewed: false,
  }),

  defineFormula({
    id: 'rf',
    name: 'Rf value',
    topic: 'other',
    latex: 'R_\\mathrm{f} = \\dfrac{\\text{spot}}{\\text{solvent}}',
    vars: [
      dimensionless('Rf', 'Rf', 'R_\\mathrm{f}', 'Rf value'),
      distance('spot', '\\text{spot}', 'Distance moved by substance'),
      distance('front', '\\text{solvent}', 'Distance moved by solvent'),
    ],
    relation: (v) => [v.Rf! * v.front!, v.spot!],
    rearranged: {
      Rf: 'R_\\mathrm{f} = \\dfrac{\\text{spot}}{\\text{solvent}}',
      spot: '\\text{spot} = R_\\mathrm{f} \\times \\text{solvent}',
      front: '\\text{solvent} = \\dfrac{\\text{spot}}{R_\\mathrm{f}}',
    },
    constraint: (v) => (v.Rf! > 1 ? tr('a substance cannot move further than the solvent') : null),
    notes: 'Measure both distances from the start line. Rf has no units and is never more than 1.',
    examples: [{ spot: 4.5, front: 9 }],
    reviewed: false,
  }),
];

/** The id if the unit table has it. */
function getUnitOr(id: string): string | undefined {
  try {
    return getUnit(id).id;
  } catch {
    return undefined;
  }
}
