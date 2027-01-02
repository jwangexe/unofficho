# UnoffIChO

**Chemistry olympiad practice that feels like scrolling a feed.**

UnoffIChO is a phone-first revision app for the International Chemistry Olympiad (IChO). It has short Book pages, a reagent drill, and a Calculations trainer where you build each answer from formula steps instead of typing numbers into a calculator. It works offline, and questions you miss come back when you need them.

> An unofficial, independent study resource. Not affiliated with or endorsed by the International Chemistry Olympiad or its organisers.

Intended home: **unofficho.org**. It is deployed on Cloudflare; see [DEPLOY.md](DEPLOY.md).

---

## Why it exists

UnoffIChO was created by an IChO gold medallist, a UK sixth-former preparing for IChO 2027 in Taiwan. They wanted olympiad practice to be as low-friction as scrolling a feed on a phone, so that ten spare minutes on a bus could become ten useful minutes of chemistry.

Existing resources are excellent but heavy: long past papers, thick textbooks, PDFs that are awkward on a phone. They are hard to dip into. The idea was a tool that:

- **fits in a pocket:** one card per screen, thumb-reachable controls, offline after the first visit
- **trains the right habits:** building a solution from formulas with units, deriving rate laws instead of memorising them, deciding what a reagent does and does not touch
- **gives feedback that teaches:** not just "wrong", but *where* a route went wrong, the classic misconception it matches, and the limiting cases of a result
- **brings mistakes back:** spaced repetition across every section (FSRS for reagents), so missed items return before they are forgotten
- **is useful to others:** IChO participants and national camp qualifiers, not just its author

It is free, with an account that keeps your progress in step across your devices, and no adverts or third-party analytics.

---

## What's inside

### Calculations
Every given value is a **chip** carrying its unit. You build the answer by applying a formula (e.g. ΔG = ΔH − TΔS, solved for any variable) or an operation (×, ÷, ln, …) to chips. Each result becomes a new chip.

- **Units are handled for you:** kJ vs J and °C vs K are converted automatically, and wrong dimensions are rejected with an explanation.
- **Numbers are fresh every time:** questions are templates with randomised, chemically realistic parameters, so answers can't be memorised.
- **Feedback looks at your route:** your answer is compared with the reference solution step by step, and recognises **known misconceptions** ("that's the pre-equilibrium result, but k₋₁ is not ≫ k₂ here").
- **One feed, with a filter:** All, Single questions, Multi-step (olympiad-length problems), Case studies (C3L6) and
  **Mechanisms** (below); each level offers the ones it covers.
- **Exam switch:** timed, with strict units and no automatic conversion, and only the harder questions (GCSE keeps them all).
- **Stoichiometry basics are always one tap away:** n = m/M, c = n/V, mole ratio, dilution, pV = nRT, N = nN_A, percentage yield, mass concentration.
- **A general ICE formula,** K = Π([X]₀ + νξ)^ν, for any reaction: set the stoichiometric coefficients with steppers.

### Mechanisms
Steady-state and pre-equilibrium results are **derived, not stored**. A small symbolic-algebra engine takes the elementary steps and does the rest:

1. You choose which intermediates are in steady state and which steps are fast pre-equilibria.
2. The engine writes and solves the equations, including mass balances, and squared intermediates such as radical termination.
3. It substitutes into the rate and lists the limiting cases.

There are 10 classic mechanisms, including Lindemann, Michaelis–Menten, competitive inhibition, 2NO + O₂, ozone, H₂ + I₂, Sₙ1 with a common ion, and radical polymerisation.

- **Pick the rate law:** choose from four options. The distractors are the classic mistakes.
- **Derive it:**
  - **Write the equations** from term chips, with feedback on each term ("step 2 uses up A*, so its term is negative").
  - **Solve by substitution,** one intermediate at a time.
  - **Choose the simplified rate law.**
