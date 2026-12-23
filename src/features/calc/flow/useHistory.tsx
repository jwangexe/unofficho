import { ControlButton } from '@xyflow/react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { begin, record, redo, undo, type History } from './history';
import { tr } from '@/i18n';

/** Is this canvas the one on the screen? The feed keeps the cards either side of it too. */
function onScreen(pane: HTMLElement | null) {
  if (!pane) return false;
  const r = pane.getBoundingClientRect();
  const middle = r.top + r.height / 2;
  return r.height > 0 && middle > 0 && middle < window.innerHeight;
}

/**
 * Undo and redo for a canvas, by Ctrl+Z and Ctrl+Shift+Z or Ctrl+Y (⌘ on a Mac) or its buttons. `board` is what is
 * undone: plain data, compared by its JSON.
 */
export function useHistory<T>({
  board,
  ready = true,
  busy = false,
  locked,
  what,
  restore,
  paneRef,
}: {
  board: T;
  /** False while the first blocks are still being placed, which is not a step to undo. */
  ready?: boolean;
  /** A block is being dragged: one step, noted when it is let go. */
  busy?: boolean;
  /** Answered: nothing can be changed. */
  locked: boolean;
  /** The one thing changed between two boards, if quick changes to it should be one step (typing). */
  what?: (before: T, after: T) => string | undefined;
  restore: (board: T) => void;
  paneRef: RefObject<HTMLElement | null>;
}) {
  const history = useRef<History<T> | null>(null);
  const [, redraw] = useState(0);
  const key = JSON.stringify(board);
  useEffect(() => {
    if (busy) return;
    if (!ready) history.current = null;
    else if (!history.current) history.current = begin(board);
    else if (JSON.stringify(history.current.present) !== key) {
      history.current = record(history.current, board, Date.now(), what?.(history.current.present, board));
      redraw((n) => n + 1);
    }
  }, [key, ready, busy]); // eslint-disable-line react-hooks/exhaustive-deps

  const move = (step: typeof undo) => {
    const h = history.current;
    if (!h || locked || busy) return;
    const next = step(h);
    if (next === h) return;
    history.current = next;
    restore(next.present);
    redraw((n) => n + 1);
  };
  const moveRef = useRef(move);
  moveRef.current = move;

  useEffect(() => {
    if (locked) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.defaultPrevented) return;
      const k = e.key.toLowerCase();
      const step = k === 'z' ? (e.shiftKey ? redo : undo) : k === 'y' && !e.shiftKey ? redo : null;
      if (!step || !onScreen(paneRef.current) || document.querySelector('[role="dialog"]')) return;
      // Text boxes elsewhere keep their own undo; a number typed on the canvas is a step like any other.
      const t = e.target instanceof Element ? e.target : null;
      if (t?.closest('input, textarea, [contenteditable="true"]') && !paneRef.current!.contains(t)) return;
      e.preventDefault();
      moveRef.current(step);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [locked, paneRef]);

  return {
    undo: () => move(undo),
    redo: () => move(redo),
    canUndo: !locked && !!history.current?.past.length,
    canRedo: !locked && !!history.current?.future.length,
    /** Start again from this board: nothing before it can be undone. */
    restart: (from: T) => {
      history.current = begin(from);
      redraw((n) => n + 1);
    },
  };
}

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** Beside the zoom buttons. */
export function UndoControls({ history }: { history: Pick<ReturnType<typeof useHistory>, 'undo' | 'redo' | 'canUndo' | 'canRedo'> }) {
  // One arrow, turned over for redo.
  const arrow = (flip: boolean) => (
    <svg viewBox="0 0 14 14" aria-hidden>
      <path transform={flip ? 'matrix(-1 0 0 1 14 0)' : undefined} d="M5 0v3h4a5 5 0 0 1 0 10H3v-2h6a3 3 0 0 0 0-6H5v3L0 4z" />
    </svg>
  );
  return (
    <>
      <ControlButton
        onClick={history.undo}
        disabled={!history.canUndo}
        aria-label={tr('Undo')}
        title={tr('Undo ({0})', MAC ? '⌘Z' : 'Ctrl+Z')}
      >
        {arrow(false)}
      </ControlButton>
      <ControlButton
        onClick={history.redo}
        disabled={!history.canRedo}
        aria-label={tr('Redo')}
        title={tr('Redo ({0})', MAC ? '⇧⌘Z' : 'Ctrl+Y')}
      >
        {arrow(true)}
      </ControlButton>
    </>
  );
}
