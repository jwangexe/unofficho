import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { prefersReducedMotion } from '@/ui/Feed';

/** How far a mouse moves before a press becomes a drag. */
const MOUSE_SLOP = 6;
/** A finger holds still this long to pick a chip up; a finger that moves first is scrolling. */
const HOLD_MS = 250;
const TOUCH_SLOP = 8;

export interface Drag<P, T> {
  item: P;
  x: number;
  y: number;
  /** What the pointer is over that would take the item, if anything. */
  target: T | null;
}

interface Press<P> {
  item: P;
  pointerId: number;
  x: number;
  y: number;
  touch: boolean;
  timer?: ReturnType<typeof setTimeout>;
  /** The chip has moved since it was picked up (a held finger that lifts in place is still a tap). */
  moved: boolean;
}

/**
 * Dragging something (a chip, a block) onto a drop target. A mouse drags at once; on a touch
 * screen the item is held briefly first, so swipes still scroll the card. `resolve` says what
 * the pointer is over; dropping on a target calls onDrop, and a press that never moved stays an
 * ordinary click. Only the finger that picked the item up moves it.
 */
export function useDrag<P, T>({
  resolve,
  scopeRef,
  onDrop,
  enabled,
}: {
  /** The drop target under a point, for this item, or null. */
  resolve: (x: number, y: number, item: P) => T | null;
  /** The element the items are in: while one is held, touches here must not scroll. */
  scopeRef: RefObject<HTMLElement | null>;
  onDrop: (item: P, target: T) => void;
  enabled: boolean;
}) {
  const [drag, setDrag] = useState<Drag<P, T> | null>(null);
  const press = useRef<Press<P> | null>(null);
  const dragging = useRef(false);
  const onDropRef = useRef(onDrop);
  onDropRef.current = onDrop;
  const resolveRef = useRef(resolve);
  resolveRef.current = resolve;

  // Touch scrolling can only be stopped by a touchmove listener that is not passive and is in place before the finger lands.
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;
    const block = (e: Event) => dragging.current && e.preventDefault();
    const menu = (e: Event) => press.current?.touch && e.preventDefault();
    scope.addEventListener('touchmove', block, { passive: false });
    scope.addEventListener('contextmenu', menu);
    return () => {
      scope.removeEventListener('touchmove', block);
      scope.removeEventListener('contextmenu', menu);
    };
  }, [scopeRef]);

  useEffect(() => {
    if (!enabled) return;
    const at = (p: Press<P>, x: number, y: number) => resolveRef.current(x, y, p.item);
    const end = () => {
      const p = press.current;
      clearTimeout(p?.timer);
      press.current = null;
      if (!dragging.current) return;
      dragging.current = false;
      document.documentElement.style.userSelect = '';
      setDrag(null);
      if (!p?.moved) return;
      // The click that follows a real drag belongs to the drag, not to whatever is under the pointer.
      const swallow = (e: Event) => {
        e.stopPropagation();
        e.preventDefault();
      };
      window.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
    };
    const mine = (e: PointerEvent) => press.current?.pointerId === e.pointerId;
    const move = (e: PointerEvent) => {
      const p = press.current;
      if (!p || !mine(e)) return;
      const dist = Math.hypot(e.clientX - p.x, e.clientY - p.y);
      if (dragging.current) {
        if (dist > TOUCH_SLOP) p.moved = true;
        setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, target: at(p, e.clientX, e.clientY) });
      } else if (p.touch && dist > TOUCH_SLOP) end();
      else if (!p.touch && dist > MOUSE_SLOP) {
        p.moved = true;
        dragging.current = true;
        // A mouse drag would otherwise select the text it passes over.
        document.documentElement.style.userSelect = 'none';
        window.getSelection()?.removeAllRanges();
        setDrag({ item: p.item, x: e.clientX, y: e.clientY, target: at(p, e.clientX, e.clientY) });
      }
    };
    const up = (e: PointerEvent) => {
      if (!mine(e)) return;
      const p = press.current!;
      const target = dragging.current && p.moved ? at(p, e.clientX, e.clientY) : null;
      end();
      if (target !== null) onDropRef.current(p.item, target);
    };
    const cancel = (e: PointerEvent) => mine(e) && end();
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      end();
    };
  }, [enabled]);

  /** Props for an item that can be dragged. */
  const bind = (item: P) => ({
    onPointerDown: (e: ReactPointerEvent) => {
      // One item at a time: a second finger does not take over.
      if (!enabled || e.button !== 0 || (press.current?.touch && press.current.pointerId !== e.pointerId)) return;
      const touch = e.pointerType !== 'mouse';
      const p: Press<P> = { item, pointerId: e.pointerId, x: e.clientX, y: e.clientY, touch, moved: false };
      press.current = p;
      if (!touch) return;
      p.timer = setTimeout(() => {
        if (press.current !== p) return;
        if (!prefersReducedMotion()) {
          try {
            navigator.vibrate?.(10);
          } catch {
            // No vibration without a user gesture in some browsers; the lifted chip shows it anyway.
          }
        }
        dragging.current = true;
        setDrag({ item, x: p.x, y: p.y, target: null });
      }, HOLD_MS);
    },
  });

  return { drag, bind };
}
