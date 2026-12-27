import { expect, it } from 'vitest';
import { gcseTemplates } from '@/data/templates/gcse';
import { allItems, itemsAt } from '@/features/review/reviewLogic';

it('a GCSE reviewer gets every GCSE question, and nothing of another level', () => {
  const seen = itemsAt(['gcse']);
  expect(seen.length).toBeGreaterThan(0);
  expect(seen.every((i) => i.levels.includes('gcse'))).toBe(true);
  const keys = new Set(seen.map((i) => i.key));
  expect(gcseTemplates.filter((t) => !keys.has(`template:${t.id}`))).toEqual([]);
  expect(allItems().filter((i) => i.levels.includes('gcse') && !keys.has(i.key))).toEqual([]);
  expect(itemsAt([])).toEqual([]);
});
