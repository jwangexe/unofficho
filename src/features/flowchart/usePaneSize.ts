import { useLayoutEffect, useState, type RefObject } from 'react';

export interface PaneSize {
  width: number;
  height: number;
}

/** The canvas's size on screen, kept up to date. */
export function usePaneSize(paneRef: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState<PaneSize>({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = paneRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setSize({ width: el.clientWidth, height: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [paneRef]);
  return size;
}
