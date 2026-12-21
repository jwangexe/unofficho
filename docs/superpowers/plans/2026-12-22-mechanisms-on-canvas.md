# Mechanisms on the Canvas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In the Blocks view, a mechanism card's "Derive it" becomes a canvas of rate-term, equation, Solve and Rate blocks joined by arrows, judged only when the student presses Check.

**Architecture:** A pure model (`src/features/mechanisms/canvas/model.ts`) turns blocks and arrows into the inputs the existing derivation engine already checks (`checkEquation`, `checkSolve`, `solveStep`, `applySolve`) and decides slips, locks and which blocks show chips. A React Flow component (`MechanismCanvas.tsx`) draws it, with the same props as `MechanismDerive`. `MechanismCard` swaps one for the other when the Blocks view is on and the challenge is canvas-supported. It does not reuse `FlowWorkspace`, which is built around live numeric values and one wire per gap.

**Tech Stack:** React 19, TypeScript, zustand, @xyflow/react 13, KaTeX (`Tex`), Vitest, Playwright with axe.

**Spec:** docs/superpowers/specs/2026-12-22-mechanisms-on-canvas-design.md

## Global Constraints

- British English in all copy. Short, plain new copy; do not touch brand.ts, copy.ts or changelog.ts.
- Phone first: check at 375 px. Tap targets at least 44 px (`min-h-11`), including the arrow-coefficient label and the chips.
- No live correctness feedback before Check: no ticks, colours or messages that depend on correctness until a Check has run.
- Solve chips depend on structure, never on correctness. They always come from the true derivation.
- A Check adds one slip only if a judged block is wrong. Missing or empty things are noted with no slip. A Check with nothing changed since the last one adds nothing.
- Score `max(0, 1 − 0.2 × (slips + (finalRight ? 0 : 2)))`, recorded through the card's existing `finishDerive(score, { canvas: true, mistakes: slips, finalRight })`.
- No new Dexie table. Nothing new about the student is stored, so /privacy and sync are unchanged.
- Handles are plain divs: no `aria-label` on them (axe `aria-prohibited-attr`). Blocks are `role="group"` with an `aria-label`.
- The Chips view's mechanism card is unchanged.
- Format only touched files: `npx prettier --single-quote --print-width 140 --write <files>`.
- Commit only when the user asks. The commit steps below are checkpoints: stage the files, and commit only if the user has asked for commits in this run. Otherwise leave them staged and note it in the ledger.

## Review Focus

1. **Deleting a locked block,** or a block other blocks depend on: its arrows go, the dependants unlock and lose their chips. Nothing throws, and the next Check judges the new state. (Task 3, `deleteNode` test.)
2. **The same intermediate solved twice** (two Solve blocks wired to the same equation): the second gets the note "This equation is already solved". It shows no chips and costs no slip. (Task 2 test.)
3. **Pressing Check repeatedly without changes:** no extra slips. (Task 2 test.)
4. **Mechanisms without a reversible step or a mass balance:** the Pre-equilibrium and Mass balance palette items are absent. (Task 4 test, `paletteFor`.)
5. **Reloading the feed / scrolling away and back:** canvas state survives, kept in the zustand store by card key, as `useDerive` does. (Task 3 store test.)

---

## File Structure

- Create `src/features/mechanisms/canvas/model.ts`: types, `canvasSupported`, `solveOrder`, `coefficientsFrom`, `equationSpecies`, `substitutionGaps`, `rateGaps`, `solveView`, `checkCanvas`, `signature`, `paletteFor`. Pure, no React.
- Create `src/features/mechanisms/canvas/store.ts`: `useMechCanvas` zustand store and its reducers (`addNode`, `deleteNode`, `connect`, `setCoef`, `setSpecies`, `setMb`, `place`, `applyCheck`, `pickFinal`).
- Create `src/features/mechanisms/canvas/MechanismCanvas.tsx`: React Flow view and node components.
- Modify `src/features/mechanisms/MechanismCard.tsx`: choose canvas or derive; Blocks toggle.
- Modify `src/features/reagents/ReagentHeader.tsx`: `CardTop` gains an optional `extra?: ReactNode`, rendered just before `FlagButton`.
- Reuse `src/features/calc/flow/flow.css` (import it) and `src/features/calc/view.ts` (`useCalcView`).
- Tests: `tests/mech-canvas.test.ts` (new), `e2e/smoke.spec.ts` (new tests).

