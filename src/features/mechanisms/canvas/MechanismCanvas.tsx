/**
 * The mechanism canvas: rate-term, equation, Solve and Rate blocks joined by arrows, on React Flow. The state lives in
 * the store (store.ts) and is judged by the model (model.ts) only when the student presses Check: nothing here
 * shows a tick, a red arrow or a message that a Check did not produce.
 */
import '@xyflow/react/dist/base.css';
import '../../calc/flow/flow.css';
import {
  Background,
  BaseEdge,
  Controls,
  EdgeLabelRenderer,
  MarkerType,
  Panel,
  NodeChangeset,
  ReactFlow,
  ReactFlowProvider,
  getBezierPath,
  useNodeId,
  useNodesState,
  useReactFlow,
  useUpdateNodeInternals,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { polyTex } from '@/engine/algebra';
import { massBalanceTarget, stepTerms } from '@/engine/derive';
import {
  challengeOptions,
  rateToSubstitute,
  speciesMath,
  symbolOrder,
  symbolTex,
  type ChallengeOption,
  type Choice,
  type Mechanism,
} from '@/engine/mechanism';
import { rng } from '@/engine/template';
import { Tex } from '@/ui/Tex';
import { texToSpeech } from '@/ui/texSpeech';
import { RichText } from '../../book/QuickChecks';
import { FullScreenControl, useFitToPane } from '@/features/calc/flow/canvasView';
import { Dot, DotHint, KeyboardDots } from '@/features/calc/flow/keyboardDots';
import { UndoControls, useHistory } from '@/features/calc/flow/useHistory';
import { SaveFlowchart } from '../../flowchart/SaveFlowchart';
import { usePaneSize } from '../../flowchart/usePaneSize';
import { RouteView, useTidy } from '../../flowchart/useTidy';
import {
  checkCanvas,
  equationSpecies,
  equationTex,
  isEquation,
  paletteFor,
  rateGaps,
  rateReady,
  solveView,
  substitutionGaps,
  type CanvasState,
  type Gap,
  type MechBlock,
  type MechNode,
  type MechWire,
  type PaletteBlock,
  type Place,
} from './model';
import {
  addNode,
  applyCheck,
  connect,
  deleteNode,
  initialCanvas,
  pickFinal,
  place,
  removeWire,
  setBlock,
  setCoef,
  useMechCanvas,
  wireEditable,
} from './store';
import { tr } from '@/i18n';

type BlockNode = Node<Record<string, never>, 'block'>;
type WireEdge = Edge<Record<string, never>, 'wire'>;

interface Ctx {
  mech: Mechanism;
  choice: Choice;
  seed: number;
  st: CanvasState;
  apply: (f: (s: CanvasState) => CanvasState) => void;
  tex: (s: string) => string;
  options: ChallengeOption[];
  pick: (i: number) => void;
  /** Forget the selected arrows: wire ids can be given again after a delete, so a new arrow must not inherit one. */
  unselect: () => void;
  /** The final pick is made: the canvas is read-only. */
  done: boolean;
  /** It was the right one: blocks show their results with no controls. */
  solved: boolean;
}
const MechCtx = createContext<Ctx | null>(null);
const useMech = () => useContext(MechCtx)!;

const TERM_GAPS = new Set<Gap>(['formed', 'used', 'forward', 'backward']);
const PALETTE: Record<PaletteBlock, string> = {
  ss: tr('Steady state'),
  pe: tr('Pre-equilibrium'),
  mb: tr('Mass balance'),
  solve: tr('Solve'),
};
const ARROWHEAD = { type: MarkerType.ArrowClosed, width: 18, height: 18 } as const;
const EDGE_DEFAULTS = { type: 'wire', markerEnd: ARROWHEAD } as const;
/** Fit every block in view, with clear of the row of zoom buttons along the bottom and with room for the dots at the sides. */
const FIT = { maxZoom: 1, minZoom: 0.35, padding: { top: '16px', left: '16px', right: '16px', bottom: '64px' } } as const;
const NODE_TYPES = { block: BlockView };
const EDGE_TYPES = { wire: WireView, route: RouteView };

const toFlow = (n: CanvasState['nodes'][number]): BlockNode => ({
  id: n.id,
  type: 'block',
  position: { x: n.x, y: n.y },
  data: {},
  // The rate terms and the Rate block are part of the question: they can be moved, not deleted.
  deletable: n.block.kind !== 'term' && n.block.kind !== 'rate',
});

export function MechanismCanvas(props: {
  cardKey: string;
  mech: Mechanism;
  choice: Choice;
  seed: number;
  onFinish: (score: number, meta: Record<string, unknown>) => void;
  /** The problem as set, to print above the finished flowchart when it is saved. */
  problem: ReactNode;
}) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}

/** What undo and redo change: the student's blocks and arrows, never the slips or what a Check has seen. */
const boardOf = ({ nodes, wires, locked, placed, messages }: CanvasState) => ({ nodes, wires, locked, placed, messages });

