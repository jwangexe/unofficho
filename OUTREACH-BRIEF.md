# UnoffIChO: briefing for a discussion on outreach and technical needs

I'm Yijun Wang, a 2026 IChO gold medallist and IOAI bronze medallist. I've built a free chemistry olympiad revision site, and I'd like your help thinking through two things:

1. **Outreach:** how to approach friends, former IChO participants and chemistry teachers for support (reviewing content, contributing, linking to the site, sharing it with students), and what to say to each group.
2. **Technical needs:** what the project needs next, which of those needs other people, and what order to tackle them in.

Everything below describes the project as of 4 November 2026.

---

## 1. What the project is

**UnoffIChO** ([unofficho.org](https://unofficho.org)) is a free, unofficial revision app for chemistry olympiads. It is designed for phones first and works offline once loaded.

- **Who it's for:** UK students working up the ladder from A-Level Chemistry to the Cambridge Chemistry Challenge Lower Sixth (C3L6), UK Chemistry Olympiad (UKChO) Round 1, UKChO Round 2, and the International Chemistry Olympiad (IChO). Students pick a level and only see material for that level, with optional warm-ups from easier levels.
- **What makes it different:**
  - In the **Calculations trainer**, students don't type a number. Given values appear as chips that carry units, and students build the answer by applying formulas and operations. The app then shows where the method went wrong, not just whether the answer is right.
  - Numbers are randomised, so every question is fresh.
  - Missed questions come back through spaced repetition.
- **Sections:**
  - **Calculations:** modes are Feed, Approach (plan the route before any numbers), Multi-step, Case studies (multi-part C3L6-style questions that share one context), Exam (timed), and Mechanisms (derive rate laws using the steady-state and pre-equilibrium approximations).
  - **Reagents:** classify reagents by their role, fast one-tap drills, and "Will it react?".
  - **Book:** two-to-four-minute revision pages with quick checks, including derivation pages that questions link to when they use a formula.
  - **Progress:** streaks, accuracy by topic, weak spots and items due for review.
  - **Public SEO pages:** a worked-example page for every question type (`/practice/...`) and a guide for each competition (`/guides/...`).
- **Privacy:** progress stays on the student's device; there are no accounts and no tracking. The only thing sent to a server is a suggestion, when a student chooses to send one.
- **Rules for content:** every problem is original (no copied past papers). Every new item is marked "unreviewed" until a person checks it, and the app shows that label beside it.
- **Independence:** the site is not affiliated with the IChO, the Royal Society of Chemistry, the University of Cambridge or any exam board, and says so on every page.

### Current content

| Content | Count | Reviewed |
| --- | --- | --- |
| Calculation question types (each generates unlimited variants) | 85, plus 4 case studies with 12 parts | 0 of 96 |
| By level (an item can belong to several) | A-Level 33 · C3L6 15 · UKChO R1 34 · UKChO R2 33 · IChO 49 | |
| Formulas in the library | 61 | 0 |
| Book pages | 9 written, 36 planned (stubs) | 0 of 9 |
| Reagents | 72 | 0 |
| "Will it react?" items | 12 | 0 |
| Mechanism (rate-law) problems | 10 | |

The calculations cover thermodynamics, kinetics, equilibrium, electrochemistry, stoichiometry and some "other" topics (solid state, spectroscopy-style calculations). Organic and inorganic chemistry appear through the reagent drills and the Book, not as calculations.

**The main point:** there is a lot of content, and none of it has been independently checked. That is the biggest risk to the site's credibility, and the clearest thing other people can help with.

### History and traction

- I started building on 31 October 2026, and there are about 25 commits so far. It's very new.
- It went live on unofficho.org in early November 2026, and was submitted to Google Search Console with a sitemap of 106 pages.
- There are no users yet beyond me, and no analytics (deliberately none so far).
- I built it with heavy use of Claude Code, so the code is consistent and well tested. But I'm the only maintainer, and there's no outside review of either the code or the chemistry.

---

## 2. Technical overview (for the technical-needs discussion)

**Stack:**
- Frontend: Vite, React 19, TypeScript, Tailwind CSS v4.
- Storage: Dexie (IndexedDB) for on-device progress.
- Content and testing: KaTeX for maths, MDX for Book pages, Vitest (643 unit tests) and Playwright (25 mobile end-to-end tests, including axe accessibility checks for WCAG 2.1 AA).
- PWA with a service worker, so the app works offline.

**Hosting:**
- A Cloudflare Worker serves the static files, plus one small API and a D1 database. The database only holds the suggestions inbox.
- A build-time pre-rendering step writes real HTML for each public page and the sitemap, so search engines see content.
- Deploys run `npx wrangler deploy` from my laptop.

**Content is plain data:**
- Book pages are MDX files; reagents and "Will it react?" items are JSON; formulas and questions are TypeScript.
- The repo has a `CONTENT.md` guide for contributors.
- Each item lists which levels it belongs to.

**Review workflow:**
- The site has a `/review` mode. On my dev server it marks items reviewed directly in the source files. On the live site it is protected by **one owner password**.
- Students can flag items and send suggestions; those land in an inbox only I can read.

### Known technical gaps

1. **No way for multiple reviewers to work in parallel.** Review mode has one shared password, with no per-reviewer accounts, record of who reviewed what, or comments. Before inviting teachers and former olympians to review, I need something like per-reviewer invite links, or a simple workflow based on GitHub pull requests or issues.
2. **No contributor setup.**
   - There is no licence (for the code or the content), no contributor agreement, and no CONTRIBUTING guide beyond `CONTENT.md`.
   - The repo `jwangexe/unofficho` may be private.
   - Before anyone contributes, I need to decide on licences, for example MIT for code and CC BY-NC-SA for content, and whether contributors are credited on the site.
3. **No continuous integration.** Tests only run on my machine, and there are no GitHub Actions. That has to change before other people send pull requests.
4. **Deploys are manual and depend on me.** Cloudflare's automatic Git build has been unreliable, timing out during setup. The project has a "bus factor" of one.
5. **Bundle size.** Two JavaScript chunks are 600 to 700 kB minified, which slows the first load on phones on school Wi-Fi. They could be split.
6. **No measure of usage.** If I want to show teachers it's being used, I need privacy-friendly, cookieless analytics (for example Cloudflare Web Analytics), and the privacy text would need updating to match.
7. **Progress is stored on one device only.** There's export and import, but no sync. Teachers may ask for class or group features; that would mean accounts, which conflicts with the no-data design.
8. **School web filters.** My own school network runs Securly. New domains are sometimes uncategorised or blocked by school filters, so the site may need categorising as "Education" with the main filter vendors.
9. **Content-engine coverage.** There are no organic-synthesis or spectroscopy-interpretation question types, which IChO and Round 2 lean on heavily. These would need new question formats, not just more data.
10. **A content bug.** "Give its units" questions currently show the answer's unit in the prompt, which gives it away.

---

## 3. People I could approach

- **Friends and fellow olympiad students** (current UKChO, C3L6 and IChO students). They can:
  - beta-test on their phones
  - report confusing questions and bugs
  - share the site in group chats and on olympiad Discord servers or forums
- **Former IChO, UKChO Round 2 and other olympiad participants.** Many are now chemistry undergraduates or postgraduates, some in other countries. They are the best placed to:
  - review problems for accuracy and level
  - write Book pages and new problems
  - mentor, and lend credibility (for example "reviewed by…")
- **Chemistry teachers** at my school and others. They can:
  - review A-Level and C3L6 content
  - recommend the site to students preparing for C3L6 and UKChO Round 1
  - link to it from school enrichment pages
  - give feedback on whether it fits how they teach
- **Possibly** university outreach people, olympiad training programmes, or the organisers of the competitions. I have to be careful not to imply endorsement; the site is explicitly unofficial.

### Constraints and sensitivities

- I'm a school student, so my time is limited (exams and applications), and I need to come across as credible but not pushy.
- The site must stay **unofficial and independent**. Approaching official bodies (the RSC, or the people behind C3L6 or the IChO) needs care: asking for a link or feedback is fine, but suggesting it's endorsed is not.
- **All content must be original.** I need to make sure contributors don't paste past-paper questions or textbook text.
- **Privacy is a selling point** (no accounts, no tracking), and I'd like to keep it.
- I'd like contributors to be credited properly, and I need to decide how to handle reviewers' names on the site (consent, how they're displayed).

---

## 4. What I'd like from this discussion

1. **An outreach plan:** who to contact first, in what order, through which channels (personal message, email, Discord, the alumni network), and what to ask each group for. It should be specific and small ("review 5 questions at your level" rather than "help with the site").
2. **Draft messages** for:
   - (a) friends and fellow olympiad students
   - (b) former IChO and UKChO participants I know personally or only slightly
   - (c) my own chemistry teacher
   - (d) a teacher at another school I don't know
   - (e) optionally, an official body, asking only for feedback or a link, without implying endorsement
3. **The reviewer workflow:** what I should have in place before anyone reviews, so their time isn't wasted. For example, a simple review form or GitHub issue template, a short reviewer guide, how to credit reviewers, and which content to prioritise (I think A-Level and UKChO Round 1 first, since they have the most students).
4. **Priorities among the technical gaps above:** which to fix before outreach (probably licence, contributor guide, CI and a multi-reviewer workflow), which can wait, and which I could hand to a technically minded friend.
5. **Pitfalls to avoid:** for example, sounding like spam, over-promising, credibility problems with unreviewed content, data protection when collecting reviewers' names and emails, and safeguarding if under-18 students contribute.
6. **How to measure** whether outreach is working, without compromising the no-tracking promise.
