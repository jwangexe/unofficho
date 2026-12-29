/**
 * The "What's new" page (/changelog). Add each new entry at the top: newest first.
 * `version`: raise the second number for a big update (1.3), or add to the third for anything smaller (1.2.1). Entries
 * released together share one. The top entry's is the app's version, shown on the About page; package.json has the same
 * number, always in three parts (1.3.0).
 * `date` is YYYY-MM-DD; `text` is one or two plain sentences. A major update also has a `title`, and `items`, shown as a
 * bulleted list under the text: delete, reorder or reword them freely.
 */
export interface ChangelogEntry {
  version: string;
  date: string;
  title?: string;
  text: string;
  items?: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.4.2',
    date: '2026-12-29',
    text: 'Happy New Year! The homepage has fireworks until 4 January. You can turn them off at the bottom of the page.',
  },
  {
    version: '1.4.1',
    date: '2026-12-27',
    text: 'Learn opens on a roadmap of the lessons, showing what you’ve done and where to go next.',
  },
  {
    version: '1.4',
    date: '2026-12-27',
    title: 'Learn and past papers',
    text: 'Step-by-step lessons for every type of GCSE calculation, and calculations from past IChO papers.',
    items: [
      'Past papers are at IChO level: 1968 to 2013, and 2019 to 2023.',
      'Progress has a GCSE map of what you know and what to work on next.',
      'A wrong GCSE answer now says what kind of mistake it was.',
      'Every calculation has a periodic table.',
      'Conversions, a new Reagents mode for A-Level.',
      'The app is also in Chinese, French and Spanish.',
      'Teachers can print GCSE worksheets, with answers.',
      'Blocks can be joined from the keyboard.',
      'Fairer marking when you round your working to 3 figures.',
    ],
  },
  {
    version: '1.3',
    date: '2026-12-22',
    title: 'GCSE',
    text: 'GCSE and IGCSE Chemistry calculations. Pick your exam board to see only what’s on your course.',
  },
  {
    version: '1.2',
    date: '2026-12-22',
    title: 'Blocks',
    text: 'Solve calculations by joining blocks with arrows.',
    items: [
      'Save your finished working as an image.',
      'Derive rate laws the same way.',
      'Kc and Kp have no units at UKChO Round 2 and IChO.',
      'All questions are now in one feed, with a filter and an Exam switch. Approach mode is gone.',
      'Sign in to keep your progress on all your devices.',
    ],
  },
  {
    version: '1.1.4',
    date: '2026-11-05',
    text: 'Calculations: tables and formulas now open right under the question, and the chips stay pinned at the top as you scroll.',
  },
  { version: '1.1.3', date: '2026-11-04', text: 'Guides to each competition, and a worked example for every question type.' },
  { version: '1.1.2', date: '2026-11-03', text: 'Kc and Kp with units for A-Level, and a Book page on Kc, Kp and the unitless K.' },
  { version: '1.1.2', date: '2026-11-03', text: 'First batches of UKChO Round 1 and Round 2 questions, and C3L6 case studies.' },
  { version: '1.1.2', date: '2026-11-03', text: 'Levels: pick A-Level, C3L6, UKChO or IChO, with a short placement quiz.' },
  { version: '1.1.1', date: '2026-11-01', text: 'Send a suggestion from the speech-bubble button at the top of every page.' },
  { version: '1.1.0', date: '2026-10-31', text: 'Rad joins, with first-visit tours of Calculations and Mechanisms.' },
  { version: '1.1.0', date: '2026-10-31', text: 'UnoffIChO launches: the Book, the reagent drill and the Calculations trainer.' },
];

/** The version in use: the newest entry's. */
export const VERSION = CHANGELOG[0]!.version;
