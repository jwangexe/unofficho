import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { templateFormulas } from '@/data/templates';
import { PAPERS, templateById } from '@/data/templates/papers';
import { PAPER_LIST, questionById, questionFormulas } from '@/data/templates/papers/catalogue';
import { paperLoader, papers, templateOf, yearsOf } from '@/data/templates/papers/load';
import { catalogueText } from '@/data/templates/papers/makeCatalogue';

describe('past paper catalogue', () => {
  it('is in step with the papers', () => {
    const saved = readFileSync('src/data/templates/papers/catalogue.json', 'utf8');
    expect(saved === catalogueText(PAPERS), 'catalogue.json is out of date. Run: node scripts/paper-catalogue.ts').toBe(true);
  });

  it('says the same about every question as the question itself', () => {
    expect(PAPER_LIST.map((p) => p.id)).toEqual(PAPERS.map((p) => p.id));
    expect([...questionById.keys()]).toEqual([...templateById.keys()]);
    for (const [id, t] of templateById) {
      const q = questionById.get(id)!;
      expect({ title: q.title, topic: q.topic, levels: q.levels }, id).toEqual({ title: t.title, topic: t.topic, levels: t.levels });
      expect(questionFormulas(q), id).toEqual(templateFormulas(t));
    }
  });
});

describe('loading past papers', () => {
  const of = (year: number) => PAPERS.filter((p) => p.year === year);

  it('knows which years questions come from, and none for the others', () => {
    expect(yearsOf(['icho-1981-2-1a', 'icho-1981-2-1b', 'icho-2022-5-4'])).toEqual([1981, 2022]);
    expect(yearsOf([[...templateById.keys()][0]!, 'no-such-question'])).toEqual([]);
  });

  it('has a file for every year in the catalogue, giving the same questions', async () => {
    expect(templateOf('icho-1981-2-1a')).toBeUndefined();
    await papers.load(PAPER_LIST.map((p) => p.year));
    for (const [id, t] of templateById) expect(templateOf(id), id).toBe(t);
  });

  it('loads a year once, however often it is asked for', async () => {
    const file = vi.fn(async () => of(1981));
    const loader = paperLoader({ './icho-1981.ts': file });
    expect(loader.has([1981])).toBe(false);
    await Promise.all([loader.load([1981, 1981]), loader.load([1981])]);
    await loader.load([1981]);
    expect(file).toHaveBeenCalledTimes(1);
    expect(loader.has([1981])).toBe(true);
    expect(loader.task('icho-1981-2-1a')?.id).toBe('icho-1981-2-1a');
  });

  it('keeps the years that load when another fails, and tries that one again when asked', async () => {
    const file = vi.fn(async () => of(1982)).mockRejectedValueOnce(new Error('offline'));
    const loader = paperLoader({ './icho-1981.ts': async () => of(1981), './icho-1982.ts': file });
    await loader.load([1981, 1982]);
    expect([loader.has([1981]), loader.has([1982]), loader.has([1981, 1982])]).toEqual([true, false, false]);
    await loader.load([1981, 1982]);
    expect(loader.has([1981, 1982])).toBe(true);
    expect(file).toHaveBeenCalledTimes(2);
  });
});
