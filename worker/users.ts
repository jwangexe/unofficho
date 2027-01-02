/**
 * Every account, for super admins, and emailing some of them (the Admin tab's Users page).
 *
 *   GET  /api/admin/users          owner: { users }
 *   POST /api/admin/email          owner: { subject, message, ids }: email those who confirmed their address and have not
 *                                  unsubscribed; or { subject, message, test: true }: only to the signed-in super admin
 *   GET  /api/unsubscribe?t=…      a page with a button, as some mail apps open every link in an email to check it
 *   POST /api/unsubscribe?t=…      no more of these emails, from that button or the mail app's own
 */
import { randomToken, sha256 } from './crypto';
import { ensureSchema, type Db, type UserRow } from './db';
import { sendNews, type EmailEnv } from './email';
import { body, json } from './http';
import { MESSAGE_MAX, PER_SEND, SUBJECT_MAX } from './newsLimits';
import type { Summary } from './progress';

const err = (message: string, status: number) => json({ error: message }, status);

export interface ListedUser {
  id: string;
  email: string;
  name: string;
  country: string | null;
  level: string | null;
  createdAt: number;
  /** The last day they used the app, YYYY-MM-DD. */
  lastUsed: string | null;
  confirmed: boolean;
  unsubscribed: boolean;
  /** When they were last emailed from here, or 0. */
  emailedAt: number;
}

/** The caller has checked that this is the owner. */
export async function handleUsers(request: Request, db: Db): Promise<Response> {
  if (request.method !== 'GET') return err('Method not allowed.', 405);
  await ensureSchema(db);
  const { results } = await db
    .prepare(
      `SELECT u.id, u.email, u.name, u.country, u.created_at, u.email_verified, u.news_off, u.news_sent_at, p.summary,
        (SELECT MAX(day) FROM usage WHERE user_id = u.id) AS last_used
       FROM users u LEFT JOIN progress p ON p.user_id = u.id ORDER BY u.created_at DESC`,
    )
    .all<UserRow & { summary: string | null; last_used: string | null }>();
  const users: ListedUser[] = results.map((u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    country: u.country,
    level: u.summary ? (JSON.parse(u.summary) as Summary).level : null,
    createdAt: u.created_at,
    lastUsed: u.last_used,
    confirmed: u.email_verified === 1,
    unsubscribed: u.news_off === 1,
    emailedAt: u.news_sent_at,
  }));
  return json({ users });
}

/** The caller has checked that this is the owner; `me` is their account, if they are signed in. */
export async function handleEmail(request: Request, env: EmailEnv & { DB: Db }, me: UserRow | null): Promise<Response> {
  if (request.method !== 'POST') return err('Method not allowed.', 405);
  await ensureSchema(env.DB);
  const b = await body(request, 65_536);
  const subject = typeof b?.subject === 'string' ? b.subject.replace(/\s+/g, ' ').trim() : '';
  const message = typeof b?.message === 'string' ? b.message.trim() : '';
  if (!subject || !message) return err('Write a subject and a message.', 400);
  if (subject.length > SUBJECT_MAX || message.length > MESSAGE_MAX) return err('Too long.', 400);
  const test = b?.test === true;
  if (test && !me) return err('Sign in to send yourself a test.', 401);
  const ids = test ? [me!.id] : b?.ids;
  if (!Array.isArray(ids) || !ids.length || ids.length > PER_SEND || ids.some((id) => typeof id !== 'string'))
    return err(`Expected 1 to ${PER_SEND} people.`, 400);

  // Checked here too, as the list in the browser may be old. An unconfirmed address may belong to someone else.
  const chosen = JSON.stringify(ids);
  const canEmail = `id IN (SELECT value FROM json_each(?)) AND email_verified = 1${test ? '' : ' AND news_off = 0'}`;
  const before = await env.DB.prepare(`SELECT id FROM users WHERE ${canEmail} AND news_token IS NULL`).bind(chosen).all<{ id: string }>();
  if (before.results.length)
    await env.DB.batch(
      before.results.map(({ id }) =>
        env.DB.prepare('UPDATE users SET news_token = ? WHERE id = ? AND news_token IS NULL').bind(randomToken(), id),
      ),
    );
  const { results: to } = await env.DB.prepare(`SELECT * FROM users WHERE ${canEmail} ORDER BY id`).bind(chosen).all<UserRow>();
  if (!to.length) return test ? err('Confirm your own email address first.', 409) : json({ sent: [] });

  const { origin } = new URL(request.url);
  const problem = await sendNews(
    env,
    to.map((u) => ({ to: u.email, name: u.name, subject, message, unsubscribe: `${origin}/api/unsubscribe?t=${u.news_token}` })),
    test ? undefined : await sha256(JSON.stringify([subject, message, to.map((u) => [u.id, u.email, u.name])])),
  );
  if (problem) return err(problem, 502);
  const sent = to.map((u) => u.id);
  if (!test)
    await env.DB.prepare('UPDATE users SET news_sent_at = ? WHERE id IN (SELECT value FROM json_each(?))')
      .bind(Date.now(), JSON.stringify(sent))
      .run();
  return json({ sent });
}

const unsubscribePage = (title: string, content: string, status = 200) =>
  new Response(
    `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<meta name="robots" content="noindex"><title>${title} · UnoffIChO</title><style>
body{font:16px/1.5 system-ui,sans-serif;color:#1f2a44;background:#fff;max-width:480px;margin:0 auto;padding:48px 16px}
button{font:inherit;font-weight:600;min-height:44px;padding:0 20px;border:0;border-radius:8px;background:#0b6e5d;color:#fff}
a{color:#0b6e5d}</style></head><body><main><h1>${title}</h1>${content}<p><a href="/">UnoffIChO</a></p></main></body></html>`,
    // The address holds the token, so it is not passed on to the next page.
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } },
  );

export async function handleUnsubscribe(request: Request, db: Db): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'POST') return err('Method not allowed.', 405);
  await ensureSchema(db);
  const user = await db
    .prepare('SELECT id, news_off FROM users WHERE news_token = ?')
    .bind(new URL(request.url).searchParams.get('t') ?? '')
    .first<Pick<UserRow, 'id' | 'news_off'>>();
  if (!user)
    return unsubscribePage('Link not recognised', '<p>The account may have been deleted. Deleted accounts get no emails.</p>', 404);
  if (request.method === 'POST') await db.prepare('UPDATE users SET news_off = 1 WHERE id = ?').bind(user.id).run();
  else if (!user.news_off)
    return unsubscribePage(
      'Unsubscribe',
      '<p>Stop emails about events and news from UnoffIChO?</p><form method="post"><button>Unsubscribe</button></form>',
    );
  return unsubscribePage('Unsubscribed', '<p>You will only get emails you ask for, such as a password reset.</p>');
}