---

### Task 1: Model basics: supported challenges, solve order, gaps, coefficients

**Files:**
- Create: `src/features/mechanisms/canvas/model.ts`
- Test: `tests/mech-canvas.test.ts`

**Interfaces:**
- Consumes (engine, unchanged): `startWork`, `solveStep`, `applySolve`, `equationTargets`, `stepTerms`, `massBalanceTarget` from `@/engine/derive`; `conc`, `netRate`, `elementarySteps` from `@/engine/mechanism`; `symbols` from `@/engine/algebra`.
- Produces:
  ```ts
  export type Gap = 'formed' | 'used' | 'forward' | 'backward' | 'eq' | `sub:${string}`; // sub: + a conc, e.g. 'sub:[I]'
  export type MechBlock =
    | { kind: 'term'; index: number }              // index into stepTerms(mech)
    | { kind: 'ss'; species: string | null }        // species name, e.g. 'I'
    | { kind: 'pe'; step: number | null }           // index into mech.steps
    | { kind: 'mb'; coefficients: number[] }        // same order as massBalanceTarget(mech).parts
    | { kind: 'solve' }
    | { kind: 'rate' };
  export interface MechNode { id: string; block: MechBlock; x: number; y: number }
  export interface MechWire { id: string; source: string; target: string; gap: Gap; coef: 1 | 2 }
  export function canvasSupported(mech: Mechanism, choice: Choice): boolean;
  export function solveOrder(mech: Mechanism, choice: Choice): string[] | null; // concs, e.g. ['[I1]','[I2]']
  export function coefficientsFrom(mech: Mechanism, node: string, wires: readonly MechWire[], nodes: readonly MechNode[]): number[];
  export function substitutionGaps(mech: Mechanism, choice: Choice, species: string): string[]; // concs
  export function rateGaps(mech: Mechanism, choice: Choice): string[]; // concs
  ```

- [ ] **Step 1: Write the failing tests**

```ts
import { MECHANISMS } from '@/data/mechanisms';
const m = (id: string) => MECHANISMS.find((x) => x.id === id)!;

test('canvasSupported is false only for competitive inhibition', () => {
  for (const mech of MECHANISMS)
    for (const c of mech.challenges) expect(canvasSupported(mech, c)).toBe(mech.id !== 'mech-competitive-inhibition');
});
test('solveOrder puts I1 before I2', () => {
  expect(solveOrder(m('mech-two-intermediates'), { ss: ['I1', 'I2'], pe: [] })).toEqual(['[I1]', '[I2]']);
  expect(solveOrder(m('mech-competitive-inhibition'), { ss: ['ES', 'EI'], pe: [] })).toBeNull();
});
test('coefficientsFrom sums signed arrow coefficients per term', () => {
  // mech-consecutive terms: 0 step 1 forward, 1 step 1 backward, 2 step 2
  const nodes = [0, 1, 2].map((i) => ({ id: `t${i}`, block: { kind: 'term', index: i }, x: 0, y: 0 }) as const);
  const ss = { id: 'e', block: { kind: 'ss', species: 'I' }, x: 0, y: 0 } as const;
  const wires = [
    { id: 'w0', source: 't0', target: 'e', gap: 'formed', coef: 1 },
    { id: 'w1', source: 't1', target: 'e', gap: 'used', coef: 1 },
    { id: 'w2', source: 't2', target: 'e', gap: 'used', coef: 2 },
  ] as const;
  expect(coefficientsFrom(m('mech-consecutive'), 'e', wires, [...nodes, ss])).toEqual([1, -1, -2]);
});
test('substitution gaps come from the equation before the mass balance', () => {
  expect(substitutionGaps(m('mech-michaelis-menten'), { ss: ['ES'], pe: [] }, 'ES')).toEqual(['[E]']);
  expect(substitutionGaps(m('mech-two-intermediates'), { ss: ['I1', 'I2'], pe: [] }, 'I2')).toEqual(['[I1]']);
  expect(substitutionGaps(m('mech-consecutive'), { ss: ['I'], pe: [] }, 'I')).toEqual([]);
});
test('rate gaps are the solved intermediates (and the free species) in the rate', () => {
  expect(rateGaps(m('mech-consecutive'), { ss: ['I'], pe: [] })).toEqual(['[I]']);
  expect(rateGaps(m('mech-michaelis-menten'), { ss: ['ES'], pe: [] })).toEqual(['[ES]']);
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/mech-canvas.test.ts`
Expected: FAIL, "Failed to resolve import" for the model module.

