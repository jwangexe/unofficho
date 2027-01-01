/** The admin account, reviewers and the hourly limits, through the Worker's front door. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Db } from '../worker/db';
import { network, PER_HOUR } from '../worker/limit';
import { memoryD1 } from './memoryD1';

const ORIGIN = 'https://unofficho.org';
const Authorization = 'Bearer the owner';
let worker: { fetch: (request: Request, env: unknown) => Promise<Response> };
let env: { DB: Db; ASSETS: unknown; ADMIN_TOKEN?: string };

beforeEach(async () => {
  vi.resetModules();
  worker = ((await import(/* @vite-ignore */ new URL('../worker/index.ts', import.meta.url).href)) as { default: typeof worker }).default;
  env = { DB: memoryD1(), ASSETS: {}, ADMIN_TOKEN: 'the owner' };
});

async function call(method: string, path: string, headers: Record<string, string> = {}, data?: unknown) {
  const res = await worker.fetch(
    new Request(`${ORIGIN}${path}`, { method, headers, body: data === undefined ? undefined : JSON.stringify(data) }),
    env,
  );
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null, cookie: res.headers.getSetCookie()[0]?.split(';')[0] ?? '' };
}
/** An account, with its email confirmed unless told otherwise. Returns its cookie. */
async function account(name: string, confirmed = true) {
  const email = `${name}@example.com`;
  const r = await call('POST', '/api/auth/signup', {}, { email, password: 'correct horse', name, country: 'GB' });
  if (confirmed) await env.DB.prepare('UPDATE users SET email_verified = 1 WHERE email = ?').bind(email).run();
  return { Cookie: r.cookie };
}
const people = (headers: Record<string, string>, email: string, levels: unknown) =>
  call('PUT', '/api/admin/people', headers, { email, levels });
const ok = { key: 'template:gcse-mr', title: 'Relative formula mass', level: 'gcse', verdict: 'ok' };

describe('the admin account', () => {
  it('is made with the password while signed in, then opens the owner’s routes without it', async () => {
    const me = await account('ana');
    expect((await call('POST', '/api/admin/claim', me)).status).toBe(401);
    expect((await call('POST', '/api/admin/claim', { ...me, Authorization: 'Bearer wrong' })).status).toBe(401);
    expect((await call('POST', '/api/admin/claim', { Authorization })).status).toBe(401);
    expect((await call('GET', '/api/admin/check', me)).status).toBe(401);

    const made = await call('POST', '/api/admin/claim', { ...me, Authorization });
    expect(made.body.user).toMatchObject({ email: 'ana@example.com', admin: true });
    expect((await call('GET', '/api/admin/check', me)).status).toBe(204);
    for (const path of ['/api/admin/stats', '/api/suggestions', '/api/admin/people', '/api/reviews'])
      expect((await call('GET', path, me)).status, path).toBe(200);
    // Not to anyone else.
    expect((await call('GET', '/api/admin/people', await account('ben'))).status).toBe(401);
  });

  it('cannot be had by asking: sign-up and profile changes ignore it', async () => {
    const extra = { admin: 1, review_levels: 'gcse', reviewLevels: ['gcse'] };
    const r = await call(
      'POST',
      '/api/auth/signup',
      {},
      { email: 'eve@example.com', password: 'correct horse', name: 'Eve', country: 'GB', ...extra },
    );
    expect(r.body.user).toMatchObject({ admin: false, reviewLevels: [] });
    const me = { Cookie: r.cookie };
    expect((await call('PATCH', '/api/auth/me', me, { name: 'Eve', ...extra })).body.user).toMatchObject({
      admin: false,
      reviewLevels: [],
    });
    expect((await call('PUT', '/api/admin/people', me, { email: 'eve@example.com', levels: ['gcse'] })).status).toBe(401);
  });

  it('refuses changes sent from another site', async () => {
    const me = await account('ana');
    await call('POST', '/api/admin/claim', { ...me, Authorization });
    const evil = { ...me, Origin: 'https://evil.example' };
    expect((await people(evil, 'ana@example.com', ['gcse'])).status).toBe(403);
    expect((await call('DELETE', '/api/reviews?id=1', evil)).status).toBe(403);
  });
});

