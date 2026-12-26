import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleAuth, currentUser, type AuthEnv } from '../worker/auth';
import { hashPassword, verifyPassword } from '../worker/crypto';
import type { Db } from '../worker/db';
import { crossOrigin, safeNext } from '../worker/http';
import { handleProgress, summarise } from '../worker/progress';
import { handleStats, handleUsage } from '../worker/stats';
import { memoryD1 } from './memoryD1';

const ORIGIN = 'https://unofficho.org';
let env: AuthEnv;
let emails: { to: string; text: string }[];
let google: Record<string, unknown> | null;
let emailDown: boolean;

beforeEach(() => {
  env = { DB: memoryD1(), RESEND_API_KEY: 'test', GOOGLE_CLIENT_ID: 'gid', GOOGLE_CLIENT_SECRET: 'gsecret' };
  emails = [];
  google = null;
  emailDown = false;
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url === 'https://api.resend.com/emails') {
      if (emailDown) return new Response('quota', { status: 429 });
      const b = JSON.parse(init.body as string);
      emails.push({ to: b.to[0], text: b.text });
      return new Response('{}');
    }
    if (url === 'https://oauth2.googleapis.com/token') {
      const payload = Buffer.from(JSON.stringify(google)).toString('base64url');
      return Response.json({ id_token: `h.${payload}.s` });
    }
    throw new Error(`unexpected fetch ${url}`);
  });
});
afterEach(() => vi.unstubAllGlobals());

/** A request through the auth routes, as the browser would send it with `sid` as its cookie. */
async function call(method: string, path: string, data?: unknown, sid?: string, extraCookie = '') {
  const headers: Record<string, string> = {};
  if (data !== undefined) headers['Content-Type'] = 'application/json';
  const cookies = [sid && `__Host-sid=${sid}`, extraCookie].filter(Boolean).join('; ');
  if (cookies) headers.Cookie = cookies;
  const req = new Request(`${ORIGIN}${path}`, { method, headers, body: data === undefined ? undefined : JSON.stringify(data) });
  const res = await handleAuth(req, env, new URL(req.url).pathname);
  const setCookies = res.headers.getSetCookie();
  const session = setCookies.map((c) => /^__Host-sid=([^;]*)/.exec(c)?.[1]).find((v) => v !== undefined);
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null, sid: session, setCookies, location: res.headers.get('Location') };
}

const tokenFrom = (text: string) => /token=([\w-]+)/.exec(text)![1]!;
const signup = (email = 'sam@example.com', password = 'correct horse') =>
  call('POST', '/api/auth/signup', { email, password, name: 'Sam', country: 'GB' });

describe('passwords', () => {
  it('hash with a fresh salt and verify only the right password', async () => {
    const a = await hashPassword('hunter22!');
    expect(a).toMatch(/^pbkdf2\$100000\$/);
    expect(a).not.toBe(await hashPassword('hunter22!'));
    expect(await verifyPassword('hunter22!', a)).toBe(true);
    expect(await verifyPassword('hunter23!', a)).toBe(false);
  });
});

