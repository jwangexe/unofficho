/**
 * Time in the app, and the owner's totals.
 *
 *   POST /api/usage         signed in: { days: { "2026-12-12": 95 } } seconds in front, added to that day
 *   GET  /api/admin/stats   the owner, or an account with the 'stats' privilege: totals for /stats (no emails or names)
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

type Row = Record<string, unknown>;

/**
 * Every query in one batch, so one trip to the database. The database is in London and the Worker runs near whoever is
 * asking, so each separate query would add a trip across the world, while the counting itself takes about a millisecond.
 * The tables are only checked if one is missing (a new database), as that would be more trips.
 */
async function readAll(db: Db, queries: [sql: string, ...params: unknown[]][]): Promise<Row[][]> {
  const read = async () =>
    ((await db.batch(queries.map(([sql, ...params]) => db.prepare(sql).bind(...params)))) as { results: Row[] }[]).map((r) => r.results);
  try {
    return await read();
  } catch (e) {
    if (!/no such (table|column)/i.test(String(e))) throw e;
    await ensureSchema(db);
    return read();
  }
}

export async function handleStats(db: Db, now = Date.now()): Promise<Response> {
  const since = (days: number) => isoDay(now - (days - 1) * DAY);

  const rows = await readAll(db, [
    [
      `SELECT COUNT(*) AS total, SUM(email_verified) AS confirmed, SUM(google_sub IS NOT NULL) AS google,
        SUM(password_hash IS NOT NULL) AS password, SUM(created_at >= ?) AS new1, SUM(created_at >= ?) AS new30 FROM users`,
      Date.parse(since(1)),
      Date.parse(since(30)),
    ],
    ['SELECT created_at FROM users WHERE created_at >= ?', Date.parse(since(30))],
    ['SELECT country, COUNT(*) AS n FROM users GROUP BY country'],
    [
      `SELECT u.country, COUNT(DISTINCT g.user_id) AS active, SUM(g.seconds) AS seconds
       FROM usage g JOIN users u ON u.id = g.user_id WHERE g.day >= ? GROUP BY u.country`,
      since(30),
    ],
    // Each active student once, by the last day they were in the app.
    [
      `SELECT SUM(last >= ?) AS day1, SUM(last >= ?) AS day7, COUNT(*) AS day30
       FROM (SELECT MAX(day) AS last FROM usage WHERE day >= ? GROUP BY user_id)`,
      since(1),
      since(7),
      since(30),
    ],
    ['SELECT day, SUM(seconds) AS seconds, COUNT(*) AS users FROM usage WHERE day >= ? GROUP BY day', since(30)],
    ['SELECT SUM(seconds) AS n FROM usage'],
    ['SELECT summary FROM progress WHERE summary IS NOT NULL'],
    ['SELECT heard, COUNT(*) AS n FROM users WHERE heard IS NOT NULL GROUP BY heard'],
  ]);
  const users = rows[0]![0] as Record<string, number | null>;
  const created = rows[1] as { created_at: number }[];
  const byCountry = rows[2] as { country: string | null; n: number }[];
  const activeByCountry = rows[3] as { country: string | null; active: number; seconds: number }[];
  const lastDays = rows[4]![0] as Record<'day1' | 'day7' | 'day30', number | null>;
  const daily = rows[5] as { day: string; seconds: number; users: number }[];
  const total = rows[6]![0] as { n: number | null };
  const summaries = rows[7] as { summary: string }[];

  // A student can tick several sources, so these can add up to more than the students who answered.
  const heardRows = rows[8] as { heard: string; n: number }[];
  const sources = new Map<string, number>();
  for (const { heard, n } of heardRows) for (const s of heard.split(',')) sources.set(s, (sources.get(s) ?? 0) + n);
  const heard = {
    answered: heardRows.reduce((t, r) => t + r.n, 0),
    sources: [...sources].map(([source, users]) => ({ source, users })).sort((x, y) => y.users - x.users),
  };

  const signups = new Map<string, number>();
  for (let i = 30; i > 0; i--) signups.set(since(i), 0);
  for (const { created_at } of created) {
    const day = isoDay(created_at);
    signups.set(day, (signups.get(day) ?? 0) + 1);
  }

  const countries = byCountry
    .map(({ country, n }) => {
      const a = activeByCountry.find((r) => r.country === country);
      return { country, users: n, active30: a?.active ?? 0, minutes30: minutes(a?.seconds) };
    })
    .sort((x, y) => y.users - x.users || y.minutes30 - x.minutes30);

  const active = { day1: lastDays.day1 ?? 0, day7: lastDays.day7 ?? 0, day30: lastDays.day30 ?? 0 };

  const days = Array.from({ length: 30 }, (_, i) => {
    const day = isoDay(now - (29 - i) * DAY);
    const r = daily.find((d) => d.day === day);
    return { day, minutes: minutes(r?.seconds), users: r?.users ?? 0 };
  });
  const secondsSince = (day: string) => daily.reduce((t, d) => (d.day >= day ? t + d.seconds : t), 0);
  const seconds30 = secondsSince(since(30));
  const time = {
    totalMinutes: minutes(total.n),
    minutes7: minutes(secondsSince(since(7))),
    minutes30: minutes(seconds30),
    perActiveUser30: active.day30 ? minutes(seconds30 / active.day30) : 0,
    daily: days,
  };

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
      new1: users.new1 ?? 0,
      new30: users.new30 ?? 0,
    },
    signupsByDay: [...signups].map(([day, n]) => ({ day, n })),
    countries,
    heard,
    active,
    time,
    practice: { answers, answered7, sections, levels },
  });
}
