/**
 * Limits on what one network can do in an hour, so a script cannot use up the email quota or flood the inbox. They are
 * generous, as a whole school can share one address. Addresses are not stored: only a keyed hash, which counts for an hour
 * and is deleted by the next limited request after that.
 */
import { sha256 } from './crypto';
import { ensureSchema, type Db } from './db';

const HOUR = 3_600_000;
export const PER_HOUR = { signup: 60, forgot: 20, resend: 30, suggestion: 30 } as const;

/** One IPv6 customer has at least 2^64 addresses, so those count by their first four groups. */
export function network(ip: string): string {
  if (!ip.includes(':')) return ip;
  const [head = '', tail] = ip.toLowerCase().split('::');
  const start = head.split(':').filter(Boolean);
  const end = tail?.split(':').filter(Boolean) ?? [];
  const groups = tail === undefined ? start : [...start, ...Array<string>(Math.max(0, 8 - start.length - end.length)).fill('0'), ...end];
  return groups
    .slice(0, 4)
    .map((g) => g.replace(/^0+(?=.)/, ''))
    .join(':');
}

/** Count this request; true if its network is over the limit. Without an address (not on Cloudflare) nothing is limited. */
export async function overLimit(
  request: Request,
  env: { DB: Db; ADMIN_TOKEN?: string },
  action: keyof typeof PER_HOUR,
  now = Date.now(),
): Promise<boolean> {
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return false;
  await ensureSchema(env.DB);
  await env.DB.prepare('DELETE FROM limits WHERE until <= ?').bind(now).run();
  // One statement, so requests sent at once are each counted.
  const row = await env.DB.prepare(
    'INSERT INTO limits (key, n, until) VALUES (?, 1, ?) ON CONFLICT (key) DO UPDATE SET n = n + 1 RETURNING n',
  )
    .bind(await sha256(`${env.ADMIN_TOKEN ?? ''} ${action} ${network(ip)}`), now + HOUR)
    .first<{ n: number }>();
  return row!.n > PER_HOUR[action];
}