describe('sign up, confirm the email, sign in and out', () => {
  it('creates the account, signs in, and emails a confirmation link', async () => {
    const r = await signup('  Sam@Example.com ');
    expect(r.status).toBe(201);
    expect(r.body.user).toMatchObject({ email: 'sam@example.com', name: 'Sam', emailVerified: false, hasPassword: true, google: false });
    // The sign-up form already asked for a country, so the popup does not.
    expect(r.body.user.countryAsked).toBe(true);
    expect(r.setCookies[0]).toMatch(/HttpOnly; Secure; SameSite=Lax/);
    expect((await call('GET', '/api/auth/me', undefined, r.sid)).body.user.email).toBe('sam@example.com');

    expect(emails).toHaveLength(1);
    expect(emails[0]!.text).toContain(`${ORIGIN}/verify?token=`);
    expect((await call('POST', '/api/auth/verify', { token: tokenFrom(emails[0]!.text) })).status).toBe(200);
    expect((await call('GET', '/api/auth/me', undefined, r.sid)).body.user.emailVerified).toBe(true);
    expect((await call('POST', '/api/auth/verify', { token: tokenFrom(emails[0]!.text) })).status).toBe(400);
  });

  it('rejects bad input and a second account on the same email', async () => {
    expect((await call('POST', '/api/auth/signup', { email: 'nope', password: 'longenough', name: 'A', country: 'GB' })).status).toBe(400);
    expect((await call('POST', '/api/auth/signup', { email: 'a@b.co', password: 'short', name: 'A', country: 'GB' })).status).toBe(400);
    expect((await call('POST', '/api/auth/signup', { email: 'a@b.co', password: 'longenough', name: '', country: 'GB' })).status).toBe(400);
    for (const country of [undefined, '', 'Ireland', 'ZZ', 'xx']) {
      const r = await call('POST', '/api/auth/signup', { email: 'a@b.co', password: 'longenough', name: 'A', country });
      expect(r).toMatchObject({ status: 400, body: { error: 'Choose a country from the list.' } });
    }
    await signup();
    expect((await signup('SAM@example.com')).status).toBe(409);
  });

  it('signs in with the right password only, and locks after ten wrong ones', async () => {
    await signup();
    expect((await call('POST', '/api/auth/login', { email: 'sam@example.com', password: 'wrong pass' })).status).toBe(401);
    expect((await call('POST', '/api/auth/login', { email: 'nobody@example.com', password: 'whatever1' })).status).toBe(401);
    const ok = await call('POST', '/api/auth/login', { email: 'sam@example.com', password: 'correct horse' });
    expect(ok.status).toBe(200);
    expect(ok.sid).toBeTruthy();

    for (let i = 0; i < 10; i++) await call('POST', '/api/auth/login', { email: 'sam@example.com', password: 'wrong pass' });
    expect((await call('POST', '/api/auth/login', { email: 'sam@example.com', password: 'correct horse' })).status).toBe(429);
  });

  it('tries at most ten of many passwords sent at once, and none after the lock', async () => {
    await signup();
    const login = (password: string) => call('POST', '/api/auth/login', { email: 'sam@example.com', password });
    const guesses = await Promise.all([...Array.from({ length: 29 }, (_, i) => login(`wrong pass ${i}`)), login('correct horse')]);
    const count = (status: number) => guesses.filter((r) => r.status === status).length;
    expect([count(200), count(401), count(429)]).toEqual([0, 10, 20]);
    expect((await login('correct horse')).status).toBe(429);
    // Once the lock has passed, the right password signs in and the count starts again.
    await env.DB.prepare('UPDATE users SET locked_until = 1').run();
    expect((await login('correct horse')).status).toBe(200);
    expect(await env.DB.prepare('SELECT failed_logins, locked_until FROM users').first()).toEqual({ failed_logins: 0, locked_until: 0 });
  });

  it('lets the right password in on the tenth try, and does not leave the account locked', async () => {
    await signup();
    const login = (password: string) => call('POST', '/api/auth/login', { email: 'sam@example.com', password });
    for (let i = 0; i < 9; i++) await login('wrong pass');
    expect((await login('correct horse')).status).toBe(200);
    expect((await login('correct horse')).status).toBe(200);
  });

  it('says so when a confirmation email could not be sent, and allows another try at once', async () => {
    emailDown = true;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { sid, status } = await signup();
    expect(status).toBe(201);
    expect(await call('POST', '/api/auth/resend-verification', undefined, sid)).toMatchObject({
      status: 502,
      body: { error: 'The email could not be sent. Try again in a few minutes.' },
    });
    // Asking for a reset link still gives nothing away about who has an account.
    expect((await call('POST', '/api/auth/forgot', { email: 'sam@example.com' })).body).toEqual({ ok: true });
    emailDown = false;
    expect((await call('POST', '/api/auth/resend-verification', undefined, sid)).status).toBe(200);
    expect(emails).toHaveLength(1);
    expect((await call('POST', '/api/auth/resend-verification', undefined, sid)).status).toBe(429);
  });

  it('signing out ends that session', async () => {
    const { sid } = await signup();
    expect((await call('POST', '/api/auth/logout', undefined, sid)).setCookies[0]).toMatch(/Max-Age=0/);
    expect((await call('GET', '/api/auth/me', undefined, sid)).status).toBe(401);
  });

  it('renames, and deletes the account with its progress', async () => {
    const { sid } = await signup();
    expect((await call('PATCH', '/api/auth/me', { name: '  Sam W ' }, sid)).body.user.name).toBe('Sam W');
    const me = (await call('GET', '/api/auth/me', undefined, sid)).body.user;
    await handleProgress(put(0, sample), env.DB, me.id);
    expect((await call('DELETE', '/api/auth/me', undefined, sid)).status).toBe(200);
    expect((await call('GET', '/api/auth/me', undefined, sid)).status).toBe(401);
    expect(await env.DB.prepare('SELECT * FROM progress').first()).toBeNull();
    expect((await signup()).status).toBe(201);
  });
});

