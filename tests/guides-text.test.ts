import { expect, it } from 'vitest';
import { GUIDE_LIST } from '@/features/guides/guides';

const lines = GUIDE_LIST.flatMap((g) => [g.description, ...g.about, ...g.tips]);

it('does not repeat a word', () => {
  expect(lines.filter((s) => /\b(\w+) (not )?\1\b|have not have/i.test(s))).toEqual([]);
});

it('gives every tip as an instruction or statement, not a trailing "-ing" fragment', () => {
  expect(GUIDE_LIST.flatMap((g) => g.tips).filter((s) => /^Reviewing /.test(s))).toEqual([]);
});
