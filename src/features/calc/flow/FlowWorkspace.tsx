/**
 * The Blocks view: a canvas of blocks joined by arrows, built on React Flow. Givens and an Answer
 * block start on it; formulas, maths and constants come from the palette. Values are worked out
 * live from the wires (model.ts), so the canvas only holds blocks, positions and wires.
 */
import '@xyflow/react/dist/base.css';
import './flow.css';
import {
  Background,
  useNodesInitialized,
  Controls,
  Handle,
  MarkerType,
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
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { varSpec } from '@/engine/formula';
import { formatQuantity, type Quantity } from '@/engine/quantity';
import { getUnit, unitsForDim } from '@/engine/units';
import { Tex } from '@/ui/Tex';
import { CONSTANTS } from '@/engine/constants';
import type { PaletteItem } from '../BlockPalette';
import type { Chip, FlowState } from '../store';
import { arithDef, evaluateBlocks, flowFormula, gapsOf, makesLoop, newBlock, solvableVars, type BlockData, type BlockValue } from './model';

type BlockNode = Node<BlockData, 'block'>;

export interface FlowApi {
  /** Add a block from the palette, where it was dropped (screen point) or in the middle of the view. */
  add: (item: PaletteItem, at?: { x: number; y: number }) => void;
}

interface Ctx {
  values: Record<string, BlockValue>;
  inputOf: (id: string, gap: string) => Quantity | undefined;
  update: (id: string, data: BlockData) => void;
  remove: (id: string) => void;
  submit: () => void;
  locked: boolean;
  answer: { label: string; unit: string };
}
const FlowCtx = createContext<Ctx | null>(null);
const useFlow = () => useContext(FlowCtx)!;

const ANSWER = 'answer';

/** Givens down the left, the Answer block to their right (on a phone, below them, so it is in view). */
function startingFlow(chips: readonly Chip[]): FlowState {
  const givens = chips.filter((c) => c.source === 'given');
  const narrow = typeof window !== 'undefined' && window.matchMedia?.('(width < 40rem)').matches;
  return {
    nodes: [
      ...givens.map((c, i) => ({ id: c.id, position: { x: 0, y: i * 72 }, data: { kind: 'given', chipId: c.id } as BlockData })),
      { id: ANSWER, position: narrow ? { x: 60, y: givens.length * 72 + 140 } : { x: 420, y: 0 }, data: { kind: 'answer' } },
    ],
    edges: [],
  };
}

const toNode = (n: FlowState['nodes'][number]): BlockNode => ({
  ...n,
  type: 'block',
  // The givens and the Answer block are part of the question: they can be moved, not deleted.
  deletable: n.data.kind !== 'given' && n.data.kind !== 'answer',
});

const EDGE_DEFAULTS = { markerEnd: { type: MarkerType.ArrowClosed, width: 18, height: 18 }, reconnectable: true } as const;

export function FlowWorkspace(props: {
  chips: readonly Chip[];
  initial: FlowState | undefined;
  onChange: (flow: FlowState) => void;
  strictUnits: boolean;
  locked: boolean;
  answer: { label: string; unit: string };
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

function Canvas({ chips, initial, onChange, strictUnits, locked, answer, onSubmit, apiRef }: Parameters<typeof FlowWorkspace>[0]) {
  const start = useMemo(() => initial ?? startingFlow(chips), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [nodes, setNodes, onNodesChange] = useNodesState<BlockNode>(start.nodes.map(toNode));
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(start.edges.map((e) => ({ ...e, ...EDGE_DEFAULTS })));
  const rf = useReactFlow<BlockNode, Edge>();
  const paneRef = useRef<HTMLDivElement>(null);
  const counter = useRef(nodes.length);

  // A new canvas is fitted to the view once its blocks have been measured.
  const measured = useNodesInitialized();
  const fitted = useRef(!!initial);
  useEffect(() => {
    if (!measured || fitted.current) return;
    fitted.current = true;
    void rf.fitView({ maxZoom: 1, minZoom: 0.5, padding: 0.1 });
  }, [measured, rf]);

  // Keep the card's copy up to date, so the work survives the card scrolling out of the feed.
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  useEffect(() => {
    onChangeRef.current({
      nodes: nodes.map(({ id, position, data }) => ({ id, position, data })),
      edges: edges.map((e) => ({ id: e.id, source: e.source, target: e.target, targetHandle: e.targetHandle ?? '' })),
    });
  }, [nodes, edges]);

  const wires = useMemo(() => edges.map((e) => ({ source: e.source, target: e.target, targetHandle: e.targetHandle ?? '' })), [edges]);
  const blocks = useMemo(() => nodes.map((n) => ({ id: n.id, data: n.data })), [nodes]);
  const values = useMemo(() => evaluateBlocks(blocks, wires, chips, strictUnits), [blocks, wires, chips, strictUnits]);

  const ctx: Ctx = {
    values,
    inputOf: (id, gap) => {
      const w = wires.find((x) => x.target === id && x.targetHandle === gap);
      return w ? values[w.source]?.value : undefined;
    },
    update: (id, data) => {
      setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, data } : n)));
      // Gaps that no longer exist (another unknown chosen) lose their wires.
      const gaps = new Set(gapsOf(data).map((g) => g.id));
      setEdges((es) => es.filter((e) => e.target !== id || gaps.has(e.targetHandle ?? '')));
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
    answer,
  };

  apiRef.current = {
    add: (item, at) => {
      const n = counter.current++;
      const data: BlockData =
        item.kind === 'const'
          ? { kind: 'const', constId: item.id }
          : item.kind === 'arith'
            ? newBlock('arith', item.op)
            : newBlock('formula', item.id);
      const position = at ? rf.screenToFlowPosition(at) : freeSpot();
      setNodes((ns) => [...ns, toNode({ id: `b${n}-${Date.now().toString(36)}`, position, data })]);
    },
  };

  /** Where a tapped block goes: the first place in view, from the top left, that no block covers. */
  function freeSpot() {
    const pane = paneRef.current?.getBoundingClientRect();
    if (!pane) return { x: 0, y: 0 };
    const topLeft = rf.screenToFlowPosition({ x: pane.left + 16, y: pane.top + 16 });
    const bottomRight = rf.screenToFlowPosition({ x: pane.right - 16, y: pane.bottom - 16 });
    // Room for a block at its widest (max-w-80): blocks widen as values arrive in their gaps.
    const W = 320;
    const H = 160;
    const grows = (d: BlockData) => d.kind === 'formula' || d.kind === 'arith' || d.kind === 'answer';
    const rects = rf.getNodes().map((n) => ({
      x: n.position.x,
      y: n.position.y,
      w: grows(n.data) ? W : (n.measured?.width ?? W),
      h: Math.max(n.measured?.height ?? H, grows(n.data) ? H : 0),
    }));
    const free = (x: number, y: number) =>
      rects.every((r) => x + W + 12 < r.x || x > r.x + r.w + 12 || y + H + 12 < r.y || y > r.y + r.h + 12);
    for (let y = topLeft.y; y + H <= Math.max(bottomRight.y, topLeft.y + H); y += 24)
      for (let x = topLeft.x; x + W <= Math.max(bottomRight.x, topLeft.x + W); x += 24) if (free(x, y)) return { x, y };
    // Nowhere free in view: the middle of it, a little apart from the last one added.
    const k = counter.current % 4;
    return { x: (topLeft.x + bottomRight.x - W) / 2 + k * 18, y: (topLeft.y + bottomRight.y - H) / 2 + k * 18 };
  }

  const isValidConnection = (c: Edge | Connection) => !!c.targetHandle && c.source !== c.target && !makesLoop(wires, c.source, c.target);

  // A gap takes one wire: a new one replaces whatever was there.
  const intoFreeGap = (es: Edge[], c: { target: string; targetHandle?: string | null }, keep?: string) =>
    es.filter((e) => e.id === keep || !(e.target === c.target && e.targetHandle === c.targetHandle));

  return (
    <FlowCtx.Provider value={ctx}>
      <div
        ref={paneRef}
        data-flow-pane
        className="flow-canvas h-[30rem] overflow-hidden rounded-2xl border border-border bg-surface-2/40 lg:h-[calc(100dvh-18rem)] lg:min-h-[28rem]"
      >
        <ReactFlow<BlockNode, Edge>
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={(c) => setEdges((es) => addEdge({ ...c, ...EDGE_DEFAULTS }, intoFreeGap(es, c)))}
          onReconnect={(old, c) => setEdges((es) => reconnectEdge(old, c, intoFreeGap(es, c, old.id)))}
          // An arrow end dropped on empty canvas removes the arrow.
          onReconnectEnd={(_, edge, __, state) => {
            if (!state.isValid) setEdges((es) => es.filter((e) => e.id !== edge.id));
          }}
          isValidConnection={isValidConnection}
          defaultEdgeOptions={EDGE_DEFAULTS}
          minZoom={0.3}
          maxZoom={1.6}
          // The page scrolls with the wheel; zoom with the buttons or a pinch.
          zoomOnScroll={false}
          panOnScroll={false}
          preventScrolling={false}
          zoomOnDoubleClick={false}
          connectionRadius={28}
          deleteKeyCode={['Delete', 'Backspace']}
          proOptions={{ hideAttribution: true }}
        >
          <Background gap={20} size={1} />
          <Controls showInteractive={false} position="bottom-left" />
        </ReactFlow>
      </div>
    </FlowCtx.Provider>
  );
}

/* ----------------------------------------------------------------------------- the blocks */

const shell = 'min-w-36 max-w-80 rounded-xl border border-border border-l-4 bg-surface text-sm text-text shadow-sm';
const small = 'nodrag nopan min-h-9 rounded-md border border-border bg-surface-2 px-2 text-sm';

function BlockView({ id, data }: NodeProps<BlockNode>) {
  const { values, remove, locked } = useFlow();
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
          aria-label="Delete block"
          className="nodrag grid size-11 shrink-0 place-items-center text-muted"
        >
          ✕
        </button>
      )}
    </div>
  );

  switch (data.kind) {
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
              {v?.value && <span className="block font-mono text-xs text-muted">{formatQuantity(v.value, 4)}</span>}
            </div>,
            '',
            data.kind === 'const',
          )}
          <Handle type="source" position={Position.Right} id="out" className="flow-handle" />
        </div>
      );
    }
    case 'answer':
      return <AnswerBlock id={id} />;
    case 'arith':
      return <ArithBlock id={id} data={data} gaps={gaps} />;
    case 'formula':
      return <FormulaBlock id={id} data={data} gaps={gaps} header={header} />;
  }
}

