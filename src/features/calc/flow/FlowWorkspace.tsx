/**
 * The Blocks view: a canvas of blocks joined by arrows, built on React Flow. Givens and an Answer
 * block start on it; formulas, maths and constants come from the palette. Values are worked out
 * live from the wires (model.ts), so the canvas only holds blocks, positions and wires.
 */
import '@xyflow/react/dist/base.css';
import './flow.css';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  reconnectEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  useUpdateNodeInternals,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from 'react';
import { varSpec, withNames, type Formula, type VarSpec } from '@/engine/formula';
import { elementBySymbol, type MassTable } from '@/engine/elements';
import { BLANK, type QuestionSpecies, type SpeciesName } from '@/engine/species';
import { formatQuantity, type Quantity } from '@/engine/quantity';
import { getUnit, unitChoices } from '@/engine/units';
import { flipSign } from '../ChipTray';
import { Tex } from '@/ui/Tex';
import { CONSTANTS } from '@/engine/constants';
import { SaveFlowchart } from '../../flowchart/SaveFlowchart';
import { usePaneSize } from '../../flowchart/usePaneSize';
import { RouteView, useTidy } from '../../flowchart/useTidy';
import { FullScreenControl, useFitToPane } from './canvasView';
import { UndoControls, useHistory } from './useHistory';
import { Dot as KeyDot, DotHint, KeyboardDots } from './keyboardDots';
import { FROM_PROBLEM, LinkView, PROBLEM, ProblemBlock, problemHandle, type LinkEdge, type ProblemLink } from './ProblemBlock';
import type { PaletteItem } from '../BlockPalette';
import { PeriodicTable } from '../PeriodicTable';
import { elementChip, type Chip, type FlowState } from '../store';
import { stepNu } from '../FormulaPanel';
import {
  addSpecies,
  addTerm,
  arithDef,
  coefficientsOf,
  evaluateBlocks,
  flowFormula,
  gapsOf,
  makesLoop,
  newBlock,
  placeOf,
  removeSpecies,
  removeTerm,
  solvableVars,
  typedPower,
  type ArithData,
  type BlockData,
  type BlockValue,
  type FormulaData,
} from './model';
import { rich, tr } from '@/i18n';

type BlockNode = Node<BlockData, 'block'>;

export interface FlowApi {
  /** Add a block from the palette, where it was dropped (screen point) or in the middle of the view. */
  add: (item: PaletteItem, at?: { x: number; y: number }) => void;
}

interface Ctx {
  values: Record<string, BlockValue>;
  inputOf: (id: string, gap: string) => Quantity | undefined;
  /** Is there an arrow into this gap, with a value yet or not? */
  isFilled: (id: string, gap: string) => boolean;
  /** `moved`: where each gap went, when they are renumbered (null if it is gone). */
  update: (id: string, data: BlockData, moved?: (gap: string) => string | null) => void;
  remove: (id: string) => void;
  submit: () => void;
  locked: boolean;
  /** Answered correctly from this canvas: blocks show their values with no controls. */
  solved: boolean;
  answer: { label: string; unit: string };
  problem: ReactNode;
  /** The question's fixed arrows. */
  links: ProblemLink[];
  sigOf: (chipId: string) => number;
  restored: FlowState | null;
}
const FlowCtx = createContext<Ctx | null>(null);
const useFlow = () => useContext(FlowCtx)!;

const ANSWER = 'answer';

/** The question block's usual width; a long equation makes it wider. */
const PROBLEM_WIDTH = 340;
const isNarrow = () => typeof window !== 'undefined' && !!window.matchMedia?.('(width < 40rem)').matches;

/** The question, the givens beside it, and the Answer block to their right, or on a phone under the question. */
function startingFlow(chips: readonly Chip[]): FlowState {
  const givens = chips.filter((c) => c.source === 'given');
  // The Answer block starts clear of the widest given (about 8 px a letter; blocks are at most 320 px wide).
  const letters = Math.max(0, ...givens.map((c) => Math.max(c.label.length, formatQuantity(c.q, c.sig).length)));
  const column = Math.max(144, Math.min(320, 40 + 8 * letters));
  const x = PROBLEM_WIDTH + 80;
  return {
    nodes: [
      { id: PROBLEM, position: { x: 0, y: 0 }, data: { kind: 'problem' } },
      ...givens.map((c, i) => ({ id: c.id, position: { x, y: i * 72 }, data: { kind: 'given', chipId: c.id } as BlockData })),
      { id: ANSWER, position: isNarrow() ? { x: 0, y: 320 } : { x: x + column + 230, y: 0 }, data: { kind: 'answer' } },
    ],
    edges: [],
  };
}

const toNode = (n: FlowState['nodes'][number]): BlockNode => ({
  ...n,
  type: 'block',
  // The question, the givens and the Answer block can be moved, not deleted.
  deletable: n.data.kind !== 'problem' && n.data.kind !== 'given' && n.data.kind !== 'answer',
});

/** Typing a number or a power, or nudging a block with the arrow keys, is one step to undo and not one for each key. */
function quickChange(a: FlowState, b: FlowState): string | undefined {
  if (a.nodes.length !== b.nodes.length || JSON.stringify(a.edges) !== JSON.stringify(b.edges)) return undefined;
  const changed = b.nodes.filter((n, i) => JSON.stringify(n) !== JSON.stringify(a.nodes[i]));
  const [n] = changed;
  if (!n || changed.length > 1) return undefined;
  const typed = JSON.stringify(n.data) !== JSON.stringify(a.nodes.find((x) => x.id === n.id)?.data);
  if (!typed) return `move ${n.id}`;
  if (n.data.kind === 'number' || (n.data.kind === 'arith' && n.data.op === 'pow')) return `type ${n.id}`;
  // A weighted sum: typing in one term's box. Adding or taking off a term, or a change of sign, is a step of its own.
  const was = a.nodes.find((x) => x.id === n.id)?.data;
  if (n.data.kind !== 'arith' || !n.data.coefs || was?.kind !== 'arith' || was.coefs?.length !== n.data.coefs.length) return undefined;
  const at = n.data.coefs.findIndex((c, k) => c !== was.coefs![k]);
  return at >= 0 && n.data.coefs[at] !== flipSign(was.coefs[at]!) ? `type ${n.id} ${at}` : undefined;
}

