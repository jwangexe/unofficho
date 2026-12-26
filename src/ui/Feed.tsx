import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from 'react';
import { tr } from '@/i18n';

export interface FeedHandle {
  scrollTo: (index: number) => void;
}

export const prefersReducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** True when a key press belongs to a text field or an open dialog rather than the feed. */
const keyIsTaken = (e: KeyboardEvent) => {
  const t = e.target instanceof Element ? e.target : null;
  return (
    e.defaultPrevented ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    !!t?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]') ||
    !!document.querySelector('[role="dialog"]')
  );
};

const scrolls = (e: Element) => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY);
const hasMore = (e: Element, step: number) => (step > 0 ? e.scrollTop + e.clientHeight < e.scrollHeight - 2 : e.scrollTop > 2);

/** What scrolls a card taller than the screen, if this one is: not a small box in it, or a palette down one side. The bars above and below take more than half of a short screen. */
const longPart = (card: Element) =>
  [...card.querySelectorAll('*')].find(
    (e) => e.clientHeight >= card.clientHeight / 3 && e.clientWidth >= card.clientWidth / 2 && scrolls(e),
  );

/** The box round the focused element that the browser itself will scroll with this key. */
function focusedBox(target: EventTarget | null, card: Element, step: number) {
  for (let e = target instanceof Element ? target : null; e && e !== card && card.contains(e); e = e.parentElement)
    if (scrolls(e) && hasMore(e, step)) return e;
  return null;
}

/**
 * Vertical, snap-scrolling feed: one item per screen. Only items near the current one are
 * rendered, so long feeds stay cheap; neighbours are mounted ahead of time so the next card
 * appears instantly. Off-screen cards are inert (no focus, hidden from screen readers).
 * On a keyboard, ↓ / PageDown / J go to the next card and ↑ / PageUp / K to the previous one. The arrow and page keys first
 * read a card taller than the screen to its end.
 */
export const Feed = forwardRef(function Feed<T>(
  {
    items,
    getKey,
    render,
    onIndexChange,
    locked = false,
    itemLabel = tr('Card'),
  }: {
    items: readonly T[];
    getKey: (item: T) => string;
    render: (item: T, index: number, active: boolean) => ReactNode;
    onIndexChange?: (index: number) => void;
    locked?: boolean;
    /** Announced to screen readers as "<itemLabel> 3". */
    itemLabel?: string;
  },
  ref: React.Ref<FeedHandle>,
) {
  const el = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const scrollTo = useCallback((i: number) => {
    const node = el.current;
    if (!node) return;
    node.scrollTo({ top: i * node.clientHeight, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, []);
  useImperativeHandle(ref, () => ({ scrollTo }), [scrollTo]);

  const onScroll = useCallback(() => {
    const node = el.current;
    if (!node || node.clientHeight === 0) return;
    const i = Math.round(node.scrollTop / node.clientHeight);
    if (i !== index) {
      setIndex(i);
      onIndexChange?.(i);
    }
  }, [index, onIndexChange]);

  // When the feed changes height (full screen, a rotated phone), stay on the same card.
  const indexRef = useRef(index);
  indexRef.current = index;
  useEffect(() => {
    const node = el.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    let height = node.clientHeight;
    const ro = new ResizeObserver(() => {
      if (node.clientHeight === height) return;
      height = node.clientHeight;
      node.scrollTop = indexRef.current * height;
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (keyIsTaken(e)) return;
      const step = ['ArrowDown', 'PageDown', 'j'].includes(e.key) ? 1 : ['ArrowUp', 'PageUp', 'k'].includes(e.key) ? -1 : 0;
      if (!step) return;
      const card = el.current?.children[index];
      const long = card && e.key.length > 1 ? longPart(card) : undefined;
      if (card && e.key.length > 1) {
        if (focusedBox(e.target, card, step)) return;
        if (long && hasMore(long, step)) {
          e.preventDefault();
          const by = e.key.startsWith('Page') ? long.clientHeight * 0.85 : 80;
          // A key held down scrolls in many small jumps, which a smooth scroll would keep restarting.
          long.scrollBy({ top: step * by, behavior: e.repeat || prefersReducedMotion() ? 'auto' : 'smooth' });
          return;
        }
      }
      if (locked) return;
      e.preventDefault();
      // Held down to read a long card: stop at its end.
      if (long && e.repeat) return;
      scrollTo(Math.min(items.length - 1, Math.max(0, index + step)));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [locked, index, items.length, scrollTo]);

  return (
    <>
      <div
        ref={el}
        onScroll={onScroll}
        className={`h-full snap-y snap-mandatory overscroll-y-contain ${locked ? 'overflow-hidden' : 'overflow-y-auto'}`}
      >
        {items.map((item, i) => (
          <section key={getKey(item)} className="h-full snap-start snap-always" inert={i !== index} aria-label={`${itemLabel} ${i + 1}`}>
            {Math.abs(i - index) <= 2 ? render(item, i, i === index) : null}
          </section>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {itemLabel} {index + 1}
      </p>
    </>
  );
}) as <T>(
  p: {
    items: readonly T[];
    getKey: (item: T) => string;
    render: (item: T, index: number, active: boolean) => ReactNode;
    onIndexChange?: (index: number) => void;
    locked?: boolean;
    itemLabel?: string;
  } & { ref?: React.Ref<FeedHandle> },
) => ReactNode;
