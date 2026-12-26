/**
 * The model behind the mechanism canvas: pure, no React. Blocks and arrows are turned into the inputs the
 * derivation engine already checks (see src/engine/derive.ts).
 */
import { add, scale, symbols } from '@/engine/algebra';
import {
  applySolve,
  checkEquation,
  checkSolve,
  equationTargets,
  massBalanceTarget,
  solveStep,
  startWork,
  stepTerms,
  type EquationTarget,
  type SolveStep,
} from '@/engine/derive';
import {
  conc,
  describeChoice,
  preEquilibriumSpecies,
  rateToSubstitute,
  speciesMath,
  symbolOrder,
  symbolTex,
  type Choice,
  type Mechanism,
} from '@/engine/mechanism';
import { rng } from '@/engine/template';
import { tr } from '@/i18n';

/** What an arrow stands for: a term formed or used in an equation, or a value wired into a gap. */
export type Gap = 'formed' | 'used' | 'forward' | 'backward' | 'eq' | `sub:${string}`; // sub: + a conc, e.g. 'sub:[I]'

export type MechBlock =
  | { kind: 'term'; index: number } // index into stepTerms(mech)
  | { kind: 'ss'; species: string | null } // species name, e.g. 'I'
  | { kind: 'pe'; step: number | null } // index into mech.steps
  | { kind: 'mb'; coefficients: number[] } // same order as massBalanceTarget(mech).parts
  | { kind: 'solve' }
  | { kind: 'rate' };

export interface MechNode {
  id: string;
  block: MechBlock;
  x: number;
  y: number;
}

export interface MechWire {
  id: string;
  source: string;
  target: string;
  gap: Gap;
  coef: 1 | 2;
}

/** The order to solve the intermediates in (their concs), or null if no order works. */
export function solveOrder(mech: Mechanism, choice: Choice): string[] | null {
  let work = startWork(mech, choice);
  const remaining = equationTargets(mech, choice).map((t) => conc(t.species));
  const picked: string[] = [];
  while (remaining.length) {
    let found = false;
    for (const key of remaining) {
      const eq = work.equations.get(key);
      if (!eq || remaining.some((o) => o !== key && symbols(eq).has(o))) continue;
      const step = solveStep(mech, work, key, () => 0.5);
      if (!step) continue;
      work = applySolve(work, step);
      picked.push(key);
      remaining.splice(remaining.indexOf(key), 1);
      found = true;
      break;
    }
    if (!found) return null;
  }
  return picked;
}

export const canvasSupported = (mech: Mechanism, choice: Choice): boolean => solveOrder(mech, choice) !== null;

/** Signed coefficient of each rate term in the equation block `node`, from the arrows into it. */
export function coefficientsFrom(mech: Mechanism, node: string, wires: readonly MechWire[], nodes: readonly MechNode[]): number[] {
  const out = stepTerms(mech).map(() => 0);
  for (const w of wires) {
    if (w.target !== node) continue;
    const block = nodes.find((n) => n.id === w.source)?.block;
    if (block?.kind !== 'term') continue;
    if (w.gap === 'formed' || w.gap === 'forward') out[block.index]! += w.coef;
    else if (w.gap === 'used' || w.gap === 'backward') out[block.index]! -= w.coef;
  }
  return out;
}

/** Concs in a polynomial's symbols that are another solved species, or the mass balance's free species. */
function gapsIn(mech: Mechanism, choice: Choice, syms: Set<string>, except?: string): string[] {
  const keep = new Set([...equationTargets(mech, choice).map((t: EquationTarget) => conc(t.species)), massBalanceTarget(mech)?.free]);
  const order = symbolOrder(mech);
  return [...syms].filter((s) => s !== except && keep.has(s)).sort((a, b) => order(a) - order(b));
}

/** Concs to wire into the equation for `species` (before the mass balance is applied). */
export function substitutionGaps(mech: Mechanism, choice: Choice, species: string): string[] {
  const target = equationTargets(mech, choice).find((t) => t.species === species);
  if (!target) return [];
  const terms = stepTerms(mech);
  const raw = add(...target.coefficients.map((c, i) => scale(terms[i]!.poly, c)));
  return gapsIn(mech, choice, symbols(raw), conc(species));
}

