# Calculations: one feed with a filter, Exam as a switch — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Calculations mode tabs with one feed, a filter menu and an Exam switch, and remove Approach.

**Architecture:** A pure module (`filters.ts`) owns the filter list and each filter's question pool, with Exam as a
flag on the pool. `CalcHome.tsx` swaps its tab row for a native `<select>` and an `aria-pressed` switch, and passes the
switch down to the existing feeds. Level scopes list filters instead of modes.

**Tech Stack:** React 19, TypeScript, zustand, Vitest, Playwright and axe.

**Spec:** `docs/superpowers/specs/2026-12-22-calc-fewer-tabs-design.md`

## Global Constraints

- British English in all copy. `tests/spelling.test.ts` must pass.
- Tap targets are at least 44 px. The header must fit at 375 px and 320 px with no sideways page scroll.
- Format only touched files: `npx prettier --single-quote --print-width 140 --write <files>`.
- Do not edit `src/app/brand.ts`, `src/content/copy.ts` or `src/data/changelog.ts`.
- Commit only when the author asks. The commit steps below are checkpoints to offer, not to run unasked.
- Done means `npm run typecheck`, `npm test` and `npm run e2e` all pass.

## Decisions this plan makes (within the spec)

- **Filter ids:** `feed` (shown as "All"), `single`, `multi`, `case` and `mechanisms`. Keeping `feed` means existing
  `?mode=feed` links (`practiseHref`) and saved choices keep working. Saved `approach` or `exam` are not valid ids, so
  `useSavedMode` falls back to `feed`.
- **The filter is a native `<select>`** with a visible label. It shows the current choice, takes 44 px, and works
  with screen readers and phones with no custom menu code.
- **Exam switch:** saved under `unofficho.calcExam` (`'1'` or absent). Hidden while the filter is Mechanisms. With a
  focus active, the difficulty cut is not applied, because the focus is the student's own choice.

## Review Focus

1. **A saved `unofficho.calcMode` of `approach` or `exam`:** the page opens on All with no error. Pinned in Task 3's
   e2e test.
2. **Mechanisms is chosen while the Exam switch is on:** the switch disappears, mechanism cards show, and choosing
   All again brings the switch back still on. Pinned in Task 3.
3. **A level change removes the current filter** (Multi-step, then switching to A-level): it falls back to All. The
   existing `levelMode` fallback covers this; pinned in Task 3 by extending the A-level test.
4. **Exam on with the Case studies filter:** the timer shows on case parts, and cases are not cut by difficulty.
   Pinned in Task 1 (`filterPool('case', …)` is not used for cases) and Task 3 (the timer is visible in Case studies).
5. **320 px width:** the select, switch, level chip and "?" all fit. Pinned in Task 3 with a `scrollWidth` check.

---

### Task 1: Filters and their pools

**Files:**
- Create: `src/features/calc/filters.ts`
- Modify: `src/data/levels/types.ts`, `src/data/levels/alevel.ts`, `c3l6.ts`, `ukcho1.ts`, `ukcho2.ts`, `icho.ts`
- Modify: `tests/levels.test.ts`
- Test: `tests/calc-filters.test.ts`

**Interfaces:**
- Produces:
  - `type CalcModeId = 'feed' | 'single' | 'multi' | 'case' | 'mechanisms'` (in `types.ts`, replacing the old union).
  - `FILTERS: readonly { id: CalcModeId; label: string }[]`, in this order with these labels:
    `feed` "All", `single` "Single questions", `multi` "Multi-step", `case` "Case studies", `mechanisms` "Mechanisms".
  - `filterPool(filter: 'feed' | 'single' | 'multi', level: LevelId, exam: boolean): readonly CalcTemplate[]`.
  - `difficultyAt(t: CalcTemplate, level: LevelId): number`, moved here from `CalcHome.tsx`.
- Level `modes.calc` becomes:

  | Level | `modes.calc` |
  |-------|--------------|
  | alevel | `['feed', 'single']` |
  | c3l6 | `['feed', 'single', 'multi', 'case']` |
  | ukcho1 | `['feed', 'single', 'multi']` |
  | ukcho2 | `['feed', 'single', 'multi', 'mechanisms']` |
  | icho | `['feed', 'single', 'multi', 'mechanisms']` |