- [ ] **Step 3: Implement the five functions in `model.ts`**

- `solveOrder`: start from `startWork`. Repeatedly pick the first equation key (in `equationTargets` order) whose equation's symbols contain no other remaining key and for which `solveStep` is non-null (pass `() => 0.5` as rnd). `applySolve` it. Return the picked keys, or `null` if stuck with keys left. `canvasSupported` is `solveOrder(...) !== null`.
- `coefficientsFrom`: for each wire into `node`, take the source's term index. Add `+coef` for gap `formed` or `forward`, and `−coef` for `used` or `backward`. Ignore other gaps and non-term sources. Length = `stepTerms(mech).length`.
- `substitutionGaps(species)`: build the raw equation for that species' target, `add(...coefficients.map((c,i) => scale(terms[i].poly, c)))`, without the mass balance. Return, in `symbolOrder` order, its concs that are another target's species, or `massBalanceTarget(mech)?.free`. Exclude `conc(species)`.
- `rateGaps`: the same filter over `scale(netRate(mech, mech.rate.species), sign)`, without excluding anything.

- [ ] **Step 4: Run them to see them pass**

Run: `npx vitest run tests/mech-canvas.test.ts`
Expected: 5 passed. If `canvasSupported` disagrees for some mechanism other than competitive inhibition, stop and ledger which challenge. The spec's premise is that only competitive inhibition fails.

- [ ] **Step 5: Checkpoint**

`git add src/features/mechanisms/canvas/model.ts tests/mech-canvas.test.ts`. Commit as "Mechanisms canvas: model basics" only if commits were asked for.

---

### Task 2: Check, slips and Solve chips

**Files:**
- Modify: `src/features/mechanisms/canvas/model.ts`
- Test: `tests/mech-canvas.test.ts`

**Interfaces:**
- Consumes: Task 1's types and functions; `checkEquation`, `checkSolve`, `type Chip`, `type SolveStep` from `@/engine/derive`; `describeChoice`, `speciesMath` from `@/engine/mechanism`; `rng` from `@/engine/template`.
- Produces:
  ```ts
  export type Place = 'top' | 'bottom' | 'none';
  export interface CanvasState {
    nodes: MechNode[]; wires: MechWire[];
    locked: string[];                               // node ids checked right
    placed: Record<string, Record<string, Place>>;  // solve node id → chip key → place
    slips: number;
    lastSignature: string;                          // signature() at the last Check
    messages: Record<string, string>;               // node or wire id → message, set by Check only
    finalPick?: number;
  }
  export function equationSpecies(mech: Mechanism, choice: Choice, block: MechBlock): string | null;
  export function solveView(mech: Mechanism, choice: Choice, s: CanvasState, solveId: string, seed: number):
    | { state: 'waiting' }                            // "Connect a checked equation"
    | { state: 'duplicate' }                          // "This equation is already solved"
    | { state: 'chips'; species: string; step: SolveStep };
  export function signature(s: CanvasState): string;  // JSON of nodes' blocks, wires and placed (positions excluded)
  export function checkCanvas(mech: Mechanism, choice: Choice, s: CanvasState, seed: number):
    { locked: string[]; messages: Record<string, string>; notes: string[]; wrong: boolean };
  export const rateReady: (mech: Mechanism, choice: Choice, s: CanvasState) => boolean; // every rate gap wired from a locked block, and every Solve locked
  ```

Rules the implementation must follow (from the spec):
- `equationSpecies`: an `ss` block returns its species. A `pe` block returns `preEquilibriumSpecies(mech, step, choice.ss)`. Anything else returns null.
- `solveView`:
  - `waiting` unless:
    - an equation block is wired into its `eq` gap;
    - that block is locked;
    - every `sub:` gap on that block has a wire, from any source.
  - `duplicate` if another Solve node earlier in `s.nodes` order shows chips for the same species.
  - The chips come from `solveOrder`: replay `startWork` and the solves for every species before this one, with `solveStep(mech, w, x, rng(seed * 31 + i))`. Then `solveStep` for this species with `rng(seed * 31 + k)`, where k is its index in `solveOrder`. This matches `MechanismDerive`'s seeding.