describe('reviewers', () => {
  it('are let in by email and level, and out again', async () => {
    const ben = await account('ben');
    expect((await call('POST', '/api/reviews', ben, ok)).status).toBe(403);
    const r = await people({ Authorization }, ' Ben@Example.com ', ['gcse']);
    expect(r.body.people).toEqual([{ email: 'ben@example.com', name: 'ben', levels: ['gcse'], privileges: [], superAdmin: false }]);
    expect((await call('GET', '/api/auth/me', ben)).body.user).toMatchObject({ admin: false, reviewLevels: ['gcse'] });
    expect((await call('POST', '/api/reviews', ben, ok)).status).toBe(201);
    expect((await call('POST', '/api/reviews', ben, { ...ok, level: 'icho' })).status).toBe(403);
    expect((await call('GET', '/api/admin/people', ben)).status).toBe(401);

    expect((await people({ Authorization }, 'ben@example.com', [])).body.people).toEqual([]);
    expect((await call('POST', '/api/reviews', ben, ok)).status).toBe(403);
    // What they sent stays.
    expect((await call('GET', '/api/reviews', { Authorization })).body.reviews).toHaveLength(1);
  });

  it('must have an account whose email is confirmed, and a real level', async () => {
    await account('cat', false);
    expect((await people({ Authorization }, 'nobody@example.com', ['gcse'])).status).toBe(404);
    expect((await people({ Authorization }, 'cat@example.com', ['gcse'])).status).toBe(409);
    expect((await people({ Authorization }, 'cat@example.com', ['degree'])).status).toBe(400);
  });

  it('see and remove only their own reviews; the owner sees whose each is', async () => {
    const [ben, cat] = [await account('ben'), await account('cat')];
    for (const n of ['ben', 'cat']) await people({ Authorization }, `${n}@example.com`, ['gcse']);
    await call('POST', '/api/reviews', ben, ok);
    expect((await call('POST', '/api/reviews', cat, { ...ok, verdict: 'problem' })).status).toBe(400);
    const instance = { seed: 3, question: 'Q', reference: '18' };
    await call('POST', '/api/reviews', cat, { ...ok, verdict: 'problem', note: 'Wrong Mr', instance });

    const [mine] = (await call('GET', '/api/reviews', ben)).body.reviews;
    expect((await call('GET', '/api/reviews', ben)).body.reviews).toHaveLength(1);
    expect(mine).not.toHaveProperty('email');
    const all = (await call('GET', '/api/reviews', { Authorization })).body.reviews;
    expect(all).toMatchObject([
      { by: 'cat', email: 'cat@example.com', verdict: 'problem', note: 'Wrong Mr', instance },
      { by: 'ben', verdict: 'ok', note: '', instance: null },
    ]);

    await call('DELETE', `/api/reviews?id=${mine.id}`, cat);
    expect((await call('GET', '/api/reviews', { Authorization })).body.reviews).toHaveLength(2);
    // Too long a note is refused, not cut, and says why.
    for (const n of [4001, 17_000]) {
      const long = await call('POST', '/api/reviews', ben, { ...ok, verdict: 'problem', note: 'x'.repeat(n) });
      expect(long).toMatchObject({ status: 400, body: { error: 'Keep the note under 4000 characters.' } });
    }
    // A second verdict on a question replaces the first.
    await call('POST', '/api/reviews', ben, { ...ok, verdict: 'problem', note: 'On reflection' });
    expect((await call('GET', '/api/reviews', ben)).body.reviews).toMatchObject([{ verdict: 'problem' }]);
    // Their reviews go with their account.
    await call('DELETE', '/api/auth/me', cat);
    expect((await call('GET', '/api/reviews', { Authorization })).body.reviews).toHaveLength(1);
  });
});

