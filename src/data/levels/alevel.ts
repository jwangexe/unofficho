import type { LevelScope } from './types';

/** A-Level Chemistry, strictly within the specification. The site names no exam board: keep it that way here too. */
export const alevel: LevelScope = {
  id: 'alevel',
  name: 'A-Level',
  who: 'Year 12–13 students on A-Level Chemistry',
  formulas: [
    'moles-mass', 'concentration', 'mole-ratio', 'dilution', 'ideal-gas', 'particles', 'percentage-yield', 'mass-concentration',
    'heat-mass', 'gibbs',
    'kc', 'kp', 'partial-pressure',
    'arrhenius', 'arrhenius-two-point',
    'ph', 'p-function', 'weak-acid-approx', 'henderson-hasselbalch',
    'ecell',
  ],
  topics: [
    'stoich', 'thermo', 'kinetics', 'equilibrium', 'electro',
    'physical/thermodynamics', 'physical/kinetics', 'physical/equilibrium', 'physical/electrochemistry',
    'inorganic/periodic-trends', 'inorganic/redox', 'inorganic/coordination',
    'organic/carbonyl', 'organic/substitution-elimination', 'organic/oxidation-reduction', 'organic/reduction', 'organic/oxidation', 'organic/alkenes', 'organic/acid-derivatives', 'organic/aromatic',
    'analytical/titrations', 'analytical/ph-curves', 'analytical/buffers',
    'acids', 'organic/bases', 'inorganic/acid-base', 'lewis-acids', 'organic/nucleophiles', 'solvents',
  ],
  reagents: [
    'nabh4', 'k2cr2o7', 'kmno4', 'tollens', 'h2so4-conc', 'hno3-conc', 'hcl', 'naoh', 'ammonia', 'nacn', 'alcl3',
    'bromine', 'chlorine', 'iodine', 'feso4', 'agno3', 'nahco3', 'hexane',
    'sodium', 'h2-pd-c', 'sncl2', 'zinc', 'na2s2o3', 'febr3',
  ],
  modes: { calc: ['feed', 'single'], reagents: ['conversions', 'classify', 'fast'] },
  exam: { secondsPerItem: 180, strictUnits: true },
  notation: {
    constants: { R: 8.31, NA: 6.022e23 },
    sigFigs: 'Give answers to the same number of significant figures as the least precise data (usually 3).',
    units: 'SI with dm³ and mol dm⁻³.',
  },
  warmUpWeight: 0.3,
  todoVerify: [
    'arrhenius-two-point: ln k = −Eₐ/RT + ln A is covered; check two-point questions (k at two temperatures) are fair game.',
    'henderson-hasselbalch: buffer questions use Ka directly; the equation is equivalent but check it is acceptable as a named tool.',
    'Reagents sodium, h2-pd-c (Ni is the usual hydrogenation catalyst), sncl2 (Sn/HCl is usual for nitrobenzene), zinc, na2s2o3 (iodine–thiosulfate titrations), febr3 (benzene halogenation): check each is on the specification.',
    'mass-concentration (g dm⁻³): check it appears as a named quantity.',
  ],
};
