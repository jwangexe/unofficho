# GCSE level with an exam board picker

Status: approved 2026-12-22.

## Why

UnoffIChO starts at A-Level. GCSE and IGCSE students meet moles, titrations and energy calculations earlier, and each
exam board asks for a different set at each tier. A GCSE level should show students only the calculations on their own
course.

## Decisions (the author's)

- **One GCSE level,** below A-Level, covering GCSE and IGCSE.
- **Filtered by exam board,** not by general switches.

## Approaches considered

- **Exam board picker (chosen).** Exact for each student. It has to be kept up to date, and England's content changes for
  teaching from September 2029.
- **Three switches** (Higher, separate Chemistry, IGCSE extras). Simpler and names no board, but only a close match,
  because boards tier some topics differently.
- **Separate GCSE and IGCSE levels.** Adds a rung to the ladder without making either one exact.

Points marked *(my call)* below were not discussed. Change any of them.

## What a student sees

GCSE is the first card in the level picker. Choosing it opens the course choice under the card:

```
GCSE                                   ▂
GCSE and IGCSE Chemistry
  Exam board   [ AQA                 ▾ ]
  Tier         ( Foundation | Higher )
  Course       ( Combined   | Chemistry )
```

- **Tier** shows only for boards with tiers. Cambridge calls them Core and Extended, so the control does too.
- **Course** shows only where the specification marks Chemistry-only content: AQA, Edexcel, both OCR
  courses and Edexcel IGCSE.
- **"Not sure"** is the first option and the default. It deals every GCSE question. *(my call)*
- The same controls appear in the level sheet and in Settings, so the course can be changed later. The Calculations header
  gains no new control, so it still fits at 320 px. *(my call)*
- Changing board keeps the tier and course where the new board has them; otherwise they go to Higher and Chemistry.

## What each course includes

F = every tier. H = Higher (or Extended) only. S = Chemistry only, not Combined. HS = Higher tier Chemistry only.
H/S = Higher tier, or Chemistry at either tier. – = not listed as a calculation.

| Calculation | AQA | Edexcel | OCR A | OCR B | Eduqas | WJEC Double | WJEC Chem | CCEA | Cambridge | Edexcel IGCSE | OxfordAQA |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Formula mass | F | F | F | F | F | F | F | F | F | F | F |
| Atomic mass from isotopes | F | H | – | – | – | – | H | F | H | F | – |
| Percentage by mass | F | – | – | – | – | F | F | F | H | – | F |
| Moles and mass | H | H | H | H | H | H | H | F | H | F | F |
| Number of particles | H | H | H | H | H | – | H | – | H | – | F |
| Empirical formula from masses | – | F | – | – | H | H | H | H | H | F | F |
| Molecular formula | – | F | – | – | – | – | – | – | H | F | F |
| Reacting masses | H | F | H/S | H | H | H | H | H | F | F | F |
| Limiting reactant | H | H | H | H | H | – | – | H | H | – | – |
| Balancing from masses | H | H | H | H | H | – | – | – | – | – | – |
| Concentration, g/dm³ | F | F | H | H | H | – | – | H | H | – | F |
| Concentration, mol/dm³ | HS | HS | HS | H | H | – | H | H | H | S | F |
| Titration | HS | HS | HS | HS | H | – | H | H | H | S | F |
| Gas volume, 24 dm³ | HS | HS | HS | HS | H | – | – | H | H | S | F |
| Percentage yield | S | S | S | S | F | – | F | F | H | F | – |
| Atom economy | S | S | S | S | F | – | – | F | – | – | – |
| Bond energies | H | H | H | H | H | F | F | F | H | S | F |
| Mean rate | F | F | F | F | F | H | H | – | – | – | F |
| Rate as 1 ÷ time | – | – | – | – | – | – | – | F | – | – | – |
| Rf value | F | F | F | F | F | F | F | F | H | F | F |
| Heat, Q = mcΔT | – | – | – | – | – | – | – | – | – | F | F |
| Molar enthalpy change | – | – | – | – | – | – | – | – | – | F | – |
| Water of crystallisation | – | – | – | – | F | – | – | F | – | F | – |
| Percentage purity | – | – | – | – | – | – | – | – | H | – | – |
| Solubility, g per 100 g | – | – | – | – | – | – | – | F | – | S | – |

