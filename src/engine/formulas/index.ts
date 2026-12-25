import type { MassTable } from '../elements';
import type { Formula } from '../formula';
import { electro } from './electro';
import { equilibrium } from './equilibrium';
import { gcse } from './gcse';
import { kinetics } from './kinetics';
import { other } from './other';
import { stoich } from './stoich';
import { thermo } from './thermo';

export const FORMULAS: readonly Formula[] = [...stoich, ...thermo, ...kinetics, ...equilibrium, ...electro, ...other, ...gcse];
export const formulaById = new Map(FORMULAS.map((f) => [f.id, f]));

/** The formulas that use a molar mass, as GCSE papers write them: with Mr, which has no units. */
const WITH_MR: ReadonlyMap<string, Formula> = new Map(
  ['moles-mass', 'mass-concentration'].map((id) => {
    const f = formulaById.get(id)!;
    const tex = (s: string) => s.replace(/M/g, 'M_\\mathrm{r}');
    return [
      id,
      {
        ...f,
        latex: tex(f.latex),
        vars: f.vars.map((v) =>
          v.sym === 'M' ? { ...v, label: 'Mr', latex: tex(v.latex), name: 'Relative mass, Ar or Mr', unit: 'rel' } : v,
        ),
        rearranged: Object.fromEntries(Object.entries(f.rearranged).map(([k, s]) => [k, tex(s)])),
      },
    ];
  }),
);

/** A formula as a question writes it, given the periodic table that goes with the question (massTableOf). */
export const formulaFor = (id: string, table: MassTable): Formula | undefined =>
  (table === 'gcse' ? WITH_MR.get(id) : undefined) ?? formulaById.get(id);
