/**
 * The starter sequence (/start): three problems on moles from a mass, so that the only new thing is the flowchart. The
 * numbers are fixed. Unlike other questions these give the Mr, so nobody has to learn the periodic table's block at the
 * same time; they are kept out of ALL_TEMPLATES, so no feed, search page or exam deals them.
 */
import type { CalcTemplate } from '@/engine/template';

const common = {
  topic: 'stoich',
  difficulty: 1,
  levels: ['gcse'],
  skills: ['moles-mass'],
  reviewed: false,
} as const satisfies Partial<CalcTemplate>;

const MOLES = '$\\text{moles} = \\dfrac{\\text{mass in g}}{M_\\mathrm{r}}$';

export const STARTER_TEMPLATES: readonly CalcTemplate[] = [
  {
    ...common,
    levels: [...common.levels],
    id: 'start-1',
    title: 'Moles in four tablets',
    params: {
      m: { unit: 'g', choices: [0.5], sig: 3 },
      Mr: { unit: 'rel', choices: [100], decimals: 0 },
      count: { unit: '1', choices: [4], decimals: 0 },
    },
    given: [
      { key: 'm', label: 'm', from: 'p.m' },
      { key: 'Mr', label: 'Mr', from: 'p.Mr' },
      { key: 'count', label: 'tablets', from: 'p.count' },
    ],
    reference: [
      { id: 'one', label: 'n in one tablet', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.Mr' } },
      { id: 'total', op: 'mul', inputs: ['n.one', 'g.count'] },
    ],
    answer: { node: 'total', label: 'n(CaCO₃)', unit: 'mol' },
    misconceptions: [
      {
        reference: [{ id: 'one', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.Mr' } }],
        answer: 'one',
        message: 'This is the amount in one tablet. The question asks about all the tablets.',
      },
    ],
    wordings: [
      'One indigestion tablet contains {m} of calcium carbonate, $\\ce{CaCO3}$ ($M_\\mathrm{r}$ {Mr}). How many moles of $\\ce{CaCO3}$ are there in {count} tablets?',
    ],
    explanation: `${MOLES} gives the amount in one tablet. Multiply it by the number of tablets.`,
  },
  {
    ...common,
    levels: [...common.levels],
    id: 'start-2',
    title: 'Moles in two bags',
    params: {
      m1: { unit: 'g', choices: [2], sig: 3 },
      m2: { unit: 'g', choices: [6], sig: 3 },
      Mr: { unit: 'rel', choices: [40], decimals: 0 },
    },
    given: [
      { key: 'm1', label: 'm₁', from: 'p.m1' },
      { key: 'm2', label: 'm₂', from: 'p.m2' },
      { key: 'Mr', label: 'Mr', from: 'p.Mr' },
    ],
    reference: [
      { id: 'first', label: 'n in the first bag', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m1', M: 'g.Mr' } },
      { id: 'second', label: 'n in the second bag', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m2', M: 'g.Mr' } },
      { id: 'total', op: 'add', inputs: ['n.first', 'n.second'] },
    ],
    answer: { node: 'total', label: 'n(NaOH)', unit: 'mol' },
    misconceptions: [
      {
        reference: [{ id: 'first', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m1', M: 'g.Mr' } }],
        answer: 'first',
        message: 'This is the amount in the first bag only. The question asks for both.',
      },
      {
        reference: [{ id: 'second', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m2', M: 'g.Mr' } }],
        answer: 'second',
        message: 'This is the amount in the second bag only. The question asks for both.',
      },
    ],
    wordings: [
      'One bag holds {m1} of sodium hydroxide, $\\ce{NaOH}$ ($M_\\mathrm{r}$ {Mr}), and a second bag holds {m2}. How many moles of $\\ce{NaOH}$ are there altogether?',
    ],
    explanation: `Use ${MOLES} for each bag and add the two amounts. Adding the masses first gives the same answer.`,
  },
  {
    ...common,
    levels: [...common.levels],
    id: 'start-3',
    title: 'Moles in a cup of water',
    params: { m: { unit: 'g', choices: [90], sig: 3 }, Mr: { unit: 'rel', choices: [18], decimals: 0 } },
    given: [
      { key: 'm', label: 'm', from: 'p.m' },
      { key: 'Mr', label: 'Mr', from: 'p.Mr' },
    ],
    reference: [{ id: 'n', formula: 'moles-mass', solveFor: 'n', inputs: { m: 'g.m', M: 'g.Mr' } }],
    answer: { node: 'n', label: 'n(H₂O)', unit: 'mol' },
    wordings: ['A small cup holds {m} of water, $\\ce{H2O}$ ($M_\\mathrm{r}$ {Mr}). How many moles of water is that?'],
    explanation: `${MOLES}, so divide the mass of the water by its $M_\\mathrm{r}$.`,
  },
];
