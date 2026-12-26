/**
 * Two conventions for K. Up to UKChO Round 1, Kc and Kp carry units, as A-level teaches them. At UKChO Round 2
 * and IChO each concentration is taken relative to c° and each pressure to p°, so K has none. A question written
 * with units has a `standardK` version for those levels; `templateAt` gives the version to deal.
 */
import { LEVELS, type LevelId } from '@/data/levels';
import { isFormulaNode, type GraphNode } from './graph';
import type { Standard } from './ops';
import type { CalcTemplate } from './template';

const swap = (nodes: GraphNode[]): GraphNode[] =>
  nodes.map((n) => (isFormulaNode(n) && (n.formula === 'kc' || n.formula === 'kp') ? { ...n, formula: `${n.formula}-std` } : n));

const cache = new Map<CalcTemplate, CalcTemplate>();

export function templateAt(t: CalcTemplate, level: LevelId): CalcTemplate {
  if (!t.standardK || !LEVELS[level].standardK) return t;
  let out = cache.get(t);
  if (!out) {
    const { relativeTo: _, K, ...text } = t.standardK;
    const answer = t.reference.find((n) => n.id === t.answer.node);
    const findsK = !!answer && isFormulaNode(answer) && answer.solveFor === 'K';
    out = {
      ...t,
      ...text,
      params: K ? { ...t.params, [K]: { ...t.params[K]!, unit: '1' } } : t.params,
      reference: swap(t.reference),
      ...(t.misconceptions && { misconceptions: t.misconceptions.map((m) => ({ ...m, reference: swap(m.reference) })) }),
      answer: findsK ? { ...t.answer, unit: '1' } : t.answer,
    };
    cache.set(t, out);
  }
  return out;
}

/** Formulas whose K is relative to c° or p° at every level. */
const OWN: Record<string, Standard> = { 'ksp-solubility': 'c°', ice: 'c°', 'ice-p': 'p°' };

/** What K is relative to in this version of a question (from `templateAt`); undefined where K carries units. */
export const standardOf = (t: CalcTemplate): Standard | undefined => {
  const used = t.reference.filter(isFormulaNode).map((n) => n.formula);
  if (used.some((f) => f.endsWith('-std'))) return t.standardK?.relativeTo;
  return used.map((f) => OWN[f]).find(Boolean);
};
