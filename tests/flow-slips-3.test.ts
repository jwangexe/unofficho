import { expect, it } from 'vitest';
import { checkSlips, PARTS } from './flow-slips';

it('a slip in any question’s own route is never misplaced (part 3 of 3)', () => {
  expect(PARTS).toBe(3);
  checkSlips(2);
}, 60_000);
