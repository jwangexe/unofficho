/**
 * What lists and Progress need to know about the past-paper tasks, without the papers themselves: those are large, so
 * load.ts fetches them a year at a time. The data is generated: after changing a paper, run node scripts/paper-catalogue.ts
 */
import type { LevelId } from '@/data/levels/types';
import type { CalcTemplate } from '@/engine/template';
import { calcTemplateById, templateFormulas } from '..';
import catalogue from './catalogue.json';

export interface PaperTaskInfo {
  id: string;
  title: string;
  topic: string;
  levels: LevelId[];
  /** Formula ids used by the reference solution. */
  formulas: string[];
}

export interface PaperInfo {
  /** "icho-2022-5" */
  id: string;
  year: number;
  number: number;
  title: string;
  tasks: PaperTaskInfo[];
}

/** Newest first, and in the paper's order. */
export const PAPER_LIST = catalogue as readonly PaperInfo[];

export const PAPER_TASK_LIST: readonly PaperTaskInfo[] = PAPER_LIST.flatMap((p) => p.tasks);

/** A question in full or, for a past-paper task, its entry here. */
export type Question = CalcTemplate | PaperTaskInfo;

/** Every question there is, by id: an answer in a student's progress may be to any of them. */
export const questionById: ReadonlyMap<string, Question> = new Map<string, Question>([
  ...calcTemplateById,
  ...PAPER_TASK_LIST.map((t) => [t.id, t] as const),
]);

/** Formula ids used by a question's reference solution. */
export const questionFormulas = (q: Question): string[] => ('formulas' in q ? q.formulas : templateFormulas(q));