- In the Blocks view, derivations are built on a canvas: wire rate terms into equations, solve, substitute, then press Check.
- A calculation's question is a block on the canvas (`ProblemBlock.tsx`), with a fixed dotted arrow from each of its numbers to that number's block. The numbers are tagged when the text is filled in (`fillText` in `src/engine/template.ts`).
- Both canvases have undo and redo (`flow/useHistory.tsx`): Ctrl+Z, Ctrl+Y or the buttons beside the zoom. A Check on a mechanism starts the history again.
- A canvas answered correctly is tidied into a flowchart (`src/features/flowchart/`), which can be saved as an image, with the student's name and the time.

### Learn
Lessons for each type of GCSE calculation (`src/features/calc/learn/`): Rad gives the steps while the student builds the answer in Blocks, then they do one like it alone.
The tab opens on a roadmap of the lessons, in sections, showing what is done and where to go on.

### Reagents
- **Conversions** (A-Level): choose the reagents and conditions that turn one organic compound into another.
- **Classify:** tap every role a reagent can play. Partial credit is given, and defensible extra roles are neither rewarded nor penalised.
- **Fast:** one tap, using a two-column grid of roles.
- **Will it react?:** decide which groups react, then pick the product from drawn structures.

72 reagents are included, each with roles, strength (pKaH or E°), typical uses, what it does *and does not* do, and common traps.

### Book
Two-minute pages, written originally for this app, with:

- KaTeX maths
- structures drawn from SMILES
- reaction schemes
- callouts ("Common trap", "Olympiad tip")
- links that open reagent cards and formulas
- 2–3 quick checks per page, which feed spaced repetition

9 pages are written and 36 more are outlined across physical, inorganic, organic and analytical chemistry. Two pages include the interactive mechanism tool.

### Progress
- **Overview:** streaks, items due today, and accuracy by section and topic.
- **Weak spots:** a list of your weakest topics, questions, reagents or formulas. Each opens a feed focused on just that.
- **Export and import:** move your progress between devices as JSON.

### Also
- **Rad**, the mascot (a free radical with one unpaired electron), gives a first-visit tour of Calculations and of Mechanisms.
- **Suggestions:** a speech-bubble button on every screen sends feedback to a small database. The owner, and accounts given that privilege, read it on `/inbox`.
- **Snow** (1 December to 6 January, `src/features/snow/`): settles on the tab bar and buttons, and is pushed about by the pointer. A mouse can roll the snow above the tab bar into balls and stack two or three into a snowman (`balls.ts`); double-clicking a ball breaks it up. Settings has a switch and sliders for it, and it is off by default for reduced motion. Rad wears a Santa hat for the season. The homepage has a Christmas card from 18 to 26 December.
- **Fireworks** (26 December to 4 January, homepage only, `src/features/fireworks/`): drawn behind the page, in place of the snow. A button under the footer turns them off, and they are off by default for reduced motion. A Happy New Year banner shows on the same days. The dates are in `season.ts`.
- **Demo** (`/demo`, not linked anywhere): a GCSE calculation, a reagent, a Book page and the site's totals, for showing people the app. It needs no account and saves nothing. The totals show only on a device where `/stats` has been unlocked.
- **Admin tab** (`/admin`): shown only to accounts given one of the tools below. A super admin chooses on `/admin/people` who can read suggestions, see stats, and review which levels, and on `/admin/users` filters every account and emails the ones they tick (`worker/users.ts`). The Worker checks each request.
- **Stats** (`/stats`, needs a privilege or the password): totals of students, the countries they chose, active students, minutes in the app and answers. The app reports each signed-in student's daily minutes in use (`src/features/account/usage.ts`); the Worker adds them up (`worker/stats.ts`) and never sends names or emails.
- **Review mode** (`/review`, needs review levels or the password) is for checking content accuracy:
  - **Calculations:** solve each question blind, then compare with the reference and its intermediate steps.
  - **Everything else:** work through a checklist of each claim.
  - **Notes:** export problems found as one markdown list.
- **Accessibility:** WCAG AA contrast in light and dark mode, screen-reader-readable maths, keyboard navigation, reduced-motion support. Lighthouse scores 100 for accessibility on every screen.

---

## How it was built

