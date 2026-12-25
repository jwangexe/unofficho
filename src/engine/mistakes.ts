/**
 * What kind of slip a wrong answer was, and where in the reference route it happened. The numbers decide: a step is named, or
 * the rest of the working called right, only when they show it.
 */
import type { GcseSkill } from '@/data/levels/courses';
import { tr } from '@/i18n';
import { eqDim } from './dims';
import { evaluateGraph, isFormulaNode, type GraphNode, type Ref } from './graph';
import type { Quantity } from './quantity';
import { relClose, type Misconception } from './template';

/**
 * concept: the wrong idea or quantity · formula: a formula or relation used wrongly · units · ratio: proportions, such as
 * the numbers in an equation or a formula unit · arithmetic · sign
 */
export type MistakeType = 'concept' | 'formula' | 'units' | 'ratio' | 'arithmetic' | 'sign';

export interface Mistake {
  message: string;
  /** Left out when nothing says what kind it was. */
  type?: MistakeType;
  /** The reference step that went wrong. */
  step?: string;
  skill?: GcseSkill;
  /** Everything after that step was done correctly, with the wrong number carried forward. */
  restRight?: true;
}

type Env = Record<Ref, Quantity>;

export function mistakeName(type: MistakeType): string {
  switch (type) {
    case 'concept':
      return tr('Concept');
    case 'formula':
      return tr('Formula');
    case 'units':
      return tr('Units');
    case 'ratio':
      return tr('Ratio');
    case 'arithmetic':
      return tr('Arithmetic');
    case 'sign':
      return tr('Sign');
  }
}

const refsOf = (n: GraphNode): Ref[] => (isFormulaNode(n) ? Object.values(n.inputs) : n.inputs);
const same = (a: Quantity, b: Quantity) => eqDim(a.dim, b.dim) && relClose(a.value, b.value, 1e-3);

/** Follow the reference from the step after `at`, with `value` in its place. */
function carryOn(reference: readonly GraphNode[], at: number, value: Quantity, right: Env, answer: string): Quantity | undefined {
  const res = evaluateGraph(reference.slice(at + 1), { ...right, [`n.${reference[at]!.id}`]: value });
  return res.ok ? res.value[`n.${answer}`] : undefined;
}

/** Where a known wrong route leaves the reference. `start` holds the givens. */
export function locateSlip(
  m: Misconception,
  reference: readonly GraphNode[],
  answer: string,
  start: Env,
): Pick<Mistake, 'step' | 'restRight'> {
  const right = evaluateGraph(reference, start);
  const wrong = evaluateGraph(m.reference, start);
  if (!right.ok || !wrong.ok) return {};
  const wrongValues = m.reference.map((n) => wrong.value[`n.${n.id}`]!);
  const missed = reference.findIndex((n) => (m.step ? n.id === m.step : !wrongValues.some((v) => same(v, right.value[`n.${n.id}`]!))));
  // A route that reaches every step and still ends wrong went on past the answer.
  const at = missed < 0 ? reference.length - 1 : missed;
  const step = reference[at]!.id;
  if (at === reference.length - 1) return { step };
  // The wrong number may come from the wrong route, or be a given used as it stands.
  const slipped = [...wrongValues.slice(0, -1), ...Object.values(start)].filter((v) => !same(v, right.value[`n.${step}`]!));
  const target = wrong.value[`n.${m.answer}`]!;
  const restRight = slipped.some((v) => {
    const end = carryOn(reference, at, v, right.value, answer);
    return end && same(end, target);
  });
  return { step, ...(restRight && { restRight }) };
}

/** Where a given used wrongly comes in: the step that uses it, if only one does. */
export function locateGiven(ref: Ref, reference: readonly GraphNode[]): Pick<Mistake, 'step' | 'restRight'> {
  const users = reference.filter((n) => refsOf(n).includes(ref));
  if (users.length !== 1) return {};
  const step = users[0]!.id;
  return { step, ...(step !== reference.at(-1)!.id && { restRight: true as const }) };
}