/** The block's output: its value, and the dot arrows are dragged from. */
function Output({ id, label }: { id: string; label: string }) {
  const { values } = useFlow();
  const v = values[id];
  return (
    <div className="relative flex min-h-9 items-center justify-end gap-1 border-t border-border px-4 py-1">
      {v?.value ? (
        <span className="font-mono text-xs">
          {label} = {formatQuantity(v.value, 4)}
        </span>
      ) : v?.error ? (
        <span className="text-xs text-bad" role="alert">
          {v.error}
        </span>
      ) : (
        <span className="text-xs text-muted">Connect every gap</span>
      )}
      <Handle type="source" position={Position.Right} id="out" className="flow-handle" />
    </div>
  );
}

/** One gap: a dot that takes an arrow, its symbol, and what is wired into it. */
function GapRow({ id, gap, symbol }: { id: string; gap: { id: string; label: string }; symbol: ReactNode }) {
  const { values, inputOf } = useFlow();
  const q = inputOf(id, gap.id);
  const error = values[id]?.gapErrors[gap.id];
  const note = values[id]?.gapNotes[gap.id];
  return (
    <div className="relative py-1 pr-3 pl-4">
      <Handle type="target" position={Position.Left} id={gap.id} className="flow-handle" />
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
  data: Extract<BlockData, { kind: 'formula' }>;
  gaps: ReturnType<typeof gapsOf>;
  header: (title: ReactNode, colour: string, deletable: boolean) => ReactNode;
}) {
  const { update, values, locked } = useFlow();
  const f = flowFormula(data.formula)!;
  const rearranged = f.rearranged[data.solveFor] ?? f.latex;
  // "p = \dfrac{nRT}{V}": the unknown becomes the dropdown, the rest stays as the equation.
  const rhs = rearranged.includes('=') ? rearranged.slice(rearranged.indexOf('=') + 1) : rearranged;
  const steppers = f.vars.filter((v) => v.stepper);
  return (
    <div className={`${shell} border-l-accent`} role="group" aria-label={f.name}>
      {header(
        <div className="flex flex-wrap items-center gap-1.5 py-1">
          <select
            value={data.solveFor}
            disabled={locked}
            onChange={(e) => update(id, { ...data, solveFor: e.target.value })}
            aria-label={`${f.name}: solve for`}
            className={`${small} font-semibold`}
          >
            {solvableVars(f).map((v) => (
              <option key={v.sym} value={v.sym}>
                {v.label}
              </option>
            ))}
          </select>
          <span aria-hidden className="whitespace-nowrap">
            <Tex>{`=${rhs}`}</Tex>
          </span>
        </div>,
        '',
        true,
      )}
      {steppers.map((s) => {
        const n = data.steps[s.sym] ?? s.stepper!.initial;
        const set = (x: number) =>
          update(id, { ...data, steps: { ...data.steps, [s.sym]: Math.min(s.stepper!.max, Math.max(s.stepper!.min, x)) } });
        return (
          <div key={s.sym} className="flex items-center gap-2 py-1 pr-3 pl-4" role="group" aria-label={s.name}>
            <span className="w-12 text-right">
              <Tex>{s.latex}</Tex>
            </span>
            <button
              type="button"
              className={small}
              aria-label={`Decrease ${s.name}`}
              disabled={n <= s.stepper!.min}
              onClick={() => set(n - 1)}
            >
              −
            </button>
            <span className="w-6 text-center tabular-nums">{n}</span>
            <button
              type="button"
              className={small}
              aria-label={`Increase ${s.name}`}
              disabled={n >= s.stepper!.max}
              onClick={() => set(n + 1)}
            >
              +
            </button>
          </div>
        );
      })}
      {gaps.map((g) => (
        <GapRow key={g.id} id={id} gap={g} symbol={<Tex>{varSpec(f, g.id).latex}</Tex>} />
      ))}
      <Output id={id} label={values[id]?.label ?? data.solveFor} />
      {values[id]?.warnings.map((w) => (
        <p key={w} className="px-4 pb-1 text-xs text-warn">
          {w}
        </p>
      ))}
    </div>
  );
}

