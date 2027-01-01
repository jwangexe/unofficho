# Writing content for UnoffIChO

All content is data, kept apart from the UI. You can add a page, reagent, formula or question without touching a component.

| Content | Where | Format | Picked up |
| --- | --- | --- | --- |
| Book pages | `src/data/book/<chapter>/<id>.mdx` | MDX with YAML frontmatter | automatically (any `.mdx` in a chapter folder) |
| Book outline | `src/data/book/outline.ts` | TS | chapter titles and section order |
| Reagents | `src/data/reagents/*.json` | JSON array | automatically (any `.json` in the folder) |
| "Will it react?" items | `src/data/react-items.json` | JSON array | automatically |
| Formulas | `src/engine/formulas/*.ts` | TS | add to a topic file's array; a new file must also be listed in `formulas/index.ts` |
| Questions (feed) | `src/data/templates/*.ts` | TS | add to a topic file's array; a new file must also be spread into `CALC_TEMPLATES` in `templates/index.ts` |
| Multi-step problems | `src/data/templates/problems.ts` | TS | automatically (exported list) |
| Past IChO papers | `src/data/templates/papers/icho-<year>.ts` | TS | add a new year's file to `PAPERS` in `papers/index.ts`, then run `node scripts/paper-catalogue.ts` (also after changing a paper's titles, topics, tasks or formulas) |
| Mechanisms (steady-state derivations) | `src/data/mechanisms.ts` | TS | automatically (exported list) |

Formulas and questions are TypeScript because they contain functions (residuals, constraints). Everything else is plain data.

## Rules for every item

