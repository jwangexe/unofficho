import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { prefersReducedMotion } from '@/ui/Feed';
import type { Chip } from './store';

/** How far a mouse moves before a press becomes a drag. */
const MOUSE_SLOP = 6;
/** A finger holds still this long to pick a chip up; a finger that moves first is scrolling. */
const HOLD_MS = 250;
const TOUCH_SLOP = 8;

export interface ChipDrag {
  chip: Chip;
  x: number;
  y: number;
  /** The pointer is over the drop zone. */
  over: boolean;
}

interface Press {
  chip: Chip;
  pointerId: number;
  x: number;
  y: number;
  touch: boolean;
  timer?: ReturnType<typeof setTimeout>;
  /** The chip has moved since it was picked up (a held finger that lifts in place is still a tap). */
  moved: boolean;
}

/**
 * Dragging a chip onto a drop zone. A mouse drags at once; on a touch screen the chip is held
 * briefly first, so swipes still scroll the card. Dropping on the zone calls onDrop; a press
 * that never moved the chip stays an ordinary click. Only the finger that picked the chip up
 * moves it.
 */
export function useChipDrag({
  zoneRef,
  scopeRef,
  onDrop,
  enabled,
}: {
  zoneRef: RefObject<HTMLElement | null>;
  /** The element the chips are in: while a chip is held, touches here must not scroll. */
  scopeRef: RefObject<HTMLElement | null>;
  onDrop: (chip: Chip) => void;
  enabled: boolean;
}) {
  const [drag, setDrag] = useState<ChipDrag | null>(null);
  const press = useRef<Press | null>(null);
  const dragging = useRef(false);
  const onDropRef = useRef(onDrop);
  onDropRef.current = onDrop;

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
    const overZone = (x: number, y: number) => {
      const r = zoneRef.current?.getBoundingClientRect();
      return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    };
    const end = () => {
      const p = press.current;
      clearTimeout(p?.timer);
      press.current = null;
      if (!dragging.current) return;
      dragging.current = false;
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
        setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, over: overZone(e.clientX, e.clientY) });
      } else if (p.touch && dist > TOUCH_SLOP) end();
      else if (!p.touch && dist > MOUSE_SLOP) {
        p.moved = true;
        dragging.current = true;
        setDrag({ chip: p.chip, x: e.clientX, y: e.clientY, over: overZone(e.clientX, e.clientY) });
      }
    };
    const up = (e: PointerEvent) => {
      if (!mine(e)) return;
      const chip = press.current!.chip;
      const dropped = dragging.current && press.current!.moved && overZone(e.clientX, e.clientY);
      end();
      if (dropped) onDropRef.current(chip);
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
  }, [enabled, zoneRef]);

  /** Props for a chip that can be dragged. */
  const bind = (chip: Chip) => ({
    onPointerDown: (e: ReactPointerEvent) => {
      // One chip at a time: a second finger does not take over.
      if (!enabled || e.button !== 0 || (press.current?.touch && press.current.pointerId !== e.pointerId)) return;
      const touch = e.pointerType !== 'mouse';
      const p: Press = { chip, pointerId: e.pointerId, x: e.clientX, y: e.clientY, touch, moved: false };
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
        setDrag({ chip, x: p.x, y: p.y, over: false });
      }, HOLD_MS);
    },
  });

  return { drag, bind };
}