describe('forgotten password', () => {
  it('answers the same for unknown emails, and the link resets the password and ends other sessions', async () => {
    const { sid } = await signup();
    emails = [];
    expect((await call('POST', '/api/auth/forgot', { email: 'nobody@example.com' })).body).toEqual({ ok: true });
    expect(emails).toHaveLength(0);

    // The sign-up email was under a minute ago: no second email yet.
    expect((await call('POST', '/api/auth/forgot', { email: 'sam@example.com' })).body).toEqual({ ok: true });
    expect(emails).toHaveLength(0);
    await env.DB.prepare('UPDATE users SET last_email_at = 0').run();
    await call('POST', '/api/auth/forgot', { email: 'sam@example.com' });
    expect(emails[0]!.text).toContain('/reset?token=');

    const token = tokenFrom(emails[0]!.text);
    expect((await call('POST', '/api/auth/reset', { token, password: 'short' })).status).toBe(400);
    const r = await call('POST', '/api/auth/reset', { token, password: 'new password!' });
    expect(r.status).toBe(200);
    expect(r.body.user.emailVerified).toBe(true);
    expect((await call('GET', '/api/auth/me', undefined, sid)).status).toBe(401);
    expect((await call('GET', '/api/auth/me', undefined, r.sid)).status).toBe(200);
    expect((await call('POST', '/api/auth/reset', { token, password: 'again password' })).status).toBe(400);
    expect((await call('POST', '/api/auth/login', { email: 'sam@example.com', password: 'new password!' })).status).toBe(200);
  });
});

describe('Google sign-in', () => {
  const start = async () => {
    const r = await call('GET', '/api/auth/google?next=/progress');
    const url = new URL(r.location!);
    expect(url.origin).toBe('https://accounts.google.com');
    expect(url.searchParams.get('redirect_uri')).toBe(`${ORIGIN}/api/auth/google/callback`);
    return { state: url.searchParams.get('state')!, cookie: r.setCookies[0]!.split(';')[0]! };
  };
  const claims = (over: Record<string, unknown> = {}) => ({
    iss: 'https://accounts.google.com',
    aud: 'gid',
    exp: Date.now() / 1000 + 600,
    sub: 'g-123',
    email: 'sam@example.com',
    email_verified: true,
    given_name: 'Sam',
    ...over,
  });
  const finish = (state: string, stateCookie: string) =>
    call('GET', `/api/auth/google/callback?code=c&state=${state}`, undefined, undefined, stateCookie);

  it('creates a confirmed account and returns to the page the student came from', async () => {
    const { state, cookie } = await start();
    google = claims();
    const r = await finish(state, cookie);
    expect(r.location).toBe('/progress');
    const me = (await call('GET', '/api/auth/me', undefined, r.sid)).body.user;
    expect(me).toMatchObject({ email: 'sam@example.com', name: 'Sam', emailVerified: true, hasPassword: false, google: true });
    // Google gives no country, so the app asks until there is one. An older copy of the app can still send a skip.
    expect(me.countryAsked).toBe(false);
    const skipped = await call('PATCH', '/api/auth/me', { country: '' }, r.sid);
    expect(skipped.body.user).toMatchObject({ country: null, countryAsked: false });
    const answered = await call('PATCH', '/api/auth/me', { country: 'IE' }, r.sid);
    expect(answered.body.user).toMatchObject({ country: 'IE', countryAsked: true });
    expect((await call('GET', '/api/auth/me', undefined, r.sid)).body.user.countryAsked).toBe(true);
    expect((await call('POST', '/api/auth/login', { email: 'sam@example.com', password: 'anything1' })).status).toBe(400);
  });

  it('never sends the student to another site afterwards', async () => {
    const started = await call('GET', '/api/auth/google?next=/%09/evil.example/x');
    google = claims();
    const r = await finish(new URL(started.location!).searchParams.get('state')!, started.setCookies[0]!.split(';')[0]!);
    expect(r.location).toBe('/calc');
  });

  it('refuses a forged state, another app’s token, or an unconfirmed Google email', async () => {
    const { state, cookie } = await start();
    google = claims();
    expect((await finish('forged', cookie)).location).toBe('/signin?error=google');
    google = claims({ aud: 'someone-else' });
    expect((await finish(state, cookie)).location).toBe('/signin?error=google');
    google = claims({ email_verified: false });
    expect((await finish(state, cookie)).location).toBe('/signin?error=google');
  });

  it('goes back to the sign-in page if the student cancels or Google cannot be reached', async () => {
    const { state, cookie } = await start();
    const cancelled = await call('GET', `/api/auth/google/callback?error=access_denied&state=${state}`, undefined, undefined, cookie);
    expect(cancelled.location).toBe('/signin?error=google');
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('network');
    });
    expect((await finish(state, cookie)).location).toBe('/signin?error=google');
  });

  it('taking over an unconfirmed email account removes the password whoever set it', async () => {
    const squatter = await signup('sam@example.com', 'squatter pass');
    const { state, cookie } = await start();
    google = claims();
    const r = await finish(state, cookie);
    expect((await call('GET', '/api/auth/me', undefined, r.sid)).body.user).toMatchObject({ google: true, hasPassword: false });
    expect((await call('GET', '/api/auth/me', undefined, squatter.sid)).status).toBe(401);
    expect((await call('POST', '/api/auth/login', { email: 'sam@example.com', password: 'squatter pass' })).status).toBe(400);
  });

  it('links to a confirmed account and keeps its password', async () => {
    await signup();
    await env.DB.prepare('UPDATE users SET email_verified = 1').run();
    const { state, cookie } = await start();
    google = claims();
    expect((await finish(state, cookie)).location).toBe('/progress');
    expect((await call('POST', '/api/auth/login', { email: 'sam@example.com', password: 'correct horse' })).body.user).toMatchObject({
      google: true,
      hasPassword: true,
    });
  });
});