/** Fit every block in view, clear of the row of zoom buttons along the bottom and with room for the dots at the sides. */
const FIT = { maxZoom: 1, minZoom: 0.25, padding: { top: '16px', left: '16px', right: '16px', bottom: '64px' } } as const;

/** Room for a new block. Blocks with gaps are given their widest (max-w-80), as they widen when values arrive. */
const roomFor = (d: BlockData) => {
  const species = d.kind === 'formula' ? coefficientsOf(d).length : 0;
  if (species > 0) return { w: 320, h: 200 + 90 * species };
  if (d.kind === 'arith' && d.coefs) return { w: 320, h: 150 + 52 * d.coefs.length };
  return gapsOf(d).length > 0 ? { w: 320, h: 160 } : { w: 180, h: 72 };
};

const EDGE_DEFAULTS = { markerEnd: { type: MarkerType.ArrowClosed, width: 18, height: 18 }, reconnectable: true } as const;

export function FlowWorkspace(props: {
  chips: readonly Chip[];
  initial: FlowState | undefined;
  onChange: (flow: FlowState) => void;
  strictUnits: boolean;
  /** The periodic table that goes with the question. */
  table: MassTable;
  locked: boolean;
  /** Answered correctly from this canvas: it is tidied into a flowchart, which can be saved under the problem. */
  solved: boolean;
  title: string;
  /** The question, its numbers tagged with their givens (see fillText). */
  problem: ReactNode;
  answer: { label: string; unit: string };
  /** The question's reaction and unknown, to write K with its own species. */
  species: QuestionSpecies;
  onSubmit: (q: Quantity, label: string, computed: Quantity[]) => void;
  apiRef: RefObject<FlowApi | null>;
}) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}

const NODE_TYPES = { block: BlockView };
const EDGE_TYPES = { route: RouteView, link: LinkView };

