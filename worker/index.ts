/**
 * The Cloudflare Worker behind unofficho.org. Hashed build files under /assets/ go straight to the
 * assets layer; every other request reaches this code (see run_worker_first in wrangler.jsonc).
 *
 *   POST /api/suggestions   anyone: store a suggestion in D1
 *   GET  /api/suggestions   the owner, or an account with the 'suggestions' privilege: list them
 *   GET  /api/admin/check   owner only: 204 (used by /review)
 *   /api/admin/claim, /api/admin/people, /api/reviews   super admins, privileges and reviewers: see reviews.ts
 *   /api/auth/*             accounts: see auth.ts
 *   GET/PUT /api/progress   the signed-in student's progress: see progress.ts
 *   POST /api/usage         the signed-in student's time in the app: see stats.ts
 *   /api/admin/users, /api/admin/email   owner only: every account, and emailing some of them: see users.ts
 *   /api/unsubscribe        anyone with the link from one of those emails
 *   GET  /api/admin/stats   the owner, or an account with the 'stats' privilege: user, country and usage totals for /stats
 *
 * The owner sends the password (Authorization: Bearer <ADMIN_TOKEN>) or is signed in as a super admin.
 *
 * Anything else is a file from dist/ if there is one (pre-rendered pages included); else the app
 * shell for a client-only route; else dist/404.html with status 404.
 */
import { currentUser, handleAuth } from './auth';
import { crossOrigin } from './http';
import { overLimit } from './limit';
import { page } from './pages';
import { privileges } from './db';
import type { Privilege } from './privileges';
import { handleClaim, handlePeople, handleReviews } from './reviews';
import { handleStats, handleUsage } from './stats';
import { handleProgress } from './progress';
import { parseSuggestion } from './suggestions';
import { handleEmail, handleUnsubscribe, handleUsers } from './users';

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  /** Set with `npx wrangler secret put ADMIN_TOKEN`; reading suggestions is disabled without it. */
  ADMIN_TOKEN?: string;
  /** Account emails and Google sign-in: see auth.ts, email.ts and DEPLOY.md. */
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

let tableReady: Promise<unknown> | null = null;
/** Create the table on first use, so no separate migration step is needed. */
const ensureTable = (db: D1Database) =>
  (tableReady ??= db
    .prepare(
      `CREATE TABLE IF NOT EXISTS suggestions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        kind TEXT NOT NULL,
        message TEXT NOT NULL,
        name TEXT,
        page TEXT
      )`,
    )
    .run()
    .catch((e) => {
      tableReady = null;
      throw e;
    }));

/** Constant-time comparison, so the token cannot be guessed from response timing. */
function sameToken(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

async function suggestions(request: Request, env: Env): Promise<Response> {
  await ensureTable(env.DB);

  if (request.method === 'POST') {
    if (Number(request.headers.get('Content-Length') ?? 0) > 16_384) return json({ error: 'Too long.' }, 413);
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'Expected JSON.' }, 400);
    }
    const parsed = parseSuggestion(body);
    if (!parsed.ok) return json({ error: parsed.error }, 400);
    if (await overLimit(request, env, 'suggestion'))
      return json({ error: 'Too many requests from your network. Try again in an hour.' }, 429);
    const { kind, message, name, page } = parsed.value;
    await env.DB.prepare('INSERT INTO suggestions (kind, message, name, page) VALUES (?, ?, ?, ?)').bind(kind, message, name, page).run();
    return json({ ok: true }, 201);
  }

  if (request.method === 'GET') {
    const denied = await requireOwner(request, env, 'suggestions');
    if (denied) return denied;
    const { results } = await env.DB.prepare(
      'SELECT id, created_at, kind, message, name, page FROM suggestions ORDER BY id DESC LIMIT 500',
    ).all();
    return json({ suggestions: results });
  }

  return json({ error: 'Method not allowed.' }, 405);
}

/**
 * null if the request comes from the owner, with the password or signed in as a super admin, or from an account given
 * `privilege`; else the error response to send. Read from the database each time, so a privilege taken away stops at once.
 */
async function requireOwner(request: Request, env: Env, privilege?: Privilege): Promise<Response | null> {
  const denied = requirePassword(request, env);
  if (!denied) return null;
  const user = await currentUser(request, env);
  return user && (user.admin === 1 || (privilege && privileges(user).includes(privilege))) ? null : denied;
}

/** null if the request carries the owner's password, else the error response to send. */
function requirePassword(request: Request, env: Env): Response | null {
  if (!env.ADMIN_TOKEN) return json({ error: 'Reading is disabled until ADMIN_TOKEN is set.' }, 503);
  if (!sameToken(request.headers.get('Authorization') ?? '', `Bearer ${env.ADMIN_TOKEN}`)) return json({ error: 'Wrong password.' }, 401);
  return null;
}

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    try {
      const account = /^\/api\/(auth\/|admin\/|(progress|usage|reviews)$)/.test(pathname);
      if (account && crossOrigin(request)) return json({ error: 'Cross-site request refused.' }, 403);
      if (pathname === '/api/admin/check') return (await requireOwner(request, env)) ?? new Response(null, { status: 204 });
      if (pathname === '/api/suggestions') return await suggestions(request, env);
      if (pathname === '/api/admin/stats') return (await requireOwner(request, env, 'stats')) ?? (await handleStats(env.DB));
      if (pathname === '/api/admin/people') return (await requireOwner(request, env)) ?? (await handlePeople(request, env.DB));
      if (pathname === '/api/admin/users') return (await requireOwner(request, env)) ?? (await handleUsers(request, env.DB));
      if (pathname === '/api/admin/email')
        return (await requireOwner(request, env)) ?? (await handleEmail(request, env, await currentUser(request, env)));
      if (pathname === '/api/unsubscribe') return await handleUnsubscribe(request, env.DB);
      // Only the password makes a super admin: being one already is not enough to add another.
      if (pathname === '/api/admin/claim')
        return requirePassword(request, env) ?? (await handleClaim(request, env.DB, await currentUser(request, env)));
      if (pathname === '/api/reviews')
        return await handleReviews(request, env.DB, await currentUser(request, env), !(await requireOwner(request, env)));
      if (pathname.startsWith('/api/auth/')) return await handleAuth(request, env, pathname);
      if (pathname === '/api/progress') {
        const user = await currentUser(request, env);
        return user ? await handleProgress(request, env.DB, user.id) : json({ error: 'Not signed in.' }, 401);
      }
      if (pathname === '/api/usage') {
        const user = await currentUser(request, env);
        return user ? await handleUsage(request, env.DB, user.id) : json({ error: 'Not signed in.' }, 401);
      }
      if (pathname.startsWith('/api/')) return json({ error: 'Not found.' }, 404);
    } catch (e) {
      console.error(e);
      return json({ error: 'Something went wrong on the server.' }, 500);
    }
    return page(request, env.ASSETS);
  },
} satisfies ExportedHandler<Env>;
