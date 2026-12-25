# Typed mistakes: plan

**Spec:** [2026-12-25-typed-mistakes-design.md](../specs/2026-12-25-typed-mistakes-design.md). Built in one session; nothing is
committed until the author asks.

**Rules that apply throughout:** message wording, marking, scores and `reviewed` stay as they are; new interface text goes through
`tr` and into all four dictionaries; a message with no type shows as it does now.

1. **Engine** (`src/engine/mistakes.ts`, new; `check.ts`, `template.ts`; tests in `tests/mistakes.test.ts`)
   - `Misconception` gains `type?: MistakeType`, `skill?: GcseSkill`, `step?: string` (a reference node, where the numbers cannot tell).
   - `Mistake = { message; type?; step?; skill?; restRight? }`. `CheckResult.mistakes: Mistake[]`; `diagnoses` stays as the messages.
   - Step: the first reference step whose value the wrong route never reaches. Dropped if the student did reach that step.
   - Rest right: putting a value from the wrong route in at that step, and following the reference from there, gives the student's
     answer. Only for a single match, and never when the slip is the last step.
   - General checks: °C, 1000 and minutes are units; sign is sign; ln/log₁₀ is formula; 2, 3, 4, 6 is ratio. New: out by 10 is arithmetic.
2. **GCSE labels** (`gcse.ts`): all 50 have a type and one of the question's own skills. A test checks that, and that the step is the
   same whatever the numbers.
3. **Showing and saving** (`ResultPanel.tsx`, `QuestionCard.tsx`, `src/i18n/*.json`, `Privacy.tsx`, `CONTENT.md`): the heading over a
   typed message; `meta.mistakes` on the attempt. An e2e test answers a GCSE question wrongly at 375 px and reads the saved attempt.

**Most likely to go wrong:** the step contradicting a tick in the route; "the rest was right" when two slips happened; the step
depending on the numbers drawn; a one-step question saying "step 1"; older attempts without `meta.mistakes`.