/** Concs to wire into the rate. */
export function rateGaps(mech: Mechanism, choice: Choice): string[] {
  return gapsIn(mech, choice, symbols(rateToSubstitute(mech, choice).rate));
}

export type Place = 'top' | 'bottom' | 'none';

export interface CanvasState {
  nodes: MechNode[];
  wires: MechWire[];
  /** Node ids checked right. */
  locked: string[];
  /** Solve node id → chip key → place. */
  placed: Record<string, Record<string, Place>>;
  slips: number;
  /** signature() at the last Check. */
  lastSignature: string;
  /** Node or wire id (or `${solveId}:${chipKey}`) → message, set by Check only. */
  messages: Record<string, string>;
  finalPick?: number;
  /** What the last real Check noted (missing or empty things); kept by a repeat Check. */
  notes?: string[];
  /** The messages of the last real Check, restored if the student edits and then reverts before the next one. */
  lastMessages?: Record<string, string>;
  /** rateKey() at the last Check: the rate-law options wait until a Check has seen the Rate's arrows. */
  rateSeen?: string;
  /** What the last Check found wrong (checkCanvas's wrongKeys): flagging only these again costs no slip. */
  lastWrong?: string[];
}

/** The species (a name, e.g. 'I') an equation block determines, or null if it is not an equation or not set. */
export function equationSpecies(mech: Mechanism, choice: Choice, block: MechBlock): string | null {
  if (block.kind === 'ss') return block.species;
  if (block.kind === 'pe') return block.step === null ? null : (preEquilibriumSpecies(mech, block.step, choice.ss) ?? null);
  return null;
}

/**
 * The equation an equation block shows, written from its arrows exactly as entered (in wiring order, ×2 kept,
 * nothing cancelled or judged): d[X]/dt = formed − used = 0, or forward = backward. Null until a species or step is chosen.
 */
export function equationTex(
  mech: Mechanism,
  choice: Choice,
  node: string,
  wires: readonly MechWire[],
  nodes: readonly MechNode[],
): string | null {
  const block = nodes.find((n) => n.id === node)?.block;
  if (!block || (block.kind !== 'ss' && block.kind !== 'pe')) return null;
  const species = equationSpecies(mech, choice, block);
  if (!species) return null;
  const terms = stepTerms(mech);
  const termOf = (w: MechWire) => {
    const src = nodes.find((n) => n.id === w.source)?.block;
    return src?.kind === 'term' && terms[src.index] ? `${w.coef === 2 ? '2' : ''}${terms[src.index]!.tex}` : null;
  };
  const side = (gap: Gap) =>
    wires
      .filter((w) => w.target === node && w.gap === gap)
      .map(termOf)
      .filter((t): t is string => t !== null);
  if (block.kind === 'pe') {
    const join = (ts: string[]) => (ts.length ? ts.join(' + ') : '\\ldots');
    return `${join(side('forward'))} = ${join(side('backward'))}`;
  }
  const x = symbolTex(mech)(conc(species));
  const signed = [...side('formed').map((t, i) => (i === 0 ? t : `+ ${t}`)), ...side('used').map((t) => `- ${t}`)];
  if (signed[0]?.startsWith('- ')) signed[0] = `-${signed[0].slice(2)}`;
  const lhs = `\\mathrm{d}${x}/\\mathrm{d}t`;
  return signed.length ? `${lhs} = ${signed.join(' ')} = 0` : `${lhs} = 0`;
}

/** The target in the question an equation block is written for, if any. */
function targetOf(mech: Mechanism, choice: Choice, block: MechBlock): EquationTarget | undefined {
  const targets = equationTargets(mech, choice);
  if (block.kind === 'ss') return targets.find((t) => t.kind === 'ss' && t.species === block.species);
  if (block.kind === 'pe') return targets.find((t) => t.kind === 'pe' && t.step === block.step);
  return undefined;
}