function Canvas({
  chips,
  initial,
  onChange,
  strictUnits,
  table,
  locked,
  solved,
  title,
  problem,
  answer,
  species,
  onSubmit,
  apiRef,
}: Parameters<typeof FlowWorkspace>[0]) {
  const start = useMemo(() => initial ?? startingFlow(chips), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [nodes, setNodes, onNodesChange] = useNodesState<BlockNode>(start.nodes.map(toNode));
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(start.edges.map((e) => ({ ...e, ...EDGE_DEFAULTS })));
  const rf = useReactFlow<BlockNode, Edge>();
  const paneRef = useRef<HTMLDivElement>(null);
  const counter = useRef(nodes.length);

  const pane = usePaneSize(paneRef);
  const refit = useFitToPane(pane, FIT, !solved);

  // What the student has built, without React Flow's own notes (sizes, what is selected).
  const board = useMemo<FlowState>(
    () => ({
      nodes: nodes.map(({ id, position, data }) => ({ id, position, data })),
      edges: edges.map((e) => ({ id: e.id, source: e.source, target: e.target, targetHandle: e.targetHandle ?? '' })),
    }),
    [nodes, edges],
  );

  const [placed, setPlaced] = useState(!!initial);
  /** The board last put back by an undo or redo, for the text boxes that keep their own text. */
  const [restored, setRestored] = useState<FlowState | null>(null);
  const history = useHistory({
    board,
    ready: placed,
    busy: nodes.some((n) => n.dragging),
    locked,
    what: quickChange,
    restore: (to) => {
      setNodes((ns) => to.nodes.map((n) => ({ ...(ns.find((x) => x.id === n.id) ?? toNode(n)), position: n.position, data: n.data })));
      setEdges(to.edges.map((e) => ({ ...e, ...EDGE_DEFAULTS })));
      setRestored({ ...to });
    },
    paneRef,
  });

  // Keep the card's copy up to date, so the work survives the card scrolling out of the feed.
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  useEffect(() => {
    onChangeRef.current(board);
  }, [board]);

  const wires = useMemo(() => edges.map((e) => ({ source: e.source, target: e.target, targetHandle: e.targetHandle ?? '' })), [edges]);
  const blocks = useMemo(() => nodes.map((n) => ({ id: n.id, data: n.data })), [nodes]);
  const values = useMemo(() => evaluateBlocks(blocks, wires, chips, strictUnits, species), [blocks, wires, chips, strictUnits, species]);

  // The question's arrows: worked out, not stored, so nothing the student does can change them. Each leaves from the side
  // its given is on.
  const links = useMemo(() => {
    const problemNode = nodes.find((n) => n.id === PROBLEM);
    const right = (problemNode?.position.x ?? 0) + (problemNode?.measured?.width ?? PROBLEM_WIDTH);
    // Once solved, only to the givens that led to the answer.
    const used = new Set([ANSWER]);
    for (const id of used) for (const w of wires) if (w.target === id) used.add(w.source);
    return nodes
      .filter((n) => n.data.kind === 'given' && (!solved || used.has(n.id)))
      .map((n): ProblemLink & { id: string } => ({
        id: n.id,
        key: n.id.replace(/^g\./, ''),
        side: solved || n.position.x > right ? 'right' : 'left',
      }));
  }, [nodes, wires, solved]);
  const linkEdges = useMemo(
    () =>
      links.map(({ id, key, side }, order): LinkEdge => ({
        id: `link-${key}`,
        type: 'link',
        className: 'flow-link',
        source: PROBLEM,
        sourceHandle: problemHandle(key, side),
        target: id,
        targetHandle: FROM_PROBLEM,
        data: { side, order },
        markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: 'var(--accent)' },
        selectable: false,
        deletable: false,
        reconnectable: false,
        focusable: false,
      })),
    [links],
  );
  const drawn = useMemo<Edge[]>(() => [...linkEdges, ...edges], [linkEdges, edges]);

  // Once the question's size is known: the Answer block goes right under it on a phone, and a wider question moves the rest along.
  const problemSize = nodes.find((n) => n.id === PROBLEM)?.measured;
  useLayoutEffect(() => {
    if (placed || !problemSize?.width || !problemSize.height) return;
    setPlaced(true);
    const wider = problemSize.width - PROBLEM_WIDTH;
    const under = isNarrow() ? problemSize.height + 40 : null;
    setNodes((ns) =>
      ns.map((n) => {
        if (n.id === PROBLEM) return n;
        const { x, y } = n.position;
        return { ...n, position: n.id === ANSWER && under !== null ? { x, y: under } : { x: x + wider, y } };
      }),
    );
    refit();
  }, [problemSize?.width, problemSize?.height]); // eslint-disable-line react-hooks/exhaustive-deps

  const ctx: Ctx = {
    restored,
    problem,
    links,
    sigOf: (chipId) => chips.find((c) => c.id === chipId)?.sig ?? 4,
    values,
    inputOf: (id, gap) => {
      const w = wires.find((x) => x.target === id && x.targetHandle === gap);
      return w ? values[w.source]?.value : undefined;
    },
    isFilled: (id, gap) => wires.some((x) => x.target === id && x.targetHandle === gap),
    update: (id, data, moved) => {
      setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, data } : n)));
      // Gaps that no longer exist (another unknown chosen) lose their wires.
      const gaps = new Set(gapsOf(data).map((g) => g.id));
      setEdges((es) =>
        es.flatMap((e) => {
          if (e.target !== id) return [e];
          const from = e.targetHandle ?? '';
          const to = moved ? moved(from) : from;
          if (to === null || !gaps.has(to)) return [];
          return to === from ? [e] : [{ ...e, id: `moved-${e.source}-${id}-${to}`, targetHandle: to }];
        }),
      );
    },
    remove: (id) => {
      setNodes((ns) => ns.filter((n) => n.id !== id));
      setEdges((es) => es.filter((e) => e.source !== id && e.target !== id));
    },
    submit: () => {
      const v = values[ANSWER];
      if (!v?.value) return;
      const computed = nodes
        .filter((n) => n.data.kind === 'formula' || n.data.kind === 'arith')
        .map((n) => values[n.id]?.value)
        .filter((q): q is Quantity => !!q);
      onSubmit(v.value, v.label, computed);
    },
    locked,
    solved,
    answer,
  };
  const tidied = useTidy({ solved, pane, sink: ANSWER, keep: PROBLEM, nodes, edges: drawn });

  apiRef.current = {
    add: (item, at) => {
      const data: BlockData =
        item.kind === 'const'
          ? { kind: 'const', constId: item.id }
          : item.kind === 'number'
            ? { kind: 'number', text: '' }
            : item.kind === 'arith'
              ? newBlock('arith', item.op)
              : newBlock('formula', item.id);
      addBlock(data, at);
    },
  };

  function addBlock(data: BlockData, at?: { x: number; y: number }) {
    const id = `b${counter.current++}-${Date.now().toString(36)}`;
    const spot = at ? null : freeSpot(roomFor(data));
    if (spot && !spot.inView) toShow.current = id;
    const position = at ? rf.screenToFlowPosition(at) : { x: spot!.x, y: spot!.y };
    setNodes((ns) => [...ns, toNode({ id, position, data })]);
  }

  /** The elements on the canvas, by symbol. */
  const elements = new Map(nodes.flatMap((n) => (n.data.kind === 'element' ? [[n.data.symbol, n.id] as const] : [])));
  const tapElement = (symbol: string) => {
    const there = elements.get(symbol);
    if (there) ctx.remove(there);
    else addBlock({ kind: 'element', symbol, table });
    return !there;
  };

  // A block added out of view is brought in, with the rest, once it has been measured.
  const toShow = useRef<string | null>(null);
  useEffect(() => {
    if (!nodes.some((n) => n.id === toShow.current && n.measured?.width)) return;
    toShow.current = null;
    void rf.fitView(FIT);
  }, [nodes, rf]);

  // A block that grows (another species, or values arriving) is kept clear of the zoom buttons along the bottom.
  const heights = useRef(new Map<string, number>());
  useEffect(() => {
    if (solved) return;
    const pane = paneRef.current?.getBoundingClientRect();
    let covered = false;
    for (const n of nodes) {
      const height = n.measured?.height;
      const before = heights.current.get(n.id);
      if (!height || height === before) continue;
      heights.current.set(n.id, height);
      if (!pane || !before || height < before) continue;
      const end = (h: number) => rf.flowToScreenPosition({ x: n.position.x, y: n.position.y + h }).y;
      // Only if it was clear until now: one the student has moved down there stays put.
      if (end(height) > pane.bottom - 64 && end(before) <= pane.bottom - 60) covered = true;
    }
    if (covered) void rf.fitView(FIT);
  }, [nodes, rf, solved]);

  /** Where a tapped block goes: the first place in view, from the top left, that no block covers. */
  function freeSpot({ w: W, h: H }: { w: number; h: number }) {
    const pane = paneRef.current?.getBoundingClientRect();
    if (!pane) return { x: 0, y: 0, inView: true };
    const topLeft = rf.screenToFlowPosition({ x: pane.left + 16, y: pane.top + 16 });
    const bottomRight = rf.screenToFlowPosition({ x: pane.right - 16, y: pane.bottom - 16 });
    const rects = rf.getNodes().map((n) => {
      const room = roomFor(n.data);
      const grows = gapsOf(n.data).length > 0;
      return {
        x: n.position.x,
        y: n.position.y,
        w: grows ? room.w : (n.measured?.width ?? room.w),
        h: grows ? Math.max(n.measured?.height ?? 0, room.h) : (n.measured?.height ?? room.h),
      };
    });
    // With no room in view: to the right of every block or under them all, whichever lets the canvas stay larger.
    const left = Math.min(...rects.map((r) => r.x));
    const top = Math.min(...rects.map((r) => r.y));
    const right = Math.max(...rects.map((r) => r.x + r.w));
    const bottom = Math.max(...rects.map((r) => r.y + r.h));
    const zoomFor = (w: number, h: number) => Math.min((pane.width - 32) / w, (pane.height - 80) / h);
    const under = zoomFor(Math.max(right - left, W), bottom + 40 + H - top) > zoomFor(right + 40 + W - left, Math.max(bottom - top, H));
    const outside = under ? { x: left, y: bottom + 40 } : { x: right + 40, y: top };
    // The zoom buttons and the small periodic table sit over the canvas: a block placed under them could not be tapped there.
    for (const over of paneRef.current?.querySelectorAll('.react-flow__controls, [data-periodic-map]') ?? []) {
      const r = over.getBoundingClientRect();
      const a = rf.screenToFlowPosition({ x: r.left, y: r.top });
      const b = rf.screenToFlowPosition({ x: r.right, y: r.bottom });
      rects.push({ x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y });
    }
    const free = (x: number, y: number) =>
      rects.every((r) => x + W + 12 < r.x || x > r.x + r.w + 12 || y + H + 12 < r.y || y > r.y + r.h + 12);
    for (let y = topLeft.y; y + H <= Math.max(bottomRight.y, topLeft.y + H); y += 24)
      for (let x = topLeft.x; x + W <= Math.max(bottomRight.x, topLeft.x + W); x += 24) if (free(x, y)) return { x, y, inView: true };
    return { ...outside, inView: false };
  }

  const isValidConnection = (c: Edge | Connection) =>
    !!c.targetHandle &&
    c.targetHandle !== FROM_PROBLEM &&
    c.source !== PROBLEM &&
    c.source !== c.target &&
    !makesLoop(wires, c.source, c.target);

  // A gap takes one wire: a new one replaces whatever was there.
  const intoFreeGap = (es: Edge[], c: { target: string; targetHandle?: string | null }, keep?: string) =>
    es.filter((e) => e.id === keep || !(e.target === c.target && e.targetHandle === c.targetHandle));

  const wire = (c: Connection) => setEdges((es) => addEdge({ ...c, ...EDGE_DEFAULTS }, intoFreeGap(es, c)));
  const wiring = {
    paneRef,
    has: (id: string) => nodes.some((n) => n.id === id),
    last: ANSWER,
    canConnect: (source: string, target: string, gap: string) =>
      isValidConnection({ source, target, sourceHandle: 'out', targetHandle: gap }) &&
      !wires.some((w) => w.source === source && w.target === target && w.targetHandle === gap),
    connect: (source: string, target: string, gap: string) => wire({ source, target, sourceHandle: 'out', targetHandle: gap }),
    disconnect: (target: string, gap: string) => setEdges((es) => es.filter((e) => !(e.target === target && e.targetHandle === gap))),
  };

  return (
    <FlowCtx.Provider value={ctx}>
      <KeyboardDots {...wiring}>
        <div
          ref={paneRef}
          data-flow-pane
          className={`${solved ? 'flow-tidy ' : ''}flow-canvas relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-border bg-surface-2/40`}
        >
          <ReactFlow<BlockNode, Edge>
            nodes={tidied?.nodes ?? nodes}
            edges={tidied?.edges ?? drawn}
            nodeTypes={NODE_TYPES}
            edgeTypes={EDGE_TYPES}
            nodesDraggable={!solved}
            nodesConnectable={!solved}
            elementsSelectable={!solved}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={wire}
            // Answered: the result shown is this canvas's, so its working stays as it is until Try again. Blocks can still be moved.
            {...(!locked && {
              onReconnect: (old: Edge, c: Connection) => setEdges((es) => reconnectEdge(old, c, intoFreeGap(es, c, old.id))),
            })}
            // An arrow end dropped on empty canvas removes the arrow.
            onReconnectEnd={(_, edge, __, state) => {
              if (!state.isValid) setEdges((es) => es.filter((e) => e.id !== edge.id));
            }}
            isValidConnection={isValidConnection}
            defaultEdgeOptions={EDGE_DEFAULTS}
            defaultMarkerColor="var(--muted)"
            // Far enough out for a phone to show a whole finished flowchart.
            minZoom={solved ? 0.1 : 0.2}
            maxZoom={1.6}
            // The wheel or two fingers move the canvas, never the feed behind it; zoom with the buttons or a pinch.
            zoomOnScroll={false}
            panOnScroll
            zoomOnDoubleClick={false}
            connectionRadius={28}
            // On a phone the dots are near the edges, where the canvas would slide away from under the finger.
            autoPanOnConnect={false}
            deleteKeyCode={locked ? null : ['Delete', 'Backspace']}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={20} size={1} />
            <Controls showInteractive={false} fitViewOptions={FIT} position="bottom-left" orientation="horizontal">
              {!locked && <UndoControls history={history} />}
              <FullScreenControl />
            </Controls>
            {tidied && (
              <Panel position="top-right">
                <SaveFlowchart title={title} paneRef={paneRef} width={tidied.width} height={tidied.height} />
              </Panel>
            )}
          </ReactFlow>
          <DotHint />
          {/* On a phone it goes above the row of zoom buttons. */}
          {!locked && (
            <PeriodicTable table={table} used={new Set(elements.keys())} onTap={tapElement} className="bottom-[68px] sm:bottom-3" />
          )}
        </div>
      </KeyboardDots>
    </FlowCtx.Provider>
  );
}

