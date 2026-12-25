import { it } from 'vitest';
import { checkSlips } from './flow-slips';

it('a slip in any question’s own route is never misplaced (part 2 of 3)', () => {
  checkSlips(1);
}, 60_000);
