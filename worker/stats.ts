/**
 * Time in the app, and the owner's totals.
 *
 *   POST /api/usage         signed in: { days: { "2026-12-12": 95 } } seconds in front, added to that day
 *   GET  /api/admin/stats   owner only: totals for /stats (no emails or names)
 */
import { ensureSchema, type Db } from './db';
import { body, json } from './http';
import type { Summary } from './progress';

const DAY = 86_400_000;
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export async function handleUsage(request: Request, db: Db, userId: string, now = Date.now()): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
  const days = (await body(request))?.days;
  if (!days || typeof days !== 'object' || Array.isArray(days)) return json({ error: 'Expected { days }.' }, 400);
  // The student's own date can be a day either side of the server's; older days are dropped, not refused, so a
  // device that was offline for weeks does not keep resending them.
  const earliest = isoDay(now - 35 * DAY);
  const latest = isoDay(now + DAY);
  const rows = Object.entries(days as Record<string, unknown>)
    .slice(0, 40)
    .filter(
      (e): e is [string, number] =>
        /^\d{4}-\d{2}-\d{2}$/.test(e[0]) &&
        e[0] >= earliest &&
        e[0] <= latest &&
        typeof e[1] === 'number' &&
        Number.isInteger(e[1]) &&
        e[1] > 0 &&
        e[1] <= 86_400,
    );
  if (rows.length) {
    await db.batch(
      rows.map(([day, seconds]) =>
        db
          .prepare(
            `INSERT INTO usage (user_id, day, seconds) VALUES (?, ?, ?)
             ON CONFLICT (user_id, day) DO UPDATE SET seconds = MIN(86400, usage.seconds + excluded.seconds)`,
          )
          .bind(userId, day, seconds),
      ),
    );
  }
  return json({ ok: true });
}

const minutes = (seconds: number | null | undefined) => Math.round((seconds ?? 0) / 60);

/** Monday of the week (UTC) that `ms` falls in. */
const weekOf = (ms: number) => {
  const d = new Date(ms);
  return isoDay(ms - ((d.getUTCDay() + 6) % 7) * DAY);
};

export async function handleStats(db: Db, now = Date.now()): Promise<Response> {
  await ensureSchema(db);
  const since = (days: number) => isoDay(now - (days - 1) * DAY);
  const count = async (sql: string, ...params: unknown[]) =>
    (
      await db
        .prepare(sql)
        .bind(...params)
        .first<{ n: number | null }>()
    )?.n ?? 0;

  const users = (await db
    .prepare(
      `SELECT COUNT(*) AS total, SUM(email_verified) AS confirmed, SUM(google_sub IS NOT NULL) AS google,
        SUM(password_hash IS NOT NULL) AS password, SUM(created_at >= ?) AS new7, SUM(created_at >= ?) AS new30 FROM users`,
    )
    .bind(now - 7 * DAY, now - 30 * DAY)
    .first<Record<string, number | null>>())!;

  const weeks = 12;
  const firstWeek = weekOf(now - (weeks - 1) * 7 * DAY);
  const signups = new Map<string, number>();
  for (let i = 0; i < weeks; i++) signups.set(isoDay(Date.parse(firstWeek) + i * 7 * DAY), 0);
  const { results: created } = await db
    .prepare('SELECT created_at FROM users WHERE created_at >= ?')
    .bind(Date.parse(firstWeek))
    .all<{ created_at: number }>();
  for (const { created_at } of created) {
    const w = weekOf(created_at);
    signups.set(w, (signups.get(w) ?? 0) + 1);
  }

  const { results: byCountry } = await db
    .prepare('SELECT country, COUNT(*) AS n FROM users GROUP BY country')
    .all<{ country: string | null; n: number }>();
  const { results: activeByCountry } = await db
    .prepare(
      `SELECT u.country, COUNT(DISTINCT g.user_id) AS active, SUM(g.seconds) AS seconds
       FROM usage g JOIN users u ON u.id = g.user_id WHERE g.day >= ? GROUP BY u.country`,
    )
    .bind(since(30))
    .all<{ country: string | null; active: number; seconds: number }>();
  const countries = byCountry
    .map(({ country, n }) => {
      const a = activeByCountry.find((r) => r.country === country);
      return { country, users: n, active30: a?.active ?? 0, minutes30: minutes(a?.seconds) };
    })
    .sort((x, y) => y.users - x.users || y.minutes30 - x.minutes30);

  const active = {
    day1: await count('SELECT COUNT(DISTINCT user_id) AS n FROM usage WHERE day >= ?', since(1)),
    day7: await count('SELECT COUNT(DISTINCT user_id) AS n FROM usage WHERE day >= ?', since(7)),
    day30: await count('SELECT COUNT(DISTINCT user_id) AS n FROM usage WHERE day >= ?', since(30)),
  };

  const { results: daily } = await db
    .prepare('SELECT day, SUM(seconds) AS seconds, COUNT(*) AS users FROM usage WHERE day >= ? GROUP BY day')
    .bind(since(30))
    .all<{ day: string; seconds: number; users: number }>();
  const days = Array.from({ length: 30 }, (_, i) => {
    const day = isoDay(now - (29 - i) * DAY);
    const r = daily.find((d) => d.day === day);
    return { day, minutes: minutes(r?.seconds), users: r?.users ?? 0 };
  });
  const seconds30 = daily.reduce((t, d) => t + d.seconds, 0);
  const time = {
    totalMinutes: minutes(await count('SELECT SUM(seconds) AS n FROM usage')),
    minutes7: minutes(await count('SELECT SUM(seconds) AS n FROM usage WHERE day >= ?', since(7))),
    minutes30: minutes(seconds30),
    perActiveUser30: active.day30 ? minutes(seconds30 / active.day30) : 0,
    daily: days,
  };

  const { results: summaries } = await db.prepare('SELECT summary FROM progress WHERE summary IS NOT NULL').all<{ summary: string }>();
  const sections: Record<string, number> = {};
  const levels: Record<string, number> = {};
  let answers = 0;
  let answered7 = 0;
  for (const { summary } of summaries) {
    const s = JSON.parse(summary) as Summary;
    answers += s.answers;
    for (const [k, v] of Object.entries(s.sections)) sections[k] = (sections[k] ?? 0) + v;
    const level = s.level ?? 'none';
    levels[level] = (levels[level] ?? 0) + 1;
    if (s.lastAnswer !== null && s.lastAnswer >= now - 7 * DAY) answered7++;
  }

  return json({
    generatedAt: now,
    users: {
      total: users.total ?? 0,
      confirmed: users.confirmed ?? 0,
      google: users.google ?? 0,
      password: users.password ?? 0,
      new7: users.new7 ?? 0,
      new30: users.new30 ?? 0,
    },
    signupsByWeek: [...signups].map(([week, n]) => ({ week, n })),
    countries,
    active,
    time,
    practice: { answers, answered7, sections, levels },
  });
}