- [ ] **Step 1: Write the failing tests** in `tests/calc-filters.test.ts`:
  - `'All is single questions and multi-step problems'`: `filterPool('feed', 'icho', false)` equals
    `[...CALC_TEMPLATES, ...PROBLEMS]` (same members).
  - `'Single questions and Multi-step split All'`: `filterPool('single', …)` equals `CALC_TEMPLATES`, and
    `filterPool('multi', …)` equals `PROBLEMS`.
  - `'Exam leaves out easy questions at the level'`: every `t` in `filterPool('feed', 'ukcho1', true)` has
    `difficultyAt(t, 'ukcho1') >= 2`, and the result is non-empty.
  - `'every level offers All and Single questions, and no level offers Approach or Exam'`: for each `LEVEL_IDS`
    entry, `modes.calc` contains `'feed'` and `'single'`, and contains neither `'approach'` nor `'exam'`.
  - `'filter labels are in order'`: `FILTERS.map((f) => f.label)` equals
    `['All', 'Single questions', 'Multi-step', 'Case studies', 'Mechanisms']`.

- [ ] **Step 2: Run them to see them fail**

  Run: `npx vitest run tests/calc-filters.test.ts`
  Expected: FAIL, because `src/features/calc/filters` cannot be resolved.

- [ ] **Step 3: Implement `filters.ts`, the new `CalcModeId`, and the level `modes.calc` lists from the table.**
  - `tests/levels.test.ts` keeps its `'case'` and `'mechanisms'` checks unchanged. They still hold.
  - Add `single` to `CalcHome.tsx`'s `MODES` temporarily, so typecheck passes until Task 3 replaces it.
  - Remove `approach` and `exam` from `MODES` in the same edit, since the type no longer allows them.
  - Keep `ApproachCard` unused-but-imported only if typecheck needs it; Task 2 deletes it.

- [ ] **Step 4: Run the tests and the typecheck**

  Run: `npx vitest run tests/calc-filters.test.ts tests/levels.test.ts && npm run typecheck`
  Expected: PASS.

- [ ] **Step 5: Checkpoint.** Offer a commit: "Calculations: filters in place of modes; drop Approach and Exam modes".

### Task 2: Remove Approach

**Files:**
- Delete: `src/features/calc/ApproachCard.tsx`
- Modify: `src/features/calc/CalcHome.tsx` (the `mode === 'approach'` branch in `ModeFeed` and the import)
- Modify: `src/features/guides/guides.ts`

**Interfaces:**
- Consumes: `CalcModeId` from Task 1.
- Keep `src/engine/approach.ts`. `CalcReview.tsx` and `PracticePages.tsx` still use `describeNode`.

- [ ] **Step 1: Delete `ApproachCard.tsx` and its branch.** Check that no other module is left imported only by it:
  `grep -rn "from './ApproachCard'\|onboarding/approach" src` returns nothing.
- [ ] **Step 2: Rewrite the guide lines that name Approach mode or Exam mode** (`guides.ts`, the strings at about lines
  63, 65 and 95):
  - Approach: "Approach mode asks you to plan a route…" becomes "Plan a route before any numbers: that is most of the
    work in a Round 1 calculation."
  - Exam: "Exam mode times each question" becomes "Turn on Exam to time each question".
  - Line 95: "Plan your attack in Approach mode, and derive rate laws in Mechanisms" becomes "Plan your attack before
    the numbers, and derive rate laws in Mechanisms".
- [ ] **Step 3: Run the checks**

  Run: `npm run typecheck && npx vitest run tests/spelling.test.ts tests/content.test.ts`
  Expected: PASS.
- [ ] **Step 4: Checkpoint.** Offer a commit: "Remove Approach mode".

### Task 3: The header — filter menu and Exam switch

**Files:**
- Modify: `src/features/calc/CalcHome.tsx`
- Modify: `e2e/smoke.spec.ts`

