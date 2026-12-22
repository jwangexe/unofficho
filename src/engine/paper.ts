/**
 * Past IChO papers: a problem's opening text (the stem), then its calculation tasks. Each task is an ordinary question
 * template with the paper's own fixed numbers, so it works on the Blocks canvas, in progress and in review like any other.
 * Unlike a case study, every task carries only the data it needs, and an earlier result it relies on is given as data.
 */
import { partLetter } from './caseStudy';
import type { GraphNode } from './graph';
import type { CalcTemplate, GivenSpec, Misconception, ParamSpec, Tolerance } from './template';
import type { QKind } from './quantity';

/** One value from the paper. `sig` is the number of significant figures printed there. */
export interface PaperDatum {
  label: string;
  value: number;
  unit: string;
  sig: number;
  kind?: QKind;
}

export interface PaperTask {
  /** "icho-2022-5-4": the year, then the task number. Never changes once published: progress is stored against it. */
  id: string;
  /** The number in the paper, "5.4"; one that asks for two values is split: "3.2a", "3.2b". */
  task: string;
  title: string;
  /** Calculation topic, when it is not the problem's. */
  topic?: string;
  difficulty: 1 | 2 | 3;
  data: Record<string, PaperDatum>;
  /** From the periodic table, as in CalcTemplate.masses. */
  masses?: Record<string, string>;
  /** The paper's words leading up to this task, and the task itself, with {key} for each value in `data`. */
  text: string;
  reference: GraphNode[];
  answer: { node: string; label: string; unit: string };
  /** Relative, 0.02 unless set: the official answers are often rounded along the way. */
  tolerance?: Tolerance;
  misconceptions?: Misconception[];
  explanation: string;
  reviewed: boolean;
  /** The answer in the official solution, in `answer.unit`. Ours must agree to within `within` (2% unless set). */
  official: { value: number; within?: number; note?: string };
}

export interface PaperProblemDef {
  year: number;
  /** The problem's number in the theoretical paper. */
  number: number;
  title: string;
  topic: string;
  /** The stem, shown with every task. It has no {placeholders}: numbers belong to the tasks. */
  intro: string;
  tasks: PaperTask[];
}

export interface PaperProblem {
  /** "icho-2022-5" */
  id: string;
  year: number;
  number: number;
  title: string;
  tasks: CalcTemplate[];
  official: Record<string, PaperTask['official']>;
}

/** Where a task comes from, for its heading and credit line. */
export interface PaperRef {
  year: number;
  problem: number;
  task: string;
}

export const OLYMPIADS: Record<number, { ordinal: string; place: string }> = {
  2019: { ordinal: '51st', place: 'Paris, France' },
  2020: { ordinal: '52nd', place: 'Istanbul, Turkey (remote)' },
  2021: { ordinal: '53rd', place: 'Osaka, Japan (remote)' },
  2022: { ordinal: '54th', place: 'Tianjin, China (remote)' },
  2023: { ordinal: '55th', place: 'Zurich, Switzerland' },
};

/** The credit Volume 5 asks for, shown with every task. */
export const PAPER_CREDIT =
  'Adapted from “The Competition Problems from the International Chemistry Olympiads, Series 5”, IChO International Information Center, Bratislava, 2026.';

/** The line above a question's stem: which problem or case it belongs to. */
export function stemHeading(t: CalcTemplate): string {
  if (t.paper) return `IChO ${t.paper.year}, Problem ${t.paper.problem}: ${t.caseStudy!.title} · task ${t.paper.task}`;
  return t.caseStudy ? `Case study: ${t.caseStudy.title} · part (${partLetter(t.caseStudy.part)}) of ${t.caseStudy.parts}` : '';
}

/** Turn a problem from a paper into its question templates. */
export function definePaperProblem(p: PaperProblemDef): PaperProblem {
  const id = `icho-${p.year}-${p.number}`;
  return {
    id,
    year: p.year,
    number: p.number,
    title: p.title,
    official: Object.fromEntries(p.tasks.map((t) => [t.id, t.official])),
    tasks: p.tasks.map((t, i): CalcTemplate => {
      const params = Object.fromEntries(
        Object.entries(t.data).map(([k, d]): [string, ParamSpec] => [
          k,
          { unit: d.unit, choices: [d.value], sig: d.sig, ...(d.kind && { kind: d.kind }) },
        ]),
      );
      const given = Object.entries(t.data).map(([key, d]): GivenSpec => ({ key, label: d.label, from: `p.${key}` }));
      return {
        id: t.id,
        topic: t.topic ?? p.topic,
        title: `IChO ${p.year}, ${t.task}: ${t.title}`,
        difficulty: t.difficulty,
        params,
        given,
        ...(t.masses && { masses: t.masses }),
        reference: t.reference,
        answer: t.answer,
        tolerance: t.tolerance ?? 0.02,
        ...(t.misconceptions && { misconceptions: t.misconceptions }),
        wordings: [t.text],
        approachText: `${p.title}: ${t.title}`,
        explanation: t.explanation,
        reviewed: t.reviewed,
        levels: ['icho'],
        caseStudy: { id, title: p.title, intro: p.intro, part: i + 1, parts: p.tasks.length },
        paper: { year: p.year, problem: p.number, task: t.task },
      };
    }),
  };
}
