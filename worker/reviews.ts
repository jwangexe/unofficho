/**
 * Who may use the owner's tools, and reviewers: students a super admin lets check questions at some levels, and what they found. A review never marks a question
 * reviewed: that stays with the author, in the source.
 *
 *   POST   /api/admin/claim    { }: make the signed-in account a super admin (needs the owner's password)
 *   GET    /api/admin/people   owner: super admins, and accounts with a privilege or levels to review
 *   PUT    /api/admin/people   owner: { email, levels, privileges? }: set what an account may review and open; empty takes it away
 *   GET    /api/reviews        owner: everyone's reviews; a reviewer: their own
 *   POST   /api/reviews        a reviewer: { key, title, level, verdict: 'ok' | 'problem', note?, instance? }
 *   DELETE /api/reviews?id=3   the reviewer who wrote it, or the owner once dealt with
 */
import { LEVEL_IDS } from '../src/data/levels/types';
import { ensureSchema, privileges, publicUser, reviewLevels, type Db, type UserRow } from './db';
import { body, json } from './http';
import { PRIVILEGES } from './privileges';
import { NOTE_MAX } from './reviewLimits';

const err = (message: string, status: number) => json({ error: message }, status);
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

interface ReviewRow {
  id: number;
  item: string;
  title: string;
  verdict: string;
  note: string;
  instance: string | null;
  created_at: number;
  name: string;
  email: string;
}

/** The caller has checked that this is the owner. */
export async function handlePeople(request: Request, db: Db): Promise<Response> {
  await ensureSchema(db);
  if (request.method === 'PUT') {
    const b = await body(request);
    const email = text(b?.email, 254).toLowerCase();
    if (!email || !Array.isArray(b?.levels)) return err('Expected an email address and levels.', 400);
    const sent = b.levels as unknown[];
    const levels = LEVEL_IDS.filter((l) => sent.includes(l));
    if (levels.length !== sent.length) return err('Unknown level.', 400);
    // Absent from a copy of the app older than privileges: leave them as they are.
    const asked = b.privileges;
    if (asked !== undefined && !Array.isArray(asked)) return err('Expected a list of privileges.', 400);
    const given = asked && PRIVILEGES.filter((p) => asked.includes(p));
    if (given && given.length !== (asked as unknown[]).length) return err('Unknown privilege.', 400);
    const user = await db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first<UserRow>();
    if (!user) return err('No account has that email. Ask them to sign up first.', 404);
    if (user.admin) return err('That account is a super admin, so it already has every tool.', 409);
    // Anyone can sign up with someone else's address; only its owner can confirm it.
    if ((levels.length || given?.length) && !user.email_verified)
      return err('They have not confirmed that email yet. Ask them to open the link they were sent.', 409);
    await db
      .prepare('UPDATE users SET review_levels = ?, privileges = ? WHERE id = ?')
      .bind(levels.join(',') || null, given ? given.join(',') || null : user.privileges, user.id)
      .run();
  } else if (request.method !== 'GET') return err('Method not allowed.', 405);
  const { results } = await db
    .prepare('SELECT * FROM users WHERE admin = 1 OR review_levels IS NOT NULL OR privileges IS NOT NULL ORDER BY admin DESC, name, email')
    .all<UserRow>();
  return json({
    people: results.map((u) => ({
      email: u.email,
      name: u.name,
      levels: reviewLevels(u),
      privileges: privileges(u),
      superAdmin: u.admin === 1,
    })),
  });
}

export async function handleClaim(request: Request, db: Db, user: UserRow | null): Promise<Response> {
  if (request.method !== 'POST') return err('Method not allowed.', 405);
  if (!user) return err('Not signed in.', 401);
  await db.prepare('UPDATE users SET admin = 1 WHERE id = ?').bind(user.id).run();
  return json({ user: publicUser({ ...user, admin: 1 }) });
}

export async function handleReviews(request: Request, db: Db, user: UserRow | null, owner: boolean): Promise<Response> {
  if (!user && !owner) return err('Not signed in.', 401);
  await ensureSchema(db);
  const levels = user ? reviewLevels(user) : [];
  if (!owner && !levels.length) return err('This account cannot review questions.', 403);

  if (request.method === 'GET') {
    const { results } = await db
      .prepare(
        `SELECT r.*, u.name, u.email FROM reviews r JOIN users u ON u.id = r.user_id ${owner ? '' : 'WHERE r.user_id = ?'} ORDER BY r.id DESC`,
      )
      .bind(...(owner ? [] : [user!.id]))
      .all<ReviewRow>();
    return json({
      reviews: results.map((r) => ({
        id: r.id,
        key: r.item,
        title: r.title,
        verdict: r.verdict,
        note: r.note,
        instance: r.instance ? JSON.parse(r.instance) : null,
        at: r.created_at,
        ...(owner && { by: r.name, email: r.email }),
      })),
    });
  }

  if (request.method === 'POST') {
    const b = await body(request);
    const key = text(b?.key, 200);
    const note = text(b?.note, Infinity);
    const verdict = b?.verdict;
    if (!b || note.length > NOTE_MAX) return err(`Keep the note under ${NOTE_MAX} characters.`, 400);
    if (!user || !levels.some((l) => l === b?.level)) return err('This account cannot review questions at that level.', 403);
    if (!/^[a-z]+:\S+$/.test(key) || (verdict !== 'ok' && verdict !== 'problem')) return err('Expected a question and a verdict.', 400);
    if (verdict === 'problem' && !note) return err('Say what is wrong.', 400);
    const instance = b?.instance && typeof b.instance === 'object' ? JSON.stringify(b.instance) : null;
    // One verdict per question from each person: a new one replaces the old.
    await db.batch([
      db.prepare('DELETE FROM reviews WHERE user_id = ? AND item = ?').bind(user.id, key),
      db
        .prepare('INSERT INTO reviews (user_id, item, title, verdict, note, instance, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(user.id, key, text(b?.title, 200) || key, verdict, note, instance, Date.now()),
    ]);
    return json({ ok: true }, 201);
  }

  if (request.method === 'DELETE') {
    const id = Number(new URL(request.url).searchParams.get('id'));
    await db
      .prepare(`DELETE FROM reviews WHERE id = ? ${owner ? '' : 'AND user_id = ?'}`)
      .bind(id, ...(owner ? [] : [user!.id]))
      .run();
    return json({ ok: true });
  }
  return err('Method not allowed.', 405);
}
