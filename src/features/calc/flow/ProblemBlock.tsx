import { BaseEdge, Handle, Position, useUpdateNodeInternals, type Edge, type EdgeProps } from '@xyflow/react';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { tr } from '@/i18n';

/** The question's block on the canvas. */
export const PROBLEM = 'problem';
/** The gap-like point on a given's left that its arrow from the question goes into. The student cannot use it. */
export const FROM_PROBLEM = 'from';

export type Side = 'left' | 'right';
/** A given (its key in the question) and the side of the question its arrow leaves from. */
export interface ProblemLink {
  key: string;
  side: Side;
}
export const problemHandle = (key: string, side: Side) => `${key}:${side}`;

interface Mark {
  left: number;
  right: number;
  y: number;
}

/**
 * The question, as a block: each given's number is marked, and underlined out to the edge its arrow leaves from. The
 * line runs in the space between two lines of text, so it crosses no words.
 */
export function ProblemBlock({ id, links, children }: { id: string; links: readonly ProblemLink[]; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [width, setWidth] = useState(0);
  const updateInternals = useUpdateNodeInternals();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const box = el.getBoundingClientRect();
      if (!box.width) return;
      const zoom = box.width / el.offsetWidth;
      const found: Record<string, Mark> = {};
      const taken: number[] = [];
      // A number told twice (in a case study's stem and its part) is linked from the part.
      for (const m of [...el.querySelectorAll<HTMLElement>('[data-problem-text] [data-given], [data-problem-stem] [data-given]')].sort(
        (a, b) => Number(!!a.closest('[data-problem-stem]')) - Number(!!b.closest('[data-problem-stem]')),
      )) {
        const key = m.dataset.given!;
        if (found[key]) continue;
        const r = m.getBoundingClientRect();
        let y = Math.round((r.bottom - box.top) / zoom + 2);
        // Two numbers on one line of text: their lines run side by side.
        while (taken.some((t) => Math.abs(t - y) < 3)) y += 3;
        taken.push(y);
        found[key] = { left: (r.left - box.left) / zoom, right: (r.right - box.left) / zoom, y };
      }
      setMarks((old) => (JSON.stringify(old) === JSON.stringify(found) ? old : found));
      setWidth(el.offsetWidth);
    };
    measure();
    // The maths fonts change where the numbers are once they load.
    void document.fonts?.ready.then(measure);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => updateInternals(id), [marks, id, updateInternals]);

  return (
    <div
      ref={ref}
      role="group"
      aria-label={tr('Question')}
      className="flow-problem w-min min-w-[340px] rounded-xl border border-l-4 border-border border-l-text bg-surface text-text shadow-sm"
    >
      {children}
      {links.map(({ key, side }) => {
        const m = marks[key];
        if (!m) return null;
        return (
          <span
            key={key}
            aria-hidden
            className="pointer-events-none absolute border-t-2 border-dotted border-accent"
            style={side === 'right' ? { top: m.y, left: m.left, right: 0 } : { top: m.y, left: 0, width: m.right }}
          />
        );
      })}
      {Object.entries(marks).flatMap(([key, m]) =>
        (['left', 'right'] as const).map((side) => (
          <Handle
            key={problemHandle(key, side)}
            type="source"
            id={problemHandle(key, side)}
            position={side === 'left' ? Position.Left : Position.Right}
            isConnectable={false}
            className="flow-fixed"
            style={{ top: m.y + 1, left: side === 'left' ? 0 : width }}
          />
        )),
      )}
    </div>
  );
}

export type LinkEdge = Edge<{ side: Side; order: number }, 'link'>;

/** The fixed arrow from a number in the question to its block: straight across, or round the left when the block is below. */
export function LinkView({ sourceX: x, sourceY: y, targetX: tx, targetY: ty, markerEnd, data }: EdgeProps<LinkEdge>) {
  const reach = data?.side === 'left' ? 48 + 8 * (data.order ?? 0) : Math.max(24, Math.abs(tx - x) / 2);
  const out = data?.side === 'left' ? x - reach : x + reach;
  return <BaseEdge path={`M${x},${y} C${out},${y} ${tx - reach},${ty} ${tx},${ty}`} markerEnd={markerEnd} />;
}
