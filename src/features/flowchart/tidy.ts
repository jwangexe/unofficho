/**
 * Lays a finished canvas out as a flowchart: columns from left to right, ending at the answer. Pure, so it can be tested.
 *
 * Each block sits in the column just before the blocks it feeds, so arrows are short. An arrow bends only in the gaps
 * between columns and crosses a column in a lane of its own, so it never runs over a block.
 */
export interface TidyNode {
  id: string;
  w: number;
  h: number;
}
export interface TidyEdge {
  id: string;
  source: string;
  target: string;
  /** Where the arrow leaves the source and enters the target, measured down from each block's top. */
  sy: number;
  ty: number;
}
export interface Point {
  x: number;
  y: number;
}
export interface TidyResult {
  /** Top left of each block. Blocks that do not lead to the sink are left out. */
  positions: Record<string, Point>;
  routes: Record<string, Point[]>;
  width: number;
  height: number;
}

/** Space between blocks in a column. */
const ROW_GAP = 28;
const LANE = 8;
/** Space between columns, wider where arrows have further to climb. */
const GUTTER = { min: 64, max: 128 };

/** A block, or a lane for an arrow to cross a column in. */
interface Item extends TidyNode {
  layer: number;
  lane: boolean;
  y: number;
}
interface Link {
  from: Item;
  to: Item;
  sy: number;
  ty: number;
}

export function tidy(allNodes: readonly TidyNode[], allEdges: readonly TidyEdge[], sink: string, keep?: string): TidyResult {
  // Only what leads to the sink, and `keep`.
  const used = new Set([sink]);
  for (const id of used) for (const e of allEdges) if (e.target === id) used.add(e.source);
  const edges = allEdges.filter((e) => used.has(e.source) && used.has(e.target));

  // A block's layer is its longest way to the sink, counted from the right.
  const layerOf = new Map<string, number>();
  const layer = (id: string): number => {
    const known = layerOf.get(id);
    if (known !== undefined) return known;
    const l = Math.max(-1, ...edges.filter((e) => e.source === id).map((e) => layer(e.target))) + 1;
    layerOf.set(id, l);
    return l;
  };
  const items = new Map<string, Item>();
  const layers: Item[][] = [];
  const put = (item: Item) => (layers[item.layer] ??= []).push(item);
  for (const n of allNodes) if (used.has(n.id)) items.set(n.id, { ...n, layer: layer(n.id), lane: false, y: 0 });

  // Nothing runs from `keep` to the sink: it has a column of its own, on the far left.
  const apart = used.has(keep!) ? undefined : allNodes.find((n) => n.id === keep);
  const columns = 1 + Math.max(...[...items.values()].map((it) => it.layer));
  if (apart) items.set(apart.id, { ...apart, layer: columns, lane: false, y: 0 });

  // Arrows cut into links between neighbouring columns, through lanes.
  const links: Link[] = [];
  const lanes = new Map<string, Item[]>();
  for (const e of edges) {
    const from = items.get(e.source)!;
    const to = items.get(e.target)!;
    const through: Item[] = [];
    for (let l = from.layer - 1; l > to.layer; l--) through.push({ id: `${e.id}@${l}`, w: 0, h: LANE, layer: l, lane: true, y: 0 });
    lanes.set(e.id, through);
    const stops = [from, ...through, to];
    for (let i = 1; i < stops.length; i++) {
      const [a, b] = [stops[i - 1]!, stops[i]!];
      links.push({ from: a, to: b, sy: a.lane ? LANE / 2 : e.sy, ty: b.lane ? LANE / 2 : e.ty });
    }
  }

  // First order: walk back from the sink, taking each block's arrows from top to bottom.
  const seen = new Set<Item>();
  const visit = (item: Item) => {
    if (seen.has(item)) return;
    seen.add(item);
    put(item);
    for (const l of links.filter((x) => x.to === item).sort((a, b) => a.ty - b.ty)) visit(l.from);
  };
  visit(items.get(sink)!);
  if (apart) put(items.get(apart.id)!);

  // Then sort each column by where its arrows go or come from, keeping the order with the fewest crossings.
  const place = (order: Item[]) => {
    let y = 0;
    for (const it of order) {
      it.y = y;
      y += it.h + ROW_GAP;
    }
  };
  const crossings = () => {
    let n = 0;
    for (const [i, a] of links.entries())
      for (const b of links.slice(i + 1))
        if (a.to.layer === b.to.layer && (a.from.y + a.sy - b.from.y - b.sy) * (a.to.y + a.ty - b.to.y - b.ty) < 0) n++;
    return n;
  };
  layers.forEach(place);
  let best = layers.map((l) => [...l]);
  let fewest = crossings();
  for (let sweep = 0; sweep < 8 && fewest > 0; sweep++) {
    const left = sweep % 2 === 0;
    for (const order of left ? layers : [...layers].reverse()) {
      const centre = new Map(order.map((it) => [it, mean(pulls(it, links, left ? 'to' : 'from').map((p) => p.at)) ?? it.y]));
      order.sort((a, b) => centre.get(a)! - centre.get(b)!);
      place(order);
    }
    const n = crossings();
    if (n < fewest) [fewest, best] = [n, layers.map((l) => [...l])];
  }
  best.forEach(place);

  // Heights: slide each column so that its arrows are as level as they can be, in order and without overlaps.
  for (let sweep = 0; sweep < 12; sweep++) {
    for (const order of sweep % 2 === 0 ? best : [...best].reverse()) settle(order, links);
  }
  const top = Math.min(...best.flat().map((it) => it.y));
  for (const it of best.flat()) it.y -= top;

  // Columns, from the left.
  const colX: number[] = [];
  const colW = best.map((order) => Math.max(...order.map((it) => it.w)));
  let x = 0;
  for (let l = best.length - 1; l >= 0; l--) {
    colX[l] = x;
    const climb = Math.max(0, ...links.filter((k) => k.from.layer === l).map((k) => Math.abs(k.from.y + k.sy - k.to.y - k.ty)));
    x += colW[l]! + (l > 0 ? Math.min(GUTTER.max, Math.max(GUTTER.min, climb * 0.35)) : 0);
  }
  // Values sit against the gap on their right, blocks that take arrows against the one on their left.
  const fed = new Set(edges.map((e) => e.target));
  const left = (it: Item) => (fed.has(it.id) ? colX[it.layer]! : colX[it.layer]! + colW[it.layer]! - it.w);

  const positions: TidyResult['positions'] = {};
  for (const it of items.values()) positions[it.id] = { x: left(it), y: it.y };
  const routes: TidyResult['routes'] = {};
  for (const e of edges) {
    const from = items.get(e.source)!;
    const to = items.get(e.target)!;
    const start = from.y + e.sy;
    const end = to.y + e.ty;
    const right = (l: number) => colX[l]! + colW[l]!;
    // Level inside a column; the bends are between them.
    routes[e.id] = [
      { x: left(from) + from.w, y: start },
      { x: right(from.layer), y: start },
      ...lanes.get(e.id)!.flatMap((it) => [
        { x: colX[it.layer]!, y: it.y + LANE / 2 },
        { x: right(it.layer), y: it.y + LANE / 2 },
      ]),
      { x: left(to), y: end },
    ].filter((p, i, all) => i === 0 || p.x !== all[i - 1]!.x || p.y !== all[i - 1]!.y);
  }
  return { positions, routes, width: x, height: Math.max(...best.flat().map((it) => it.y + it.h)) };
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : undefined);