function ArithBlock({ id, data, gaps }: { id: string; data: Extract<BlockData, { kind: 'arith' }>; gaps: ReturnType<typeof gapsOf> }) {
  const { update, remove, values, inputOf, locked } = useFlow();
  const def = arithDef(data.op);
  const input = inputOf(id, 'a');
  return (
    <div className={`${shell} border-l-warn`} role="group" aria-label={def.name}>
      <div className="flex items-center gap-2 py-1 pr-1 pl-3">
        <span aria-hidden className="text-base">
          {def.symbol}
        </span>
        <span className="min-w-0 flex-1 truncate">{def.name}</span>
        {!locked && (
          <button
            type="button"
            onClick={() => remove(id)}
            aria-label="Delete block"
            className="nodrag grid size-11 shrink-0 place-items-center text-muted"
          >
            ✕
          </button>
        )}
      </div>
      {gaps.map((g, i) => (
        <GapRow key={g.id} id={id} gap={g} symbol={<span className="text-muted">{gaps.length > 1 ? (i === 0 ? 'a' : 'b') : 'x'}</span>} />
      ))}
      {(data.op === 'pow' || data.op === 'scale') && (
        <label className="flex items-center gap-2 py-1 pr-3 pl-4 text-xs text-muted">
          {data.op === 'pow' ? 'n (0.5 for √)' : 'ν'}
          <input
            className={`${small} w-20 text-text`}
            inputMode="decimal"
            defaultValue={String(data.param)}
            onChange={(e) => {
              const x = Number(e.target.value.replace('−', '-'));
              if (Number.isFinite(x) && e.target.value.trim() !== '') update(id, { ...data, param: x });
            }}
          />
        </label>
      )}
      {data.op === 'convert' && (
        <label className="flex items-center gap-2 py-1 pr-3 pl-4 text-xs text-muted">
          To
          <select
            className={`${small} text-text`}
            value={data.unit ?? ''}
            disabled={!input}
            onChange={(e) => update(id, { ...data, unit: e.target.value || undefined })}
          >
            <option value="">{input ? 'Choose' : 'Connect a value first'}</option>
            {input &&
              unitsForDim(input.dim)
                .filter((u) => u.symbol)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.symbol}
                  </option>
                ))}
          </select>
        </label>
      )}
      <Output id={id} label={values[id]?.label ?? ''} />
    </div>
  );
}

function AnswerBlock({ id }: { id: string }) {
  const { values, submit, locked, answer } = useFlow();
  const v = values[id];
  const unit = getUnit(answer.unit).symbol;
  return (
    <div className={`${shell} border-l-good`} role="group" aria-label="Answer">
      <p className="px-3 pt-2 text-xs text-muted">
        Answer: <span className="font-semibold text-text">{answer.label}</span>
        {unit && ` (${unit})`}
      </p>
      <GapRow id={id} gap={{ id: 'in', label: 'Connect your result' }} symbol={<span className="text-muted">=</span>} />
      <div className="px-3 pb-3">
        <button
          type="button"
          disabled={!v?.value || locked}
          onClick={submit}
          className="nodrag min-h-11 w-full rounded-xl bg-accent px-3 font-semibold text-accent-ink disabled:opacity-40"
        >
          Submit
        </button>
      </div>
    </div>
  );
}
