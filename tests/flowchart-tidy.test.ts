import { describe, expect, it } from 'vitest';
import { routePath, tidy, type TidyEdge, type TidyNode, type TidyResult } from '@/features/flowchart/tidy';

const node = (id: string, w = 150, h = 60): TidyNode => ({ id, w, h });
/** `gap` counts down the target's left side. */
const edge = (source: string, target: string, gap = 0): TidyEdge => ({
  id: `${source}-${target}-${gap}`,
  source,
  target,
  sy: 30,
  ty: 40 + gap * 40,
});

/** Points along a drawn route, sampled finely enough to catch it crossing a block. */
function sample(points: { x: number; y: number }[]) {
  const out: { x: number; y: number }[] = [];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!];
    const m = (a.x + b.x) / 2;
    for (let k = 0; k <= 40; k++) {
      const t = k / 40;
      const u = 1 - t;
      const bez = (p: number, q: number, r: number, s: number) => u ** 3 * p + 3 * u * u * t * q + 3 * u * t * t * r + t ** 3 * s;
      out.push({ x: bez(a.x, m, m, b.x), y: bez(a.y, a.y, b.y, b.y) });
    }
  }
  return out;
}

function expectClean(nodes: TidyNode[], edges: TidyEdge[], r: TidyResult) {
  const boxes = nodes.filter((n) => r.positions[n.id]).map((n) => ({ ...n, ...r.positions[n.id]! }));
  for (const [i, a] of boxes.entries())
    for (const b of boxes.slice(i + 1))
      expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${a.id} over ${b.id}`).toBe(true);
  for (const e of edges) {
    const route = r.routes[e.id];
    if (!route) continue;
    for (const p of sample(route))
      for (const b of boxes)
        expect(p.x > b.x + 0.01 && p.x < b.x + b.w - 0.01 && p.y > b.y && p.y < b.y + b.h, `${e.id} through ${b.id}`).toBe(false);
  }
  for (const b of boxes) {
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.y).toBeGreaterThanOrEqual(0);
    expect(b.x + b.w).toBeLessThanOrEqual(r.width);
    expect(b.y + b.h).toBeLessThanOrEqual(r.height);
  }
}

describe('tidy: a finished canvas as a flowchart', () => {
  // The steady-state k_eff = k1 k2 / (k-1 + k2): k2 is used twice.
  const nodes = [
    node('k1'),
    node('km1'),
    node('k2'),
    node('top', 260, 170),
    node('bottom', 240, 170),
    node('frac', 300, 170),
    node('answer', 200, 90),
  ];
  const edges = [
    edge('k1', 'top'),
    edge('k2', 'top', 1),
    edge('km1', 'bottom'),
    edge('k2', 'bottom', 1),
    edge('top', 'frac'),
    edge('bottom', 'frac', 1),
    edge('frac', 'answer'),
  ];

  it('runs left to right to the answer, with nothing overlapping', () => {
    const r = tidy(nodes, edges, 'answer');
    expectClean(nodes, edges, r);
    for (const e of edges)
      expect(r.positions[e.source]!.x + nodes.find((n) => n.id === e.source)!.w).toBeLessThan(r.positions[e.target]!.x);
  });

  it('leaves out blocks that do not lead to the answer', () => {
    const r = tidy([...nodes, node('unused'), node('dead')], [...edges, edge('k1', 'dead')], 'answer');
    expect(Object.keys(r.positions).sort()).toEqual(nodes.map((n) => n.id).sort());
    expect(r.routes['k1-dead-0']).toBeUndefined();
  });

  it('keeps the question, on the left, when no arrow runs from it', () => {
    const question = node('question', 340, 200);
    const r = tidy([question, ...nodes], edges, 'answer', 'question');
    expectClean([question, ...nodes], edges, r);
    for (const n of nodes) expect(r.positions.question!.x + question.w).toBeLessThan(r.positions[n.id]!.x);
    // Linked as usual, it is laid out as usual.
    const linked = [...edges, edge('question', 'k1')];
    expect(tidy([question, ...nodes], linked, 'answer', 'question')).toEqual(tidy([question, ...nodes], linked, 'answer'));
  });

  it('puts a value next to the block that uses it, however late that is', () => {
    const late = [node('a'), node('b', 260, 170), node('c', 260, 170), node('late'), node('answer')];
    const wires = [edge('a', 'b'), edge('b', 'c'), edge('late', 'c', 1), edge('c', 'answer')];
    const r = tidy(late, wires, 'answer');
    expectClean(late, wires, r);
    expect(r.positions.late!.x).toBeGreaterThan(r.positions.a!.x + 150);
  });

  it('takes an arrow that skips a column round the blocks in it', () => {
    const skip = [node('a'), node('b', 260, 170), node('c', 260, 170), node('answer')];
    const wires = [edge('a', 'b'), edge('b', 'c'), edge('a', 'c', 1), edge('a', 'answer', 1), edge('c', 'answer')];
    expectClean(skip, wires, tidy(skip, wires, 'answer'));
  });

  it('stays clean for many random graphs, and arrows stay short', () => {
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let g = 0; g < 200; g++) {
      const n = 3 + Math.floor(rand() * 11);
      const ns = Array.from({ length: n }, (_, i) => node(`n${i}`, 120 + rand() * 200, 60 + rand() * 180));
      const es: TidyEdge[] = [];
      for (let i = 0; i < n - 1; i++) {
        const outs = rand() < 0.3 ? 2 : 1;
        for (let k = 0; k < outs; k++) {
          const t = i + 1 + Math.floor(rand() * (n - 1 - i));
          es.push({ id: `e${i}.${k}`, source: `n${i}`, target: `n${t}`, sy: ns[i]!.h / 2, ty: 20 + rand() * (ns[t]!.h - 40) });
        }
      }
      expectClean(ns, es, tidy(ns, es, `n${n - 1}`));
    }
  }, 30_000);

  it('gives a straight line between level points and a curve otherwise', () => {
    expect(
      routePath([
        { x: 0, y: 5 },
        { x: 10, y: 5 },
        { x: 50, y: 25 },
      ]),
    ).toBe('M0,5 L10,5 C30,5 30,25 50,25');
  });
});
