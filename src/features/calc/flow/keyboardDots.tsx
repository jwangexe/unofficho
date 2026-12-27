/**
 * Joining blocks from the keyboard, on both Blocks canvases. Enter on a block's dot starts an arrow; Tab or the arrow keys
 * then move between the gaps that can take it, Enter connects and Escape goes back. Delete on a filled gap takes its arrow
 * off. Dragging and tapping are React Flow's own, and unchanged.
 */
import { Handle, Position, useNodeId, useReactFlow } from '@xyflow/react';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { flushSync } from 'react-dom';
import { tr } from '@/i18n';

export interface Wiring {
  /** Is this block still on the canvas? Undo can take one away. */
  has: (node: string) => boolean;
  paneRef: RefObject<HTMLElement | null>;
  /** The block that ends the working. Its gap is offered after the other empty ones. */
  last: string | undefined;
  canConnect: (source: string, target: string, gap: string) => boolean;
  connect: (source: string, target: string, gap: string) => void;
  /** Take the arrow off a gap; the newest, where it takes several. */
  disconnect: (target: string, gap: string) => void;
}

interface Ctx extends Wiring {
  from: { node: string; name: string } | null;
  setFrom: (from: Ctx['from']) => void;
  /** The dot with the focus: it stays a tab stop whatever happens to its arrow, or the focus would be lost. */
  focused: string | null;
  setFocused: (key: string | null) => void;
  hint: string | null;
  setHint: (hint: string | null) => void;
}
const DotCtx = createContext<Ctx | null>(null);

export function KeyboardDots({ children, ...wiring }: Wiring & { children: ReactNode }) {
  const [started, setFrom] = useState<Ctx['from']>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const from = started && wiring.has(started.node) ? started : null;
  const gone = !!started && !from;
  const lost = focused !== null && !wiring.has(focused.slice(0, focused.lastIndexOf('/')));
  useEffect(() => {
    // The block an arrow started from, or the one with the focus, was undone: a removed element gets no blur event.
    if (gone || lost) {
      setFrom(null);
      setHint(null);
    }
    if (lost) setFocused(null);
  }, [gone, lost]);
  return <DotCtx.Provider value={{ ...wiring, from, setFrom, focused, setFocused, hint, setHint }}>{children}</DotCtx.Provider>;
}

/** What the keys do now, along the top of the canvas; also read out. Empty until a dot is reached from the keyboard. */
export function DotHint() {
  const { hint } = useContext(DotCtx)!;
  return (
    <p
      aria-live="polite"
      data-dot-hint
      className={hint ? 'pointer-events-none absolute inset-x-2 top-2 z-10 rounded-lg bg-text px-3 py-1.5 text-sm text-bg' : 'sr-only'}
    >
      {hint}
    </p>
  );
}

/** Room kept round a dot, at the bottom for the zoom buttons. At the top, the hint must not cover the block's title. */
const MARGIN = { side: 24, title: 8, bottom: 72 };

