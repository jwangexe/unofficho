import type { FlowState } from '../store';
import type { BlockData } from './model';

type Point = { x: number; y: number };

/** A starter problem's canvas, besides its text, givens and Answer block. It needs no periodic table, so has none. */
export interface Prefill {
  nodes: readonly { id: string; data: BlockData; wide: Point; narrow: Point }[];
  edges: FlowState['edges'];
  /** Where tapped blocks go, in turn. */
  room: readonly { wide: Point; narrow: Point }[];
  /** Where the Answer block goes on a wide screen, clear of these. On a phone it is under the question. */
  answer: Point;
}