To check before launch:

- **OCR A (Gateway)** was read from the J248 specification (version 4.0, August 2026). Reacting masses are Higher tier (C3.1l),
  but Chemistry students at either tier also work out a theoretical mass (C5.1g), hence H/S. Empirical formulas come from
  numbers of atoms, not masses.
- **Limiting reactant:** AQA, Edexcel, OCR and Eduqas ask students to *explain* it, not explicitly to calculate it. It is
  included because reacting-mass questions need it.
- **CCEA:** the percentage of water is on both tiers, but finding x in ·xH₂O is Higher only. CCEA defines rate as 1 / time, so that is its
  own type and no other board sees it.
- **Eduqas:** water of crystallisation appears only as a required practical.
- **Cambridge Core:** reacting masses are simple proportion, with no moles.
- **Edexcel IGCSE, solubility:** the specification asks for the unit and solubility curves, not explicitly a calculation.
- **OxfordAQA:** some content is Chemistry only, but the text does not show clearly which, so it has no Course control.
- **WJEC:** the Double Award is taught from 2026, so both WJEC courses are listed. Check when the last exams for the older GCSE Chemistry are, then remove it.

Not included for any board: pV = nRT, pH logarithms, Kc and electrolysis charge. Counting subatomic particles, the tenfold
pH rule and surface area to volume ratios are left for later.

## Questions and formulas

- **About 35 original questions,** at least one per row of the table, all `reviewed: false`. Each names its calculation
  type (`skill`), and the board table decides who sees it. A question needing two types shows only if both are on the course.
- **Ten new formulas:** gas volume, atom economy, percentage by mass, concentration in g/dm³, Rf, mean rate, rate as 1 / time,
  molar enthalpy change, percentage purity and solubility. The formula list at GCSE follows the course too.
- **Sums and ratios** (formula mass, isotopes, bond energies, empirical and molecular formulas) use the existing
  arithmetic blocks, so students still do the method. An empirical formula question asks for one number, such as the
  number of hydrogen atoms, as the A-Level ones do.
- **Mr** is unitless at GCSE, but the engine's unit checks need g/mol. The label says Mr and the value shows g/mol.
  *(my call)*

## The rest of the app *(my calls)*

- **Warm-ups:** GCSE questions are dealt as easier questions at A-Level only, not to olympiad students.
- **Placement quiz:** gains a GCSE question, so it has six. GCSE is the result when nothing is answered correctly.
- **"Skip"** still chooses UKChO Round 1.
- **Exam:** 90 seconds a question, with strict units. GCSE Chemistry has no formula sheet, so the formulas and tables are
  hidden and only arithmetic is left, with typed numbers and the Avogadro constant.
- **Reagents:** the tab says it starts at A-Level.
- **Book:** no GCSE pages yet, so it says so and offers the A-Level pages.
- **Guide:** a public "GCSE and IGCSE Chemistry calculations" page, like the other levels' guides.
- **Exam board names** appear only as plain text in the picker and the guide. The footer disclaimer already says the site
  is not affiliated with any exam board. A-Level still names none.
- **Storage:** the course is one row in the `settings` table, so it exports and syncs as it is. The Privacy page already
  covers "your level and your settings".
- **Author's copy:** the picker blurb and the What's new entry get a placeholder for the author to reword.

## Where it goes

- `src/data/levels/gcse.ts`: the level. `src/data/levels/courses.ts`: the table above as data, one entry per board.
- `src/data/levels/{types,index,pool}.ts`: the new level id, and the course as part of choosing questions.
- `src/data/templates/gcse.ts`: the questions. `src/engine/formulas/stoich.ts` and neighbours: the formulas.
- `src/features/level/`: course controls, store, placement. `src/features/guides/guides.ts`: the guide.

## How we know it works

- A test checks the course data against a copy of the table above, for every board, tier and course.
- Every calculation type has at least one question, and every course that can be chosen has enough to avoid repeats.
- No question at a course needs a formula or type outside that course.
- The existing tests, type-check and e2e pass, with the picker checked at 320 px and 375 px and by axe.
- Existing students keep their level and progress, and olympiad levels deal exactly the questions they do now.

## Not in this version

GCSE Book pages, reagents, case studies, Cambridge O Level, and boards' own Combined Science specifications beyond the
Chemistry-only marks above.
