# Mechanisms on the canvas

## Why

The author wants less clutter in the app, with features condensed into the same place. Calculations is now one
feed with a filter (commit 83b386c), and its Blocks view is a canvas of blocks joined by arrows. Mechanisms is the
last part that works differently: a stacked page with four numbered stages, one row of −/0/+ buttons for every
rate term of every equation, then a list of rate laws to pick from.

This piece makes a mechanism derivation a canvas card. A derivation is built from blocks wired with arrows, the
same way as a calculation. Substituting one result into another is drawing an arrow.

**It must not get easier.** The canvas in Calculations gives live values and flags problems as you wire. A
derivation with that kind of feedback becomes trial and error, so this card checks only when you press Check.

## Goals

- A mechanism card in the Blocks view is a canvas: rate-term blocks, equation blocks, Solve blocks and a Rate
  block, wired with arrows.
- At least as demanding as today's "Derive it":
  - the student sets up each equation;
  - nothing is judged until they press Check;
  - every rate term is offered, including ones that don't belong;
  - hints appear only after a miss.
- Reuse the derivation engine (`src/engine/derive.ts`, `src/engine/mechanism.ts`) for every judgement. No new
  algebra.

## Non-goals

- The student choosing the approximation. The question states it, as now: "Take the steady state on [I]."
  (Author's decision; a harder "choose it yourself" level may come later.)
- Changing the Chips view's mechanism card (the stacked Derive it / Pick the rate law card). It stays as it is: the
  keyboard and screen-reader route, and the quick "pick" practice.
- A new tour. The existing hint lines and a short help line suffice for now (see "Left open").
- Mixing mechanism cards into the All filter. That comes after this, as a separate change.

## Anti-goals

- **Live correctness feedback** before Check: no green ticks, no values flowing, no red gaps.
- **Leaking the answer through what the canvas offers.**
  - A Solve block's term chips come from the true equation, so they appear only once that equation has been
    checked right.
  - Equation blocks are not created for the student, and there are no per-equation hint sentences up front.

## Decisions (the author's)

- The approximation is stated in the question.
- Substitution is an arrow.
- Every rate term is offered.
- Check-only feedback, with a score cost per failed check.
- Hints only after a miss.
- The last step stays "pick the simplified rate law" from options, whose wrong ones are the classic slips.

## Where it appears

- **Filter Mechanisms + Blocks view:** the canvas card (new).
- **Filter Mechanisms + Chips view:** today's `MechanismCard`, unchanged.
- **Toggle:** the Blocks/Chips toggle shows on mechanism cards too, in the same header row as Explain and the flag.
  Work does not carry between the two views, as for calculations.
- **Not every mechanism goes on the canvas yet (author's decision).** If a challenge's intermediates can't be
  solved one at a time, its card opens as today's stacked card even in the Blocks view. That means no order where
  each equation, once earlier solutions are substituted in, contains only its own intermediate.
  - Today this is only competitive inhibition: its [ES] and [EI] equations each contain the other.
  - The rule is worked out from the engine (`canvasSupported(mech, choice)`), not from a list of ids, so a new
    mechanism like it is handled the same way.
  - Supporting these on the canvas (a first Solve that leaves the other intermediate in, and a Rate block that
    grows gaps) is left for later.

## The card

Top to bottom:

1. Title, blurb and the scheme (`MechanismScheme`), as now. The scheme is not on the canvas, so blocks can't hide
   it.
2. The task line: "Take the steady state on [I]. Derive d[P]/dt." (from `describeChoice`, as now).
3. The palette and the canvas. The palette is the same as Calculations' Blocks view: a sideways row on phones, a
   column on laptops; tap or drag.
4. A **Check** button under the canvas, plus a slip counter ("2 slips") once there are any.
5. After finishing: the result panel and the `MechanismExplorer`, as now.

### Blocks

| Block | Where it comes from | Gaps (in) | Output |
|-------|--------------------|-----------|--------|
| **Rate term** (one per direction of each elementary step: `stepTerms(mech)`) | On the canvas at the start, a column on the left, labelled e.g. "step 1 forward" with its TeX (k₁[A]) | none | yes |
| **Steady state on [X ▾]** | Palette | **Formed by**, **Used up by**: each takes any number of arrows | yes |
| **Pre-equilibrium in step [n ▾]** | Palette (only if the mechanism has a reversible step) | **Forward**, **Backward**: any number of arrows | yes |
| **Mass balance** | Palette (only if `mech.conserve`) | none; its −/0/+ rows are inside it, as today | yes |
| **Solve** | Palette | **Equation**: one arrow; the block solves for that equation's species (no dropdown) | yes |
| **Rate** d[P]/dt = (the rate of interest) | On the canvas at the start, on the right | one **[X] ←** gap per intermediate in the rate expression | none |

Notes on the blocks:

- **Dropdown choices.** The Steady state dropdown lists every species in `mech.intermediates`, not only the one
  asked about. The Pre-equilibrium dropdown lists every reversible step. Choosing is part of the work.
- **Arrow coefficient.** An arrow into Formed by, Used up by, Forward or Backward has a coefficient, ×1 by default.
  Tapping the arrow's label cycles it ×1 → ×2 → ×1, for steps that make or use two of a species.
  - Coefficient of term *i* in the equation = sum over arrows from term *i*: +k into Formed by or Forward, −k into
    Used up by or Backward.
  - This is the `given` array `checkEquation` already takes.
- **Substitution gaps.** An equation block grows a "[Y] ←" substitution gap for each other intermediate its true
  equation contains once earlier solutions are substituted. This only appears after the equation has been
  checked right, so it reveals nothing early.
- **Mass balance** (enzyme mechanisms) keeps today's −/0/+ rows inside one block, because its parts ([E]₀, [ES])
  are concentrations, not rate terms. An arrow from it into an equation block's "[E] ←" gap is how the mass balance
  is substituted.
- **Solve.** It solves for the species of whichever equation is wired into it; choosing which equation to wire
  is the choice. Its chips are today's: `solveStep(...).chips`, tap to cycle top / bottom / left out.
  - **They appear for structure, not correctness:**
    1. an equation block is wired into it;
    2. that equation has been checked right;
    3. every "← " substitution gap on that equation block has an arrow in it, from any block.

    Until then the block reads "Connect a checked equation".
  - **Chips always come from the true derivation.** The replay uses the correct order and solutions, whatever the
    arrows say. A wrong substitution arrow therefore never changes the chips or gives anything away: Check flags
    it (step 4). (My call, after the builder check: chips that appeared only for correct wiring would themselves
    be live feedback.)
- **Rate.** Its gaps take arrows from Solve blocks (or Mass balance). Once every gap is filled and checked right,
  the block shows the rate-law options (`challengeOptions`), as today's step 4. Picking one finishes the card.

### Check

One button checks everything that can be judged, in this order. It stops at nothing: every block that can be
judged shows its own result.

1. **Each equation block:**
   - Does its species or step match a target in `equationTargets(mech, choice)`? If not: "The question asks for
     the steady state on [I]" (or "the pre-equilibrium in step 1").
   - Then `checkEquation` with the arrow coefficients. A wrong equation shows that term's message beside its arrow.
   - A target with no block at all: "You need an equation for each approximation in the question", shown by
     Check.
   - Two blocks for the same target: the second says "There is already an equation for [I]".
2. **Mass balance:** as today's `checkMassBalance`.
3. **Each Solve block with its chips showing:** `checkSolve`. Wrong chips are circled, as today.
4. **Substitution arrows:** each "← " gap must come from the Solve (or Mass balance) block for that species.
   Otherwise: "This needs [I] from its Solve block".

**Slips (my call, after the builder check):**
- A Check adds one slip only if a block it judged is **wrong**: a wrong equation, the wrong species or step, wrong
  mass-balance signs, misplaced chips, or a wrong substitution arrow.
- Things **not yet done** are noted without a slip, as today's stage-by-stage checks do:
  - a missing equation for an approximation;
  - an empty gap;
  - a Rate gap not yet filled.
- A Check with nothing new to judge adds nothing.

**Locking.** A block that has been checked right is locked: its arrows and dropdown can't change. A small ✓ shows
only after Check, never live. Deleting it is still allowed, and resets it.

**Score:** as today, `max(0, 1 − 0.2 × (slips + (wrong final pick ? 2 : 0)))`. It is recorded with
`answer({ mode: 'mechanisms-derive', meta: { canvas: true, mistakes, finalRight } })`.

### Engine order

The engine solves intermediates in sequence (`applySolve` substitutes each solution into the equations that remain).
The canvas defines that sequence: the order of the Solve blocks along the arrows. Before showing a Solve block's
chips, the card replays the solves upstream of it (`startWork`, then `solveStep` and `applySolve` in arrow order),
exactly as `MechanismDerive` replays `st.solved` now. Chip order is seeded per card and solve index, so it is
stable.

## State and storage

- **Per-card canvas state** (blocks, positions, arrows, coefficients, locks, placed chips, slips, final pick) lives
  in a zustand store keyed by card, like `useDerive`. It survives scrolling.
- **No new Dexie table**, and nothing new about the student beyond the existing answer record, so /privacy and sync
  are unchanged.

## Phone

- The canvas is the Calculations canvas (`@xyflow/react`, the same styling, tap-tap or drag to connect, pinch or
  buttons to zoom).
- Rate-term blocks are compact (label and TeX).
- With five terms and four placed blocks, the starting fit may zoom out to about 0.6. Acceptable: zooming in works,
  and blocks can be moved.

## Accessibility

As the Calculations canvas: blocks are groups named by their title, and controls inside blocks are real buttons and
selects. Drawing arrows needs a pointer; the Chips view is the keyboard route. Axe checks run on the card in light
and dark mode.

## Testing

- **Unit (pure model, new `src/features/mechanisms/canvasModel.ts`):**
  - arrow coefficients → `given`;
  - target matching and the messages;
  - the replay order from arrows;
  - `canvasSupported`: false for both competitive-inhibition challenges, true for every other challenge in
    `MECHANISMS`;
  - the Solve block gating rules;
  - substitution-arrow checks.
- **Unit, worked examples:**
  - `mech-consecutive` (steady state, and the pre-equilibrium written either way round);
  - `mech-michaelis-menten` (with mass balance);
  - `mech-two-intermediates` (two solves in order).

  Each from an empty canvas to the right final rate, with slips counted.
- **E2E:** Mechanisms filter + Blocks.
  1. Wire the steady-state equation with one wrong arrow, then Check: one slip and the message shown.
  2. Fix it, Check: locked, and the Solve block shows chips.
  3. Solve, wire into Rate, pick the right option: finished, score recorded.
  4. Axe in light and dark mode.

## Left to the builder

- Block sizes, colours and starting positions, within the Calculations canvas style.
- How the slip counter and per-block messages look.
- Whether the arrow coefficient label sits on the arrow or on its end.

## Left open (later)

- Canvas support for mechanisms whose intermediates must be solved together (competitive inhibition).
- A short tour for the canvas card.
- Mechanism cards in the All filter.
- "Choose the approximation yourself" as a harder level.