const sample = { format: 'unofficho-progress', version: 1, exportedAt: 1, data: { srs: [], attempts: [], flags: [], settings: [] } };
const put = (baseVersion: number, data: unknown) =>
  new Request(`${ORIGIN}/api/progress`, { method: 'PUT', body: JSON.stringify({ baseVersion, data }) });

describe('progress', () => {
  it('saves and loads, and refuses a save based on an old version', async () => {
    const { sid } = await signup();
    const user = (await currentUser(new Request(ORIGIN, { headers: { Cookie: `__Host-sid=${sid}` } }), env))!;
    const get = async () => (await handleProgress(new Request(`${ORIGIN}/api/progress`), env.DB, user.id)).json();
    expect(await get()).toEqual({ version: 0, data: null });

    expect(await (await handleProgress(put(0, sample), env.DB, user.id)).json()).toEqual({ version: 1 });
    expect(await get()).toEqual({ version: 1, data: sample });
    const stale = await handleProgress(put(0, sample), env.DB, user.id);
    expect(stale.status).toBe(409);
    expect(await stale.json()).toMatchObject({ version: 1 });
    expect((await handleProgress(put(1, { nope: 1 }), env.DB, user.id)).status).toBe(400);
  });
});

describe("country, time in the app and the owner's stats", () => {
  const NOW = Date.parse('2026-12-12T12:00:00Z');
  // Sign-ups read the clock, so it has to agree with NOW.
  beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: NOW }));
  afterEach(() => void vi.useRealTimers());
  const userOf = async (sid: string) => (await currentUser(new Request(ORIGIN, { headers: { Cookie: `__Host-sid=${sid}` } }), env))!;
  const usage = (userId: string, days: unknown) =>
    handleUsage(new Request(`${ORIGIN}/api/usage`, { method: 'POST', body: JSON.stringify({ days }) }), env.DB, userId, NOW);

  it('keeps a country on record that is no longer offered, until another is chosen', async () => {
    const { sid } = await signup();
    await env.DB.prepare("UPDATE users SET country = 'ZZ'").bind().run();
    for (const body of [{ name: 'Samuel' }, { name: 'Samuel', country: 'ZZ' }])
      expect((await call('PATCH', '/api/auth/me', body, sid)).body.user).toMatchObject({ name: 'Samuel', country: 'ZZ' });
    expect((await call('PATCH', '/api/auth/me', { country: 'IE' }, sid)).body.user.country).toBe('IE');
    expect((await call('PATCH', '/api/auth/me', { country: 'ZZ' }, sid)).status).toBe(400);
  });

  it('keeps the country chosen at sign-up, and changes it but does not clear it from Settings', async () => {
    const r = await call('POST', '/api/auth/signup', { email: 'ana@example.com', password: 'correct horse', name: 'Ana', country: 'gb' });
    expect(r.body.user.country).toBe('GB');
    expect((await call('PATCH', '/api/auth/me', { country: 'IE' }, r.sid)).body.user).toMatchObject({ country: 'IE', name: 'Ana' });
    for (const country of ['Ireland', 'ZZ']) expect((await call('PATCH', '/api/auth/me', { country }, r.sid)).status).toBe(400);
    expect((await call('PATCH', '/api/auth/me', { country: '' }, r.sid)).status).toBe(400);
    expect((await call('GET', '/api/auth/me', undefined, r.sid)).body.user.country).toBe('IE');
  });

  it('keeps how a student heard of the app, from the form or the popup, and counts each source for the owner', async () => {
    const join = (email: string, heard?: unknown) =>
      call('POST', '/api/auth/signup', { email, password: 'correct horse', name: 'Ana', country: 'GB', heard });
    // It is optional, so an odd answer never stops anyone signing up: what is not on the list is dropped.
    expect((await join('a@example.com', ['teacher', 'reddit', 'reddit', 'nonsense', 7])).status).toBe(201);
    expect((await join('b@example.com', 'teacher')).status).toBe(201);
    const c = await join('c@example.com');
    expect(c.status).toBe(201);
    const heard = async () =>
      (await env.DB.prepare('SELECT heard FROM users ORDER BY email').all<{ heard: string | null }>()).results.map((r) => r.heard);
    expect(await heard()).toEqual(['teacher,reddit', null, null]);
    // The popup sends it with the country; a later change of name leaves it alone.
    await call('PATCH', '/api/auth/me', { country: 'IE', heard: ['reddit'] }, c.sid);
    await call('PATCH', '/api/auth/me', { name: 'Cy' }, c.sid);
    expect(await heard()).toEqual(['teacher,reddit', null, 'reddit']);
    const stats = (await (await handleStats(env.DB, NOW)).json()) as { heard: unknown };
    expect(stats.heard).toEqual({
      answered: 2,
      sources: [
        { source: 'reddit', users: 2 },
        { source: 'teacher', users: 1 },
      ],
    });
  });

  it('leaves alone an account that skipped the question when it was optional', async () => {
    const { sid } = await signup();
    await env.DB.prepare('UPDATE users SET country = NULL').bind().run();
    const r = await call('PATCH', '/api/auth/me', { name: 'Samuel', country: '' }, sid);
    expect(r.body.user).toMatchObject({ name: 'Samuel', country: null, countryAsked: true });
  });

  it('adds up time per day, caps a day at 24 hours, ignores nonsense, and is deleted with the account', async () => {
    const { sid } = await signup();
    const me = await userOf(sid!);
    await usage(me.id, { '2026-12-12': 120, '2026-12-11': 60 });
    await usage(me.id, { '2026-12-12': 30, '2026-10-01': 50, '2027-01-01': 50, '2026-12-10': -5, today: 9 });
    await usage(me.id, { '2026-12-11': 86_400 });
    const { results } = await env.DB.prepare('SELECT day, seconds FROM usage ORDER BY day').all();
    expect(results).toEqual([
      { day: '2026-12-11', seconds: 86_400 },
      { day: '2026-12-12', seconds: 150 },
    ]);
    expect((await usage(me.id, [1, 2])).status).toBe(400);
    await call('DELETE', '/api/auth/me', undefined, sid);
    expect(await env.DB.prepare('SELECT * FROM usage').first()).toBeNull();
  });

  it('summarises a progress file by section and level', () => {
    const file = {
      ...sample,
      data: {
        ...sample.data,
        attempts: [
          { itemId: 'calc:a', section: 'calc', ts: 5 },
          { itemId: 'calc:a', section: 'calc', ts: 9 },
          { itemId: 'reagent:b', section: 'reagents', ts: 7 },
        ],
        settings: [{ key: 'level', value: 'ukcho' }],
      },
    };
    expect(summarise(file)).toEqual({ answers: 3, sections: { calc: 2, reagents: 1 }, items: 2, level: 'ukcho', lastAnswer: 9 });
  });

  it('makes the tables if there are none yet, and counts nothing', async () => {
    const res = await handleStats(memoryD1(), NOW);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ users: { total: 0 }, active: { day1: 0, day7: 0, day30: 0 }, time: { totalMinutes: 0 } });
  });

  it('totals users, countries, time and practice without names or emails', async () => {
    const a = await call('POST', '/api/auth/signup', { email: 'ana@example.com', password: 'correct horse', name: 'Ana', country: 'GB' });
    const b = await call('POST', '/api/auth/signup', { email: 'ben@example.com', password: 'correct horse', name: 'Ben', country: 'GB' });
    await call('POST', '/api/auth/signup', { email: 'cy@example.com', password: 'correct horse', name: 'Cy', country: 'GB' });
    // An account from when the country was optional.
    await env.DB.prepare('UPDATE users SET country = NULL WHERE email = ?').bind('cy@example.com').run();
    const ana = await userOf(a.sid!);
    const ben = await userOf(b.sid!);
    await usage(ana.id, { '2026-12-12': 600, '2026-12-01': 1200 });
    await usage(ben.id, { '2026-12-12': 300 });
    const file = {
      ...sample,
      data: { ...sample.data, attempts: [{ itemId: 'calc:a', section: 'calc', ts: NOW }], settings: [{ key: 'level', value: 'icho' }] },
    };
    await handleProgress(put(0, file), env.DB, ana.id);

    // One trip to the database, however many counts: it can be a long way from the Worker.
    let trips = 0;
    const counted: Db = { prepare: (sql) => env.DB.prepare(sql), batch: (all) => (trips++, env.DB.batch(all)) };
    const res = await handleStats(counted, NOW);
    expect(trips).toBe(1);
    const text = await res.clone().text();
    expect(text).not.toContain('example.com');
    expect(text).not.toContain('Ana');
    const s = await res.json();
    expect(s.users).toMatchObject({ total: 3, confirmed: 0, password: 3, google: 0, new1: 3, new30: 3 });
    expect(s.signupsByDay).toHaveLength(30);
    expect(s.signupsByDay[0]).toEqual({ day: '2026-11-13', n: 0 });
    expect(s.signupsByDay.at(-1)).toEqual({ day: '2026-12-12', n: 3 });
    expect(s.countries).toEqual([
      { country: 'GB', users: 2, active30: 2, minutes30: 35 },
      { country: null, users: 1, active30: 0, minutes30: 0 },
    ]);
    expect(s.active).toEqual({ day1: 2, day7: 2, day30: 2 });
    expect(s.time).toMatchObject({ totalMinutes: 35, minutes7: 15, minutes30: 35, perActiveUser30: 18 });
    expect(s.time.daily).toHaveLength(30);
    expect(s.time.daily.at(-1)).toEqual({ day: '2026-12-12', minutes: 15, users: 2 });
    expect(s.practice).toEqual({ answers: 1, answered7: 1, sections: { calc: 1 }, levels: { icho: 1 } });
  });

  it('puts each student on the UTC day they joined, and leaves out older ones', async () => {
    const times = ['2026-12-12T00:00:00Z', '2026-12-11T23:59:59Z', '2026-11-13T00:00:00Z', '2026-11-12T23:59:59Z'];
    for (const [i, t] of times.entries()) {
      await call('POST', '/api/auth/signup', { email: `s${i}@example.com`, password: 'correct horse', name: 'S', country: 'GB' });
      await env.DB.prepare('UPDATE users SET created_at = ? WHERE email = ?').bind(Date.parse(t), `s${i}@example.com`).run();
    }
    const s = await (await handleStats(env.DB, NOW)).json();
    expect(s.signupsByDay.filter((d: { n: number }) => d.n)).toEqual([
      { day: '2026-11-13', n: 1 },
      { day: '2026-12-11', n: 1 },
      { day: '2026-12-12', n: 1 },
    ]);
    expect(s.users).toMatchObject({ total: 4, new1: 1 });
  });
});

describe('request checks', () => {
  it('refuses changes sent from another site', () => {
    const from = (origin: string | null, method = 'POST') =>
      crossOrigin(new Request(`${ORIGIN}/api/auth/logout`, { method, headers: origin ? { Origin: origin } : {} }));
    expect(from('https://evil.example')).toBe(true);
    expect(from(ORIGIN)).toBe(false);
    expect(from('https://evil.example', 'GET')).toBe(false);
  });

  it('only returns to pages on this site after signing in', () => {
    expect(safeNext('/book/vsepr')).toBe('/book/vsepr');
    expect(safeNext('//evil.example')).toBe('/calc');
    expect(safeNext('https://evil.example')).toBe('/calc');
    expect(safeNext('/\\evil.example')).toBe('/calc');
    // Browsers drop tabs and line breaks from an address, which would leave //evil.example.
    for (const c of ['\t', '\n', '\r', '\0']) expect(safeNext(`/${c}/evil.example/x`)).toBe('/calc');
    expect(safeNext('/calc?mode=papers#top')).toBe('/calc?mode=papers#top');
  });
});
