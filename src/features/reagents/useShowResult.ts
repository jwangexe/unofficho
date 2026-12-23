import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/ui/Feed';

/**
 * The explanation appears below the options, often off screen on a phone: bring it into view within the card (never the
 * feed), so the card stops on it until the student taps Next. Call `justAnswered` when they answer, so that scrolling
 * back to an old card does not move it.
 */
export function useShowResult(done: boolean) {
  const scroller = useRef<HTMLDivElement>(null);
  const explanation = useRef<HTMLElement>(null);
  const fresh = useRef(false);
  useEffect(() => {
    const box = scroller.current;
    const el = explanation.current;
    if (!done || !fresh.current || !box || !el) return;
    fresh.current = false;
    const view = box.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    // Show all of it if it fits, otherwise its start.
    const down = Math.min(r.bottom - view.bottom + 16, r.top - view.top - 8);
    if (down > 0) box.scrollTo({ top: box.scrollTop + down, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [done]);
  return { scroller, explanation, justAnswered: () => void (fresh.current = true) };
}