export const isEquation = (b: MechBlock) => b.kind === 'ss' || b.kind === 'pe';
const isTermGap = (g: Gap) => g === 'formed' || g === 'used' || g === 'forward' || g === 'backward';

export type SolveView = { state: 'waiting' } | { state: 'duplicate' } | { state: 'chips'; species: string; step: SolveStep };

/**
 * What a Solve block shows. Chips depend on structure only (a locked equation with every substitution gap wired,
 * from any block), never on whether the arrows are right, and always come from the true derivation.
 */
export function solveView(mech: Mechanism, choice: Choice, s: CanvasState, solveId: string, seed: number): SolveView {
  const species = solveSpecies(mech, choice, s, solveId);
  if (!species) return { state: 'waiting' };
  const order = solveOrder(mech, choice) ?? [];
  const k = order.indexOf(species);
  if (k < 0) return { state: 'waiting' };
  // Two Solve blocks on one species: a locked one keeps its chips; with none locked, the first in node order does.
  if (!s.locked.includes(solveId)) {
    const rivals = s.nodes.filter((n) => n.id !== solveId && n.block.kind === 'solve' && solveSpecies(mech, choice, s, n.id) === species);
    const index = s.nodes.findIndex((n) => n.id === solveId);
    if (rivals.some((n) => s.locked.includes(n.id) || s.nodes.indexOf(n) < index)) return { state: 'duplicate' };
  }
  // Replay the solves before this one, seeded as MechanismDerive seeds them, so the chips match the stacked view.
  let work = startWork(mech, choice);
  for (let i = 0; i < k; i++) work = applySolve(work, solveStep(mech, work, order[i]!, rng(seed * 31 + i))!);
  const step = solveStep(mech, work, species, rng(seed * 31 + k));
  return step ? { state: 'chips', species, step } : { state: 'waiting' };
}

/** The conc a Solve block would show chips for (ignoring duplicates), or null while it waits. */
function solveSpecies(mech: Mechanism, choice: Choice, s: CanvasState, solveId: string): string | null {
  const into = s.wires.find((w) => w.target === solveId && w.gap === 'eq');
  const eq = into && s.nodes.find((n) => n.id === into.source);
  if (!eq || !isEquation(eq.block) || !s.locked.includes(eq.id)) return null;
  const species = equationSpecies(mech, choice, eq.block);
  if (!species) return null;
  const filled = substitutionGaps(mech, choice, species).every((g) => s.wires.some((w) => w.target === eq.id && w.gap === `sub:${g}`));
  return filled ? conc(species) : null;
}

/** What Check compares to see whether anything changed: blocks, arrows and placed chips, not positions. */
export function signature(s: CanvasState): string {
  return JSON.stringify({
    nodes: s.nodes.map((n) => [n.id, n.block]),
    wires: s.wires.map((w) => [w.source, w.target, w.gap, w.coef]),
    placed: s.placed,
  });
}

const EMPTY_NOTE = tr('Some gaps are still empty.');
const MISSING_NOTE = tr('You need an equation for each approximation in the question.');
const LATER_NOTE = tr('An arrow from a Solve block is checked once that block shows its terms.');

/**
 * Is `source` the right block to feed `x` (a conc) into a substitution gap? 'later' for a Solve block not yet
 * showing chips: what it solves for isn't settled, so its arrow can't be judged yet.
 */
function judgeFeed(mech: Mechanism, choice: Choice, s: CanvasState, source: string, x: string): 'right' | 'wrong' | 'later' {
  const block = s.nodes.find((n) => n.id === source)?.block;
  if (block?.kind === 'mb') return x === massBalanceTarget(mech)?.free ? 'right' : 'wrong';
  if (block?.kind !== 'solve') return 'wrong';
  const view = solveView(mech, choice, s, source, 0); // the seed only orders chips
  if (view.state === 'waiting') return 'later';
  return view.state === 'chips' && view.species === x ? 'right' : 'wrong';
}
const feeds = (mech: Mechanism, choice: Choice, s: CanvasState, source: string, x: string) =>
  judgeFeed(mech, choice, s, source, x) === 'right';

