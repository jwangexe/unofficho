import { GCSE_FORMULAS } from './courses';
import type { LevelScope } from './types';

/** GCSE and IGCSE Chemistry. A student's exam board, tier and course narrow it further (see courses.ts). */
export const gcse: LevelScope = {
  id: 'gcse',
  name: 'GCSE',
  who: 'Students on GCSE or IGCSE Chemistry, or Combined Science',
  formulas: Object.keys(GCSE_FORMULAS),
  topics: ['stoich', 'thermo', 'kinetics', 'other'],
  reagents: [],
  modes: { calc: ['feed', 'single'], reagents: [] },
  exam: { secondsPerItem: 90, strictUnits: true, allQuestions: true },
  notation: {
    constants: { NA: 6.02e23 },
    sigFigs: '3 significant figures unless the question says otherwise.',
    units: 'grams, dm³ and mol/dm³. 1 dm³ is 1000 cm³.',
  },
  warmUpWeight: 0,
};
