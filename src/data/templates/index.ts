import { isFormulaNode } from '@/engine/graph';
import type { CalcTemplate } from '@/engine/template';
import { alevelAmountTemplates } from './alevel-amount';
import { c3l6Cases } from './c3l6-cases';
import { ukcho1Batch1Templates } from './ukcho1-batch1';
import { ukcho2Batch1Templates } from './ukcho2-batch1';
import icho1968 from './papers/icho-1968';
import icho1969 from './papers/icho-1969';
import icho1970 from './papers/icho-1970';
import icho1972 from './papers/icho-1972';
import icho1973 from './papers/icho-1973';
import icho1974 from './papers/icho-1974';
import icho1975 from './papers/icho-1975';
import icho1976 from './papers/icho-1976';
import icho1977 from './papers/icho-1977';
import icho1978 from './papers/icho-1978';
import icho1979 from './papers/icho-1979';
import icho1980 from './papers/icho-1980';
import icho1981 from './papers/icho-1981';
import icho1982 from './papers/icho-1982';
import icho1983 from './papers/icho-1983';
import icho1984 from './papers/icho-1984';
import icho1985 from './papers/icho-1985';
import icho1986 from './papers/icho-1986';
import icho1987 from './papers/icho-1987';
import icho1988 from './papers/icho-1988';
import icho2019 from './papers/icho-2019';
import icho2020 from './papers/icho-2020';
import icho2021 from './papers/icho-2021';
import icho2022 from './papers/icho-2022';
import icho2023 from './papers/icho-2023';
import type { PaperProblem } from '@/engine/paper';
import type { CaseStudy } from '@/engine/caseStudy';
import { alevelEnergeticsTemplates } from './alevel-energetics';
import { alevelEquilibriumTemplates } from './alevel-equilibrium';
import { electroTemplates } from './electro';
import { equilibriumTemplates } from './equilibrium';
import { gcseTemplates } from './gcse';
import { kineticsTemplates } from './kinetics';
import { kineticsTemplates2 } from './kinetics2';
import { moreTemplates } from './more';
import { problems } from './problems';
import { thermoTemplates } from './thermo';

/** Single- and two-step parameterised questions for feed mode. */
export const CALC_TEMPLATES: readonly CalcTemplate[] = [
  ...thermoTemplates,
  ...kineticsTemplates,
  ...kineticsTemplates2,
  ...equilibriumTemplates,
  ...electroTemplates,
  ...moreTemplates,
  ...alevelEnergeticsTemplates,
  ...alevelAmountTemplates,
  ...alevelEquilibriumTemplates,
  ...ukcho1Batch1Templates,
  ...ukcho2Batch1Templates,
  ...gcseTemplates,
];

/** Hand-authored olympiad-style problems (4–8 operations) for multi-step mode. */
export const PROBLEMS: readonly CalcTemplate[] = problems;

export const ALL_TEMPLATES: readonly CalcTemplate[] = [...CALC_TEMPLATES, ...PROBLEMS];

/** Case studies (a stem and linked parts) for the Case studies mode. */
export const CASE_STUDIES: readonly CaseStudy[] = c3l6Cases;
/** Every case-study part: questions in their own right (progress, review), but only dealt as a case. */
export const CASE_PARTS: readonly CalcTemplate[] = CASE_STUDIES.flatMap((c) => c.parts);

/** Past IChO papers, newest first and in the paper's order, for the Past papers mode. */
export const PAPERS: readonly PaperProblem[] = [
  ...icho2023,
  ...icho2022,
  ...icho2021,
  ...icho2020,
  ...icho2019,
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

export const calcTemplateById = new Map([...ALL_TEMPLATES, ...CASE_PARTS, ...PAPER_TASKS].map((t) => [t.id, t]));

/** Formula ids used by a template's reference solution. */
export const templateFormulas = (t: CalcTemplate) => [...new Set(t.reference.filter(isFormulaNode).map((n) => n.formula))];
