/**
 * Connecting by tapping (or from the keyboard): a value and then a gap, or the other way round. Which ends are open goes
 * only by what the canvas allows, never by what the question needs, so the highlighting gives nothing away. Pure, so it can be
 * tested.
 */
import { makesLoop, gapsOf, type Block, type BlockData, type Wire } from './model';

export type Pick =
  /** A block's value. `at`: a block was tapped rather than one of its gaps, and there is a choice of them. */
  | { end: 'out'; id: string; at?: string }
  /** A gap. */
  | { end: 'in'; id: string; gap: string };

/** What was tapped on a block: its dot or value, a gap, or the block itself. `small`: too small on screen to be sure which gap. */
export type Tap = { id: string; part: 'out' | 'body' } | { id: string; part: 'gap'; gap: string; small?: boolean };

export type Outcome = { pick: Pick | null } | { connect: { source: string; target: string; targetHandle: string } };

const hasOutput = (d: BlockData) => d.kind !== 'problem' && d.kind !== 'answer';

/** The gaps a block's value may go into: any but its own, and none that would make a loop. A filled one is replaced. */
export function openGaps(blocks: readonly Block[], wires: readonly Wire[], source: string) {
  if (!blocks.some((b) => b.id === source && hasOutput(b.data))) return [];
  return blocks.flatMap((b) => (makesLoop(wires, source, b.id) ? [] : gapsOf(b.data).map((g) => ({ id: b.id, gap: g.id }))));
}

/** The blocks whose value may go into a block's gaps. */
export const openSources = (blocks: readonly Block[], wires: readonly Wire[], target: string) =>
  blocks.filter((b) => hasOutput(b.data) && !makesLoop(wires, b.id, target)).map((b) => b.id);

/** What a tap does. */
export function tap(blocks: readonly Block[], wires: readonly Wire[], pick: Pick | null, t: Tap): Outcome {
  const data = blocks.find((b) => b.id === t.id)?.data;
  if (!data || data.kind === 'problem') return { pick: null };
  const isEmpty = (gap: string) => !wires.some((w) => w.target === t.id && w.targetHandle === gap);
  const firstEmpty = gapsOf(data).find((g) => isEmpty(g.id));
  const select = (): Outcome => {
    if (t.part === 'gap') return { pick: { end: 'in', id: t.id, gap: t.gap } };
    // A block still to be filled: its next gap, as it has no value to give yet.
    if (t.part === 'body' && firstEmpty) return { pick: { end: 'in', id: t.id, gap: firstEmpty.id } };
    return { pick: hasOutput(data) ? { end: 'out', id: t.id } : { end: 'in', id: t.id, gap: gapsOf(data)[0]!.id } };
  };
  if (!pick) return select();

  if (pick.end === 'in') {
    if (t.part === 'gap') return pick.id === t.id && pick.gap === t.gap ? { pick: null } : select();
    if (pick.id === t.id && t.part === 'body') return { pick: null };
    return openSources(blocks, wires, pick.id).includes(t.id)
      ? { connect: { source: t.id, target: pick.id, targetHandle: pick.gap } }
      : select();
  }

  if (pick.id === t.id) return t.part === 'gap' ? select() : { pick: null };
  const connect = (gap: string): Outcome => ({ connect: { source: pick.id, target: t.id, targetHandle: gap } });
  const open = openGaps(blocks, wires, pick.id)
    .filter((g) => g.id === t.id)
    .map((g) => g.gap);
  if (t.part === 'out' || open.length === 0) return select();
  if (t.part === 'gap' && (!t.small || open.length === 1)) return connect(t.gap);
  const empty = open.filter(isEmpty);
  if (t.part === 'body' && empty.length === 1) return connect(empty[0]!);
  return open.length === 1 ? connect(open[0]!) : { pick: { end: 'out', id: pick.id, at: t.id } };
}
