/** The checker's guesses from the size of an answer: one message, not one for each value that could be to blame. */
import { describe, expect, it } from 'vitest';
import { calcTemplateById } from '@/data/templates';
import { checkAnswer } from '@/engine/check';
import { evaluateGraph } from '@/engine/graph';
import { instantiate, startingValues } from '@/engine/template';

describe('a guess at a slip', () => {
  it('gives one message, whichever given was used wrongly', () => {
    const doubled: string[] = [];
    let tried = 0;
    for (const t of calcTemplateById.values()) {
      const r = instantiate(t, 1);
      if (!r.ok) continue;
      const inst = r.value;
      const env = startingValues(inst);
      for (const g of inst.givens)
        for (const by of [1000, 1 / 1000, -1, 60, 1 / 60]) {
          const res = evaluateGraph(t.reference, { ...env, [`g.${g.key}`]: { ...g.q, value: g.q.value * by } });
          const q = res.ok ? res.value[`n.${t.answer.node}`] : undefined;
          if (!q || !Number.isFinite(q.value)) continue;
          const c = checkAnswer(t, inst, q, []);
          if (c.correct || c.diagnoses.some((d) => inst.misconceptionValues.some((m) => m.message === d))) continue;
          tried++;
          if (c.diagnoses.length > 1) doubled.push(`${t.id}: ${c.diagnoses.join(' | ')}`);
        }
    }
    expect(tried).toBeGreaterThan(100);
    expect([...new Set(doubled)]).toEqual([]);
  });
});