- `checkCanvas` judges:
  - **Equation blocks** (`ss`/`pe` with a species or step set, not locked):
    - Species/step not in `equationTargets`: message `The question asks for ${describeChoice(mech, choice)}.` (wrong).
    - The target already has a locked or earlier block: `There is already an equation for ${speciesMath}.` (note, not wrong).
    - Otherwise `checkEquation(mech, target, coefficientsFrom(...))`. Issues: each issue's message goes on the wire from that term (or on the block if no wire). Wrong. No issues: lock.
  - **Mass balance block:** coefficients equal `massBalanceTarget(mech).coefficients`, otherwise message "Check the signs: [E] is the total minus the others." (wrong). Lock if right.
  - **Solve blocks** in `chips` state: `checkSolve(step, placed[id])`. Misplaced chips go in `messages[`${id}:${chip.key}`]` = 'misplaced' (wrong). Lock if none.
  - **Substitution wires** into `sub:X` gaps of locked equation blocks or the Rate block: the source must be the Solve block whose chips are for X, or the Mass balance block when X is the free species. Otherwise message `This needs ${X} from its Solve block.` on the wire (wrong).
  - **Notes, never wrong:**
    - an equation target with no block: "You need an equation for each approximation in the question.";
    - empty gaps.
  - If `signature(s) === s.lastSignature`, return the previous locks and messages and `wrong: false`.

- [ ] **Step 1: Write the failing tests**

```ts
// Helpers in the test file: build(mechId) gives an empty CanvasState with term nodes t0..tn and a rate node 'r';
// add(state, id, block) and wire(state, source, target, gap, coef=1) return new states.
test('a wrong steady-state equation costs a slip and puts the hint on the wire', () => {
  let s = add(build('mech-consecutive'), 'e', { kind: 'ss', species: 'I' });
  s = wire(wire(s, 't0', 'e', 'formed'), 't1', 'e', 'formed'); // backward step put in "formed"
  const r = checkCanvas(M('mech-consecutive'), SS_I, s, 1);
  expect(r.wrong).toBe(true);
  expect(r.locked).not.toContain('e');
  expect(Object.values(r.messages).join(' ')).toMatch(/uses up/);
});
test('missing pieces are notes, not slips', () => {
  const r = checkCanvas(M('mech-consecutive'), SS_I, build('mech-consecutive'), 1);
  expect(r.wrong).toBe(false);
  expect(r.notes).toContain('You need an equation for each approximation in the question.');
});
test('Check twice without changes adds nothing', () => {
  const s0 = wrongEquationState(); // as in the first test
  const r = checkCanvas(M('mech-consecutive'), SS_I, s0, 1);
  const s1 = { ...s0, lastSignature: signature(s0), messages: r.messages, locked: r.locked };
  expect(checkCanvas(M('mech-consecutive'), SS_I, s1, 1).wrong).toBe(false);
});
test('a pre-equilibrium written either way round is right', () => { /* pe step 0, forward→backward gap and backward→forward gap: locked */ });
test('Solve chips wait for a locked equation with every sub gap filled, and ignore wrong arrows', () => {
  // two-intermediates, ss [I1, I2]: I2 equation locked, its sub:[I1] gap wired from a term block (wrong source).
  // solveView for the I2 Solve block is 'chips' with species '[I2]'; checkCanvas puts 'This needs [I1] from its Solve block.' on that wire.
});
test('a second Solve on the same equation is a duplicate and costs nothing', () => { /* solveView → duplicate; checkCanvas wrong=false for it */ });
test.each(['mech-consecutive', 'mech-michaelis-menten', 'mech-two-intermediates'])('%s: empty canvas to the right rate with no slips', (id) => {
  // Script the correct build for challenge 0: equations, mass balance if any, Solve blocks with the true placements
  // (step.chips[i].place), substitution and rate wires; Check after each stage; then rateReady() is true and the slip total is 0.
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/mech-canvas.test.ts`
Expected: the new tests FAIL with "checkCanvas is not a function" (or similar); Task 1's five still pass.