**Interfaces:**
- Consumes:
  - `FILTERS`, `filterPool` and `difficultyAt` from Task 1.
  - `useSavedMode(MODE_KEY, FILTERS.map((f) => f.id), 'feed')`, unchanged.
- Produces (the e2e tests rely on these):
  - The `<select>` has the accessible name "Questions" (`<label>` with `sr-only` text) and options named by
    `FILTERS` labels, limited to `scope.modes.calc`.
  - The switch is a `<button aria-pressed>` with the accessible name "Exam" and a visible "⏱ Exam".
  - The header container keeps `data-tour="modes"`, because `MECHANISMS_TOUR` points at it.
  - `ModeFeed` props become `{ filter, pool, exam: boolean, examSeconds }`. `QuestionCard` gets `exam={exam}` and
    `mode={exam ? 'exam' : filter}`, so Progress records `exam` as before.
  - `CaseFeed` gets `exam` and `examSeconds`, passed to `QuestionCard` with `mode={exam ? 'exam' : 'case'}`.

- [ ] **Step 1: Update and add the e2e tests** (they fail until Step 3):
  - **Homepage Sections → Mechanisms** (about line 54): expect
    `page.getByRole('combobox', { name: 'Questions' })` to have value `mechanisms`.
  - **A-level** (about line 611): the Questions select's options are exactly `['All', 'Single questions']`. After
    switching to IChO, its options include "Mechanisms". Then choose Multi-step, switch back to A-level, and expect
    the value `feed` (Review Focus 3).
  - **C3L6 case studies** (about line 655): `/calc?mode=case` gives the value `case`. Then press Exam and expect
    `page.getByLabel(/^Time on this question, target/)` visible on Question 1 (Review Focus 4).
  - **New `'the Exam switch times questions, survives a reload, and hides for Mechanisms'`:**
    1. Press Exam (`aria-pressed` becomes `true`) and see the timer label.
    2. Reload: still pressed.
    3. Select Mechanisms: the Exam button has count 0.
    4. Select All: Exam is visible and still pressed (Review Focus 2).
  - **New `'an old saved Approach or Exam mode opens All'`:** use `addInitScript` to set
    `unofficho.calcMode = 'approach'`, then `/calc`: value `feed`, and Question 1 is visible. Repeat with `'exam'`
    (Review Focus 1).
  - **New `'the Calculations header fits 320 px and has no serious axe violations'`:** at a 320 × 640 viewport, page
    `scrollWidth` is at most 320, and axe (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) finds no serious or critical
    violations.
- [ ] **Step 2: Run them to see them fail**

  Run: `npx playwright test -g "Exam switch|old saved|fits 320|A-Level|case studies|Sections" --reporter=line`
  Expected: FAIL, because there is no combobox named "Questions".
- [ ] **Step 3: Implement the header in `CalcHome.tsx`.**
  - Replace the `MODES` tab `<nav>` and its scroll-into-view effect with the select and the switch.
  - Store the switch with a small zustand store or a `useState` initialised from `localStorage['unofficho.calcExam']`,
    written on change.
  - `levelModePool(filter, prefs)` becomes `weightedPool(filterPool(filter, prefs.level, exam), prefs)` for
    `feed`/`single`/`multi`.
  - In `focusPool`, `feed` keeps `[...ALL_TEMPLATES, ...CASE_PARTS]`, and `single`/`multi` use
    `filterPool(filter, level, false)`.
  - The feed `key` must include `exam`, so toggling deals a fresh feed.
  - Change the empty-focus message "Try another mode." to "Try another filter."
- [ ] **Step 4: Run the e2e tests and check the header at 375 px**

  Run: `npx playwright test --reporter=line`
  Expected: all pass.

  Then open `/calc` in the browser pane at 375 × 812, in light and dark mode. The header is one row, and the select
  and switch are at least 44 px tall.
- [ ] **Step 5: Run the full checks**

  Run: `npm run typecheck && npm test && npm run e2e`
  Expected: all pass.
- [ ] **Step 6: Checkpoint.** Offer a commit: "Calculations: one feed with a filter and an Exam switch".