- **Original writing only.** Explain in your own words. Do not copy or closely paraphrase a textbook. The one exception is [past IChO papers](#past-icho-papers).
- **`reviewed: false` on everything new.** The app shows "unreviewed" quietly beside such items. Mark items reviewed from the `/review` page (see below).
- **Unsure? Say so.** In data files, add a note to `todoVerify` (a list of strings). In TS, you can also leave a `// TODO(verify): …` comment. Accuracy matters more than volume, so never guess a value.
- **Ids are lowercase kebab-case** (`dibal-h`, `calc-arrhenius-ea`) and must never change once published. Progress and flags are stored against them.

## Levels

UnoffIChO serves six levels, a ladder from **GCSE** and **A-Level** through **C3L6**, **UKChO Round 1** and **UKChO Round 2** to **IChO**. Every item says which levels it belongs to:

- **`levels`** (required): e.g. `['alevel', 'c3l6', 'ukcho1']`. One item can serve several levels; never duplicate an item for another level.
- **`skills`** (GCSE calculations only): the calculation types the question needs, from `src/data/levels/courses.ts`, e.g. `['titration', 'conc-mol']`. A student sees it only if their exam board, tier and course include all of them. A GCSE question's `levels` is just `['gcse']`; A-Level students get it as a warm-up.
- **`difficultyByLevel`** (optional): e.g. `{ alevel: 3, icho: 1 }`, for when an item is hard at one level and easy at another. Without it, `difficulty` applies everywhere.
- **`sourceNote`** (optional, never shown): what inspired the item, e.g. "idea from a UKChO Round 1 thermodynamics question". It records inspiration only; never copy text or data sets from past papers.

Each level's **scope** is in `src/data/levels/<level>.ts`. It lists:

- the formulas students at that level are expected to use
- the topics in scope
- the reagents in scope
- which modes the app shows
- the Exam-mode time per item and unit strictness
- notation, e.g. R = 8.31 J K⁻¹ mol⁻¹ at A-Level

A **reagent's** `levels` must be exactly the levels whose scope lists it, so add a reagent to a level by editing that scope file and then its `levels`.

The tests (`tests/levels.test.ts`) check, for each level an item is tagged with:

- every formula in a question's reference solution is in scope
- the topic or Book section is in scope
- a "Will it react?" item's reagent is in scope, and the level has that mode
- Mechanisms only appear at levels that show the Mechanisms mode

Where you are unsure whether something is on a specification, leave a `todoVerify` note rather than guessing.

## Checking your work

```bash
npm test
```

The tests validate every data file against its schema. They also check that:

- every SMILES string parses
- every reagent and formula a page links to exists
- every formula's worked example solves and round-trips
- every question template generates instances whose answer matches its reference solution
- every book page renders without a KaTeX error

`npm run dev` and the dev-only **`/debug`** page let you try any formula by hand.

## Reviewing content: `/review`

Review mode works through every item with `reviewed: false`, easiest-to-meet first: feed questions by difficulty, then multi-step problems, case studies, past papers, mechanisms, reagents, "Will it react?" items, conversions, Book pages and formulas. Filter by section and topic, skip items, or jump to any item in **Up next**. Progress shows reviewed / total per section.

- **Calculation questions are solved blind.** You see a fresh random instance, type your answer (e.g. `-56.3 kJ mol^-1` or `1.2e-3 M`; no unit means the question's unit), then see the reference answer, the step chain with intermediate values, the explanation and every misconception. The app compares the two answers with the same tolerance it uses for students and highlights any disagreement. The parameter ranges and 20 sampled answers are listed too, with impossible, unreadably extreme or isolated values flagged. **Another instance** draws new numbers.
- **Everything else has a checklist.** Reagents list each role, strength, use, selectivity note and pitfall. Mechanisms list every derived rate law and limiting case. Book pages list every paragraph, equation, figure, table row and quick check, with a link that jumps to each block.
- **Correct, mark reviewed** on the dev server (`npm run dev`) rewrites `reviewed: false` to `reviewed: true` in the item's own source file and nothing else; commit as usual. On the live site, where files cannot be edited, the mark is kept in that browser and listed in the export.
- **Problem found** saves a note with the item's id, and, for questions, the instance and both answers. The note stays in that browser; the item moves to the back of the queue.
- **Copy as markdown / Download .md** exports all notes and live-site marks as one list. Paste it to Claude to fix everything in one batch.
- **For an outside chemist:** `npm run review-pack` writes `review-pack/gcse-stoichiometry.html`, a file they can fill in offline and send notes back from. Run it again after changing the questions.

On the live site `/review` opens for a super admin, or with the `ADMIN_TOKEN` password, the same one used for the suggestions inbox.

**Reviewers.** A super admin can let other accounts review questions at chosen levels (see DEPLOY.md). A reviewer sees only those questions, and sends **Correct** or **Problem found** to the author. That never marks a question reviewed: only the author does.

The four weak acid/base formulas (`weak-acid-approx`, `weak-acid-exact`, `weak-base-approx`, `weak-base-exact`) and the four equilibrium-constant formulas (`kc`, `kc-std`, `kp`, `kp-std`) are generated by functions in `formulas/equilibrium.ts`. Marking them reviewed falls back to the export, so set their flag by hand there.

---

## Book page

One file per page, about two minutes of reading on a phone. Frontmatter holds the metadata; the body is Markdown plus a few components.

| Field | Notes |
| --- | --- |
| `id` | kebab-case, unique across the book |
| `chapter` | `physical`, `inorganic`, `organic` or `analytical`; must match the folder |
| `section` | a section id from `outline.ts` |
| `order` | position within the section |
| `title` | |
| `minutes` | reading time, default 2 |
| `related.reagents` / `related.formulas` | ids shown as chips under the page |
| `quickChecks` | 2–3 for a written page (none for a stub). `mcq`: `prompt`, `options` (2–5), `answer` (0-based index), `explanation`. `reveal`: `prompt`, `answer`. Inline `$…$` maths works in all of these strings. |
| `stub` / `outline` | an outline page: `stub: true` plus a list of what it will cover, and no body |
| `reviewed`, `todoVerify` | as above |

What the body can contain:

| Write | Renders as |
| --- | --- |
| `$…$`, `$$…$$` | KaTeX maths, inline or on its own line |
| `\| a \| b \|` tables | tables (GitHub style) |
| `<Smiles smiles="CC(=O)C" label="Acetone" />` | a skeletal structure |
| `<Scheme from="…" to="…" reagent="nabh4" under="MeOH, 0 °C" fromLabel="…" toLabel="…" />` | reactant → arrow → product (`over="…"` instead of `reagent` for free text) |
| `<Callout type="trap">…</Callout>` | a box; `type` is `trap` (Common trap), `tip` (Olympiad tip) or `note` |
| `<R id="dibal-h" />` or `<R id="dibal-h">DIBAL</R>` | a link that opens the reagent card |
| `<F id="nernst" />` | a link that opens the formula |

In MDX, `{` and `<` in ordinary text start code. Keep them inside maths, or write "less than" in words. Put subscripts in maths (`$e_g$`), not as `e_g` in text. The tests catch stray underscores.

```mdx
---
id: buffers-henderson-hasselbalch
chapter: analytical
section: buffers
order: 1
title: Buffers and the Henderson–Hasselbalch equation
minutes: 3
related:
  formulas: [henderson-hasselbalch, ph]
quickChecks:
  - id: ammonia-buffer
    type: mcq
    prompt: "0.20 mol NH₄Cl and 0.10 mol NH₃, $\\mathrm{p}K_\\mathrm{a} = 9.25$. What is the pH?"
    options: ["8.95", "9.25", "9.55", "4.75"]
    answer: 0
    explanation: "$\\mathrm{pH} = 9.25 + \\log_{10}(0.10/0.20) = 8.95$."
  - id: half-eq
    type: reveal
    prompt: "What is the pH at the half-equivalence point of a weak acid titration?"
    answer: "pH = pKₐ, because [HA] = [A⁻] there."
reviewed: false
---

A buffer holds the pH roughly steady when small amounts of acid or base are added.

$$
\mathrm{pH} = \mathrm{p}K_\mathrm{a} + \log_{10}\frac{[\mathrm{A^-}]}{[\mathrm{HA}]}
$$

This is the <F id="henderson-hasselbalch" />.

<Callout type="trap">
Do the stoichiometry first, then use the equation.
</Callout>
```

Inside double-quoted YAML strings, backslashes are doubled (`\\mathrm`). In the MDX body they are single.

## Reagent

| Field | Notes |
| --- | --- |
| `id`, `name`, `aliases`, `formula` | `formula` may use Unicode sub/superscripts |
| `smiles` | optional; only where a drawing helps (organic reagents) |
| `roles` | from `oxidant`, `reductant`, `bronsted-acid`, `bronsted-base`, `lewis-acid`, `lewis-base`, `none` |
| `primaryRole` | one of `roles`; worth full marks in Fast mode |
| `alsoAccept` | defensible extra roles: neither rewarded nor penalised |
| `context` | when the role depends on conditions (H₂O₂, SO₂, …) |
| `strength` | optional `pKaH`, `pKa`, `E0` (V), `note` |
| `typicalUses`, `chemoselectivity`, `pitfalls` | non-empty lists; chemoselectivity says what it does **and does not** do |
| `topic` | e.g. `organic/reduction` |

```json
{
  "id": "nabh4",
  "name": "Sodium borohydride",
  "aliases": ["NaBH4"],
  "formula": "NaBH₄",
  "roles": ["reductant"],
  "primaryRole": "reductant",
  "alsoAccept": ["lewis-base"],
  "typicalUses": ["Reduces aldehydes and ketones to alcohols, usually in MeOH or EtOH at 0 °C to room temperature"],
  "chemoselectivity": [
    "Reduces aldehydes, ketones and acyl chlorides",
    "Does not reduce esters, amides, carboxylic acids or nitriles under normal conditions"
  ],
  "pitfalls": ["It delivers H⁻ to carbon; it is not used as a base"],
  "topic": "organic/reduction",
  "reviewed": false
}
```

## "Will it react?" item

| Field | Notes |
| --- | --- |
| `substrate` | `{ name, smiles }`; the name must not give the answer away |
| `reagentId`, `conditions` | the reagent card is linked from the explanation |
| `groups` | `{ name, reacts }` for each functional group the student judges |
| `products` | 3–4 `{ smiles, label, correct }`, exactly one correct; the labels describe structures without saying which is right |
| `explanation`, `topic`, `reviewed`, `todoVerify` | |

```json
{
  "id": "wir-nabh4-ketoester",
  "substrate": { "name": "Ethyl 4-acetylbenzoate", "smiles": "CC(=O)c1ccc(cc1)C(=O)OCC" },
  "reagentId": "nabh4",
  "conditions": "MeOH, 0 °C",
  "groups": [{ "name": "Ketone", "reacts": true }, { "name": "Ester", "reacts": false }],
  "products": [
    { "smiles": "CC(O)c1ccc(cc1)C(=O)OCC", "label": "Ethyl 4-(1-hydroxyethyl)benzoate", "correct": true },
    { "smiles": "CC(O)c1ccc(CO)cc1", "label": "Diol (both reduced)", "correct": false },
    { "smiles": "CCc1ccc(cc1)C(=O)OCC", "label": "Ketone reduced to CH₂", "correct": false }
  ],
  "explanation": "NaBH₄ reduces the ketone to a secondary alcohol and leaves the ester untouched.",
  "topic": "organic/reduction",
  "reviewed": false
}
```

## Conversion

A-Level only (`src/data/conversions.json`): the student sees two structures and chooses the reagents and conditions.

| Field | Notes |
| --- | --- |
| `from`, `to` | `{ name, smiles }` |
| `reagents` | the right answer, with conditions: "NaOH(aq), heat under reflux" |
| `wrong` | three options that do **not** give the product, each a mix-up a student might make |
| `explanation`, `topic`, `reviewed`, `todoVerify` | |

```json
{
  "id": "conv-1-bromobutane-butan-1-ol",
  "from": { "name": "1-Bromobutane", "smiles": "CCCCBr" },
  "to": { "name": "Butan-1-ol", "smiles": "CCCCO" },
  "reagents": "NaOH(aq), heat under reflux",
  "wrong": ["NaOH in ethanol, heat under reflux", "Steam, H₃PO₄ catalyst, heat", "Acidified K₂Cr₂O₇, heat under reflux"],
  "explanation": "Nucleophilic substitution: OH⁻ replaces Br⁻.",
  "topic": "organic/substitution-elimination",
  "reviewed": false,
  "levels": ["alevel"]
}
```

## Formula

A formula is a relation between variables with dimensions. The engine can solve it for any variable marked solvable.

| Field | Notes |
| --- | --- |
| `id`, `name`, `topic` | `topic` is `thermo`, `kinetics`, `equilibrium`, `electro` or `other` |
| `latex` | main display form |
| `vars` | built with the helpers in `formulas/vars.ts` (`temp`, `conc`, `molarEnergy`, …); each has a symbol, label, LaTeX, dimension and default unit |
| `relation` | `(v) => [lhs, rhs]` in **SI values**; return `NaN` outside the domain |
| `rearranged` | the LaTeX shown when solving for each variable |
| `bracket`, `constraint`, `warnings` | optional: a search interval, physical validity checks, approximation warnings |
| `examples` | worked values in display units, each with exactly one solvable variable left out. Tests solve for it, then round-trip every other variable. |
| `species` | optional: a repeating group for formulas over any number of species, such as the ICE formula $K = \prod_i ([\mathrm{X}_i]_0 + \nu_i\xi)^{\nu_i}$. `vars(i)` gives species *i*'s variables (`nu1`, `X01`, …), `coefficient(i)` names its stoichiometric coefficient (chosen with a stepper in the app, never a chip), and `latexFor(ν)` writes the relation out for given coefficients. Both take the species' names where known: the app reads them from labels such as `[SO₂]`, `p(N₂)` or `n(HI) at equilibrium`, so label givens that way. In examples and graph nodes, list every species' variables. |

```ts
defineFormula({
  id: 'ph',
  name: 'pH',
  topic: 'equilibrium',
  latex: '\\mathrm{pH} = -\\log_{10}\\dfrac{[\\mathrm{H^+}]}{c^\\circ}',
  vars: [pVar('pH', 'pH', '\\mathrm{pH}', 'pH'), conc('H', '[H⁺]', '[\\mathrm{H^+}]', 'Hydrogen ion concentration')],
  relation: (v) => [v.pH!, -log10(v.H! / C_STD)],
  rearranged: {
    pH: '\\mathrm{pH} = -\\log_{10}[\\mathrm{H^+}]',
    H: '[\\mathrm{H^+}] = 10^{-\\mathrm{pH}}',
  },
  examples: [{ H: 3.2e-4 }],
  reviewed: false,
}),
```

## Question template

A template draws random but realistic parameters and shows them as **givens**, rounded as displayed. It computes the answer by running a **reference graph** on those rounded givens, so the expected answer always matches the numbers on screen.

| Field | Notes |
| --- | --- |
| `params` | per parameter: `unit`, `min`/`max` (or `choices`), `log` for log-uniform, `sig` or `decimals`, optional `displayUnits` |
| `setup` | optional hidden graph that derives consistent data from the params |
| `given` | `{ key, label, from }`, where `from` is `p.<param>` or `n.<setup node>`; optional display `unit` / `sig` |
| `reference` | the solution as a graph of steps (see below); the student's route is compared with it by value |
| `answer` | `{ node, label, unit }`. Add `decimals` when the question asks for a number of decimal places. For an Ar or Mr use the unit `rel`, which shows no units; a molar mass, M, is in `g/mol` |
| `tolerance` | relative (default 0.01) or `{ abs: 0.02 }`, e.g. for pH. Widen it if right working rounded to 3 figures at each step fails, and use `constraint` to leave out numbers for which a misconception gives the right answer: `tests/engine/rounded-working.test.ts` checks both |
| `misconceptions` | wrong-route graphs with a message, shown when the student's answer matches one. At GCSE each also needs a `type` (`concept`, `formula`, `units`, `ratio`, `arithmetic` or `sign`) and a `skill`, one of the question's `skills`; elsewhere they are optional. The app works out which step went wrong; give `step` (a reference node's id) only if the wrong route skips earlier steps. Set `exact: true` when the slip ends so near the answer that no tolerance can separate it from rounded right working: it is then marked wrong only at exactly its own value |
| `accept` | other graphs whose answer also gets full marks, such as a half-life where the paper allowed one |
| `masses` | relative masses the student finds from the periodic table: key → formula, e.g. `{ M: 'CaCO3' }`. Used in the graphs as `g.M` (`p.M` in the setup). The app works them out from the table shown with the question. |
| `variants` | optional real substances to choose from, one per instance: `{ words, masses, set }`. `words` fill `{word}` placeholders in the wordings, `masses` are that substance's own, and `set` fixes a param. |
| `wordings` | question text variants, with maths in `$…$` (see below); `{key}` is replaced by the formatted given |
| `approachText` | number-free summary, used as the lead on practice pages |
| `standardK` | for a question whose $K_\mathrm{c}$ or $K_\mathrm{p}$ has units: its wordings and explanation at UKChO Round 2 and IChO, where K is relative to c° or p° and has none. The formulas and the answer's unit are swapped for you (`src/engine/standardK.ts`). |
| `constraint` | optional `(v) => boolean` on SI values to reject unrealistic instances |
| `difficulty` | 1–3; the Exam switch uses 2 and 3 |
| `explanation` | shown after answering, with maths in `$…$` |

**No Ar or Mr in questions.** Never state a relative mass that the periodic table gives: list it in `masses` and give the formula in the wording. A mass may be stated only when it is the clue to an unknown (add the question to `CLUES` in `tests/elements.test.ts`). The table is rounded for the level (`massTableOf` in `src/engine/elements.ts`): whole numbers at GCSE, one decimal place at A-Level and C3L6, two for the olympiads.

**Maths in question text.** Wordings, explanations and case-study stems put every non-word part in `$…$` LaTeX: symbols (`$\Delta H$`, `$K_\mathrm{c}$`, `$t_{1/2}$`), equations and expressions, and chemical formulas and equations with mhchem (`$\ce{H2 + I2 <=> 2HI}$`). A `{key}` in the prose becomes its own maths; inside `$…$` it goes in as LaTeX, as in `$\Delta H = {dH}$`. Never put a `{key}` inside `\ce{…}`. In a TS string each backslash is doubled: `'$\\Delta H = {dH}$'`. `tests/engine/wording-tex.test.ts` fails on maths left in the prose (Δ, subscripts, `=`, `→` and so on) or LaTeX that KaTeX cannot render.

Graph steps reference values by prefix: `g.` a given, `p.` a param (setup only), `n.` an earlier node, `c.` a constant (`c.R`, `c.F`, …), `#` a literal number (`'#2'`), optionally with a unit (`'#0@mol/dm3'`, e.g. a product absent at the start). For example, H₂ + I₂ ⇌ 2HI with no HI initially is `{ formula: 'ice', solveFor: 'xi', inputs: { K: 'g.K', nu1: '#-1', X01: 'n.cH2', nu2: '#-1', X02: 'n.cI2', nu3: '#2', X03: '#0@mol/dm3' } }`. A step is either a formula, `{ id, formula, solveFor, inputs: { var: ref } }`, or an operation, `{ id, op, inputs }`. The operations are `add`, `sub`, `mul`, `div`, `ln`, `log10`, `exp`, `pow10`, `pow` (with `exponent`), `scale` (with `coef`), `sum` (with `coefs`) and `convert` (with `unit`). An optional `label` names the step's result in worked routes (practice pages and Review).

```ts
{
  id: 'calc-second-order-half-life',
  topic: 'kinetics',
  title: 'Second-order half-life',
  difficulty: 1,
  params: {
    k: { unit: 'dm3/(mol s)', min: 1e-3, max: 10, log: true, sig: 2 },
    A0: { unit: 'mol/dm3', min: 0.01, max: 1, sig: 2 },
  },
  given: [
    { key: 'k', label: 'k', from: 'p.k' },
    { key: 'A0', label: '[A]₀', from: 'p.A0' },
  ],
  reference: [{ id: 'thalf', formula: 'half-life-second', solveFor: 'thalf', inputs: { k: 'g.k', A0: 'g.A0' } }],
  answer: { node: 'thalf', label: 't½', unit: 's' },
  misconceptions: [
    {
      reference: [
        { id: 'kk', op: 'mul', inputs: ['g.k', 'g.A0'] },
        { id: 'thalf', op: 'div', inputs: ['#0.6931471805599453', 'n.kk'] },
      ],
      answer: 'thalf',
      message: 'ln 2 belongs to the first-order half-life. For second order, t½ = 1/(k[A]₀).',
    },
  ],
  wordings: ['A second-order reaction ($\\text{rate} = k[\\mathrm{A}]^2$) has $k = {k}$. What is the first half-life when $[\\mathrm{A}]_0 = {A0}$?'],
  explanation: '$t_{1/2} = 1/(k[\\mathrm{A}]_0)$. Unlike first order, it depends on the starting concentration.',
  reviewed: false,
},
```

## Multi-step problem

A multi-step problem is the same type, a question template, written by hand at olympiad length (4–8 steps), with `difficulty: 3` and an `approachText`. It lives in `problems.ts`.

```ts
{
  id: 'ms-lindemann-pressure',
  topic: 'kinetics',
  title: 'Lindemann mechanism at a given pressure',
  difficulty: 3,
  params: {
    k1: { unit: 'dm3/(mol s)', min: 1e5, max: 1e8, log: true, sig: 2 },
    km1: { unit: 'dm3/(mol s)', min: 1e9, max: 1e10, log: true, sig: 2 },
    k2: { unit: '1/s', min: 1e4, max: 1e8, log: true, sig: 2 },
    p: { unit: 'kPa', min: 0.1, max: 100, log: true, sig: 2 },
    T: { unit: 'K', min: 300, max: 800, decimals: 0 },
  },
  given: [
    { key: 'k1', label: 'k₁', from: 'p.k1' },
    { key: 'km1', label: 'k₋₁', from: 'p.km1' },
    { key: 'k2', label: 'k₂', from: 'p.k2' },
    { key: 'p', label: 'p', from: 'p.p' },
    { key: 'T', label: 'T', from: 'p.T' },
  ],
  reference: [
    { id: 'RT', label: 'RT', op: 'mul', inputs: ['c.R', 'g.T'] },
    { id: 'M', label: '[M]', op: 'div', inputs: ['g.p', 'n.RT'] },
    { id: 'kuni', formula: 'lindemann', solveFor: 'kuni', inputs: { k1: 'g.k1', km1: 'g.km1', k2: 'g.k2', M: 'n.M' } },
    { id: 'thalf', formula: 'half-life-first', solveFor: 'thalf', inputs: { k: 'n.kuni' } },
  ],
  answer: { node: 'thalf', label: 't½', unit: 's' },
  wordings: ['A gas-phase isomerisation follows the Lindemann mechanism with $k_1 = {k1}$, $k_{-1} = {km1}$ and $k_2 = {k2}$. The total pressure is {p} at {T}. Treating the gas as ideal, find the half-life.'],
  approachText: 'Lindemann mechanism with rate constants known; the gas pressure and temperature are given. Find the half-life.',
  explanation: '[M] = p/RT. Then k_uni = k₁k₂[M]/(k₋₁[M] + k₂), which is first order in A, so t½ = ln 2/k_uni.',
  reviewed: false,
},
```

## Past IChO papers

The Past papers mode (IChO level) holds the calculation tasks of the 1968 to 2013 and 2019 to 2023 theoretical papers (there was no olympiad in 1971). Their text is adapted from Volumes 1, 2, 3 and 5 of *The Competition Problems from the International Chemistry Olympiads* (IChO International Information Centre, Bratislava, 2008, 2009, 2014 and 2026), which allow copying and adapting for teaching if they are credited. All are marked "Not for sale", and Volume 3 also rules out commercial use, so these problems must stay free to use.

- Take the text and numbers from those volumes only, never from an organiser's own PDF. **Other years are not covered:** do not add them without permission.
- The app shows the volume's credit (`paperCredit` in `src/engine/paper.ts`) with every task. Keep it there. It throws for a year no volume covers.
- The old papers use normality and older units: turn them into mol dm⁻³ and the app's units. Where the book's own answer is wrong, say so in the explanation.
- Each problem is a `definePaperProblem({ year, number, title, topic, intro, tasks })` in that year's file. `intro` is the stem. Each task's `text` must make sense with the stem alone, so give any earlier answer it needs in `data`.
- Tasks have the paper's own numbers in `data`, not random ones. Leave out tasks that need a drawing, a choice or a reading from a graph.
- Put every percentage, mass, volume and amount in the text in `data`, even if your own route does not use it: a number typed into the text gets no chip, and a student may need it for another route.
- `official` is the answer in the official solution. `tests/papers.test.ts` checks that the app's own route agrees to within 2%. If it does not, find out why; set a wider `within` only with a `note` that gives the reason.
- `PAPER=2022 npx vitest run tests/papers.test.ts` checks one year.

## Mechanism

A mechanism is a list of elementary steps. The app derives its rate law itself for any choice of approximations: which intermediates are in steady state, and which reversible steps are fast pre-equilibria. Mechanisms appear in **Calculations → Mechanisms** and wherever a Book page includes `<Mechanism id="…" />`. Steady-state results are deliberately **not** stored as formulas: students derive them.

| Field | Notes |
| --- | --- |
| `species` | species name → TeX body, in display order (`'A*': 'A^*'`, `'R': 'R^\\bullet'`) |
| `steps` | `{ eq, k, back? }`: `eq` is `"A + M -> A* + M"`; write a coefficient with a space, as in `"2 NO -> N2O2"`. `k` and `back` are rate-constant symbols: `k1` shows as $k_1$, `km1` as $k_{-1}$, `kd` as $k_\mathrm{d}$ |
| `intermediates` | species that may be put in steady state |
| `rate` | the rate asked for: `{ species }` gives d[X]/dt; add `sign: -1` for a reactant (−d[X]/dt) |
| `conserve` | a mass balance for a catalyst: `{ total: 'E0', tex: '[\\mathrm{E}]_0', free: 'E', species: ['E', 'ES'] }` |
| `challenges` | the approximations practice cards ask about: `{ ss: ['ES'], pe: [] }` or `{ ss: [], pe: [0] }` (step indices) |
| `blurb`, `explanation` | text; `explanation` may use inline `$…$` |

Rates follow mass action, so every step must be elementary. The solver handles:

- intermediates whose steady-state equations are linear in them, solved together by Cramer's rule
- a single intermediate with a power, such as $[\mathrm{R^\bullet}]^2$ in termination or $[\mathrm{I}]^2$ in H₂ + I₂

Choices it cannot solve in closed form say so instead of giving a wrong answer. The tests check each mechanism against its textbook rate law and integrate one numerically.

In the Blocks view a challenge is derived on a canvas, one intermediate solved at a time. A challenge whose intermediates must be solved together (each equation contains the other intermediate, as in competitive inhibition with both in steady state) falls back to the stacked card; `canvasSupported` in `src/features/mechanisms/canvas/model.ts` decides.

```ts
{
  id: 'mech-lindemann',
  title: 'Lindemann–Hinshelwood (unimolecular gas reaction)',
  topic: 'kinetics',
  blurb: 'Collisions with any gas molecule M energise A to A*, which either reacts or is deactivated.',
  species: { A: 'A', M: 'M', 'A*': 'A^*', P: 'P' },
  steps: [
    { eq: 'A + M -> A* + M', k: 'k1', back: 'km1' },
    { eq: 'A* -> P', k: 'k2' },
  ],
  intermediates: ['A*'],
  rate: { species: 'P' },
  challenges: [{ ss: ['A*'], pe: [] }, { ss: [], pe: [0] }],
  explanation: 'Steady state on A* gives …',
  reviewed: false,
},
```

---

## Progress data

Progress lives on the device, in IndexedDB, syncs to the student’s account, and can be exported and imported as JSON from the Progress screen. Every answer is stored against a namespaced item id: `calc:<template>`, `mech:<mechanism>`, `reagent:<id>`, `react:<id>`, `conversion:<id>` or `book:<page>:<check>`. Each answer also updates that item's review schedule.

Reagents use FSRS-6 (`src/storage/fsrs.ts`): a fully correct answer counts as Good, at least half right as Hard, and anything less as Again. A card comes back when the chance of remembering it falls to 90%, or 10 minutes after a miss. The feed shows due cards first, then new ones.

Calculations (mechanisms included) and the Book use SM-2 (`src/storage/srs.ts`):

- intervals of 1 day, then 6 days, then interval × ease
- a score below 50% resets the item and brings it back 10 minutes later
- meeting an item again before it is due does not lengthen its interval

## Learn lessons

The Learn tab (GCSE so far) has one lesson for each calculation type, in `src/data/learn/gcse.ts`. A lesson points to an existing
question and adds the words: `idea` (what this type is about) and `say` (what to do at each step and why, keyed by the step's id in
the question's `reference`; `g.<key>` is an Mr the student adds up). Which blocks to add and what to connect is worked out from the
`reference`, so do not write it in `say`. Leave out numbers that change with the question. `tests/learn.test.ts` follows each
lesson's steps and checks that they reach the answer.

The roadmap that Learn opens on groups the lessons into `GCSE_SECTIONS`, in the same file. A new lesson must go in one of them, in
the lessons' own order.