- [ ] **Step 3: Implement `equationSpecies`, `solveView`, `signature`, `checkCanvas`, `rateReady` in `model.ts`**, following the rules above.

- [ ] **Step 4: Run them to see them pass**

Run: `npx vitest run tests/mech-canvas.test.ts`
Expected: all pass.

- [ ] **Step 5: Checkpoint**

`git add` both files. Commit as "Mechanisms canvas: Check, slips and Solve chips" only if asked.

---

### Task 3: Store

**Files:**
- Create: `src/features/mechanisms/canvas/store.ts`
- Test: `tests/mech-canvas.test.ts`

**Interfaces:**
- Consumes: Task 2's `CanvasState`, `checkCanvas`, `signature`, `paletteFor` (from Task 4: define `PaletteBlock` here if Task 4 isn't done; see Task 4).
- Produces:
  ```ts
  export const useMechCanvas: UseBoundStore<StoreApi<{ cards: Record<string, CanvasState>; set: (key: string, s: CanvasState) => void }>>;
  export function initialCanvas(mech: Mechanism, choice: Choice, narrow: boolean): CanvasState; // term column at x=0, y=i*64; rate block at x=520,y=0 (narrow: x=0, y=n*64+120)
  export function addNode(s: CanvasState, block: MechBlock, at: { x: number; y: number }): CanvasState;
  export function deleteNode(s: CanvasState, id: string): CanvasState;   // not term or rate nodes; removes its wires; unlocks every node downstream of it
  export function connect(s: CanvasState, w: Omit<MechWire, 'id' | 'coef'>): CanvasState; // 'eq' and 'sub:' gaps take one wire (new replaces old); others take many; no duplicate source→same gap; refused if the target is locked
  export function setCoef(s: CanvasState, wireId: string): CanvasState;   // 1↔2; refused into a locked target
  export function setBlock(s: CanvasState, id: string, block: MechBlock): CanvasState; // dropdowns, mass-balance rows; refused if locked
  export function place(s: CanvasState, solveId: string, chipKey: string): CanvasState; // cycles top → bottom → none → top; refused if locked
  export function applyCheck(s: CanvasState, r: ReturnType<typeof checkCanvas>): CanvasState; // adds 1 slip if r.wrong; sets locked, messages, lastSignature
  export function removeWire(s: CanvasState, wireId: string): CanvasState; // refused into a locked target
  ```
- Any change that alters `signature` clears `messages` for the changed node and its wires. Ticks and messages exist only after a Check.

- [ ] **Step 1: Write the failing tests**

```ts
test('deleting a locked equation unlocks the Solve block that used it', () => { /* lock e and its solve s; deleteNode(e) → locked excludes e and s, wires into/out of e gone */ });
test('locked blocks refuse new arrows and coefficient changes', () => { /* connect into locked e → same state; setCoef on its wire → same */ });
test('eq gaps take one arrow, formed gaps take many', () => { /* second connect into solve.eq replaces; second into e.formed adds */ });
test('the store keeps a card by key', () => { useMechCanvas.getState().set('k', s); expect(useMechCanvas.getState().cards.k).toBe(s); });
```

- [ ] **Step 2: Run them to see them fail.** Run: `npx vitest run tests/mech-canvas.test.ts`. Expected: FAIL (module missing).

- [ ] **Step 3: Implement `store.ts`.** Node ids come from a counter in the state's node list (`n${max+1}`), not random, so tests are stable.

- [ ] **Step 4: Run them to see them pass.** Expected: all pass.

- [ ] **Step 5: Checkpoint**: `git add`. Commit "Mechanisms canvas: store" only if asked.

---

### Task 4: The canvas component

**Files:**
- Create: `src/features/mechanisms/canvas/MechanismCanvas.tsx`
- Modify: `src/features/mechanisms/canvas/model.ts` (add `paletteFor`)
- Test: `tests/mech-canvas.test.ts` (`paletteFor`); the component is covered by Task 5's e2e.

