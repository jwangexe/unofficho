/**
 * Accounts: email and password, or Google. Sessions are random tokens in an HttpOnly cookie, stored hashed.
 *
 *   GET    /api/auth/config               which sign-in methods are set up
 *   GET    /api/auth/me                   the signed-in student, or 401
 *   PATCH  /api/auth/me                   { name?, country?, heard? }: change the display name or country
 *   DELETE /api/auth/me                   delete the account and everything saved with it
 *   POST   /api/auth/signup               { email, password, name, country, heard? }: create an account and sign in
 *   POST   /api/auth/login                { email, password }
 *   POST   /api/auth/logout
 *   POST   /api/auth/verify               { token }: from the emailed link
 *   POST   /api/auth/resend-verification
 *   POST   /api/auth/forgot               { email }: email a reset link (always answers ok)
 *   POST   /api/auth/reset                { token, password }: from the emailed link; signs in
 *   GET    /api/auth/google?next=/calc    start Google sign-in
 *   GET    /api/auth/google/callback      Google sends the student back here
 */
import { COUNTRY_CODES } from '../src/features/account/countryCodes';
import { HEARD_FROM } from '../src/features/account/heard';
import { randomToken, sha256, hashPassword, verifyPassword, fromBase64 } from './crypto';
import { ensureSchema, publicUser, type Db, type UserRow } from './db';
import { sendLinkEmail, type EmailEnv } from './email';
import { overLimit } from './limit';
import { body, cookie, json, readCookie, safeNext } from './http';

export interface AuthEnv extends EmailEnv {
  DB: Db;
  /** OAuth client from Google Cloud; Google sign-in is hidden until both are set (see DEPLOY.md). */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  ADMIN_TOKEN?: string;
}

const SESSION = '__Host-sid';
const GOOGLE_STATE = '__Host-gstate';
const DAY = 86_400_000;
const SESSION_DAYS = 60;
const LOCK_AFTER = 10;
const LOCK_MS = 15 * 60_000;
/** At most one account email a minute per person. */
const EMAIL_GAP_MS = 60_000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const cleanEmail = (v: unknown) => (typeof v === 'string' && v.length <= 254 && EMAIL_RE.test(v.trim()) ? v.trim().toLowerCase() : null);
const goodPassword = (v: unknown): v is string => typeof v === 'string' && v.length >= 8 && v.length <= 200;
// eslint-disable-next-line no-control-regex
const cleanName = (v: unknown) => (typeof v === 'string' && /^[^\u0000-\u001f\u007f]{1,40}$/.test(v.trim()) ? v.trim() : null);

/** The code of a country on the list (src/features/account/countryCodes.ts), or null for anything else. */
export const cleanCountry = (v: unknown) => {
  const code = typeof v === 'string' ? v.toUpperCase() : '';
  return COUNTRY_CODES.includes(code) ? code : null;
};

/** The sources ticked, as stored, or null for none. The question is optional, so anything not on the list is dropped, not refused. */
const cleanHeard = (v: unknown) => (Array.isArray(v) && HEARD_FROM.filter((s) => v.includes(s)).join(',')) || null;

const err = (message: string, status: number) => json({ error: message }, status);
const tooMany = () => err('Too many requests from your network. Try again in an hour.', 429);

// ---- Sessions