/** A dot that arrows are drawn from (`source`) or to (`target`). */
export function Dot({
  type,
  id,
  name,
  enabled,
  filled = false,
}: {
  type: 'source' | 'target';
  id: string;
  /** For a screen reader: the block and its value, or the gap and its block. */
  name: string;
  enabled: boolean;
  /** A gap with an arrow that can be taken off. */
  filled?: boolean;
}) {
  const node = useNodeId()!;
  const rf = useReactFlow();
  const { paneRef, last, canConnect, connect, disconnect, from, setFrom, focused, setFocused, hint, setHint } = useContext(DotCtx)!;
  const key = `${node}/${id}`;
  const source = type === 'source';
  const started = source && from?.node === node;
  const open = !source && !!from && canConnect(from.node, node, id);
  const stop = enabled && (source ? !from || started : open || (!from && (filled || focused === key)));

  const wasFilled = useRef(filled);
  useEffect(() => {
    if (wasFilled.current === filled) return;
    wasFilled.current = filled;
    // Undo and redo change the arrow under the focus too.
    if (focused !== key || from) return;
    if (!filled) setHint(tr('Arrow removed.'));
    else if (hint === tr('Arrow removed.')) setHint(tr('Press Delete to remove this arrow.'));
  });

  const dots = () => [...(paneRef.current?.querySelectorAll<HTMLElement>('.flow-handle') ?? [])];
  const place = (e: HTMLElement) => [e.dataset.nodeid!, e.dataset.handleid!] as const;
  /** The gaps an arrow from this block can go to: empty ones, the last block's, then those it would replace or join. */
  const gapsFor = (from: string) => {
    const rank = (e: HTMLElement) => (e.dataset.filled ? 2 : e.dataset.nodeid === last ? 1 : 0);
    return dots()
      .filter((e) => e.classList.contains('target') && canConnect(from, ...place(e)))
      .sort((a, b) => rank(a) - rank(b));
  };
  const focus = (e: HTMLElement | undefined) => e?.focus({ preventScroll: true });
  const cancel = () => {
    const back = from!.node;
    flushSync(() => setFrom(null));
    focus(dots().find((e) => e.classList.contains('source') && e.dataset.nodeid === back));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const press = e.key === 'Enter' || e.key === ' ';
    const step = e.key === 'Tab' ? (e.shiftKey ? -1 : 1) : /^Arrow(Down|Right)$/.test(e.key) ? 1 : /^Arrow(Up|Left)$/.test(e.key) ? -1 : 0;
    const remove = !from && filled && (e.key === 'Delete' || e.key === 'Backspace');
    if (!press && !remove && !(from && (step || e.key === 'Escape'))) return;
    // Not for the feed, the block or full screen as well.
    e.preventDefault();
    e.stopPropagation();
    if (press && e.repeat) return;
    if (remove) {
      disconnect(node, id);
    } else if (from && (e.key === 'Escape' || (press && source))) cancel();
    else if (from && press) {
      connect(from.node, node, id);
      setFrom(null);
      setHint(tr('Connected {0} to {1}. Press Delete to remove the arrow.', from.name, name));
    } else if (from) {
      const gaps = gapsFor(from.node);
      focus(gaps[(gaps.indexOf(e.currentTarget) + step + gaps.length) % gaps.length]);
    } else if (press && source) {
      const [first] = gapsFor(node);
      if (!first) return setHint(tr('No gap can take this yet. Add a block first.'));
      // The gap can be focused only once it is drawn as a tab stop.
      flushSync(() => {
        setFrom({ node, name });
        setHint(tr('Connecting from {0}. Tab moves between gaps, Enter connects, Escape cancels.', name));
      });
      focus(first);
    }
  };

  const onFocus = (e: FocusEvent<HTMLElement>) => {
    const dot = e.currentTarget;
    setFocused(key);
    // Tapped or clicked, not reached from the keyboard.
    if (!dot.matches(':focus-visible')) return;
    if (!from) setHint(source ? tr('Press Enter to connect from here.') : tr('Press Delete to remove this arrow.'));
    // Slide the canvas to a dot that is out of view, once React Flow has undone the browser's own scrolling.
    requestAnimationFrame(() => {
      const pane = paneRef.current?.getBoundingClientRect();
      if (!pane?.width) return;
      const r = dot.getBoundingClientRect();
      const { x, y, zoom } = rf.getViewport();
      const hint = paneRef.current!.querySelector('[data-dot-hint]')!.getBoundingClientRect();
      const top = Math.min(
        hint.bottom + MARGIN.title + r.top - (dot.closest('.react-flow__node') ?? dot).getBoundingClientRect().top,
        pane.bottom - MARGIN.bottom - r.height,
      );
      const into = (a: number, b: number, low: number, high: number) => (a < low ? low - a : b > high ? high - b : 0);
      const dx = into(r.left, r.right, pane.left + MARGIN.side, pane.right - MARGIN.side);
      const dy = into(r.top, r.bottom, top, pane.bottom - MARGIN.bottom);
      if (dx || dy) void rf.setViewport({ x: x + dx, y: y + dy, zoom });
    });
  };

  const onBlur = (e: FocusEvent<HTMLElement>) => {
    // The window lost the focus, not the dot: it is still here on coming back.
    if (document.activeElement === e.currentTarget) return;
    const to = e.relatedTarget;
    if (to instanceof Element && to.matches('.flow-handle') && paneRef.current?.contains(to)) return;
    setFocused(null);
    setFrom(null);
    setHint(null);
  };

  return (
    <Handle
      type={type}
      position={source ? Position.Right : Position.Left}
      id={id}
      isConnectable={enabled}
      data-filled={filled || undefined}
      // `nokey`: React Flow leaves its keys alone, so Delete here does not delete the selected block.
      className={`flow-handle nokey ${started || open ? 'flow-dot-open' : ''}`}
      {...(stop && {
        role: 'button',
        tabIndex: 0,
        'aria-label': source ? tr('Connect from {0}', name) : filled ? tr('Gap {0}, filled', name) : tr('Gap {0}, empty', name),
        ...(source && { 'aria-pressed': started }),
        ...(!source && filled && !from && { 'aria-keyshortcuts': 'Delete' }),
        onKeyDown,
        onFocus,
        onBlur,
      })}
    />
  );
}
