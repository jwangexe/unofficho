/**
 * Every past IChO paper at once, for Review and the tests only: together they are over a megabyte. Calculations and
 * Progress list them from catalogue.ts, and Calculations loads the ones it shows a year at a time with load.ts.
 * After changing a paper, run node scripts/paper-catalogue.ts
 */
import type { PaperProblem } from '@/engine/paper';
import type { CalcTemplate } from '@/engine/template';
import { calcTemplateById } from '..';
import icho1968 from './icho-1968';
import icho1969 from './icho-1969';
import icho1970 from './icho-1970';
import icho1972 from './icho-1972';
import icho1973 from './icho-1973';
import icho1974 from './icho-1974';
import icho1975 from './icho-1975';
import icho1976 from './icho-1976';
import icho1977 from './icho-1977';
import icho1978 from './icho-1978';
import icho1979 from './icho-1979';
import icho1980 from './icho-1980';
import icho1981 from './icho-1981';
import icho1982 from './icho-1982';
import icho1983 from './icho-1983';
import icho1984 from './icho-1984';
import icho1985 from './icho-1985';
import icho1986 from './icho-1986';
import icho1987 from './icho-1987';
import icho1988 from './icho-1988';
import icho1989 from './icho-1989';
import icho1990 from './icho-1990';
import icho1991 from './icho-1991';
import icho1992 from './icho-1992';
import icho1993 from './icho-1993';
import icho1994 from './icho-1994';
import icho1995 from './icho-1995';
import icho1996 from './icho-1996';
import icho1997 from './icho-1997';
import icho1998 from './icho-1998';
import icho1999 from './icho-1999';
import icho2000 from './icho-2000';
import icho2001 from './icho-2001';
import icho2002 from './icho-2002';
import icho2003 from './icho-2003';
import icho2004 from './icho-2004';
import icho2005 from './icho-2005';
import icho2006 from './icho-2006';
import icho2007 from './icho-2007';
import icho2008 from './icho-2008';
import icho2009 from './icho-2009';
import icho2010 from './icho-2010';
import icho2011 from './icho-2011';
import icho2012 from './icho-2012';
import icho2013 from './icho-2013';
import icho2019 from './icho-2019';
import icho2020 from './icho-2020';
import icho2021 from './icho-2021';
import icho2022 from './icho-2022';
import icho2023 from './icho-2023';

/** Newest first, and in the paper's order. */
export const PAPERS: readonly PaperProblem[] = [
  ...icho2023,
  ...icho2022,
  ...icho2021,
  ...icho2020,
  ...icho2019,
  ...icho2013,
  ...icho2012,
  ...icho2011,
  ...icho2010,
  ...icho2009,
  ...icho2008,
  ...icho2007,
  ...icho2006,
  ...icho2005,
  ...icho2004,
  ...icho2003,
  ...icho2002,
  ...icho2001,
  ...icho2000,
  ...icho1999,
  ...icho1998,
  ...icho1997,
  ...icho1996,
  ...icho1995,
  ...icho1994,
  ...icho1993,
  ...icho1992,
  ...icho1991,
  ...icho1990,
  ...icho1989,
  ...icho1988,
  ...icho1987,
  ...icho1986,
  ...icho1985,
  ...icho1984,
  ...icho1983,
  ...icho1982,
  ...icho1981,
  ...icho1980,
  ...icho1979,
  ...icho1978,
  ...icho1977,
  ...icho1976,
  ...icho1975,
  ...icho1974,
  ...icho1973,
  ...icho1972,
  ...icho1970,
  ...icho1969,
  ...icho1968,
];

/** Every past-paper task: like case parts, questions in their own right, kept out of the feed. */
export const PAPER_TASKS: readonly CalcTemplate[] = PAPERS.flatMap((p) => p.tasks);

/** Every question there is, by id: an answer in a student's progress may be to any of them. */
export const templateById: ReadonlyMap<string, CalcTemplate> = new Map([
  ...calcTemplateById,
  ...PAPER_TASKS.map((t) => [t.id, t] as const),
]);
