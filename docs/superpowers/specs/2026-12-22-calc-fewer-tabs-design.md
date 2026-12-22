# Calculations: one feed with a filter, Exam as a switch

## Why

The Calculations page has too many controls: up to six mode tabs (Feed, Approach, Multi-step, Case studies, Exam,
Mechanisms), the level picker and "?", then Blocks, Explain and the flag on each card. The author wants as many
features as possible condensed into the same place.

This is the first of two pieces. The second puts Mechanisms on the Blocks canvas (its own design, to follow). This
one sets where mechanism cards live.

## Decisions (the author's)

- **Approach is removed.** Planning becomes part of laying out the canvas.
- **Exam becomes a timer switch,** not a tab.
- **The remaining tabs become one feed with a filter.**

## Design

**Header row** (replacing the tab row, in `CalcHome.tsx`):

```
[All ▾]   [⏱ Exam]                       [level ▾] [?]
```

- **The filter** is a menu button showing the current choice. Its options are All, Single questions, Multi-step,
  Case studies and Mechanisms. Only the options the level has are shown (the existing `scope.modes.calc`, minus
  Approach and Exam). A-level shows All and Single questions only.
  - **All** deals single questions and multi-step problems together (my call). Case studies (whole linked cases)
    and Mechanisms (their own card type) stay separate choices for now. Mechanisms join All once they are cards on
    the canvas.
  - The choice is saved as the mode is today (`useSavedMode`). A saved `approach` or `exam` falls back to All.
- **The Exam switch** (`aria-pressed`) works with any filter except Mechanisms. When on:
  - the per-question timer target shows (`scope.exam.secondsPerItem`);
  - units are not converted for you;
  - easy questions are left out (difficulty ≥ 2, as today's Exam pool).

  This is my call, to keep Exam meaning what it does now. It is saved like the filter. Levels without an exam
  setting hide the switch.
- **Focus:** a focus from Progress (weak spots, due items) still narrows the feed. A mechanisms-only focus still
  opens Mechanisms, as now.
- **Links into a mode:** links that open a mode (the homepage Sections link to Mechanisms) set the filter.
- **"?"** replays the Calculations hints, or the Mechanisms tour while the filter is on Mechanisms.

**Removed:**
- `ApproachCard.tsx` and the `approach` mode, including its entry in every level's `modes.calc`.
- The `exam` mode id; it becomes the switch.

Past answers recorded with mode `approach` or `exam` stay in Progress unchanged.

## Not in this piece

- Mechanisms on the canvas.
- Any change to the Chips/Blocks toggle.
- Reagents' own mode tabs.

## Tests

- The e2e tests that click mode tabs (homepage Sections link, A-level has no Mechanisms, Case studies) move to the
  filter.
- New e2e tests:
  - the Exam switch shows the timer target and survives a reload;
  - A-level's filter offers no Mechanisms.
- An axe check on the open filter menu.
- Spelling: "Multi-step", "Single questions".
