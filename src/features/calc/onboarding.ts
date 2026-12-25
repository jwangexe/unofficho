/**
 * First-time help in Calculations: three hints from Rad on the first question (select a chip, apply an
 * operation, submit; in the Blocks view: add a block, connect it, submit), and the "Tap a chip…" line, shown until the
 * first operation.
 */
import { create } from 'zustand';
import { db } from '@/storage/db';
import { markTutorialSeen, tutorialSeen } from '@/ui/Tutorial';
import { tr } from '@/i18n';
import { gapsOf } from './flow/model';
import type { FlowState } from './store';
import type { CalcView } from './view';

/** Kept in the Dexie `settings` table, so it travels with progress export/import. */
export const FIRST_OP_KEY = 'firstOpDone';
const HINTS = 'calc';
/** Set once the starter sequence (/start) is finished or skipped on this device. */
const STARTER = 'start';
/** The last starter problem: its mark, which syncs, says the sequence is done. */
export const LAST_STARTER = 'start-3';

export type HintStage = 'select' | 'operate' | 'submit';

interface Onboarding {
  /** The hints are showing (the first question, until submitted or dismissed). */
  hints: boolean;
  stage: HintStage;
  /** The student has applied an operation at least once. */
  firstOpDone: boolean;
  /** The starter sequence has not been finished or skipped here, so a first visit offers it before the hints. */
  invite: boolean;
  dismissInvite: () => void;
  load: () => Promise<void>;
  /** Move the hints on; never back. */
  reach: (stage: HintStage) => void;
  finishHints: () => void;
  replayHints: () => void;
  markFirstOp: () => void;
}

const ORDER: HintStage[] = ['select', 'operate', 'submit'];

export const useOnboarding = create<Onboarding>((set, get) => ({
  hints: !tutorialSeen(HINTS),
  stage: 'select',
  invite: !tutorialSeen(STARTER),
  dismissInvite: () => {
    markTutorialSeen(STARTER);
    set({ invite: false });
  },
  // Assume done until loaded, so returning students never see the line flash.
  firstOpDone: true,
  load: async () => {
    const v = await db.settings.get(FIRST_OP_KEY).catch(() => undefined);
    set({ firstOpDone: v?.value === true });
  },
  reach: (stage) => {
    if (ORDER.indexOf(stage) > ORDER.indexOf(get().stage)) set({ stage });
  },
  finishHints: () => {
    markTutorialSeen(HINTS);
    set({ hints: false });
  },
  replayHints: () => {
    try {
      localStorage.removeItem(`unofficho.tutorial.${HINTS}`);
      localStorage.removeItem('unofficho.tutorial.mechanisms');
    } catch {
      // Nothing stored; nothing to clear.
    }
    set({ hints: true, stage: 'select' });
  },
  markFirstOp: () => {
    if (get().firstOpDone) return;
    set({ firstOpDone: true });
    void db.settings.put({ key: FIRST_OP_KEY, value: true }).catch(() => {});
  },
}));

/** How far a canvas has got: `operate` once a block is added, `submit` once one has something in every gap. */
export function flowStage({ nodes, edges }: FlowState): HintStage {
  const added = nodes.filter((n) => !['problem', 'given', 'answer'].includes(n.data.kind));
  const filled = (n: FlowState['nodes'][number]) => {
    const gaps = gapsOf(n.data);
    return gaps.length > 0 && gaps.every((g) => edges.some((e) => e.target === n.id && e.targetHandle === g.id));
  };
  return added.some(filled) ? 'submit' : added.length > 0 ? 'operate' : 'select';
}

const CHIPS_HINTS: Record<HintStage, { title: string; text: string }> = {
  select: { title: tr('1 of 3: your data'), text: tr('Each given value is a chip with its unit. Tap one to select it.') },
  operate: {
    title: tr('2 of 3: apply an operation'),
    text: tr('Tap + Operation and pick a formula or some maths, then fill it with chips. (Tap ✕ first if a chip is selected.)'),
  },
  submit: {
    title: tr('3 of 3: submit'),
    text: tr('Your result is a new chip. Drag the one with the answer into the answer box, or tap it and then Submit.'),
  },
};

const BLOCKS_HINTS: typeof CHIPS_HINTS = {
  select: {
    title: tr('1 of 3: add a block'),
    text: tr('Any values you’re given are on the canvas. Tap a formula or some maths to add it.'),
  },
  operate: {
    title: tr('2 of 3: connect it'),
    text: tr('Tap a value, then a gap in your block. You can also drag from its dot. Fill every gap.'),
  },
  submit: {
    title: tr('3 of 3: submit'),
    text: tr('Add more blocks if you need to. Connect your final result to Answer, then tap Submit.'),
  },
};

export const HINT_TEXT: Record<CalcView, typeof CHIPS_HINTS> = { chips: CHIPS_HINTS, blocks: BLOCKS_HINTS };