/* ----------------------------------------------------------------------------- the blocks */

const shell = 'min-w-36 max-w-80 rounded-xl border border-border border-l-4 bg-surface text-sm text-text shadow-sm';
const small = 'nodrag nopan min-h-11 rounded-md border border-border bg-surface-2 px-2 text-sm';

/** A dot that arrows are drawn from or to, until the question is answered. */
function Dot({ id, name, gap, sig = 4 }: { id: string; name: string; gap?: string; sig?: number }) {
  const { locked, values, isFilled } = useFlow();
  if (gap) return <KeyDot type="target" id={gap} name={name} enabled={!locked} filled={isFilled(id, gap)} />;
  const v = values[id]?.value;
  return <KeyDot type="source" id="out" name={v ? `${name}, ${formatQuantity(v, sig)}` : name} enabled={!locked} />;
}

function BlockView({ id, data }: NodeProps<BlockNode>) {
  const { values, remove, update, locked, solved, problem, links, sigOf } = useFlow();
  const v = values[id];
  const gaps = gapsOf(data);
  const updateInternals = useUpdateNodeInternals();
  const gapKey = gaps.map((g) => g.id).join(',');
  // Handles move when the gaps change (another unknown): React Flow must measure them again.
  useEffect(() => updateInternals(id), [gapKey, id, updateInternals]);

  const header = (title: ReactNode, colour: string, deletable: boolean) => (
    <div className={`flex items-center gap-2 py-1 pr-1 pl-3 ${colour}`}>
      <div className="min-w-0 flex-1">{title}</div>
      {deletable && !locked && (
        <button
          type="button"
          onClick={() => remove(id)}
          aria-label={tr('Delete block')}
          className="nodrag grid size-11 shrink-0 place-items-center text-muted"
        >
          ✕
        </button>
      )}
    </div>
  );

  switch (data.kind) {
    case 'problem':
      return (
        <ProblemBlock id={id} links={links}>
          {problem}
        </ProblemBlock>
      );
    case 'given':
    case 'const': {
      const info = data.kind === 'const' ? CONSTANTS.find((c) => c.id === data.constId) : undefined;
      return (
        // A value: just its name and amount, with the dot to drag arrows from on its right edge.
        <div
          className={`${shell} ${data.kind === 'given' ? 'border-l-text/60' : 'border-l-muted'} pr-3`}
          role="group"
          aria-label={v?.label}
        >
          {header(
            <div className="py-1">
              <span className="block font-bold">{info ? <Tex>{info.latex}</Tex> : v?.label}</span>
              {v?.value && (
                <span className="block font-mono text-xs text-muted">
                  {formatQuantity(v.value, data.kind === 'given' ? sigOf(data.chipId) : 4)}
                </span>
              )}
            </div>,
            '',
            data.kind === 'const',
          )}
          {data.kind === 'given' && (
            <Handle type="target" position={Position.Left} id={FROM_PROBLEM} isConnectable={false} className="flow-fixed" />
          )}
          <Dot id={id} name={v?.label ?? ''} sig={data.kind === 'given' ? sigOf(data.chipId) : 4} />
        </div>
      );
    }
    case 'element': {
      const e = elementBySymbol.get(data.symbol)!;
      const chip = elementChip(data.symbol, data.table);
      return (
        // Like its tile in the table: atomic number, symbol, name and mass.
        <div className={`${shell} border-l-muted pr-3`} role="group" aria-label={e.name}>
          {header(
            <div className="flex items-center gap-2 py-1">
              <span className="text-xl font-bold">
                <sub className="mr-px text-[10px] font-normal text-muted">{e.z}</sub>
                {e.symbol}
              </span>
              <span>
                <span className="block text-xs text-muted">{e.name}</span>
                <span className="block font-mono text-xs">{formatQuantity(chip.q, chip.sig)}</span>
              </span>
            </div>,
            '',
            true,
          )}
          <Dot id={id} name={e.name} />
        </div>
      );
    }
    case 'number':
      return (
        <div className={`${shell} border-l-muted pr-3`} role="group" aria-label={tr('Constant')}>
          {header(
            solved ? (
              <span className="block py-2 font-mono text-base">{data.text}</span>
            ) : (
              <TypedInput
                type="text"
                // No numeric keypad: on a phone it has no minus sign or e.
                autoCapitalize="none"
                autoComplete="off"
                aria-label={tr('Constant')}
                placeholder={tr('Number')}
                block={id}
                value={typedText(data)}
                disabled={locked}
                onChange={(e) => update(id, { ...data, text: e.target.value })}
                className="nodrag nopan my-1 min-h-11 w-24 rounded-md border border-border bg-surface-2 px-2 font-mono text-base"
              />
            ),
            '',
            true,
          )}
          {v?.error && (
            <p className="px-3 pb-1 text-xs text-bad" role="alert">
              {v.error}
            </p>
          )}
          <Dot id={id} name={tr('Constant')} />
        </div>
      );
    case 'answer':
      return <AnswerBlock id={id} />;
    case 'arith':
      return <ArithBlock id={id} data={data} gaps={gaps} />;
    case 'formula':
      return <FormulaBlock id={id} data={data} gaps={gaps} header={header} />;
  }
}

