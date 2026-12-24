import katex from 'katex';
import 'katex/contrib/mhchem';
import { describe, expect, it } from 'vitest';
import { ALL_TEMPLATES, CASE_PARTS } from '@/data/templates';
import { PAPER_TASKS } from '@/data/templates/papers';
import { instantiate } from '@/engine/template';

/** The Blocks view draws an arrow from each given's number in the question to its block: every given needs a number there. */
describe('the numbers in each question are tagged with their givens', () => {
  it.each([...ALL_TEMPLATES, ...CASE_PARTS, ...PAPER_TASKS].map((t) => [t.id, t] as const))('%s', (_, t) => {
    for (let seed = 1; seed <= 4; seed++) {
      const r = instantiate(t, seed);
      if (!r.ok) throw new Error(r.error.message);
      const { text, intro, tagged } = r.value;
      // The tags change nothing that is read.
      const words = (s = '') =>
        s
          .split('$')
          .map((part, i) =>
            i % 2 ? katex.renderToString(part, { trust: true, strict: false }).replace(/<[^>]*>|\\htmlData\{\w+=\w+\}/g, '') : part,
          )
          .join('')
          .replace(/[{}]/g, '');
      expect(words(tagged.text)).toBe(words(text));
      expect(words(tagged.intro)).toBe(words(intro));
      const html = [tagged.text, tagged.intro ?? '', ...tagged.untold]
        .flatMap((s) => s.split('$').map((part, i) => (i % 2 ? katex.renderToString(part, { trust: true, strict: false }) : '')))
        .join('');
      for (const g of t.given) expect(html).toContain(`data-given="${g.key}"`);
      // Only a case study's later parts leave a number out, one worked out in an earlier part.
      if (!t.caseStudy) expect(tagged.untold).toEqual([]);
    }
  });
});
