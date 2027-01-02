/** Which accounts the Users page lists, and in what order. */
import type { ListedUser } from '../../../worker/users';

const DAY = 86_400_000;

export interface Filters {
  search: string;
  country: string;
  level: string;
  /** Joined, or used the app, in the last this many days; for `used`, '-30' is not in the last 30. */
  joined: string;
  used: string;
  email: string;
  confirmed: string;
}
export const NO_FILTERS: Filters = { search: '', country: '', level: '', joined: '', used: '', email: '', confirmed: '' };
/** For a missing country or level, which are never this. */
export const NONE = '-';

/** The Worker checks this too (worker/users.ts). */
export const canEmail = (u: ListedUser) => !u.unsubscribed;

const EMAIL: Record<string, (u: ListedUser) => boolean> = {
  can: canEmail,
  never: (u) => canEmail(u) && !u.emailedAt,
  emailed: (u) => u.emailedAt > 0,
  confirmed: (u) => u.confirmed,
  unconfirmed: (u) => !u.confirmed,
  unsubscribed: (u) => u.unsubscribed,
};

export function filterUsers(users: ListedUser[], f: Filters, now = Date.now()): ListedUser[] {
  const words = f.search.toLowerCase().split(/\s+/).filter(Boolean);
  const since = (days: number) => new Date(now - (days - 1) * DAY).toISOString().slice(0, 10);
  return users.filter((u) => {
    const text = `${u.name} ${u.email}`.toLowerCase();
    const days = Number(f.used);
    const usedLately = (u.lastUsed ?? '') >= since(Math.abs(days));
    return (
      words.every((w) => text.includes(w)) &&
      (!f.country || (u.country ?? NONE) === f.country) &&
      (!f.level || (u.level ?? NONE) === f.level) &&
      (!f.joined || u.createdAt >= now - Number(f.joined) * DAY) &&
      (!f.used || usedLately === days > 0) &&
      (!f.email || EMAIL[f.email]!(u)) &&
      (!f.confirmed || EMAIL[f.confirmed]!(u))
    );
  });
}

/** By `value`, with accounts that have none last either way round. */
export const sortUsers = (users: ListedUser[], value: (u: ListedUser) => string | number | null, down: boolean) =>
  [...users].sort((a, b) => {
    const [x, y] = [value(a), value(b)];
    if (!x || !y) return Number(!x) - Number(!y);
    const order = typeof x === 'number' ? x - (y as number) : x.localeCompare(y as string, 'en-GB');
    return down ? -order : order;
  });
