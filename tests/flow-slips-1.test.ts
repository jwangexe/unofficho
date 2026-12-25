import { it } from 'vitest';
import { checkSlips } from './flow-slips';

it('a slip in any question’s own route is never misplaced (part 1 of 3)', () => {
  checkSlips(0);
}, 60_000);
