# UnoffIChO

A phone-first, unofficial chemistry olympiad revision PWA (GCSE, A-Level, C3L6, UKChO, IChO) at unofficho.org.
Vite, React 19, TypeScript, Tailwind v4, Dexie (IndexedDB), KaTeX and MDX, served by a Cloudflare Worker.
[README.md](README.md) explains the app and the layout, [CONTENT.md](CONTENT.md) how to write each kind of content,
and [DEPLOY.md](DEPLOY.md) how it is deployed.

## Commands

- `npm run dev`: dev server on port 5173 (`.claude/launch.json` has it as "dev").
- `npm test`: Vitest unit tests (`tests/`).
- `npm run e2e`: Playwright, including axe accessibility checks (`e2e/smoke.spec.ts`). It builds and serves the app itself.
- `npm run build`: type-checks the app and the Worker, builds, then pre-renders the public pages (`scripts/prerender.ts`).
- Format only the files you touch: `npx prettier --single-quote --print-width 140 --write <files>`. Some files were never
  formatted; do not reformat files you did not otherwise change.

Before saying a change is done, run `npm test`, `npm run typecheck`, and `npm run e2e` when the UI changed. All must pass.

## Rules

- **Content is original**, with one exception: past IChO problems from 1968 to 2013 and 2019 to 2023, in
  `src/data/templates/papers/`, adapted from Volumes 1, 2, 3 and 5 with their credit lines (`paperCredit`); see CONTENT.md. Never copy or closely paraphrase textbooks or other papers,
  and add no other IChO year without permission. Every new item gets
  `reviewed: false`; only the author marks items reviewed (the `/review` page). See CONTENT.md.
- **British English** in all copy: practise (verb), organiser, colour, neutralise. `tests/spelling.test.ts` checks the
  pre-rendered pages and `src/data`, `src/content`.
- **Phone first.** Check layouts at 375 px (and 320 px for the level picker). Tap targets are at least 44 px.
- **The author writes the voice.** Copy the author rewrites lives in `src/app/brand.ts` (intro, byline, disclaimer),
  `src/content/copy.ts` (level blurbs) and `src/data/changelog.ts` (What's new, newest first). Do not reword these
  unasked; new user-facing text elsewhere is fine, kept short and plain.
- **One disclaimer, footer only** (`DISCLAIMER` in brand.ts, shown by `src/ui/Footer.tsx`). Do not add it to cards.
- **Commit, push and deploy only when asked.** Deploying is `npm run build && npx wrangler deploy` and needs the
  author's Cloudflare login, so a cloud session cannot deploy; push a branch or open a PR instead.

## Things that are easy to break

- **Languages:** wrap interface text in `tr('…')` (`rich` if it has elements in it) and add it to all four files in `src/i18n/`;
  `tests/i18n.test.ts` fails otherwise. The English is the key, so rewording it means changing the key there too.
  Content in `src/data` and the author's own pages stay in English.
- **Theme:** tokens are CSS variables in `src/index.css`. The light block (`:root, [data-theme='light']`) must stay
  before the dark one, or dark mode stops working. The first visit follows the system theme; `src/app/theme.ts` and
  the boot script in `index.html` must agree, including the `theme-color` values.
- **Pages share one scroller** (`<main>` in `src/app/Layout.tsx`), reset to the top on each route change.
- **`useEffect` must not return a Promise.** `element.scrollTo()` returns one in newer Chrome; use a block body.
- **Quantity chips are exactly 44 px tall** (`ChipButton.tsx`); the pinned chip strip in `QuestionCard.tsx`
  assumes it (`STRIP_HEIGHT`). A chip's accessible name is its own text, so the visible and spoken text match (axe checks this).
- **New public page:** add it to `TITLES` and `STATIC_PAGES` in `src/app/seo.ts` and render it in `src/prerender.tsx`.
  `tests/seo.test.ts` needs over 300 characters of text on each pre-rendered page.
- **New client-only route** (drawn in the browser, no pre-rendered file): add it to `APP_ROUTE` in `worker/pages.ts`,
  or the Worker answers it with a 404 when opened directly.
- **The level picker** covers only the routes in `PICKER` in `Layout.tsx`; first-run hints and tours never show while it is open.
- **GCSE courses:** `src/data/levels/courses.ts` says which calculations each exam board, tier and course has. Every GCSE
  question lists the `skills` it needs, and shows only on courses with all of them. `tests/gcse.test.ts` holds a copy of the table.
- **Periodic table:** element masses live in `src/engine/elements.ts`, rounded by level. Questions must not state an Ar or Mr
  that the table gives (`masses` in CONTENT.md); `tests/elements.test.ts` checks it.
- **Accounts:** Learn, Calculations, Reagents, Progress and Settings need sign-in (`ACCOUNT_ROUTE` in
  `src/features/account/store.ts`, wrapped with `RequireAccount` in `App.tsx`); public pages must stay readable signed out.
  Progress still lives in IndexedDB and syncs as a whole through `src/features/account/sync.ts`, which reuses the
  export format: a new Dexie table must be added to the export, or it will not sync. Anything new stored about a
  student must be added to the /privacy page (`src/features/about/Privacy.tsx`).
- **Admin tab:** `/admin` and its tools show by `src/features/admin/access.ts`, but only the Worker's checks protect anything
  (`requireOwner` in `worker/index.ts`). A new tool needs a name in `worker/privileges.ts` and its own check there. Never put a
  person's email in the code.
- **Fonts** are self-hosted subsets in `src/fonts/` (see its README); a new symbol in headings or chip values may need re-subsetting.