/**
 * A text box that keeps its own text, as a value sent round through the canvas comes back late, which moves the caret.
 * An undo or redo puts the canvas's value back in it.
 */
function TypedInput({
  block,
  term,
  value,
  ...props
}: Omit<ComponentProps<'input'>, 'defaultValue'> & { block: string; term?: number; value: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const { restored } = useFlow();
  useEffect(() => {
    const data = restored?.nodes.find((n) => n.id === block)?.data;
    if (ref.current && data) ref.current.value = typedText(data, term);
  }, [restored, block, term]);
  // Changed by a button beside it, or by an earlier term going: it is not being typed in, so nothing moves the caret.
  useEffect(() => {
    if (ref.current && term !== undefined && document.activeElement !== ref.current) ref.current.value = value;
  }, [value, term]);
  return <input ref={ref} defaultValue={value} {...props} />;
}

/** What is typed in a block's text box. */
const typedText = (d: BlockData, term = 0) =>
  d.kind === 'number' ? d.text : d.kind === 'arith' ? (d.coefs ? (d.coefs[term] ?? '') : (d.text ?? String(d.param))) : '';

/** The block's output: its value, and the dot arrows are dragged from. `short`: no name for it once solved. */
function Output({ id, block, label, short = false }: { id: string; block: string; label: string; short?: boolean }) {
  const { values, solved } = useFlow();
  const v = values[id];
  return (
    <div className="relative flex min-h-9 items-center justify-end gap-1 border-t border-border px-4 py-1">
      {v?.value ? (
        <span className="font-mono text-xs">
          {solved && short ? '' : label} = {formatQuantity(v.value, 4)}
        </span>
      ) : v?.error ? (
        <span className="text-xs text-bad" role="alert">
          {v.error}
        </span>
      ) : (
        <span className="text-xs text-muted">{tr('Connect every gap')}</span>
      )}
      <Dot id={id} name={block} />
    </div>
  );
}

/** One gap: a dot that takes an arrow, its symbol, and what is wired into it. */
function GapRow({ id, gap, symbol, name }: { id: string; gap: { id: string; label: string }; symbol: ReactNode; name: string }) {
  const { values, inputOf } = useFlow();
  const q = inputOf(id, gap.id);
  const error = values[id]?.gapErrors[gap.id];
  const note = values[id]?.gapNotes[gap.id];
  return (
    <div className="relative py-1 pr-3 pl-4">
      <Dot id={id} gap={gap.id} name={name} />
      <div className="flex min-h-8 items-center gap-2">
        <span className="w-12 shrink-0 text-right">{symbol}</span>
        <span
          className={`min-w-0 flex-1 truncate rounded-md border px-2 py-0.5 font-mono text-xs ${q ? 'border-accent/50 bg-accent/10' : 'border-dashed border-border text-muted'}`}
        >
          {q ? formatQuantity(q, 4) : gap.label}
        </span>
      </div>
      {error && (
        <p className="mt-0.5 text-xs text-bad" role="alert">
          {error}
        </p>
      )}
      {note && <p className="mt-0.5 text-xs text-muted">{note}</p>}
    </div>
  );
}

function FormulaBlock({
  id,
  data,
  gaps,
  header,
}: {
  id: string;
  data: FormulaData;
  gaps: ReturnType<typeof gapsOf>;
  header: (title: ReactNode, colour: string, deletable: boolean) => ReactNode;
}) {
  const { update, values, locked, solved } = useFlow();
  const names = values[id]?.names ?? [];
  const f = withNames(flowFormula(data)!, names);
  const nus = coefficientsOf(data);
  // Over any number of species: the equation with this block's own coefficients, K on its left.
  const whole = f.species?.latexFor(nus, names);
  const rearranged = whole ?? f.rearranged[data.solveFor] ?? f.latex;
  const optionName = (v: VarSpec) => {
    const i = f.species && placeOf(f, nus.length, v.sym);
    return i !== undefined && names[i] === BLANK ? tr('Species {0}', i + 1) : v.label;
  };
  const solvesWhole = whole !== undefined && data.solveFor !== 'K';
  // "p = \dfrac{nRT}{V}": the unknown becomes the dropdown, the rest stays as the equation.
  const rhs = rearranged.includes('=') ? rearranged.slice(rearranged.indexOf('=') + 1) : rearranged;
  const steppers = f.vars.filter((v) => v.stepper);
  return (
    <div className={`${shell} border-l-accent`} role="group" aria-label={f.name}>
      {header(
        <div className={`flex flex-wrap items-center gap-1.5 ${solved ? 'py-1' : ''}`}>
          {solved ? (
            <Tex>{varSpec(f, data.solveFor).latex}</Tex>
          ) : (
            <select
              value={data.solveFor}
              disabled={locked}
              onChange={(e) => update(id, { ...data, solveFor: e.target.value })}
              aria-label={tr('{0}: solve for', f.name)}
              className={`${small} font-semibold`}
            >
              {solvableVars(f).map((v) => (
                <option key={v.sym} value={v.sym}>
                  {optionName(v)}
                </option>
              ))}
            </select>
          )}
          {solvesWhole && <span className="text-xs text-muted">{tr('from')}</span>}
          <span
            aria-hidden
            className={whole ? 'nodrag nopan nowheel max-w-full overflow-x-auto py-1 whitespace-nowrap' : 'whitespace-nowrap'}
          >
            <Tex>{solvesWhole ? whole : `=${rhs}`}</Tex>
          </span>
        </div>,
        '',
        true,
      )}
      {steppers.map((s) => {
        const n = data.steps[s.sym] ?? s.stepper!.initial;
        if (solved)
          return (
            <p key={s.sym} className="py-0.5 pr-3 pl-4">
              <Tex>{`${s.latex} = ${n}`}</Tex>
            </p>
          );
        const set = (x: number) =>
          update(id, { ...data, steps: { ...data.steps, [s.sym]: Math.min(s.stepper!.max, Math.max(s.stepper!.min, x)) } });
        return (
          <div key={s.sym} className="flex items-center gap-2 pr-3 pl-4" role="group" aria-label={s.name}>
            <span className="w-12 text-right">
              <Tex>{s.latex}</Tex>
            </span>
            <button
              type="button"
              className={`${small} min-w-11`}
              aria-label={tr('Decrease {0}', s.name)}
              disabled={locked || n <= s.stepper!.min}
              onClick={() => set(n - 1)}
            >
              −
            </button>
            <span className="w-6 text-center tabular-nums">{n}</span>
            <button
              type="button"
              className={`${small} min-w-11`}
              aria-label={tr('Increase {0}', s.name)}
              disabled={locked || n >= s.stepper!.max}
              onClick={() => set(n + 1)}
            >
              +
            </button>
          </div>
        );
      })}
      {gaps
        .filter((g) => !f.species || placeOf(f, nus.length, g.id) === undefined)
        .map((g) => (
          <GapRow key={g.id} id={id} gap={g} name={`${g.label}, ${f.name}`} symbol={<Tex>{varSpec(f, g.id).latex}</Tex>} />
        ))}
      {f.species && <SpeciesRows id={id} data={data} f={f} gaps={gaps} names={names} />}
      <Output id={id} block={f.name} label={values[id]?.label ?? data.solveFor} />
      {values[id]?.warnings.map((w) => (
        <p key={w} className="px-4 pb-1 text-xs text-warn">
          {w}
        </p>
      ))}
    </div>
  );
}

/** What to connect for a species with no name yet, from the gap's own label ("Initial concentration of A"). */
function connectLabel(label: string) {
  const pressure = /pressure/.test(label);
  if (/^Initial/.test(label)) return pressure ? tr('Connect an initial pressure') : tr('Connect an initial concentration');
  return pressure ? tr('Connect an equilibrium pressure') : tr('Connect an equilibrium concentration');
}

/** The species of Kc, Kp or an ICE formula: each one's gap, with its coefficient (− for a reactant) under it. */
function SpeciesRows({
  id,
  data,
  f,
  gaps,
  names,
}: {
  id: string;
  data: FormulaData;
  f: Formula;
  gaps: ReturnType<typeof gapsOf>;
  names: readonly (SpeciesName | undefined)[];
}) {
  const { update, locked, solved } = useFlow();
  const group = f.species!;
  const nus = coefficientsOf(data);
  const button = 'nodrag nopan grid size-11 shrink-0 place-items-center rounded-md disabled:opacity-40';
  const startsAtNone = gaps.some((g) => varSpec(f, g.id).sign === 'nonneg');
  return (
    <>
      {nus.map((nu, i) => {
        const set = (x: number) => update(id, { ...data, steps: { ...data.steps, [group.coefficient(i + 1)]: x } });
        const gap = gaps.find((g) => placeOf(f, nus.length, g.id) === i);
        const known = names[i];
        const name = known && known !== BLANK ? known.text : tr('species {0}', i + 1);
        const remove = () => {
          const next = removeSpecies(data, i + 1);
          update(id, next.data, next.gap);
        };
        return (
          <div key={i} role="group" aria-label={name} className="border-t border-border/60">
            {gap ? (
              <GapRow
                id={id}
                name={`${known === BLANK ? name : gap.label}, ${f.name}`}
                gap={{
                  ...gap,
                  label: known === BLANK ? connectLabel(gap.label) : gap.label,
                }}
                symbol={<Tex>{varSpec(f, gap.id).latex}</Tex>}
              />
            ) : (
              <p className="py-1 pr-3 pl-4 text-xs text-muted">
                <Tex>{varSpec(f, data.solveFor).latex}</Tex> {tr('is the unknown')}
              </p>
            )}
            {/* Once solved, the coefficients are in the equation. */}
            {!solved && (
              <div className="flex items-center gap-1 pb-1 pl-4">
                <span className="min-w-0 flex-1 text-xs text-muted">{nu < 0 ? tr('Reactant') : tr('Product')}</span>
                <button
                  type="button"
                  className={`${button} bg-surface-2`}
                  aria-label={tr('Decrease coefficient of {0}', name)}
                  disabled={locked || nu <= -6}
                  onClick={() => set(stepNu(nu, -1))}
                >
                  −
                </button>
                <span className="w-7 text-center tabular-nums" aria-live="polite">
                  {nu > 0 ? `+${nu}` : `−${-nu}`}
                </span>
                <button
                  type="button"
                  className={`${button} bg-surface-2`}
                  aria-label={tr('Increase coefficient of {0}', name)}
                  disabled={locked || nu >= 6}
                  onClick={() => set(stepNu(nu, 1))}
                >
                  +
                </button>
                <button
                  type="button"
                  className={`${button} text-muted`}
                  aria-label={tr('Remove {0}', name)}
                  disabled={locked || nus.length <= group.min}
                  onClick={remove}
                >
                  ✕
                </button>
              </div>
            )}
          </div>
        );
      })}
      {!solved && (
        <div className="px-3 pb-2">
          {startsAtNone && <p className="pb-1 text-xs text-muted">{tr('None at the start? Connect a constant of 0.')}</p>}
          {nus.length < group.max && (
            <button
              type="button"
              disabled={locked}
              onClick={() => update(id, addSpecies(data))}
              className="nodrag nopan min-h-11 w-full rounded-md bg-surface-2 px-3 text-sm"
            >
              {tr('+ Add species')}
            </button>
          )}
        </div>
      )}
    </>
  );
}

/** The terms of a weighted sum: each one's gap, with its sign and number beside it. */
function TermRows({ id, data, gaps }: { id: string; data: ArithData; gaps: ReturnType<typeof gapsOf> }) {
  const { update, inputOf, locked, solved } = useFlow();
  const coefs = data.coefs!;
  const set = (i: number, text: string) => update(id, { ...data, coefs: coefs.map((c, j) => (j === i ? text : c)) });
  const button = 'nodrag nopan grid size-11 shrink-0 place-items-center rounded-md disabled:opacity-40';
  return (
    <>
      {gaps.map((gap, i) => {
        const q = inputOf(id, gap.id);
        const negative = /^\s*[-−]/.test(coefs[i]!);
        return (
          <div key={i} role="group" aria-label={gap.label} className="relative flex items-center gap-1 py-1 pr-1 pl-4">
            <Dot id={id} gap={gap.id} name={`${gap.label}, ${arithDef(data.op).name}`} />
            {solved ? (
              <span className="shrink-0 font-mono text-xs">{coefs[i]} ×</span>
            ) : (
              <>
                <button
                  type="button"
                  className={`${button} bg-surface-2 text-lg`}
                  aria-label={tr('Subtract term {0}', i + 1)}
                  aria-pressed={negative}
                  disabled={locked}
                  onClick={(e) => {
                    // Safari leaves the caret in the box, which would then keep its old sign.
                    e.currentTarget.parentElement!.querySelector('input')!.blur();
                    set(i, flipSign(coefs[i]!));
                  }}
                >
                  {negative ? '−' : '+'}
                </button>
                <TypedInput
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  aria-label={tr('Coefficient {0}', i + 1)}
                  block={id}
                  term={i}
                  value={coefs[i]!}
                  disabled={locked}
                  onChange={(e) => set(i, e.target.value)}
                  className="nodrag nopan min-h-11 w-14 shrink-0 rounded-md border border-border bg-surface-2 px-2 font-mono text-base"
                />
              </>
            )}
            <span
              className={`min-w-0 flex-1 truncate rounded-md border px-2 py-0.5 font-mono text-xs ${q ? 'border-accent/50 bg-accent/10' : 'border-dashed border-border text-muted'}`}
            >
              {q ? formatQuantity(q, 4) : gap.label}
            </span>
            {!solved && coefs.length > 2 && (
              <button
                type="button"
                className={`${button} text-muted`}
                aria-label={tr('Remove term {0}', i + 1)}
                disabled={locked}
                onClick={() => {
                  const next = removeTerm(data, i + 1);
                  update(id, next.data, next.gap);
                }}
              >
                ✕
              </button>
            )}
          </div>
        );
      })}
      {!solved && (
        <div className="px-3 py-1">
          <button
            type="button"
            disabled={locked}
            onClick={() => update(id, addTerm(data))}
            className="nodrag nopan min-h-11 w-full rounded-md bg-surface-2 px-3 text-sm"
          >
            {tr('+ Add term')}
          </button>
        </div>
      )}
    </>
  );
}

function ArithBlock({ id, data, gaps }: { id: string; data: ArithData; gaps: ReturnType<typeof gapsOf> }) {
  const { update, remove, values, inputOf, locked, solved } = useFlow();
  const def = arithDef(data.op);
  const input = inputOf(id, 'a');
  return (
    <div className={`${shell} border-l-warn ${data.coefs && !solved ? 'w-80' : ''}`} role="group" aria-label={def.name}>
      <div className="flex items-center gap-2 py-1 pr-1 pl-3">
        <span aria-hidden className="text-base">
          {def.symbol}
        </span>
        <span className="min-w-0 flex-1 truncate">{def.name}</span>
        {!locked && (
          <button
            type="button"
            onClick={() => remove(id)}
            aria-label={tr('Delete block')}
            className="nodrag grid size-11 shrink-0 place-items-center text-muted"
          >
            ✕
          </button>
        )}
      </div>
      {data.coefs ? (
        <TermRows id={id} data={data} gaps={gaps} />
      ) : (
        gaps.map((g, i) => (
          <GapRow
            key={g.id}
            id={id}
            gap={g}
            name={`${g.label}, ${def.name}`}
            symbol={<span className="text-muted">{gaps.length > 1 ? (i === 0 ? 'a' : 'b') : 'x'}</span>}
          />
        ))
      )}
      {solved && data.op === 'pow' && <p className="py-0.5 pl-4 text-xs text-muted">n = {data.param}</p>}
      {!solved && data.op === 'pow' && (
        <label className="flex items-center gap-2 pr-3 pl-4 text-xs text-muted">
          {tr('n (0.5 for √)')}
          <TypedInput
            className={`${small} w-20 text-text`}
            inputMode="decimal"
            block={id}
            value={typedText(data)}
            disabled={locked}
            onChange={(e) => update(id, { ...data, ...typedPower(e.target.value) })}
          />
        </label>
      )}
      {!solved && data.op === 'convert' && (
        <label className="flex items-center gap-2 pr-3 pl-4 text-xs text-muted">
          {tr('To')}
          <select
            className={`${small} text-text`}
            value={data.unit ?? ''}
            disabled={!input || locked}
            onChange={(e) => update(id, { ...data, unit: e.target.value || undefined })}
          >
            <option value="">{input ? tr('Choose') : tr('Connect a value first')}</option>
            {input &&
              unitChoices(input.dim).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.symbol}
                </option>
              ))}
          </select>
        </label>
      )}
      <Output id={id} block={def.name} label={values[id]?.label ?? ''} short />
    </div>
  );
}

function AnswerBlock({ id }: { id: string }) {
  const { values, submit, locked, solved, answer } = useFlow();
  const v = values[id];
  const unit = getUnit(answer.unit).symbol;
  return (
    <div className={`${shell} border-l-good`} role="group" aria-label={tr('Answer')}>
      <p className="px-3 pt-2 text-xs text-muted">
        {rich('Answer: {0}{1}', <span className="font-semibold text-text">{answer.label}</span>, unit && ` (${unit})`)}
        {solved && (
          <span role="img" aria-label={tr('Correct')} className="ml-1 text-good">
            ✓
          </span>
        )}
      </p>
      <GapRow
        id={id}
        name={tr('Answer')}
        gap={{ id: 'in', label: tr('Connect your result') }}
        symbol={<span className="text-muted">=</span>}
      />
      {!solved && (
        <div className="px-3 pb-3">
          <button
            type="button"
            disabled={!v?.value || locked}
            onClick={submit}
            className="nodrag min-h-11 w-full rounded-xl bg-accent px-3 font-semibold text-accent-ink disabled:opacity-40"
          >
            {tr('Submit')}
          </button>
        </div>
      )}
    </div>
  );
}