**Interfaces:**
- Consumes: Tasks 1–3. `Tex`, `RichText`; `flow.css`; the React Flow pieces `FlowWorkspace` uses (`ReactFlow`, `Handle`, `Position`, `Controls`, `Background`, `useNodesInitialized`, `useReactFlow`).
- Produces:
  ```ts
  export type PaletteBlock = 'ss' | 'pe' | 'mb' | 'solve';
  export function paletteFor(mech: Mechanism): PaletteBlock[]; // 'pe' only if some step has `back`; 'mb' only if mech.conserve
  export function MechanismCanvas(props: { cardKey: string; mech: Mechanism; choice: Choice; seed: number;
    onFinish: (score: number, meta: Record<string, unknown>) => void }): JSX.Element;
  ```

What it shows (spec, "Blocks"):
- **Palette:** a row of buttons above the canvas: "Steady state", "Pre-equilibrium", "Mass balance", "Solve" (`min-h-11`). A tap adds the block at a free spot in view. Use the same free-spot idea as `FlowWorkspace.freeSpot`; copy it or move it to a shared helper.
- **Nodes:**
  - **term:** compact, `step 1 forward` (small, muted) over `<Tex>` of the term, with a source handle on the right.
  - **ss:** title "Steady state on", then a `<select aria-label="Species">` with "Choose…" plus `mech.intermediates` in `speciesMath` form. Two target gaps, "Formed by" and "Used up by", each with its own target handle (id = gap).
  - **pe:** "Pre-equilibrium in step", then a `<select aria-label="Step">` of reversible steps. Gaps "Forward" and "Backward".
  - **mb:** today's mass-balance −/0/+ rows from `MechanismDerive`, with a source handle.
  - **equation blocks once locked:** they grow `sub:` gaps from `substitutionGaps`, each labelled `<Tex>{X} ←</Tex>`.
  - **solve:** "Solve" with an `eq` target handle and a source handle.
    - `waiting`: "Connect a checked equation".
    - `duplicate`: "This equation is already solved".
    - `chips`: `<Tex>{X}{power} =</Tex>` over a fraction of chip buttons, tap to cycle, as `MechanismDerive` draws them (reuse its markup). Misplaced chips get a ring only when `messages` marks them.
  - **rate:** "Rate", `<Tex>` of the rate expression, and one `sub:` target gap per `rateGaps`. When `rateReady`, it lists `challengeOptions(mech, choice, rng(seed))` as buttons, as `MechanismDerive` step 4 does. Picking one calls `onFinish` with the Global Constraints' score and meta, and sets `finalPick`.
- **Edges:**
  - An edge into `formed`, `used`, `forward` or `backward` carries a label button showing "×1" or "×2" (`min-h-11 min-w-11`, `aria-label="Coefficient ×1, change"`). Tapping it calls `setCoef`.
  - An edge with a message is drawn in the bad colour, and its message shows in a small box at the label.
- **Below the canvas:**
  - A **Check** button (`min-h-11`, full width) that runs `checkCanvas` then `applyCheck`.
  - "N slips" text once `slips > 0`.
  - The latest `notes`, as a short list (`role="status"`).
  - A ✓ shows on locked blocks only (locks come from Check).
- **Behaviour:**
  - Fit the view once on mount, as `FlowWorkspace` does: `fitView({ maxZoom: 1, minZoom: 0.5, padding: 0.1 })`.
  - `zoomOnScroll={false}`; `connectOnClick`; delete with Delete/Backspace through `deleteNode` (term and rate nodes not deletable).
  - Pane `h-[30rem] lg:h-[calc(100dvh-18rem)] lg:min-h-[28rem]`, `data-mech-pane`.

- [ ] **Step 1: Write the failing test**

```ts
test('palette offers only what the mechanism needs', () => {
  expect(paletteFor(M('mech-lindemann'))).toEqual(['ss', 'pe', 'solve']);
  expect(paletteFor(M('mech-michaelis-menten'))).toEqual(['ss', 'pe', 'mb', 'solve']);
});
```
Add a mechanism with no reversible step to the assertion if `MECHANISMS` has one (look; `mech-chain` style). Otherwise ledger that none exists.

- [ ] **Step 2: Run to see it fail.** `npx vitest run tests/mech-canvas.test.ts`. Expected: FAIL, `paletteFor` missing.

- [ ] **Step 3: Implement `paletteFor` and `MechanismCanvas.tsx`.**

