# Typed mistakes

**Status:** approved in chat, 25 December 2026.

**Why:** a wrong answer should say what kind of slip it was and which step it happened at, and save that in a form the
app can use. It is the groundwork for the GCSE knowledge map.

## Design

- **Types:** concept, formula, units, ratio, arithmetic, sign.
- **Labels:** a misconception in a template can have a `type` and a `skill` (one of the question's own `skills`). Every GCSE
  one has both. The general checks in `check.ts` have a type, at every level. A message without a type shows as it does now.
- **Step:** found by comparing the misconception's graph with the reference: the first reference step it gets wrong. If
  that cannot be told, no step is named.
- **"The rest of your working was right"** shows only when the answer matches the known wrong route, that route has a later
  step, and nothing after the slip differs from the reference except the number carried forward.
- **Saved:** `meta.mistakes` on the attempt, `{ type, step?, skill? }[]`, beside `meta.diagnoses`. No database change.
- **Unchanged:** message wording, marking, scores, `reviewed` flags.

## Approaches

1. **GCSE first (picked).** The map starts there, and GCSE questions already list their skills.
2. **All 500 or so messages now.** The same feature everywhere, but about 450 more judgements to check before anything uses them.
3. **Guess the type from the message's words.** No labelling, but wrong too often to build a map on.

## Not included

The knowledge map, the tutor, labels for other levels.
