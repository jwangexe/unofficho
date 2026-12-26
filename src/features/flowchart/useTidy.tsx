import './flowchart.css';
import { BaseEdge, useNodesInitialized, useReactFlow, useUpdateNodeInternals, type Edge, type EdgeProps, type Node } from '@xyflow/react';
import { useEffect, useMemo, useState } from 'react';
import type { PaneSize } from './usePaneSize';
import { routePath, tidy, type Point, type TidyEdge, type TidyResult } from './tidy';

type RouteEdge = Edge<{ points: Point[]; label?: string }, 'route'>;

/** An arrow of a tidied flowchart, along its worked-out route; `label` is written on it, near its end. */
export function RouteView({ data, markerEnd }: EdgeProps<RouteEdge>) {
  if (!data) return null;
  const end = data.points.at(-1)!;
  // On the side the curve does not come from, so it is clear of the line.
  const fromAbove = data.points.at(-2)!.y < end.y - 1;
  return (
    <>
      <BaseEdge path={routePath(data.points)} markerEnd={markerEnd} />
      {data.label && (
        <text x={end.x - 24} y={fromAbove ? end.y + 18 : end.y - 10} textAnchor="middle" className="flow-label">
          {data.label}
        </text>
      )}
    </>
  );
}

/**
 * Once a canvas is solved, its blocks and arrows laid out as a flowchart that ends at `sink`; null until then. The
 * student's own arrangement is left as it was: this only changes what is drawn.
 */
export function useTidy<N extends Node, E extends Edge>({
  solved,
  pane,
  sink,
  keep,
  nodes,
  edges,
  label,
}: {
  /** The canvas's size, to fit the flowchart to. */
  pane: PaneSize;
  solved: boolean;
  sink: string;
  /** A block to show even when no arrow leads from it to the sink. */
  keep?: string;
  nodes: N[];
  edges: E[];
  label?: (e: E) => string | undefined;
}) {
  const rf = useReactFlow();
  const updateInternals = useUpdateNodeInternals();
  const measured = useNodesInitialized();
  const [layout, setLayout] = useState<TidyResult | null>(null);

  // Blocks change size when they are solved (their controls go), so lay out again whenever a size changes.
  const sizes = nodes.map((n) => `${n.id}:${n.measured?.width}x${n.measured?.height}`).join();
  useEffect(() => {
    if (!solved || !measured) return;
    let frame = 0;
    // The dots move with the controls gone: have them measured before reading where arrows start and end.
    updateInternals(nodes.map((n) => n.id));
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const dot = (id: string, side: 'source' | 'target', handle?: string | null) => {
          const n = rf.getInternalNode(id);
          const d = n?.internals.handleBounds?.[side]?.find((h) => (side === 'source' && !handle) || h.id === handle);
          return d ? d.y + d.height / 2 : (n?.measured.height ?? 0) / 2;
        };
        const wires: TidyEdge[] = edges.map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          sy: dot(e.source, 'source', e.sourceHandle),
          ty: dot(e.target, 'target', e.targetHandle),
        }));
        const boxes = rf
          .getNodes()
          .filter((n) => n.measured?.width && n.measured.height)
          .map((n) => ({ id: n.id, w: n.measured!.width!, h: n.measured!.height! }));
        setLayout(tidy(boxes, wires, sink, keep));
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [solved, measured, sizes]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = solved ? layout : null;
  // Fitted once it is drawn, and again if it is laid out again or the canvas changes size. Clear of the Save button on top.
  useEffect(() => {
    if (!shown) return;
    const frame = requestAnimationFrame(
      () => void rf.fitView({ maxZoom: 1, minZoom: 0.1, padding: { top: '68px', left: '16px', right: '16px', bottom: '64px' } }),
    );
    return () => cancelAnimationFrame(frame);
  }, [shown, pane.width, pane.height, rf]);

  return useMemo(() => {
    if (!shown) return null;
    return {
      width: shown.width,
      height: shown.height,
      nodes: nodes.map((n) => {
        const position = shown.positions[n.id];
        return position ? { ...n, position, selected: false } : { ...n, hidden: true };
      }),
      edges: edges
        .filter((e) => shown.routes[e.id])
        .map((e) => ({
          ...e,
          type: 'route',
          selected: false,
          selectable: false,
          reconnectable: false,
          data: { points: shown.routes[e.id]!, label: label?.(e) },
        })) as unknown as E[],
    };
  }, [shown, nodes, edges]); // eslint-disable-line react-hooks/exhaustive-deps
}