describe('privileges', () => {
  const grant = (headers: Record<string, string>, email: string, privileges: unknown, levels: unknown = []) =>
    call('PUT', '/api/admin/people', headers, { email, levels, privileges });
  const ROUTES = { suggestions: '/api/suggestions', stats: '/api/admin/stats' };
  const statuses = async (headers: Record<string, string>) => ({
    suggestions: (await call('GET', ROUTES.suggestions, headers)).status,
    stats: (await call('GET', ROUTES.stats, headers)).status,
  });

  it('each open one tool and nothing else, until taken away', async () => {
    const ben = await account('ben');
    expect(await statuses(ben)).toEqual({ suggestions: 401, stats: 401 });

    await grant({ Authorization }, 'ben@example.com', ['stats']);
    expect((await call('GET', '/api/auth/me', ben)).body.user).toMatchObject({ admin: false, privileges: ['stats'] });
    expect(await statuses(ben)).toEqual({ suggestions: 401, stats: 200 });

    await grant({ Authorization }, 'ben@example.com', ['suggestions']);
    expect(await statuses(ben)).toEqual({ suggestions: 200, stats: 401 });

    // Every tool there is still does not make a super admin.
    await grant({ Authorization }, 'ben@example.com', ['suggestions', 'stats'], ['gcse']);
    expect((await call('GET', '/api/admin/check', ben)).status).toBe(401);
    expect((await call('GET', '/api/admin/people', ben)).status).toBe(401);
    expect((await grant(ben, 'ben@example.com', ['stats'])).status).toBe(401);
    expect((await call('POST', '/api/admin/claim', ben)).status).toBe(401);

    expect((await grant({ Authorization }, 'ben@example.com', [])).body.people).toEqual([]);
    expect(await statuses(ben)).toEqual({ suggestions: 401, stats: 401 });
  });

  it('are given by a super admin, who is listed and cannot be changed here', async () => {
    const me = await account('ana');
    await call('POST', '/api/admin/claim', { ...me, Authorization });
    await account('ben');
    const r = await grant(me, 'ben@example.com', ['stats']);
    expect(r.body.people).toMatchObject([
      { email: 'ana@example.com', superAdmin: true },
      { email: 'ben@example.com', superAdmin: false, privileges: ['stats'], levels: [] },
    ]);
    expect((await grant(me, 'ana@example.com', [])).status).toBe(409);
  });

  it('must be real, need a confirmed email, and are kept by a request that does not mention them', async () => {
    await account('cat', false);
    await account('ben');
    expect((await grant({ Authorization }, 'cat@example.com', ['stats'])).status).toBe(409);
    for (const bad of [['admin'], 'stats', ['stats', 'stats,admin']])
      expect((await grant({ Authorization }, 'ben@example.com', bad)).status).toBe(400);
    await grant({ Authorization }, 'ben@example.com', ['stats']);
    // A copy of the app from before there were privileges.
    const r = await people({ Authorization }, 'ben@example.com', ['gcse']);
    expect(r.body.people).toMatchObject([{ privileges: ['stats'], levels: ['gcse'] }]);
  });

  it('cannot be had by asking', async () => {
    const extra = { privileges: ['stats'], admin: 1 };
    const r = await call(
      'POST',
      '/api/auth/signup',
      {},
      { email: 'eve@example.com', password: 'correct horse', name: 'Eve', country: 'GB', ...extra },
    );
    const me = { Cookie: r.cookie };
    expect((await call('PATCH', '/api/auth/me', me, { name: 'Eve', ...extra })).body.user).toMatchObject({ admin: false, privileges: [] });
    expect(await statuses(me)).toEqual({ suggestions: 401, stats: 401 });
  });
});

describe('hourly limits', () => {
  const suggest = (ip?: string) =>
    call('POST', '/api/suggestions', ip ? { 'CF-Connecting-IP': ip } : {}, { kind: 'idea', message: 'Hello' });

  it('stop one network after its share, not others, and start again after an hour', async () => {
    for (let i = 0; i < PER_HOUR.suggestion; i++) expect((await suggest('203.0.113.7')).status).toBe(201);
    expect((await suggest('203.0.113.7')).status).toBe(429);
    expect((await suggest('203.0.113.8')).status).toBe(201);
    const { results } = await env.DB.prepare('SELECT * FROM limits').all();
    expect(JSON.stringify(results)).not.toContain('203.0.113');
    const now = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(now + 3_600_001);
    expect((await suggest('203.0.113.7')).status).toBe(201);
    vi.restoreAllMocks();
  });

  it('cover sign-ups and password resets', async () => {
    const ip = { 'CF-Connecting-IP': '2001:db8::1' };
    for (let i = 0; i < PER_HOUR.forgot; i++) expect((await call('POST', '/api/auth/forgot', ip, { email: 'a@b.cd' })).status).toBe(200);
    expect((await call('POST', '/api/auth/forgot', ip, { email: 'a@b.cd' })).status).toBe(429);
    const join = (n: number) =>
      call('POST', '/api/auth/signup', ip, { email: `s${n}@example.com`, password: 'correct horse', name: 'S', country: 'GB' });
    const all = await Promise.all(Array.from({ length: PER_HOUR.signup + 1 }, (_, n) => join(n)));
    expect(all.filter((r) => r.status === 201)).toHaveLength(PER_HOUR.signup);
    expect(all.filter((r) => r.status === 429)).toHaveLength(1);
  });

  it('cover asking for the confirmation email again', async () => {
    const ip = { 'CF-Connecting-IP': '203.0.113.7' };
    const me = await account('sam', false);
    const now = Date.now();
    const clock = vi.spyOn(Date, 'now');
    const again = async (n: number) => {
      await env.DB.prepare('UPDATE users SET last_email_at = 0').run();
      clock.mockReturnValue(now + n);
      return (await call('POST', '/api/auth/resend-verification', { ...me, ...ip })).status;
    };
    for (let n = 0; n < PER_HOUR.resend; n++) expect(await again(n)).not.toBe(429);
    expect(await again(PER_HOUR.resend)).toBe(429);
    clock.mockRestore();
  });

  it('take an IPv6 customer as one network, and do nothing without an address', async () => {
    expect(network('2001:db8::1')).toBe('2001:db8:0:0');
    expect(network('2001:0db8:0:0:ffff::9')).toBe('2001:db8:0:0');
    expect(network('2001:db8:0:1::')).toBe('2001:db8:0:1');
    expect(network('203.0.113.7')).toBe('203.0.113.7');
    for (let i = 0; i <= PER_HOUR.suggestion; i++) expect((await suggest()).status).toBe(201);
  });
});
