/** The mechanism canvas's state per card, and the pure reducers the canvas calls. Each refused change returns the same state. */
import { create } from 'zustand';
import { stepTerms } from '@/engine/derive';
import type { Choice, Mechanism } from '@/engine/mechanism';
import {
  isEquation,
  rateKey,
  signature,
  type checkCanvas,
  type CanvasState,
  type MechBlock,
  type MechNode,
  type MechWire,
  type Place,
} from './model';

/** Canvas progress per card, kept outside the card so it survives scrolling away. */
export const useMechCanvas = create<{ cards: Record<string, CanvasState>; set: (key: string, s: CanvasState) => void }>((set) => ({
  cards: {},
  set: (key, s) => set((st) => ({ cards: { ...st.cards, [key]: s } })),
}));

const ROW = 64;

export function initialCanvas(mech: Mechanism, _choice: Choice, narrow: boolean): CanvasState {
  const terms = stepTerms(mech);
  const nodes: MechNode[] = terms.map((_, i) => ({ id: `n${i + 1}`, block: { kind: 'term', index: i }, x: 0, y: i * ROW }));
  nodes.push({ id: `n${terms.length + 1}`, block: { kind: 'rate' }, x: narrow ? 0 : 520, y: narrow ? terms.length * ROW + 120 : 0 });
  return { nodes, wires: [], locked: [], placed: {}, slips: 0, lastSignature: '', messages: {} };
}

/** The next `${prefix}${n}` after the largest in `ids`. */
const nextId = (prefix: string, ids: string[]) =>
  `${prefix}${Math.max(0, ...ids.filter((i) => i.startsWith(prefix)).map((i) => Number(i.slice(prefix.length)) || 0)) + 1}`;

const isLocked = (s: CanvasState, id: string) => s.locked.includes(id);
const kindOf = (s: CanvasState, id: string) => s.nodes.find((n) => n.id === id)?.block.kind;
const termGap = (g: MechWire['gap']) => g === 'formed' || g === 'used' || g === 'forward' || g === 'backward';
/** After the final pick the card is finished: every reducer refuses. */
const done = (s: CanvasState) => s.finalPick !== undefined;

/**
 * Can an arrow into this gap be added, removed or moved? A locked block's lock covers its term arrows and its
 * dropdown (and a Solve's equation), but a locked equation's substitution gaps stay open: they are filled after it
 * has been checked, which is when they appear.
 */
export function wireEditable(s: CanvasState, w: Pick<MechWire, 'target' | 'gap'>): boolean {
  if (done(s)) return false;
  if (!isLocked(s, w.target)) return true;
  const target = s.nodes.find((n) => n.id === w.target);
  return !!target && isEquation(target.block) && w.gap.startsWith('sub:');
}

/** Drop the messages of these nodes, the arrows into them (and `extraWires`), and their Solve chips. */
function clearMessages(s: CanvasState, nodeIds: string[], extraWires: string[] = []): Record<string, string> {
  const drop = new Set([...nodeIds, ...extraWires, ...s.wires.filter((w) => nodeIds.includes(w.target)).map((w) => w.id)]);
  return Object.fromEntries(Object.entries(s.messages).filter(([k]) => !drop.has(k) && !nodeIds.some((id) => k.startsWith(`${id}:`))));
}

export function addNode(s: CanvasState, block: MechBlock, at: { x: number; y: number }): CanvasState {
  if (done(s)) return s;
  return {
    ...s,
    nodes: [
      ...s.nodes,
      {
        id: nextId(
          'n',
          s.nodes.map((n) => n.id),
        ),
        block,
        x: at.x,
        y: at.y,
      },
    ],
  };
}

/**
 * Delete a block: its arrows go, and every block downstream of it (by arrows) is unlocked and reset. An equation
 * reached only through its substitution gaps keeps its lock (that covers its term arrows, which haven't changed),
 * but what is built on it is still reset. An equation that is unlocked loses its substitution arrows with its gaps.
 */
export function deleteNode(s: CanvasState, id: string): CanvasState {
  const kind = kindOf(s, id);
  if (done(s) || !kind || kind === 'term' || kind === 'rate') return s;
  const down = new Set<string>();
  const seen = new Set<string>();
  for (const queue = [id]; queue.length;) {
    const from = queue.pop()!;
    for (const w of s.wires) {
      if (w.source !== from || w.target === id) continue;
      const target = s.nodes.find((n) => n.id === w.target);
      if (!(target && isEquation(target.block) && w.gap.startsWith('sub:'))) down.add(w.target);
      if (seen.has(w.target)) continue;
      seen.add(w.target);
      queue.push(w.target);
    }
  }
  const reset = [id, ...down];
  const unlockedEquations = [...down].filter((d) => {
    const n = s.nodes.find((x) => x.id === d);
    return !!n && isEquation(n.block);
  });
  const gone = s.wires
    .filter((w) => w.source === id || w.target === id || (unlockedEquations.includes(w.target) && w.gap.startsWith('sub:')))
    .map((w) => w.id);
  return {
    ...s,
    nodes: s.nodes.filter((n) => n.id !== id),
    wires: s.wires.filter((w) => !gone.includes(w.id)),
    locked: s.locked.filter((l) => !reset.includes(l)),
    placed: Object.fromEntries(Object.entries(s.placed).filter(([k]) => !reset.includes(k))),
    messages: clearMessages(s, reset, gone),
  };
}