/** The signed-in student, or null. */
export async function currentUser(request: Request, env: AuthEnv): Promise<UserRow | null> {
  const token = readCookie(request, SESSION);
  if (!token) return null;
  await ensureSchema(env.DB);
  return env.DB.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`)
    .bind(await sha256(token), Date.now())
    .first<UserRow>();
}

async function startSession(env: AuthEnv, userId: string): Promise<string> {
  const token = randomToken();
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(await sha256(token), userId, Date.now() + SESSION_DAYS * DAY)
    .run();
  return cookie(SESSION, token, SESSION_DAYS * 86_400);
}

const signedIn = (user: UserRow, setCookie: string, status = 200) => json({ user: publicUser(user) }, status, { 'Set-Cookie': setCookie });

const getUser = (env: AuthEnv, id: string) => env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first<UserRow>();

// ---- Emailed links

/** False if the email could not be sent. */
async function emailLink(env: AuthEnv, origin: string, user: UserRow, purpose: 'verify' | 'reset'): Promise<boolean> {
  const now = Date.now();
  if (now - user.last_email_at < EMAIL_GAP_MS) return true;
  const token = randomToken();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM email_tokens WHERE user_id = ? AND (purpose = ? OR expires_at < ?)').bind(user.id, purpose, now),
    env.DB.prepare('INSERT INTO email_tokens (token_hash, user_id, purpose, expires_at) VALUES (?, ?, ?, ?)').bind(
      await sha256(token),
      user.id,
      purpose,
      now + (purpose === 'verify' ? 3 * DAY : 60 * 60_000),
    ),
    env.DB.prepare('UPDATE users SET last_email_at = ? WHERE id = ?').bind(now, user.id),
  ]);
  const url = `${origin}/${purpose}?token=${token}`;
  const sent = await sendLinkEmail(
    env,
    user.email,
    purpose === 'verify'
      ? {
          subject: 'Confirm your email for UnoffIChO',
          intro: `Hi ${user.name}, please confirm this is your email address. It lets you reset your password if you forget it.`,
          action: 'Confirm email',
          url,
          outro: 'The link works for 3 days. If you did not create an UnoffIChO account, ignore this email.',
        }
      : {
          subject: 'Reset your UnoffIChO password',
          intro: `Hi ${user.name}, use this link to choose a new password.`,
          action: 'Choose a new password',
          url,
          outro: 'The link works for 1 hour. If you did not ask for this, ignore this email: your password has not changed.',
        },
  ).catch((e) => {
    console.error(e);
    return false;
  });
  // Nothing went out, so the student need not wait a minute to try again.
  if (!sent)
    await env.DB.prepare('UPDATE users SET last_email_at = ? WHERE id = ? AND last_email_at = ?')
      .bind(user.last_email_at, user.id, now)
      .run();
  return sent;
}

/** The user a still-valid emailed token belongs to; the token is used up. */
async function useToken(env: AuthEnv, token: unknown, purpose: 'verify' | 'reset'): Promise<UserRow | null> {
  if (typeof token !== 'string' || token.length > 100) return null;
  const hash = await sha256(token);
  const row = await env.DB.prepare('SELECT user_id FROM email_tokens WHERE token_hash = ? AND purpose = ? AND expires_at > ?')
    .bind(hash, purpose, Date.now())
    .first<{ user_id: string }>();
  if (!row) return null;
  await env.DB.prepare('DELETE FROM email_tokens WHERE token_hash = ?').bind(hash).run();
  return getUser(env, row.user_id);
}

// ---- Routes

export async function handleAuth(request: Request, env: AuthEnv, pathname: string): Promise<Response> {
  await ensureSchema(env.DB);
  const { method } = request;
  const origin = new URL(request.url).origin;
  const route = `${method} ${pathname}`;

  if (route === 'GET /api/auth/config') return json({ google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) });
  if (route === 'GET /api/auth/google') return googleStart(request, env);
  if (route === 'GET /api/auth/google/callback') return googleCallback(request, env);

  if (route === 'POST /api/auth/signup') {
    const b = await body(request);
    const email = cleanEmail(b?.email);
    const name = cleanName(b?.name);
    const country = cleanCountry(b?.country);
    const password = b?.password;
    if (!email) return err('Enter a valid email address.', 400);
    if (!name) return err('Choose a name of 1 to 40 characters.', 400);
    if (!goodPassword(password)) return err('Use a password of at least 8 characters.', 400);
    if (!country) return err('Choose a country from the list.', 400);
    if (await overLimit(request, env, 'signup')) return tooMany();
    if (await env.DB.prepare('SELECT 1 FROM users WHERE email = ?').bind(email).first()) {
      return err('There is already an account with this email. Sign in, or reset your password.', 409);
    }
    const user: UserRow = {
      id: crypto.randomUUID(),
      email,
      email_verified: 0,
      password_hash: await hashPassword(password),
      google_sub: null,
      name,
      country,
      country_asked: 1,
      heard: cleanHeard(b?.heard),
      created_at: Date.now(),
      failed_logins: 0,
      locked_until: 0,
      last_email_at: 0,
      news_off: 0,
      news_token: null,
      news_sent_at: 0,
      admin: 0,
      review_levels: null,
      privileges: null,
    };
    await env.DB.prepare(
      'INSERT INTO users (id, email, password_hash, name, country, country_asked, heard, created_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)',
    )
      .bind(user.id, email, user.password_hash, name, country, user.heard, user.created_at)
      .run();
    await emailLink(env, origin, user, 'verify');
    return signedIn(user, await startSession(env, user.id), 201);
  }

  if (route === 'POST /api/auth/login') {
    const b = await body(request);
    const email = cleanEmail(b?.email);
    const password = typeof b?.password === 'string' ? b.password : '';
    const user = email ? await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first<UserRow>() : null;
    const now = Date.now();
    const locked = () => err('Too many wrong passwords. Try again in 15 minutes, or reset your password.', 429);
    if (user && user.locked_until > now) return locked();
    if (user && !user.password_hash) {
      return err('This account signs in with Google. Use "Continue with Google", or reset your password to add one.', 400);
    }
    // Count this try before checking the password, in one statement: guesses sent at once each take one of the ten.
    // The tenth locks the account, and the right password clears the count and the lock.
    if (user) {
      const res = (await env.DB.prepare(
        `UPDATE users SET locked_until = CASE WHEN failed_logins + 1 >= ? THEN ? ELSE 0 END,
           failed_logins = CASE WHEN failed_logins + 1 >= ? THEN 0 ELSE failed_logins + 1 END
         WHERE id = ? AND locked_until <= ?`,
      )
        .bind(LOCK_AFTER, now + LOCK_MS, LOCK_AFTER, user.id, now)
        .run()) as { meta?: { changes?: number } };
      if (res.meta?.changes === 0) return locked();
    }
    // Hash even when there is no such account, so the response time does not reveal which emails have one.
    const ok = await verifyPassword(password, user?.password_hash ?? 'pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA==$AA==');
    if (!user || !ok) return err('Wrong email or password.', 401);
    await env.DB.prepare('UPDATE users SET failed_logins = 0, locked_until = 0 WHERE id = ?').bind(user.id).run();
    return signedIn(user, await startSession(env, user.id));
  }

  if (route === 'POST /api/auth/forgot') {
    const email = cleanEmail((await body(request))?.email);
    if (await overLimit(request, env, 'forgot')) return tooMany();
    const user = email ? await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first<UserRow>() : null;
    if (user) await emailLink(env, origin, user, 'reset');
    // The same answer either way, so this cannot be used to find out who has an account.
    return json({ ok: true });
  }

  if (route === 'POST /api/auth/reset') {
    const b = await body(request);
    const password = b?.password;
    if (!goodPassword(password)) return err('Use a password of at least 8 characters.', 400);
    const user = await useToken(env, b?.token, 'reset');
    if (!user) return err('This link has expired or was already used. Ask for a new one.', 400);
    // Reaching the inbox proves the email; every other session ends, in case someone else was signed in.
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET password_hash = ?, email_verified = 1, failed_logins = 0, locked_until = 0 WHERE id = ?').bind(
        await hashPassword(password),
        user.id,
      ),
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
    ]);
    return signedIn((await getUser(env, user.id))!, await startSession(env, user.id));
  }

  if (route === 'POST /api/auth/verify') {
    const user = await useToken(env, (await body(request))?.token, 'verify');
    if (!user) return err('This link has expired or was already used. Sign in and send a new one from Settings.', 400);
    await env.DB.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').bind(user.id).run();
    return json({ ok: true });
  }

  // Everything below needs a signed-in student.
  const user = await currentUser(request, env);
  if (!user) return err('Not signed in.', 401);

  if (route === 'GET /api/auth/me') return json({ user: publicUser(user) });

  if (route === 'PATCH /api/auth/me') {
    const b = await body(request);
    const name = b && 'name' in b ? cleanName(b.name) : user.name;
    if (!name) return err('Choose a name of 1 to 40 characters.', 400);
    // A country can be changed but not cleared. An account without one can still save its name with the country empty.
    // An old record may hold a code that is no longer accepted: sending it back unchanged keeps it.
    const country = b && 'country' in b && b.country !== user.country ? cleanCountry(b.country) : user.country;
    const empty = b?.country === '' || b?.country === null;
    if (b && 'country' in b && !country && (!empty || user.country)) return err('Choose a country from the list.', 400);
    const asked = country ? 1 : user.country_asked;
    const heard = cleanHeard(b?.heard) ?? user.heard;
    await env.DB.prepare('UPDATE users SET name = ?, country = ?, country_asked = ?, heard = ? WHERE id = ?')
      .bind(name, country, asked, heard, user.id)
      .run();
    return json({ user: publicUser({ ...user, name, country, country_asked: asked }) });
  }

  if (route === 'DELETE /api/auth/me') {
    await env.DB.batch(
      ['sessions', 'email_tokens', 'progress', 'usage', 'reviews']
        .map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(user.id))
        .concat(env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id)),
    );
    return json({ ok: true }, 200, { 'Set-Cookie': cookie(SESSION, '', 0) });
  }

  if (route === 'POST /api/auth/logout') {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?')
      .bind(await sha256(readCookie(request, SESSION)!))
      .run();
    return json({ ok: true }, 200, { 'Set-Cookie': cookie(SESSION, '', 0) });
  }

  if (route === 'POST /api/auth/resend-verification') {
    if (user.email_verified) return json({ ok: true });
    if (Date.now() - user.last_email_at < EMAIL_GAP_MS)
      return err('An email was sent less than a minute ago. Check your inbox and spam folder.', 429);
    if (await overLimit(request, env, 'resend')) return tooMany();
    if (!(await emailLink(env, origin, user, 'verify'))) return err('The email could not be sent. Try again in a few minutes.', 502);
    return json({ ok: true });
  }

  return err('Not found.', 404);
}

// ---- Google

const redirectUri = (request: Request) => `${new URL(request.url).origin}/api/auth/google/callback`;
const back = (to: string, cookies: string[] = []) => {
  const headers = new Headers({ Location: to, 'Cache-Control': 'no-store' });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(null, { status: 302, headers });
};

function googleStart(request: Request, env: AuthEnv): Response {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return back('/signin?error=google');
  const state = randomToken();
  const next = safeNext(new URL(request.url).searchParams.get('next'));
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri(request),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  }).toString();
  return back(url.toString(), [cookie(GOOGLE_STATE, `${state} ${next}`, 600)]);
}

interface GoogleClaims {
  iss: string;
  aud: string;
  exp: number;
  sub: string;
  email?: string;
  email_verified?: boolean;
  given_name?: string;
  name?: string;
}

async function googleCallback(request: Request, env: AuthEnv): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const [state, next] = (readCookie(request, GOOGLE_STATE) ?? '').split(' ');
  const clear = cookie(GOOGLE_STATE, '', 0);
  const fail = () => back('/signin?error=google', [clear]);
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !state || params.get('state') !== state || !params.get('code')) return fail();

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: params.get('code')!,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri(request),
      grant_type: 'authorization_code',
    }),
  }).catch(() => null);
  if (!res?.ok) return fail();
  // The ID token comes straight from Google over TLS, in exchange for our secret, so its signature need not be checked
  // (OpenID Connect Core 3.1.3.7); its claims still are.
  let c: GoogleClaims;
  try {
    const { id_token } = (await res.json()) as { id_token?: string };
    c = JSON.parse(new TextDecoder().decode(fromBase64(id_token!.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/'))));
  } catch {
    return fail();
  }
  const email = cleanEmail(c.email);
  if (!['https://accounts.google.com', 'accounts.google.com'].includes(c.iss) || c.aud !== env.GOOGLE_CLIENT_ID) return fail();
  if (c.exp * 1000 < Date.now() || !c.sub || !email || c.email_verified !== true) return fail();

  let user = await env.DB.prepare('SELECT * FROM users WHERE google_sub = ?').bind(c.sub).first<UserRow>();
  if (!user) {
    const existing = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first<UserRow>();
    if (existing) {
      // Link Google to the account with this email. If that email was never confirmed, whoever set its password may not
      // own the inbox, so the password and its sessions go: the Google owner keeps the account.
      const unconfirmed = existing.email_verified === 0;
      await env.DB.batch([
        env.DB.prepare(
          `UPDATE users SET google_sub = ?, email_verified = 1${unconfirmed ? ', password_hash = NULL' : ''} WHERE id = ?`,
        ).bind(c.sub, existing.id),
        ...(unconfirmed ? [env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(existing.id)] : []),
      ]);
      user = await getUser(env, existing.id);
    } else {
      const id = crypto.randomUUID();
      const name = cleanName((c.given_name ?? c.name ?? email.split('@')[0]!).slice(0, 40)) ?? 'Student';
      await env.DB.prepare('INSERT INTO users (id, email, email_verified, google_sub, name, created_at) VALUES (?, ?, 1, ?, ?, ?)')
        .bind(id, email, c.sub, name, Date.now())
        .run();
      // Google gives no country: the app asks for it, in a popup (CountryPrompt.tsx).
      user = await getUser(env, id);
    }
  }
  return back(safeNext(next), [clear, await startSession(env, user!.id)]);
}