/** The Rate block's arrows (source and gap), to tell whether the last Check saw them as they are. */
export function rateKey(s: CanvasState): string {
  const rate = s.nodes.find((n) => n.block.kind === 'rate');
  return JSON.stringify(
    s.wires
      .filter((w) => w.target === rate?.id)
      .map((w) => [w.source, w.gap])
      .sort(),
  );
}

/** An equation block with its inputs (dropdown, term arrows and their coefficients): the same key means nothing changed. */
function equationKey(s: CanvasState, n: MechNode): string {
  const terms = s.wires
    .filter((w) => w.target === n.id && isTermGap(w.gap))
    .map((w) => [w.source, w.gap, w.coef])
    .sort();
  return `eq:${n.id}:${JSON.stringify([n.block, terms])}`;
}

/** The gaps a block has for substitution arrows (concs): a locked equation's, or the rate's. */
function subGapsOf(mech: Mechanism, choice: Choice, s: CanvasState, node: MechNode): string[] {
  if (node.block.kind === 'rate') return rateGaps(mech, choice);
  if (!isEquation(node.block) || !s.locked.includes(node.id)) return [];
  const species = equationSpecies(mech, choice, node.block);
  return species ? substitutionGaps(mech, choice, species) : [];
}

/**
 * Judge everything that can be judged. `wrong` (one slip) only for a judged block that is wrong; missing or empty
 * things go in `notes`. Locked blocks are not judged again. A Check with nothing changed returns the last result.
 */
export function checkCanvas(
  mech: Mechanism,
  choice: Choice,
  s: CanvasState,
  seed: number,
): { locked: string[]; messages: Record<string, string>; notes: string[]; wrong: boolean; wrongKeys: string[] } {
  const ids = new Set(s.nodes.map((n) => n.id));
  const prev = s.locked.filter((id) => ids.has(id));
  if (signature(s) === s.lastSignature)
    return { locked: prev, messages: s.messages, notes: [], wrong: false, wrongKeys: s.lastWrong ?? [] };
  // Judge against the blocks as the student last saw them: gaps and chips that existed before this Check.
  const seen: CanvasState = { ...s, locked: prev };
  const locked = [...prev];
  const messages: Record<string, string> = {};
  const notes = new Set<string>();
  // Each wrong judgement, keyed by the item and its own inputs, so the store can tell old news from new.
  const wrongKeys: string[] = [];
  const say = (id: string, m: string) => (messages[id] = messages[id] ? `${messages[id]} ${m}` : m);

  // 1. Equation blocks.
  const targets = equationTargets(mech, choice);
  // Targets with an equation block already, by species (one target per species).
  const claimed = new Set(s.nodes.filter((n) => prev.includes(n.id)).map((n) => targetOf(mech, choice, n.block)?.species));
  for (const n of s.nodes) {
    if (!isEquation(n.block) || prev.includes(n.id)) continue;
    if (n.block.kind === 'ss' ? n.block.species === null : n.block.step === null) continue;
    const target = targetOf(mech, choice, n.block);
    if (!target) {
      say(n.id, tr('The question asks for {0}.', describeChoice(mech, choice)));
      wrongKeys.push(equationKey(s, n));
      continue;
    }
    const termWires = s.wires.filter((w) => w.target === n.id && isTermGap(w.gap));
    // An empty block claims nothing, so a later block for the same target is still judged.
    if (termWires.length === 0) {
      notes.add(EMPTY_NOTE);
      continue;
    }
    if (claimed.has(target.species)) {
      const note = tr('There is already an equation for {0}.', speciesMath(mech, target.species));
      say(n.id, note);
      notes.add(note);
      continue;
    }
    claimed.add(target.species);
    const issues = checkEquation(mech, target, coefficientsFrom(mech, n.id, s.wires, s.nodes));
    for (const issue of issues) {
      const w = termWires.find((x) => {
        const b = s.nodes.find((m) => m.id === x.source)?.block;
        return b?.kind === 'term' && b.index === issue.index;
      });
      say(w?.id ?? n.id, issue.message);
    }
    if (issues.length) wrongKeys.push(equationKey(s, n));
    else locked.push(n.id);
  }
  if (targets.some((t) => !claimed.has(t.species))) notes.add(MISSING_NOTE);

  // 2. Mass balance.
  const mb = massBalanceTarget(mech);
  for (const { id, block } of s.nodes) {
    if (block.kind !== 'mb' || !mb || prev.includes(id)) continue;
    if (block.coefficients.every((c) => c === 0)) notes.add(EMPTY_NOTE);
    else if (mb.coefficients.every((c, i) => c === block.coefficients[i])) locked.push(id);
    else {
      say(id, 'Check the signs: [E] is the total minus the others.');
      wrongKeys.push(`mb:${id}:${block.coefficients.join(',')}`);
    }
  }

  // 3. Solve blocks showing chips.
  for (const n of s.nodes) {
    if (n.block.kind !== 'solve' || prev.includes(n.id)) continue;
    // A duplicate Solve says so itself (muted, in the block): it is not a Check result.
    const view = solveView(mech, choice, seen, n.id, seed);
    if (view.state !== 'chips') continue;
    const placed = s.placed[n.id] ?? {};
    if (!Object.values(placed).some((p) => p !== 'none')) {
      notes.add(EMPTY_NOTE);
      continue;
    }
    const misplaced = checkSolve(view.step, placed);
    for (const c of misplaced) messages[`${n.id}:${c.key}`] = 'misplaced';
    if (misplaced.length) wrongKeys.push(`solve:${n.id}:${view.species}:${JSON.stringify(Object.entries(placed).sort())}`);
    else locked.push(n.id);
  }

  // 4. Substitution arrows, and empty substitution gaps.
  for (const n of s.nodes) {
    for (const x of subGapsOf(mech, choice, seen, n)) {
      const into = s.wires.filter((w) => w.target === n.id && w.gap === `sub:${x}`);
      if (into.length === 0) notes.add(EMPTY_NOTE);
      for (const w of into) {
        const verdict = judgeFeed(mech, choice, seen, w.source, x);
        if (verdict === 'later') notes.add(LATER_NOTE);
        if (verdict !== 'wrong') continue;
        // The mass balance gives the free species; there is no Solve block for it.
        const free = x === massBalanceTarget(mech)?.free;
        say(w.id, free ? tr('This needs {0} from the Mass balance block.', x) : tr('This needs {0} from its Solve block.', x));
        wrongKeys.push(`wire:${w.id}:${w.source}>${w.target}:${w.gap}`);
      }
    }
  }

  return { locked, messages, notes: [...notes], wrong: wrongKeys.length > 0, wrongKeys };
}