UnoffIChO was built with **[Claude Code](https://claude.com/claude-code)** in a series of reviewed phases. The author wrote the brief and reviewed every phase; Claude proposed the design and wrote the code, content drafts and tests.

| Phase | What |
| --- | --- |
| 1 | Scaffold: PWA shell, navigation, theming, data loading, local storage |
| 2 | Quantity, unit and dimension system; formula engine; numerical solver (unit-tested before any UI) |
| 3 | Calculations UI: chips, operations, feed, answer checking, error diagnosis |
| 4 | Approach, Multi-step and Exam modes; the rest of the formula library |
| 5 | Reagent classifier, Fast mode, "Will it react?" |
| 6 | Book framework (MDX) with sample pages and outlines |
| 7 | Spaced repetition, Progress, export/import, content review page |
| 8 | Accessibility, gestures, Playwright smoke tests, Lighthouse, deployment guide |
| Later | Derived (not stored) steady-state kinetics; the "Derive it" flow; general ICE formula; homepage; Rad and the tutorials; pinned Stoichiometry; suggestions; review mode |

Guiding rules throughout:

- **Original writing only:** no copied or closely paraphrased textbook text. The one exception is Past papers, which adapts IChO problems from a volume that allows it, with credit.
- **Accuracy over volume:** uncertain facts are marked `todoVerify` rather than guessed.
- **Nothing reviewed by default:** every content item starts with `reviewed: false` until a person has checked it.

---

## Running it

You need Node 24 or later.

```bash
npm install
npm run dev          # http://localhost:5173 (add -- --host to try it on a phone on the same Wi-Fi)
npm test             # unit tests (Vitest)
npm run e2e          # mobile smoke tests and accessibility checks (Playwright; builds first)
npm run build        # type-check app and Worker, then build to dist/
npx wrangler dev     # the built app plus the suggestions API and a local database, on :8787
```

On the dev server, `/review` opens without a password, and marking an item reviewed edits its source file. `/debug` is a formula explorer.

## Project layout

```
src/
  app/        shell, routes, theme, branding
  engine/     units and dimensions, formulas, numerical solver, question templates,
              answer checking, symbolic algebra and mechanism derivations
  data/       content: reagents (JSON), "Will it react?" items, question templates,
              mechanisms (TS), Book pages (MDX)
  features/   screens: home, calc, mechanisms, reagents, book, progress, feedback, review
  storage/    IndexedDB (Dexie), spaced repetition, export/import
  ui/         shared components: feed, sheets, KaTeX, structures, Rad, tutorial
worker/       Cloudflare Worker: pages, accounts, progress sync, suggestions and totals (D1)
scripts/      dev-only write-back used by review mode
tests/        unit tests          e2e/  Playwright smoke and accessibility tests
```

## Stack

- **App:** Vite, React and TypeScript, styled with Tailwind CSS.
- **Offline:** an installable PWA (vite-plugin-pwa / Workbox).
- **Storage:** IndexedDB via Dexie.
- **Maths and structures:** KaTeX for maths, SmilesDrawer for structures, MDX for the Book.
- **Data checks:** zod validates every data file.
- **Tests:** Vitest for units, Playwright and axe for browser and accessibility checks.
- **Hosting:** a Cloudflare Worker serves the static assets, plus a small API with a D1 database for accounts, progress and suggestions.

## Adding content

All content lives in data files, separate from the UI. You can add a question, reagent, mechanism or Book page without touching a component. **[CONTENT.md](CONTENT.md)** documents every format with a worked example.

The tests check that every data file is valid, every question generates sensible instances, and every formula and SMILES string works. They **cannot** check that the chemistry is right: that is what review mode is for.

## Deploying

See **[DEPLOY.md](DEPLOY.md)**. It covers Cloudflare (connect the GitHub repo; every push to `main` deploys), the custom domain, the suggestions database and the owner password.

## Privacy

Practice needs an account (email and password, or Google). The server stores the email, a display name only the student sees, a salted password hash or Google ID, the student's country and how they found the app, their progress (so it follows them between devices), which devices are signed in, and the minutes of use each day. The only cookie is the sign-in session; there are no adverts or third-party analytics. Students can delete their account and everything in it from Settings. Suggestions store their type, the message, an optional name and the page they were sent from. The public `/privacy` page explains this to students.

---

*UnoffIChO is an unofficial, independent study resource. Not affiliated with or endorsed by the International Chemistry Olympiad or its organisers.*
