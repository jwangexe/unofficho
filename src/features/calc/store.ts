import { create } from 'zustand';
import { atomicMass, massDecimals, massUnit, type MassTable } from '@/engine/elements';
import type { CheckResult } from '@/engine/check';
import { qty, type Quantity } from '@/engine/quantity';
import type { CalcTable } from '@/engine/table';
import { sigForDecimals, type CalcInstance } from '@/engine/template';
import type { BlockData } from './flow/model';

export interface Chip {
  id: string;
  label: string;
  q: Quantity;
  sig: number;
  source: 'given' | 'step' | 'const' | 'element';
}

/** An element's mass, taken from the periodic table. */
export function elementChip(symbol: string, table: MassTable): Chip {
  const mass = atomicMass(symbol, table);
  return {
    id: `el.${symbol}`,
    label: symbol,
    q: qty(mass, massUnit(table)),
    sig: sigForDecimals(mass, massDecimals(symbol, table)),
    source: 'element',
  };
}

export interface Step {
  id: string;
  /** What was done, e.g. "ΔG = ΔH − TΔS" (LaTeX) or "ln(K₂/K₁)". */
  latex?: string;
  title: string;
  inputs: string[];
  output: string;
  warnings: string[];
}

export interface CardState {
  chips: Chip[];
  steps: Step[];
  result?: CheckResult;
  /** Recorded once per card: the first submission is what counts for progress. */
  recorded: boolean;
  revealed: boolean;
  /** Exam: when the question was first on screen, and how long it had taken (ms) at the first answer. */
  startedAt?: number;
  answeredAfter?: number;
  /** Times the question was started again. */
  tries?: number;
  /** The working table, if one has been started. Kept apart from the steps; Undo does not touch it. */
  table?: CalcTable;
  /** The Blocks view's canvas: blocks and the wires between them. Separate from the Chips view's steps. */
  flow?: FlowState;
  /** The result came from that canvas, so a right one is its solution. */
  flowAnswered?: boolean;
}

export interface FlowState {
  nodes: { id: string; position: { x: number; y: number }; data: BlockData }[];
  edges: { id: string; source: string; target: string; targetHandle: string }[];
}

interface Store {
  cards: Record<string, CardState>;
  ensure: (inst: CalcInstance) => void;
  addStep: (key: string, step: Omit<Step, 'id' | 'output'>, chip: Omit<Chip, 'id' | 'source'>) => void;
  undo: (key: string) => void;
  /** Put an element's chip on the question, or take it off if it is there. */
  toggleElement: (key: string, chip: Chip) => void;
  setResult: (key: string, result: CheckResult | undefined, flowAnswered?: boolean) => void;
  markRecorded: (key: string) => void;
  /** Start the question's clock, once: it runs on while the card is out of the feed. */
  startClock: (key: string) => void;
  /** Note the time taken, at the first answer only. */
  stopClock: (key: string, ms: number) => void;
  /** Show the explanation, or hide it again. */
  reveal: (key: string, on?: boolean) => void;
  /** Start the question again, with a clean card. */
  restart: (inst: CalcInstance) => void;
  setTable: (key: string, table: CalcTable | undefined) => void;
  setFlow: (key: string, flow: FlowState) => void;
}

const fresh = (inst: CalcInstance): CardState => ({
  chips: inst.givens.map((g) => ({ id: `g.${g.key}`, label: g.label, q: g.q, sig: g.sig, source: 'given' })),
  steps: [],
  recorded: false,
  revealed: false,
});

export const useCalcStore = create<Store>((set) => ({
  cards: {},
  ensure: (inst) => set((s) => (s.cards[inst.key] ? s : { cards: { ...s.cards, [inst.key]: fresh(inst) } })),
  addStep: (key, step, chip) =>
    set((s) => {
      const card = s.cards[key]!;
      const n = card.steps.length + 1;
      const chipId = `s${n}`;
      return {
        cards: {
          ...s.cards,
          [key]: {
            ...card,
            chips: [...card.chips, { ...chip, id: chipId, source: 'step' }],
            steps: [...card.steps, { ...step, id: `step${n}`, output: chipId }],
          },
        },
      };
    }),
  undo: (key) =>
    set((s) => {
      const card = s.cards[key]!;
      const last = card.steps.at(-1);
      if (!last) return s;
      return {
        cards: {
          ...s.cards,
          [key]: { ...card, steps: card.steps.slice(0, -1), chips: card.chips.filter((c) => c.id !== last.output), result: undefined },
        },
      };
    }),
  toggleElement: (key, chip) =>
    set((s) => {
      const card = s.cards[key]!;
      const rest = card.chips.filter((c) => c.id !== chip.id);
      return { cards: { ...s.cards, [key]: { ...card, chips: rest.length < card.chips.length ? rest : [...rest, chip] } } };
    }),
  setResult: (key, result, flowAnswered = false) =>
    set((s) => ({ cards: { ...s.cards, [key]: { ...s.cards[key]!, result, flowAnswered } } })),
  markRecorded: (key) => set((s) => ({ cards: { ...s.cards, [key]: { ...s.cards[key]!, recorded: true } } })),
  startClock: (key) =>
    set((s) => {
      const card = s.cards[key];
      return !card || card.startedAt !== undefined ? s : { cards: { ...s.cards, [key]: { ...card, startedAt: Date.now() } } };
    }),
  stopClock: (key, ms) =>
    set((s) => {
      const card = s.cards[key]!;
      return card.answeredAfter !== undefined ? s : { cards: { ...s.cards, [key]: { ...card, answeredAfter: ms } } };
    }),
  reveal: (key, on = true) => set((s) => ({ cards: { ...s.cards, [key]: { ...s.cards[key]!, revealed: on } } })),
  restart: (inst) => set((s) => ({ cards: { ...s.cards, [inst.key]: { ...fresh(inst), tries: (s.cards[inst.key]?.tries ?? 0) + 1 } } })),
  setTable: (key, table) => set((s) => ({ cards: { ...s.cards, [key]: { ...s.cards[key]!, table } } })),
  setFlow: (key, flow) => set((s) => ({ cards: { ...s.cards, [key]: { ...s.cards[key]!, flow } } })),
}));