/**
 * Every rate gap is wired from a locked block of the right kind, the last Check saw those arrows as they are and
 * flagged none of them, and every Solve block showing chips is locked. Never true before a Check, so the options
 * can't tell which source is right.
 */
export const rateReady = (mech: Mechanism, choice: Choice, s: CanvasState): boolean => {
  const rate = s.nodes.find((n) => n.block.kind === 'rate');
  if (!rate || s.rateSeen !== rateKey(s)) return false;
  if (s.wires.some((w) => w.target === rate.id && s.messages[w.id])) return false;
  const gapsFed = rateGaps(mech, choice).every((x) =>
    s.wires.some((w) => w.target === rate.id && w.gap === `sub:${x}` && s.locked.includes(w.source) && feeds(mech, choice, s, w.source, x)),
  );
  const solvesLocked = s.nodes.every(
    (n) => n.block.kind !== 'solve' || solveView(mech, choice, s, n.id, 0).state !== 'chips' || s.locked.includes(n.id),
  );
  return gapsFed && solvesLocked;
};

export type PaletteBlock = 'ss' | 'pe' | 'mb' | 'solve';

/** The blocks the palette offers: Pre-equilibrium only with a reversible step, Mass balance only with a conserved total. */
export function paletteFor(mech: Mechanism): PaletteBlock[] {
  const out: PaletteBlock[] = ['ss'];
  if (mech.steps.some((st) => st.back)) out.push('pe');
  if (mech.conserve) out.push('mb');
  out.push('solve');
  return out;
}
