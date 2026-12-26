/** The level quiz never offers a wrong option that is all but the right answer. */
import { expect, it } from 'vitest';
import { LEVEL_IDS } from '@/data/levels';
import { buildQuestion, placementCandidates, tooClose } from '@/features/level/placement';
import { formatQuantity } from '@/engine/quantity';

it('keeps every wrong option clear of the right one', () => {
  const close: string[] = [];
  for (const level of LEVEL_IDS)
    for (const t of placementCandidates(level))
      for (let seed = 1; seed <= 25; seed++) {
        const q = buildQuestion(level, t, seed);
        for (const m of q?.inst.misconceptionValues ?? [])
          if (tooClose(t, m.q, q!.inst.expected) && q!.options.some((o, i) => i !== q!.answer && o === formatQuantity(m.q, 3)))
            close.push(`${t.id} (${seed}): ${q!.options.join(' | ')}`);
      }
  expect(close).toEqual([]);
}, 30_000);
