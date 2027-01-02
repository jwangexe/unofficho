import { expect, it } from 'vitest';
import { filterUsers, NO_FILTERS, NONE, sortUsers, type Filters } from '@/features/admin/userFilters';
import type { ListedUser } from '../worker/users';

const NOW = Date.parse('2027-01-02T12:00:00Z');
const DAY = 86_400_000;
const user = (name: string, extra: Partial<ListedUser> = {}): ListedUser => ({
  id: name,
  name,
  email: `${name}@example.com`,
  country: 'GB',
  level: 'gcse',
  createdAt: NOW - 100 * DAY,
  lastUsed: '2026-12-31',
  confirmed: true,
  unsubscribed: false,
  emailedAt: 0,
  ...extra,
});
const USERS = [
  user('ana', { createdAt: NOW - DAY }),
  user('ben', { country: null, level: null, lastUsed: null }),
  user('cat', { confirmed: false, lastUsed: '2026-11-01' }),
  user('dan', { unsubscribed: true, level: 'icho', emailedAt: NOW }),
  user('eve', { emailedAt: NOW, country: 'FR' }),
];
const names = (f: Partial<Filters>) => filterUsers(USERS, { ...NO_FILTERS, ...f }, NOW).map((u) => u.name);

it('each filter narrows the list, and they combine', () => {
  expect(names({})).toHaveLength(5);
  expect(names({ search: ' EXAMPLE an' })).toEqual(['ana', 'dan']);
  expect(names({ country: 'FR' })).toEqual(['eve']);
  expect(names({ country: NONE })).toEqual(['ben']);
  expect(names({ level: NONE })).toEqual(['ben']);
  expect(names({ joined: '7' })).toEqual(['ana']);
  expect(names({ used: '7' })).toEqual(['ana', 'dan', 'eve']);
  expect(names({ used: '-30' })).toEqual(['ben', 'cat']);
  expect(names({ email: 'can' })).toEqual(['ana', 'ben', 'cat', 'eve']);
  expect(names({ email: 'never' })).toEqual(['ana', 'ben', 'cat']);
  expect(names({ email: 'emailed' })).toEqual(['dan', 'eve']);
  expect(names({ confirmed: 'unconfirmed' })).toEqual(['cat']);
  expect(names({ email: 'never', confirmed: 'confirmed' })).toEqual(['ana', 'ben']);
  expect(names({ email: 'unsubscribed' })).toEqual(['dan']);
  expect(names({ email: 'can', country: 'GB' })).toEqual(['ana', 'cat']);
});

it('sorts either way, with missing values last', () => {
  const by = (down: boolean) => sortUsers(USERS, (u) => u.lastUsed, down).map((u) => u.name);
  expect(by(false)).toEqual(['cat', 'ana', 'dan', 'eve', 'ben']);
  expect(by(true)).toEqual(['ana', 'dan', 'eve', 'cat', 'ben']);
});
