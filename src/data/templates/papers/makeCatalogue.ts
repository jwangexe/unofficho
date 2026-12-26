/** Writes catalogue.json from the full papers. Only scripts/paper-catalogue.ts and its test import this, never the app. */
import type { PaperProblem } from '@/engine/paper';
import type { PaperInfo } from './catalogue';
import { templateFormulas } from '..';

export function catalogueOf(papers: readonly PaperProblem[]): PaperInfo[] {
  return papers.map((p) => ({
    id: p.id,
    year: p.year,
    number: p.number,
    title: p.title,
    tasks: p.tasks.map((t) => {
      // A second version of a question can use other formulas, which the catalogue has no room for.
      if (t.standardK) throw new Error(`${t.id}: the catalogue does not cover standardK`);
      return { id: t.id, title: t.title, topic: t.topic, levels: t.levels, formulas: templateFormulas(t) };
    }),
  }));
}

/** One line for each task, so a change to a paper is a short diff. */
export function catalogueText(papers: readonly PaperProblem[]): string {
  const problems = catalogueOf(papers).map(({ tasks, ...problem }) => {
    const lines = tasks.map((t) => `    ${JSON.stringify(t)}`).join(',\n');
    return `  ${JSON.stringify(problem).slice(0, -1)},"tasks":[\n${lines}\n  ]}`;
  });
  return `[\n${problems.join(',\n')}\n]\n`;
}
