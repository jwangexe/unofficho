/**
 * Past IChO papers: a problem's opening text (the stem), then its calculation tasks. Each task is an ordinary question
 * template with the paper's own fixed numbers, so it works on the Blocks canvas, in progress and in review like any other.
 * Unlike a case study, every task carries only the data it needs, and an earlier result it relies on is given as data.
 */
import { tr } from '@/i18n';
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
  /** `decimals`: the decimal places the task asks for, if it says. */
  answer: { node: string; label: string; unit: string; decimals?: number };
  /** Relative, 0.02 unless set: the official answers are often rounded along the way. */
  tolerance?: Tolerance;
  misconceptions?: Misconception[];
  accept?: CalcTemplate['accept'];
  explanation: string;
  reviewed: boolean;
  /**
   * The answer in the official solution, in `answer.unit`. Ours must agree to within `within` (2% unless set). Where the
   * only fault is a misplaced power of ten, this is the corrected value, and `note` says what was printed.
   */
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
  1968: { ordinal: '1st', place: 'Prague, Czechoslovakia' },
  1969: { ordinal: '2nd', place: 'Katowice, Poland' },
  1970: { ordinal: '3rd', place: 'Budapest, Hungary' },
  1972: { ordinal: '4th', place: 'Moscow, Soviet Union' },
  1973: { ordinal: '5th', place: 'Sofia, Bulgaria' },
  1974: { ordinal: '6th', place: 'Bucharest, Romania' },
  1975: { ordinal: '7th', place: 'Veszprém, Hungary' },
  1976: { ordinal: '8th', place: 'Halle, East Germany' },
  1977: { ordinal: '9th', place: 'Bratislava, Czechoslovakia' },
  1978: { ordinal: '10th', place: 'Toruń, Poland' },
  1979: { ordinal: '11th', place: 'Leningrad, Soviet Union' },
  1980: { ordinal: '12th', place: 'Linz, Austria' },
  1981: { ordinal: '13th', place: 'Burgas, Bulgaria' },
  1982: { ordinal: '14th', place: 'Stockholm, Sweden' },
  1983: { ordinal: '15th', place: 'Timișoara, Romania' },
  1984: { ordinal: '16th', place: 'Frankfurt am Main, West Germany' },
  1985: { ordinal: '17th', place: 'Bratislava, Czechoslovakia' },
  1986: { ordinal: '18th', place: 'Leiden, Netherlands' },
  1987: { ordinal: '19th', place: 'Veszprém and Budapest, Hungary' },
  1988: { ordinal: '20th', place: 'Espoo, Finland' },
  1989: { ordinal: '21st', place: 'Halle, East Germany' },
  1990: { ordinal: '22nd', place: 'Paris, France' },
  1991: { ordinal: '23rd', place: 'Łódź, Poland' },
  1992: { ordinal: '24th', place: 'Pittsburgh, USA' },
  1993: { ordinal: '25th', place: 'Perugia, Italy' },
  1994: { ordinal: '26th', place: 'Oslo, Norway' },
  1995: { ordinal: '27th', place: 'Beijing, China' },
  1996: { ordinal: '28th', place: 'Moscow, Russia' },
  1997: { ordinal: '29th', place: 'Montreal, Canada' },
  1998: { ordinal: '30th', place: 'Melbourne, Australia' },
  1999: { ordinal: '31st', place: 'Bangkok, Thailand' },
  2000: { ordinal: '32nd', place: 'Copenhagen, Denmark' },
  2001: { ordinal: '33rd', place: 'Mumbai, India' },
  2002: { ordinal: '34th', place: 'Groningen, Netherlands' },
  2003: { ordinal: '35th', place: 'Athens, Greece' },
  2004: { ordinal: '36th', place: 'Kiel, Germany' },
  2005: { ordinal: '37th', place: 'Taipei, Taiwan (China)' },
  2006: { ordinal: '38th', place: 'Gyeongsan, South Korea' },
  2007: { ordinal: '39th', place: 'Moscow, Russia' },
  2008: { ordinal: '40th', place: 'Budapest, Hungary' },
  2009: { ordinal: '41st', place: 'Cambridge, United Kingdom' },
  2010: { ordinal: '42nd', place: 'Tokyo, Japan' },
  2011: { ordinal: '43rd', place: 'Ankara, Turkey' },
  2012: { ordinal: '44th', place: 'Washington, DC, USA' },
  2013: { ordinal: '45th', place: 'Moscow, Russia' },
  2019: { ordinal: '51st', place: 'Paris, France' },
  2020: { ordinal: '52nd', place: 'Istanbul, Turkey (remote)' },
  2021: { ordinal: '53rd', place: 'Osaka, Japan (remote)' },
  2022: { ordinal: '54th', place: 'Tianjin, China (remote)' },
  2023: { ordinal: '55th', place: 'Zurich, Switzerland' },
};

/** The volumes the papers are adapted from. Each asks for its own title in the credit; see CONTENT.md for their terms. */
const VOLUMES = [
  { from: 1968, to: 1988, title: 'Volume 1', source: 'IChO International Information Centre, Bratislava, 2008' },
  { from: 1989, to: 2008, title: 'Volume 2', source: 'IChO International Information Centre, Bratislava, 2009' },
  { from: 2009, to: 2013, title: 'Volume 3', source: 'IChO International Information Centre, Bratislava, 2014' },
  { from: 2019, to: 2023, title: 'Series 5', source: 'IChO International Information Center, Bratislava, 2026' },
];

/** The credit a paper's volume asks for, shown with every task. */
export function paperCredit(year: number): string {
  const v = VOLUMES.find((x) => year >= x.from && year <= x.to);
  if (!v) throw new Error(`No volume covers IChO ${year}`);
  return `Adapted from “The Competition Problems from the International Chemistry Olympiads, ${v.title}”, ${v.source}.`;
}

/** The line above a question's stem: which problem or case it belongs to. */
export function stemHeading(t: CalcTemplate): string {
  if (t.paper) {
    return tr('IChO {0}, Problem {1}: {2} · task {3}', t.paper.year, t.paper.problem, t.caseStudy!.title, t.paper.task);
  }
  if (!t.caseStudy) return '';
  return tr('Case study: {0} · part ({1}) of {2}', t.caseStudy.title, partLetter(t.caseStudy.part), t.caseStudy.parts);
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
        ...(t.accept && { accept: t.accept }),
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