- [ ] **Step 4:** `npx vitest run tests/mech-canvas.test.ts && npm run typecheck`. Expected: pass, no type errors.

- [ ] **Step 5: Checkpoint**: `git add`. Commit "Mechanisms canvas: component" only if asked.

---

### Task 5: Put it in the card, with the Blocks toggle

**Files:**
- Modify: `src/features/mechanisms/MechanismCard.tsx`, `src/features/reagents/ReagentHeader.tsx`
- Test: `e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: `MechanismCanvas`, `canvasSupported` (Tasks 1, 4); `useCalcView` from `@/features/calc/view`.
- Produces: `CardTop` prop `extra?: ReactNode`.

Behaviour:
- `MechanismCard` passes `extra` to `CardTop`: a "Blocks" button identical in look and `aria-pressed` to `QuestionCard`'s.
- When `view === 'blocks' && style === 'derive' && canvasSupported(mech, choice)`, render `<MechanismCanvas …same props as MechanismDerive… />` instead of `MechanismDerive`.
- When the challenge isn't supported, the Blocks button is still shown and pressed as before, and the card renders `MechanismDerive` with a one-line note above it: "This one is derived step by step: its two equations each contain the other intermediate."
- The existing Mechanisms tour (`data-tour="scheme"`/`"style"`) is unchanged.

- [ ] **Step 1: Write the failing e2e tests** (use the existing mechanisms-filter helpers in `smoke.spec.ts`; set `unofficho.calcView` to `blocks` in localStorage like the Blocks tests):

```ts
test('a mechanism canvas: a wrong arrow costs a slip, then solve and pick', async ({ page }) => {
  // Open Calculations with the Mechanisms filter, seeded to mech-consecutive challenge 0 (use a focus ?ids=mech:mech-consecutive link if one exists, as the mechanisms tests do).
  // Tap "Steady state", choose I; connect step 1 forward → Formed by, step 1 backward → Formed by (wrong), step 2 → Used up by (tap-tap).
  // Check → text "1 slip" visible; a message containing "uses up" visible.
  // Delete the wrong edge, connect step 1 backward → Used up by, Check → still "1 slip"; the block shows ✓.
  // Tap "Solve", connect the equation → Solve; chips appear; tap them into place (by reading each chip's accessible name against the known answer k_1[A] / (k_{-1} + k_2)); Check.
  // Connect Solve → Rate's [I] gap; Check; pick the option whose name contains "k_1 k_2" … ; expect "Next ↓" enabled.
});
test('competitive inhibition stays stacked in the Blocks view', async ({ page }) => { /* open it with Blocks on: 'Check equations' button visible, no [data-mech-pane] */ });
test('the mechanism canvas has no serious axe violations in light and dark', async ({ page }) => { /* as the Blocks axe test */ });
```

- [ ] **Step 2: Run to see them fail.** `npx playwright test -g "mechanism canvas|competitive inhibition stays" --reporter=line`. Expected: FAIL (no Blocks button on mechanism cards).

- [ ] **Step 3: Implement the card changes.**

- [ ] **Step 4: Run to see them pass,** then the whole suite: `npm run typecheck && npm test && npm run e2e`. Expected: all pass. Check at 375 px with a screenshot (light and dark) of the canvas after the first Check.

- [ ] **Step 5: Docs and checkpoint.**
  - README's Mechanisms section gets one line: "In the Blocks view, derivations are built on a canvas: wire rate terms into equations, solve, substitute, then press Check."
  - Add to CONTENT.md, in the mechanisms section: mechanisms whose intermediates must be solved together fall back to the stacked card (`canvasSupported`).
  - `git add`. Commit "Mechanisms canvas in the Blocks view" only if asked.

---

## Self-review notes

- **Spec coverage:**
  - Blocks table: Tasks 1, 4.
  - Check: Task 2.
  - Locking: Tasks 2, 3.
  - Score: Tasks 4, 5.
  - Engine order: Task 2's `solveView`.
  - State: Task 3.
  - Where it appears and the fallback: Task 5.
  - Phone and accessibility: Tasks 4, 5.
  - Testing: Tasks 1, 2, 5.
- **Not in this plan, on purpose:** tour, All filter, choose-the-approximation, competitive inhibition on the canvas (spec "Left open").