function Canvas({ cardKey, mech, choice, seed, onFinish, problem }: Parameters<typeof MechanismCanvas>[0]) {
  const saved = useMechCanvas((s) => s.cards[cardKey]);
  const [fallback] = useState(() => saved ?? initialCanvas(mech, choice, window.matchMedia?.('(width < 40rem)').matches ?? false));
  const st = saved ?? fallback;
  useEffect(() => {
    if (!useMechCanvas.getState().cards[cardKey]) useMechCanvas.getState().set(cardKey, fallback);
  }, [cardKey, fallback]);
  // Work from the latest stored state, not this render's copy, so quick taps never overwrite each other.
  const latest = () => useMechCanvas.getState().cards[cardKey] ?? fallback;
  const apply = (f: (s: CanvasState) => CanvasState) => {
    const before = latest();
    const after = f(before);
    if (after !== before) useMechCanvas.getState().set(cardKey, after);
  };

  const options = useMemo(() => challengeOptions(mech, choice, rng(seed)) ?? [], [mech, choice, seed]);
  const pick = (i: number) => {
    const s = latest();
    if (s.finalPick !== undefined) return;
    const right = options[i]!.correct;
    const score = Math.max(0, 1 - 0.2 * (s.slips + (right ? 0 : 2)));
    useMechCanvas.getState().set(cardKey, pickFinal(s, i));
    onFinish(score, { canvas: true, mistakes: s.slips, finalRight: right });
  };

  // React Flow keeps positions and selection while dragging; the store gets positions on drag stop, and blocks from it.
  const [nodes, setNodes] = useNodesState<BlockNode>(st.nodes.map(toFlow));
  useEffect(() => {
    setNodes((prev) => st.nodes.map((n) => prev.find((p) => p.id === n.id) ?? toFlow(n)));
  }, [st.nodes, setNodes]);
  const [selectedEdges, setSelectedEdges] = useState<string[]>([]);
  const edges = useMemo<WireEdge[]>(
    () =>
      st.wires
        .filter((w) => gapShown(mech, choice, st, w))
        .map((w) => {
          const open = wireEditable(st, w);
          return {
            ...EDGE_DEFAULTS,
            // A Check's wrong arrow is red, arrowhead too; its message is listed under Check.
            markerEnd: st.messages[w.id] ? { ...ARROWHEAD, color: 'var(--bad)' } : ARROWHEAD,
            id: w.id,
            source: w.source,
            target: w.target,
            sourceHandle: 'out',
            targetHandle: w.gap,
            data: {},
            selected: selectedEdges.includes(w.id),
            deletable: open,
            reconnectable: open,
          };
        }),
    [mech, choice, st, selectedEdges],
  );

  const rf = useReactFlow<BlockNode, WireEdge>();
  const paneRef = useRef<HTMLDivElement>(null);

  const pane = usePaneSize(paneRef);

  // A Check starts the history again: what it settled, and any slip, stay.
  const history = useHistory({
    board: boardOf(st),
    locked: st.finalPick !== undefined,
    restore: (to) => {
      apply((s) => ({ ...s, ...to }));
      setNodes((ns) => to.nodes.map((n) => ({ ...(ns.find((x) => x.id === n.id) ?? toFlow(n)), position: { x: n.x, y: n.y } })));
    },
    paneRef,
  });
  /**
   * The newest block, kept in view: each time it is measured (it widens once a dropdown is chosen, or its chips
   * appear) and sticks out of the pane, dots included, the view is refitted so that it and every other block show.
   * Watching stops when the student moves the view or a block, or adds another block.
   */
  const watch = useRef<string | null>(null);
  useEffect(() => {
    const n = watch.current && nodes.find((x) => x.id === watch.current);
    const pane = paneRef.current;
    if (!n || !n.measured?.width || !n.measured.height || !pane) return;
    const { x, y, zoom } = rf.getViewport();
    const M = 8; // room for the dots, which stick out of the block's sides
    const l = n.position.x * zoom + x;
    const t = n.position.y * zoom + y;
    const out =
      l < M || t < M || l + n.measured.width * zoom > pane.clientWidth - M || t + n.measured.height * zoom > pane.clientHeight - M;
    if (out) void rf.fitView(FIT);
  }, [nodes, rf]);

  /** Where a tapped block goes: the first place in view, from the top left, that no block covers. */
  function freeSpot() {
    const pane = paneRef.current?.getBoundingClientRect();
    if (!pane) return { x: 0, y: 0 };
    const topLeft = rf.screenToFlowPosition({ x: pane.left + 16, y: pane.top + 16 });
    const bottomRight = rf.screenToFlowPosition({ x: pane.right - 16, y: pane.bottom - 16 });
    const W = 260;
    const H = 150;
    const rects = rf.getNodes().map((n) => ({ x: n.position.x, y: n.position.y, w: n.measured?.width ?? W, h: n.measured?.height ?? H }));
    // The zoom buttons sit over the canvas: a block placed under them could not be tapped there.
    const controls = paneRef.current?.querySelector('.react-flow__controls')?.getBoundingClientRect();
    if (controls) {
      const a = rf.screenToFlowPosition({ x: controls.left, y: controls.top });
      const b = rf.screenToFlowPosition({ x: controls.right, y: controls.bottom });
      rects.push({ x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y });
    }
    const free = (x: number, y: number) =>
      rects.every((r) => x + W + 12 < r.x || x > r.x + r.w + 12 || y + H + 12 < r.y || y > r.y + r.h + 12);
    for (let y = topLeft.y; y + H <= Math.max(bottomRight.y, topLeft.y + H); y += 24)
      for (let x = topLeft.x; x + W <= Math.max(bottomRight.x, topLeft.x + W); x += 24) if (free(x, y)) return { x, y };
    // Nowhere free in view (a phone): to the right of every block, then the view zooms out to show it. Placed over
    // the others, it would hide the dots the student must tap.
    return { x: Math.max(...rects.map((r) => r.x + r.w)) + 40, y: Math.min(...rects.map((r) => r.y)) };
  }

  const newBlock = (b: PaletteBlock): MechBlock =>
    b === 'ss'
      ? { kind: 'ss', species: null }
      : b === 'pe'
        ? { kind: 'pe', step: null }
        : b === 'mb'
          ? { kind: 'mb', coefficients: massBalanceTarget(mech)!.parts.map(() => 0) }
          : { kind: 'solve' };

  const statusRef = useRef<HTMLDivElement>(null);
  const check = () => {
    apply((s) => applyCheck(s, checkCanvas(mech, choice, s, seed)));
    history.restart(boardOf(latest()));
    // Bring what the Check found into view: on a phone it is below the canvas.
    requestAnimationFrame(() => {
      if (statusRef.current?.textContent) statusRef.current.scrollIntoView({ block: 'nearest' });
    });
  };
  const join = (s: CanvasState, c: { source: string; target: string; targetHandle?: string | null }) =>
    c.targetHandle ? connect(s, { source: c.source, target: c.target, gap: c.targetHandle as Gap }) : s;

  const wiring = {
    paneRef,
    has: (id: string) => st.nodes.some((n) => n.id === id),
    last: st.nodes.find((n) => n.block.kind === 'rate')?.id,
    // Any gap an arrow could be dragged to, whether or not it belongs there: only Check says that.
    canConnect: (source: string, target: string, gap: string) =>
      source !== target &&
      wireEditable(st, { target, gap: gap as Gap }) &&
      !st.wires.some((w) => w.source === source && w.target === target && w.gap === gap),
    connect: (source: string, target: string, gap: string) => apply((s) => join(s, { source, target, targetHandle: gap })),
    disconnect: (target: string, gap: string) => {
      setSelectedEdges([]);
      apply((s) => {
        const w = s.wires.filter((x) => x.target === target && x.gap === gap).at(-1);
        return w ? removeWire(s, w.id) : s;
      });
    },
  };

  const done = st.finalPick !== undefined;
  const solved = done && options[st.finalPick!]!.correct;
  useFitToPane(pane, FIT, !solved);
  const tidied = useTidy({
    solved,
    pane,
    sink: st.nodes.find((n) => n.block.kind === 'rate')!.id,
    nodes,
    edges,
    label: (e) => (st.wires.find((w) => w.id === e.id)?.coef === 2 ? '×2' : undefined),
  });
  const tex = symbolTex(mech);
  const ctx: Ctx = { mech, choice, seed, st, apply, tex, options, pick, unselect: () => setSelectedEdges([]), done, solved };
  // A Check's messages about arrows, listed under Check (on the canvas they would cover dots and blocks).
  const arrowNotes = st.wires.filter((w) => st.messages[w.id]).map((w) => ({ id: w.id, text: arrowNote(mech, st, w, st.messages[w.id]!) }));

  return (
    <MechCtx.Provider value={ctx}>
      <KeyboardDots {...wiring}>
        <div className="flex gap-2">
          <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto" role="group" aria-label={tr('Add a block')} data-tour="mech-blocks">
            {paletteFor(mech).map((b) => (
              <button
                key={b}
                type="button"
                disabled={done}
                onClick={() => {
                  apply((s) => addNode(s, newBlock(b), freeSpot()));
                  watch.current = latest().nodes.at(-1)!.id;
                }}
                className="min-h-11 shrink-0 rounded-xl border border-border bg-surface px-2 text-sm font-medium disabled:opacity-40 sm:px-3"
              >
                {PALETTE[b]}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={check}
            data-tour="mech-check"
            disabled={st.finalPick !== undefined}
            className="min-h-11 shrink-0 rounded-xl border border-accent px-3 text-sm font-medium sm:px-6 disabled:opacity-40"
          >
            {tr('Check')}
          </button>
        </div>
        <div
          ref={paneRef}
          data-mech-pane
          data-tour="mech-canvas"
          className={`${solved ? 'flow-tidy ' : ''}flow-canvas relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-border bg-surface-2/40`}
        >
          <ReactFlow<BlockNode, WireEdge>
            nodes={tidied?.nodes ?? nodes}
            edges={tidied?.edges ?? edges}
            nodesDraggable={!solved}
            elementsSelectable={!solved}
            nodeTypes={NODE_TYPES}
            edgeTypes={EDGE_TYPES}
            // Deletions go through the store (onDelete), so the blocks downstream are reset too.
            onNodesChange={(changes) =>
              setNodes((ns) => new NodeChangeset(changes.toArray().filter((c) => c.type !== 'remove')).applyTo(ns))
            }
            onEdgesChange={(changes) => {
              const select = changes.getByType('select');
              if (select.length)
                setSelectedEdges((sel) => {
                  const next = new Set(sel);
                  for (const c of select) {
                    if (c.selected) next.add(c.id);
                    else next.delete(c.id);
                  }
                  return [...next];
                });
            }}
            // The student moving the view or a block takes over from keeping the newest block in view.
            onMoveStart={(e) => {
              if (e) watch.current = null;
            }}
            onNodeDragStart={() => {
              watch.current = null;
            }}
            onNodeDragStop={(_, __, moved) =>
              apply((s) => ({
                ...s,
                nodes: s.nodes.map((n) => {
                  const m = moved.find((x) => x.id === n.id);
                  return m ? { ...n, x: m.position.x, y: m.position.y } : n;
                }),
              }))
            }
            onDelete={({ nodes: gone, edges: cut }) => {
              // Wire ids can be given again after a delete, so a new arrow must not inherit a selection.
              setSelectedEdges([]);
              apply((s) => {
                let next = s;
                for (const n of gone) next = deleteNode(next, n.id);
                for (const e of cut) next = removeWire(next, e.id);
                return next;
              });
            }}
            onConnect={(c) => apply((s) => join(s, c))}
            onReconnect={(old, c) => apply((s) => join(removeWire(s, old.id), c))}
            // An arrow end dropped on empty canvas removes the arrow.
            onReconnectEnd={(_, edge, __, state) => {
              if (!state.isValid) apply((s) => removeWire(s, edge.id));
            }}
            isValidConnection={(c) => !!c.targetHandle && c.source !== c.target}
            // Far enough out for a phone to show a whole finished flowchart.
            minZoom={solved ? 0.1 : 0.3}
            maxZoom={1.6}
            // The wheel or two fingers move the canvas, never the feed behind it; zoom with the buttons or a pinch.
            zoomOnScroll={false}
            panOnScroll
            zoomOnDoubleClick={false}
            connectOnClick
            defaultMarkerColor="var(--muted)"
            nodesConnectable={!done}
            // Arrows into a selected block would otherwise rise over the coefficient buttons of other arrows.
            elevateEdgesOnSelect={false}
            connectionRadius={28}
            deleteKeyCode={done ? null : ['Delete', 'Backspace']}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={20} size={1} />
            <Controls showInteractive={false} fitViewOptions={FIT} position="bottom-right" orientation="horizontal">
              {!done && <UndoControls history={history} />}
              <FullScreenControl />
            </Controls>
            {tidied && (
              <Panel position="top-right">
                <SaveFlowchart title={mech.title} problem={problem} paneRef={paneRef} width={tidied.width} height={tidied.height} />
              </Panel>
            )}
          </ReactFlow>
          <DotHint />
        </div>
        {st.slips > 0 && <p className="text-sm text-muted">{st.slips === 1 ? tr('1 slip') : tr('{0} slips', st.slips)}</p>}
        <div ref={statusRef} role="status" className="text-sm">
          {(arrowNotes.length > 0 || !!st.notes?.length) && (
            <ul className="list-disc space-y-0.5 pl-5">
              {arrowNotes.map((n) => (
                <li key={n.id} className="text-bad">
                  <RichText>{n.text}</RichText>
                </li>
              ))}
              {st.notes?.map((n) => (
                <li key={n}>
                  <RichText>{n}</RichText>
                </li>
              ))}
            </ul>
          )}
        </div>
      </KeyboardDots>
    </MechCtx.Provider>
  );
}

/* ----------------------------------------------------------------------------- the arrows */

/** Is the gap this arrow goes into drawn? An equation's substitution gaps show only while it is locked. */
function gapShown(mech: Mechanism, choice: Choice, st: CanvasState, w: MechWire): boolean {
  if (!w.gap.startsWith('sub:')) return true;
  const target = st.nodes.find((n) => n.id === w.target);
  if (!target || !isEquation(target.block)) return true;
  const species = equationSpecies(mech, choice, target.block);
  return st.locked.includes(target.id) && !!species && substitutionGaps(mech, choice, species).includes(w.gap.slice(4));
}

/** A block's name in a message: "Steady state on I", "Pre-equilibrium in step 1", "step 2 forward". */
function blockName(mech: Mechanism, node: MechNode | undefined): string {
  const b = node?.block;
  if (!b) return tr('Block');
  if (b.kind === 'term') return stepTerms(mech)[b.index]!.label;
  if (b.kind === 'ss') return b.species ? tr('Steady state on {0}', speciesMath(mech, b.species)) : tr('Steady state');
  if (b.kind === 'pe') return b.step === null ? tr('Pre-equilibrium') : tr('Pre-equilibrium in step {0}', b.step + 1);
  return b.kind === 'mb' ? tr('Mass balance') : b.kind === 'solve' ? tr('Solve') : tr('Rate');
}

/** "Steady state on I: Step 1 backward uses up I…", or with "arrow from …" when the message doesn't name the arrow. */
function arrowNote(mech: Mechanism, st: CanvasState, w: MechWire, message: string): string {
  const node = (id: string) => st.nodes.find((n) => n.id === id);
  const from = blockName(mech, node(w.source));
  const named = message.toLowerCase().startsWith(from.toLowerCase());
  return `${blockName(mech, node(w.target))}${named ? '' : tr(', arrow from {0}', from)}: ${message}`;
}

/** Room left of a gap's dot: the dot's touch area, then each coefficient button into that gap, side by side. */

const COEF_GAP = 40;
const COEF_STEP = 48;

function WireView(props: EdgeProps<WireEdge>) {
  const { st, apply } = useMech();
  const [path] = getBezierPath(props);
  const wire = st.wires.find((w) => w.id === props.id);
  const message = st.messages[props.id];
  const coef = wire && TERM_GAPS.has(wire.gap);
  // The coefficient sits on the arrow's last stretch, just before its gap, so arrows into neighbouring gaps keep
  // theirs apart; arrows into the same gap line theirs up leftwards.
  const k = coef ? st.wires.filter((w) => w.target === wire.target && w.gap === wire.gap).indexOf(wire) : 0;
  return (
    <>
      <BaseEdge id={props.id} path={path} markerEnd={props.markerEnd} style={message ? { stroke: 'var(--bad)' } : undefined} />
      {coef && (
        <EdgeLabelRenderer>
          <button
            type="button"
            aria-label={tr('Coefficient ×{0}, change', wire.coef)}
            disabled={!wireEditable(st, wire)}
            onClick={() => apply((s) => setCoef(s, wire.id))}
            // Its border follows the arrow: red once a Check found it wrong, accent while the arrow is selected.
            className={`nodrag nopan pointer-events-auto absolute min-h-11 min-w-11 rounded-full border bg-surface px-2 text-sm font-semibold text-text ${message ? 'border-bad' : props.selected ? 'border-accent' : 'border-border'}`}
            style={{ transform: `translate(-50%, -50%) translate(${props.targetX - COEF_GAP - k * COEF_STEP}px, ${props.targetY}px)` }}
          >
            ×{wire.coef}
          </button>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

/* ----------------------------------------------------------------------------- the blocks */

const shell = 'min-w-36 max-w-80 rounded-xl border border-border border-l-4 bg-surface text-sm text-text shadow-sm';
const small = 'nodrag nopan min-h-11 rounded-md border border-border bg-surface-2 px-2 text-sm';
const seg = (on: boolean) =>
  `nodrag min-h-11 min-w-11 rounded-lg border px-2 text-sm ${on ? 'border-accent bg-accent text-accent-ink' : 'border-border bg-surface-2'}`;

function Maths({ children }: { children: string }) {
  return (
    <div className="overflow-x-auto overflow-y-hidden py-1">
      <Tex display>{children}</Tex>
    </div>
  );
}

/** "−k₁[A] + 2k₂[B]" from signed terms, as MechanismDerive writes them. */
const signed = (terms: { c: number; tex: string }[]) =>
  terms
    .filter((t) => t.c !== 0)
    .map((t, i) => `${t.c < 0 ? (i ? ' - ' : '-') : i ? ' + ' : ''}${Math.abs(t.c) === 1 ? '' : Math.abs(t.c)}${t.tex}`)
    .join('') || '0';

/** A species' TeX as plain text for a dropdown: A^*, I_1, R^\bullet → A*, I₁, R•. */
const plain = (tex: string) =>
  tex
    .replace(/\\bullet/g, '•')
    .replace(/_\{?(\d+)\}?/g, (_, d: string) => [...d].map((c) => '₀₁₂₃₄₅₆₇₈₉'[Number(c)]).join(''))
    .replace(/\^\{?\+\}?/g, '⁺')
    .replace(/\^\{?-\}?/g, '⁻')
    .replace(/[\^{}]/g, '');

function BlockView({ id }: NodeProps<BlockNode>) {
  const { mech, choice, st } = useMech();
  const node = st.nodes.find((n) => n.id === id);
  // Handles appear as gaps grow (a locked equation's substitution gaps): React Flow must measure them again.
  const species = node ? equationSpecies(mech, choice, node.block) : null;
  const gapKey = `${st.locked.includes(id)}:${species}`;
  const updateInternals = useUpdateNodeInternals();
  useEffect(() => {
    updateInternals(id);
  }, [gapKey, id, updateInternals]);
  if (!node) return null;
  switch (node.block.kind) {
    case 'term':
      return <TermBlock index={node.block.index} />;
    case 'ss':
    case 'pe':
      return <EquationBlock id={id} block={node.block} />;
    case 'mb':
      return <MassBalanceBlock id={id} coefficients={node.block.coefficients} />;
    case 'solve':
      return <SolveBlock id={id} />;
    case 'rate':
      return <RateBlock />;
  }
}

/** A block's frame: its title, a ✓ once a Check locked it, a delete button, and any message from the last Check. */
function Frame({
  id,
  label,
  title,
  colour,
  children,
}: {
  id: string;
  label: string;
  title: ReactNode;
  colour: string;
  children: ReactNode;
}) {
  const { st, apply, unselect, done } = useMech();
  const message = st.messages[id];
  return (
    <div className={`${shell} ${colour}`} role="group" aria-label={label}>
      <div className="flex items-center gap-2 py-1 pr-1 pl-3">
        <div className="min-w-0 flex-1 font-semibold">{title}</div>
        {st.locked.includes(id) && (
          <span role="img" aria-label={tr('Checked')} className="text-good">
            ✓
          </span>
        )}
        {!done && (
          <button
            type="button"
            onClick={() => {
              unselect();
              apply((s) => deleteNode(s, id));
            }}
            aria-label={tr('Delete {0}', label)}
            className="nodrag grid size-11 shrink-0 place-items-center text-muted"
          >
            ✕
          </button>
        )}
      </div>
      {children}
      {message && (
        <p className="px-3 pb-2 text-xs text-bad">
          <RichText>{message}</RichText>
        </p>
      )}
    </div>
  );
}

const GAP_NAME: Partial<Record<Gap, string>> = {
  formed: tr('Formed by'),
  used: tr('Used up by'),
  forward: tr('Forward'),
  backward: tr('Backward'),
  eq: tr('Equation'),
};

/** The dot of the block it is in: the one arrows leave from, or a gap's. */
function MechDot({ gap }: { gap?: Gap }) {
  const { mech, st, tex, done } = useMech();
  const id = useNodeId()!;
  const b = st.nodes.find((n) => n.id === id)?.block;
  const block =
    b?.kind === 'ss' && b.species
      ? tr('Steady state on {0}', plain(mech.species[b.species] ?? b.species))
      : blockName(
          mech,
          st.nodes.find((n) => n.id === id),
        );
  if (!gap) return <Dot type="source" id="out" name={block} enabled={!done} />;
  const name = GAP_NAME[gap] ?? texToSpeech(tex(gap.slice('sub:'.length)));
  const filled = st.wires.some((w) => w.target === id && w.gap === gap && wireEditable(st, w));
  return <Dot type="target" id={gap} name={`${name}, ${block}`} enabled={!done} filled={filled} />;
}

/**
 * One gap: a dot that takes arrows, and its name. A gap for rate terms is 48 px tall, so the 44 px coefficient
 * buttons of arrows into neighbouring gaps, drawn level with their gaps, stay apart.
 */
function GapRow({ gap, children }: { gap: Gap; children: ReactNode }) {
  return (
    <div className={`relative flex items-center py-1 pr-3 pl-4 ${TERM_GAPS.has(gap) ? 'min-h-12' : 'min-h-11'}`}>
      <MechDot gap={gap} />
      <span className="text-xs text-muted">{children}</span>
    </div>
  );
}

/** The dot arrows are dragged from, on the right edge. */
function Out({ children }: { children?: ReactNode }) {
  const { solved } = useMech();
  // Solved, with nothing to say: no empty strip, and the arrow leaves from the middle of the block.
  if (solved && !children) return <MechDot />;
  return (
    <div className="relative flex min-h-9 items-center justify-end border-t border-border px-4 py-1 text-xs text-muted">
      {children}
      <MechDot />
    </div>
  );
}

/** "[I] ←" gaps, to wire solved concentrations into. */
function SubGaps({ gaps }: { gaps: string[] }) {
  const { tex } = useMech();
  return gaps.map((x) => (
    <GapRow key={x} gap={`sub:${x}`}>
      <Tex>{`${tex(x)} \\leftarrow`}</Tex>
    </GapRow>
  ));
}

function TermBlock({ index }: { index: number }) {
  const { mech } = useMech();
  const term = stepTerms(mech)[index]!;
  return (
    <div
      className="relative rounded-xl border border-border border-l-4 border-l-text/60 bg-surface py-1 pr-5 pl-3 text-sm shadow-sm"
      role="group"
      aria-label={term.label}
    >
      <span className="block text-xs text-muted">{term.label}</span>
      <span className="block whitespace-nowrap">
        <Tex>{term.tex}</Tex>
      </span>
      <MechDot />
    </div>
  );
}

function EquationBlock({ id, block }: { id: string; block: Extract<MechBlock, { kind: 'ss' | 'pe' }> }) {
  const { mech, choice, st, apply, done, solved } = useMech();
  const locked = st.locked.includes(id) || done;
  const species = equationSpecies(mech, choice, block);
  const subs = st.locked.includes(id) && species ? substitutionGaps(mech, choice, species) : [];
  const ss = block.kind === 'ss';
  const equation = equationTex(mech, choice, id, st.wires, st.nodes);
  return (
    <Frame
      id={id}
      label={ss ? tr('Steady state') : tr('Pre-equilibrium')}
      colour="border-l-accent"
      title={
        !solved ? (
          ss ? (
            tr('Steady state on')
          ) : (
            tr('Pre-equilibrium in step')
          )
        ) : ss ? (
          <>
            {tr('Steady state on')} <RichText>{speciesMath(mech, block.species!)}</RichText>
          </>
        ) : (
          tr('Pre-equilibrium in step {0}', (block.step ?? 0) + 1)
        )
      }
    >
      {!solved && (
        <div className="px-3 pb-1">
          {ss ? (
            <select
              aria-label={tr('Species')}
              value={block.species ?? ''}
              disabled={locked}
              onChange={(e) => apply((s) => setBlock(s, id, { kind: 'ss', species: e.target.value || null }))}
              className={small}
            >
              <option value="">{tr('Choose…')}</option>
              {mech.intermediates.map((sp) => (
                <option key={sp} value={sp}>
                  {plain(mech.species[sp] ?? sp)}
                </option>
              ))}
            </select>
          ) : (
            <select
              aria-label={tr('Step')}
              value={block.step ?? ''}
              disabled={locked}
              onChange={(e) => apply((s) => setBlock(s, id, { kind: 'pe', step: e.target.value === '' ? null : Number(e.target.value) }))}
              className={small}
            >
              <option value="">{tr('Choose…')}</option>
              {mech.steps.map((step, i) =>
                step.back ? (
                  <option key={i} value={i}>
                    {i + 1}
                  </option>
                ) : null,
              )}
            </select>
          )}
        </div>
      )}
      <GapRow gap={ss ? 'formed' : 'forward'}>{ss ? tr('Formed by') : tr('Forward')}</GapRow>
      <GapRow gap={ss ? 'used' : 'backward'}>{ss ? tr('Used up by') : tr('Backward')}</GapRow>
      {equation && (
        <div
          className="nodrag nopan nowheel mx-3 mb-2 max-w-[17rem] overflow-x-auto rounded-md bg-surface-2 px-2 py-1 text-sm"
          role="group"
          aria-label={tr('Equation so far')}
        >
          <Tex>{equation}</Tex>
        </div>
      )}
      <SubGaps gaps={subs} />
      <Out />
    </Frame>
  );
}

function MassBalanceBlock({ id, coefficients }: { id: string; coefficients: number[] }) {
  const { mech, st, apply, tex, done, solved } = useMech();
  const mb = massBalanceTarget(mech)!;
  const locked = st.locked.includes(id) || done;
  const set = (i: number, c: number) =>
    apply((s) => setBlock(s, id, { kind: 'mb', coefficients: coefficients.map((x, j) => (j === i ? c : x)) }));
  return (
    <Frame id={id} label={tr('Mass balance')} colour="border-l-warn" title={tr('Mass balance')}>
      {!solved && (
        <ul className="space-y-1 px-3 pb-1">
          {mb.parts.map((p, i) => (
            <li key={p} className="flex items-center gap-2">
              <span className="flex-1">
                <Tex>{tex(p)}</Tex>
              </span>
              <div className="flex gap-1" role="group" aria-label={tr('Coefficient of {0}', texToSpeech(tex(p)))}>
                {([-1, 0, 1] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={coefficients[i] === c}
                    disabled={locked}
                    onClick={() => set(i, c)}
                    className={seg(coefficients[i] === c)}
                  >
                    {c < 0 ? '−' : c > 0 ? '+' : '0'}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="px-3">
        <Maths>{`${tex(mb.free)} = ${signed(mb.parts.map((p, i) => ({ c: coefficients[i]!, tex: tex(p) })))}`}</Maths>
      </div>
      <Out />
    </Frame>
  );
}

const NEXT_LABEL: Record<Place, string> = { none: tr('not used'), top: tr('numerator'), bottom: tr('denominator') };

function SolveBlock({ id }: { id: string }) {
  const { mech, choice, seed, st, apply, tex, done, solved } = useMech();
  const view = solveView(mech, choice, st, id, seed);
  const placed = st.placed[id] ?? {};
  const xTex = (x: string, power: number) => `${tex(x)}${power === 1 ? '' : `^{${power}}`}`;
  let body: ReactNode;
  if (view.state === 'waiting') body = <p className="px-3 pb-1 text-xs text-muted">{tr('Connect a checked equation')}</p>;
  else if (view.state === 'duplicate') body = <p className="px-3 pb-1 text-xs text-muted">{tr('This equation is already solved')}</p>;
  else {
    const part = (p: Place) => view.step.chips.filter((c) => placed[c.key] === p).map((c) => ({ c: Math.sign(c.term.c), tex: c.tex }));
    const top = part('top');
    const bottom = part('bottom');
    const misplaced = view.step.chips.some((c) => st.messages[`${id}:${c.key}`]);
    body = (
      <div className="space-y-1 px-3 pb-1">
        <Maths>{`${xTex(view.species, view.step.power)} = \\dfrac{${top.length ? signed(top) : '\\square'}}{${bottom.length ? signed(bottom) : '1'}}`}</Maths>
        {!solved && (
          <>
            <p className="text-xs text-muted">{tr('Tap a term: top, underneath, or left out.')}</p>
            <div className="flex flex-wrap gap-1.5">
              {view.step.chips.map((c) => {
                const at = placed[c.key] ?? 'none';
                const wrong = !!st.messages[`${id}:${c.key}`];
                return (
                  <button
                    key={c.key}
                    type="button"
                    aria-label={`${texToSpeech(c.tex)}: ${NEXT_LABEL[at]}`}
                    disabled={st.locked.includes(id) || done}
                    onClick={() => apply((s) => place(s, id, c.key))}
                    className={`nodrag min-h-11 rounded-md border px-3 text-sm ${wrong ? 'border-bad ring-2 ring-bad' : at === 'none' ? 'border-border bg-surface' : 'border-accent bg-accent/15'}`}
                  >
                    <span className="mr-1 text-xs text-muted">{at === 'top' ? '↑' : at === 'bottom' ? '↓' : '·'}</span>
                    <Tex>{`${c.term.c < 0 ? '-' : ''}${c.tex}`}</Tex>
                  </button>
                );
              })}
            </div>
          </>
        )}
        {misplaced && <p className="text-xs text-bad">{tr('The circled terms are in the wrong place.')}</p>}
      </div>
    );
  }
  return (
    <Frame id={id} label={tr('Solve')} colour="border-l-good" title={tr('Solve')}>
      <GapRow gap="eq">{tr('Equation')}</GapRow>
      {body}
      <Out />
    </Frame>
  );
}

function RateBlock() {
  const { mech, choice, st, tex, options, pick, done, solved } = useMech();
  const order = symbolOrder(mech);
  const lhs = `${mech.rate.sign === -1 ? '-' : ''}\\frac{\\mathrm{d}${tex(`[${mech.rate.species}]`)}}{\\mathrm{d}t}`;
  const into = rateToSubstitute(mech, choice);
  const rate = polyTex(into.rate, tex, order);
  return (
    <div className={`${shell} border-l-good`} role="group" aria-label={tr('Rate')}>
      <div className="flex items-center gap-2 py-1 pr-2 pl-3">
        <span className="font-semibold">{tr('Rate')}</span>
      </div>
      <div className="px-3">
        <Maths>{`${lhs} = ${rate}`}</Maths>
        {into.note && (
          <p className="max-w-64 pb-2 text-xs text-muted">
            <RichText>{`${into.note}.`}</RichText>
          </p>
        )}
      </div>
      <SubGaps gaps={rateGaps(mech, choice)} />
      {solved && (
        <div className="flex items-center gap-2 border-t border-border px-3 py-1">
          <Maths>{`${lhs} = ${options[st.finalPick!]!.tex}`}</Maths>
          <span role="img" aria-label={tr('Correct')} className="text-good">
            ✓
          </span>
        </div>
      )}
      {!solved && (done || rateReady(mech, choice, st)) && (
        <div className="space-y-1.5 border-t border-border p-3">
          <p className="text-xs text-muted">{tr('Substitute and simplify. Which is it?')}</p>
          <div className="grid gap-1.5" role="group" aria-label={tr('Rate laws')}>
            {options.map((o, i) => {
              const tone = !done
                ? 'border-border bg-surface-2'
                : o.correct
                  ? 'border-good bg-good/10'
                  : st.finalPick === i
                    ? 'border-bad bg-bad/10'
                    : 'border-border bg-surface-2 text-muted';
              return (
                <button
                  key={i}
                  type="button"
                  disabled={done}
                  aria-label={`${texToSpeech(`${lhs} = ${o.tex}`)}${done && o.correct ? tr(' (correct)') : done && st.finalPick === i ? tr(' (your answer, incorrect)') : ''}`}
                  onClick={() => pick(i)}
                  className={`nodrag min-h-11 overflow-x-auto rounded-xl border px-3 py-2 text-left ${tone}`}
                >
                  <Tex>{`${lhs} = ${o.tex.replace(/\\dfrac/g, '\\frac')}`}</Tex>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