/** Arrows into 'eq' and 'sub:' gaps take one source (a new one replaces the old); the others take many. */
export function connect(s: CanvasState, w: Omit<MechWire, 'id' | 'coef'>): CanvasState {
  if (!wireEditable(s, w) || !kindOf(s, w.source) || !kindOf(s, w.target) || w.source === w.target) return s;
  const same = s.wires.filter((x) => x.target === w.target && x.gap === w.gap);
  if (same.some((x) => x.source === w.source)) return s;
  const single = w.gap === 'eq' || w.gap.startsWith('sub:');
  const replaced = single ? same.map((x) => x.id) : [];
  const wire: MechWire = {
    ...w,
    id: nextId(
      'w',
      s.wires.map((x) => x.id),
    ),
    coef: 1,
  };
  return {
    ...s,
    wires: [...s.wires.filter((x) => !replaced.includes(x.id)), wire],
    messages: clearMessages(s, [w.target], replaced),
  };
}

/** Flip an arrow's coefficient between 1 and 2. */
export function setCoef(s: CanvasState, wireId: string): CanvasState {
  const w = s.wires.find((x) => x.id === wireId);
  if (!w || !termGap(w.gap) || !wireEditable(s, w)) return s;
  return { ...s, wires: s.wires.map((x) => (x === w ? { ...x, coef: w.coef === 1 ? 2 : 1 } : x)), messages: clearMessages(s, [w.target]) };
}

export function removeWire(s: CanvasState, wireId: string): CanvasState {
  const w = s.wires.find((x) => x.id === wireId);
  if (!w || !wireEditable(s, w)) return s;
  return { ...s, wires: s.wires.filter((x) => x !== w), messages: clearMessages(s, [w.target], [w.id]) };
}

/** Change a block's dropdowns or mass-balance rows (same kind only). An equation's substitution arrows go with its species. */
export function setBlock(s: CanvasState, id: string, block: MechBlock): CanvasState {
  const node = s.nodes.find((n) => n.id === id);
  if (done(s) || !node || node.block.kind !== block.kind || isLocked(s, id) || JSON.stringify(node.block) === JSON.stringify(block))
    return s;
  const stale = s.wires.filter((w) => w.target === id && w.gap.startsWith('sub:')).map((w) => w.id);
  return {
    ...s,
    nodes: s.nodes.map((n) => (n === node ? { ...n, block } : n)),
    wires: s.wires.filter((w) => !stale.includes(w.id)),
    messages: clearMessages(s, [id], stale),
  };
}

const NEXT: Record<Place, Place> = { top: 'bottom', bottom: 'none', none: 'top' };

/** Cycle a chip: top, bottom, none, top. */
export function place(s: CanvasState, solveId: string, chipKey: string): CanvasState {
  if (done(s) || kindOf(s, solveId) !== 'solve' || isLocked(s, solveId)) return s;
  const row = s.placed[solveId] ?? {};
  return {
    ...s,
    placed: { ...s.placed, [solveId]: { ...row, [chipKey]: NEXT[row[chipKey] ?? 'none'] } },
    messages: clearMessages(s, [solveId]),
  };
}

/**
 * Take a Check's result: one slip if it found something wrong that the last Check did not already flag (a block
 * left wrong costs nothing more until it is changed). A repeat Check (nothing changed) keeps the last notes.
 */
export function applyCheck(s: CanvasState, r: ReturnType<typeof checkCanvas>): CanvasState {
  if (done(s)) return s;
  const sig = signature(s);
  const before = new Set(s.lastWrong ?? []);
  const fresh = r.wrongKeys.some((k) => !before.has(k));
  const repeat = sig === s.lastSignature;
  const messages = repeat ? (s.lastMessages ?? r.messages) : r.messages;
  return {
    ...s,
    locked: r.locked,
    messages,
    lastMessages: messages,
    slips: s.slips + (fresh ? 1 : 0),
    notes: repeat ? s.notes : r.notes,
    lastSignature: sig,
    lastWrong: r.wrongKeys,
    rateSeen: rateKey(s),
  };
}

export const pickFinal = (s: CanvasState, index: number): CanvasState => ({ ...s, finalPick: index });
