/** Loads the past papers a year at a time, each once. Only Review and the tests import them all, from index.ts. */
import type { PaperProblem } from '@/engine/paper';
import type { CalcTemplate } from '@/engine/template';
import { calcTemplateById } from '..';
import { PAPER_LIST } from './catalogue';

type Importers = Record<string, () => Promise<PaperProblem[]>>;

/** `files` has one importer for each year, by file name. */
export function paperLoader(files: Importers) {
  const tasks = new Map<string, CalcTemplate>();
  const loaded = new Set<number>();
  const loading = new Map<number, Promise<void>>();

  const loadYear = (year: number): Promise<void> => {
    if (loaded.has(year)) return Promise.resolve();
    let load = loading.get(year);
    if (!load) {
      load = (async () => {
        try {
          for (const p of await files[`./icho-${year}.ts`]!()) for (const t of p.tasks) tasks.set(t.id, t);
          loaded.add(year);
        } catch {
          // Offline without a saved copy, for example. The next call tries again.
        } finally {
          loading.delete(year);
        }
      })();
      loading.set(year, load);
    }
    return load;
  };

  return {
    /** Never rejects: a year that could not be loaded is still missing from `has` and `task`. */
    load: async (years: Iterable<number>): Promise<void> => void (await Promise.all([...new Set(years)].map(loadYear))),
    has: (years: Iterable<number>) => [...years].every((y) => loaded.has(y)),
    task: (id: string) => tasks.get(id),
  };
}

export const papers = paperLoader(import.meta.glob<PaperProblem[]>('./icho-*.ts', { import: 'default' }));

const yearById = new Map(PAPER_LIST.flatMap((p) => p.tasks.map((t) => [t.id, p.year] as const)));

/** The papers these questions come from. */
export const yearsOf = (ids: readonly string[]): number[] => [...new Set(ids.flatMap((id) => yearById.get(id) ?? []))];

/** A question in full, if it is not from a past paper still to be loaded. */
export const templateOf = (id: string): CalcTemplate | undefined => calcTemplateById.get(id) ?? papers.task(id);