/** Where an item's neighbours on one side ("to": the right) would like its top to be; `at` is the neighbour's own end. */
function pulls(it: Item, links: readonly Link[], side: 'to' | 'from') {
  return side === 'to'
    ? links.filter((l) => l.from === it).map((l) => ({ at: l.to.y + l.ty, top: l.to.y + l.ty - l.sy, lane: l.to.lane }))
    : links.filter((l) => l.to === it).map((l) => ({ at: l.from.y + l.sy, top: l.from.y + l.sy - l.ty, lane: l.from.lane }));
}

/** Move a column's items as near as possible (least squares) to where their arrows pull them, keeping order and gaps. */
function settle(order: Item[], links: readonly Link[]) {
  // Without the gaps the problem is to make a list increasing: merge neighbours that would overlap, at their mean.
  const groups: { sum: number; weight: number; items: { it: Item; offset: number }[] }[] = [];
  let offset = 0;
  for (const it of order) {
    const p = [...pulls(it, links, 'to'), ...pulls(it, links, 'from')];
    // An arrow crossing several columns is pulled straight.
    const weight = it.lane && p.every((q) => q.lane) ? 4 : 1;
    const want = (mean(p.map((q) => q.top)) ?? it.y) - offset;
    groups.push({ sum: want * weight, weight, items: [{ it, offset }] });
    offset += it.h + ROW_GAP;
    while (groups.length > 1) {
      const b = groups.at(-1)!;
      const a = groups.at(-2)!;
      if (a.sum / a.weight <= b.sum / b.weight) break;
      groups.splice(-2, 2, { sum: a.sum + b.sum, weight: a.weight + b.weight, items: [...a.items, ...b.items] });
    }
  }
  for (const g of groups) for (const { it, offset: o } of g.items) it.y = g.sum / g.weight + o;
}

/** An SVG path along a route: level stretches are lines, the rest S-curves. */
export function routePath(points: readonly Point[]): string {
  return points
    .map((p, i) => {
      const q = points[i - 1];
      if (!q) return `M${p.x},${p.y}`;
      if (p.y === q.y) return `L${p.x},${p.y}`;
      const m = (p.x + q.x) / 2;
      return `C${m},${q.y} ${m},${p.y} ${p.x},${p.y}`;
    })
    .join(' ');
}
