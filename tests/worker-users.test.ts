/** The list of accounts, emailing some of them, and unsubscribing, through the Worker's front door. Nothing is really sent. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Db } from '../worker/db';
import { PER_SEND } from '../worker/newsLimits';
import type { ListedUser } from '../worker/users';
import { memoryD1 } from './memoryD1';

const ORIGIN = 'https://unofficho.org';
const Authorization = 'Bearer the owner';
type Sent = { to: string[]; subject: string; text: string; html: string; headers: Record<string, string> };
let worker: { fetch: (request: Request, env: unknown) => Promise<Response> };
let env: { DB: Db; ASSETS: unknown; ADMIN_TOKEN: string; RESEND_API_KEY?: string };
let resend: ReturnType<typeof vi.fn>;

beforeEach(async () => {
  vi.resetModules();
  worker = ((await import(/* @vite-ignore */ new URL('../worker/index.ts', import.meta.url).href)) as { default: typeof worker }).default;
  env = { DB: memoryD1(), ASSETS: {}, ADMIN_TOKEN: 'the owner' };
  resend = vi.fn(async () => new Response('{}'));
  vi.stubGlobal('fetch', resend);
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const fetchIt = (method: string, path: string, headers: Record<string, string> = {}, data?: unknown) =>
  worker.fetch(new Request(`${ORIGIN}${path}`, { method, headers, body: data === undefined ? undefined : JSON.stringify(data) }), env);
async function call(...args: Parameters<typeof fetchIt>) {
  const res = await fetchIt(...args);
  return { status: res.status, body: JSON.parse(await res.text()), cookie: res.headers.getSetCookie()[0]?.split(';')[0] ?? '' };
}
async function account(name: string, confirmed = true) {
  const email = `${name.replace(/\W/g, '').toLowerCase()}@example.com`;
  const r = await call('POST', '/api/auth/signup', {}, { email, password: 'correct horse', name, country: 'GB' });
  if (confirmed) await env.DB.prepare('UPDATE users SET email_verified = 1 WHERE email = ?').bind(email).run();
  return { headers: { Cookie: r.cookie }, id: r.body.user.id as string };
}
const list = async () => (await call('GET', '/api/admin/users', { Authorization })).body.users as ListedUser[];
const email = (data: object, headers: Record<string, string> = { Authorization }) =>
  call('POST', '/api/admin/email', headers, { subject: 'A session', message: 'Hi {name}, see https://unofficho.org/a?b=1&c=2.', ...data });
const sent = (i = 0) => JSON.parse((resend.mock.calls[i] as [string, { body: string }])[1].body) as Sent[];
const key = (i: number) => (resend.mock.calls[i] as [string, { headers: Record<string, string> }])[1].headers['Idempotency-Key'];

describe('the list of accounts', () => {
  it('is for the owner only, whatever tools an account has', async () => {
    const ben = await account('Ben');
    await call(
      'PUT',
      '/api/admin/people',
      { Authorization },
      { email: 'ben@example.com', levels: ['gcse'], privileges: ['suggestions', 'stats'] },
    );
    for (const headers of [{}, ben.headers]) {
      expect((await call('GET', '/api/admin/users', headers)).status).toBe(401);
      expect((await email({ ids: [ben.id] }, headers as Record<string, string>)).status).toBe(401);
    }
    expect((await email({ ids: [ben.id] }, { Authorization, Origin: 'https://evil.example' })).status).toBe(403);
  });

  it('has what the page shows, and no passwords or tokens', async () => {
    const { headers } = await account('Ben', false);
    const day = new Date().toISOString().slice(0, 10);
    await call('POST', '/api/usage', headers, { days: { [day]: 60 } });
    const users = await list();
    expect(users).toEqual([
      {
        id: expect.any(String),
        email: 'ben@example.com',
        name: 'Ben',
        country: 'GB',
        level: null,
        createdAt: expect.any(Number),
        lastUsed: day,
        confirmed: false,
        unsubscribed: false,
        emailedAt: 0,
      },
    ]);
  });
});

describe('an email', () => {
  beforeEach(() => {
    env.RESEND_API_KEY = 'key';
  });
  const setUp = async () => {
    const all = [await account('Ana <b>'), await account('Ben'), await account('Cat', false)];
    resend.mockClear();
    return all.map((a) => a.id);
  };

  it('goes to each person alone, whether or not they confirmed their address', async () => {
    const ids = await setUp();
    const r = await email({ ids });
    expect(r.body.sent.sort()).toEqual([...ids].sort());
    const ana = sent().find((e) => e.to[0] === 'anab@example.com')!;
    expect(sent().map((e) => e.to.length)).toEqual([1, 1, 1]);
    expect(ana.text).toContain('Hi Ana <b>, see');
    expect(ana.html).toContain('Hi Ana &lt;b&gt;, see <a href="https://unofficho.org/a?b=1&amp;c=2"');
    const users = await list();
    expect(
      users
        .filter((u) => u.emailedAt > 0)
        .map((u) => u.name)
        .sort(),
    ).toEqual(['Ana <b>', 'Ben', 'Cat']);
  });

  it('is not marked as sent when Resend refuses it, and a second try has the same key', async () => {
    const ids = await setUp();
    resend.mockResolvedValueOnce(new Response('{"name":"daily_quota_exceeded"}', { status: 429 }));
    const r = await email({ ids });
    expect(r.status).toBe(502);
    expect(r.body.error).toContain('limit for today');
    expect((await list()).every((u) => u.emailedAt === 0)).toBe(true);
    await email({ ids });
    expect(key(0)).toBeTruthy();
    expect(key(1)).toBe(key(0));
  });

  it('can be tried on yourself first, and is not counted', async () => {
    await setUp();
    expect((await email({ test: true })).status).toBe(401);
    const me = await account('Me');
    resend.mockClear();
    const r = await email({ test: true, ids: ['ignored'] }, { Authorization, ...me.headers });
    expect(r.body.sent).toEqual([me.id]);
    expect(sent().map((e) => e.to)).toEqual([['me@example.com']]);
    expect((await list()).find((u) => u.id === me.id)!.emailedAt).toBe(0);
  });

  it('needs words, and a list that is not too long', async () => {
    const ids = await setUp();
    expect((await email({ ids, subject: ' ' })).status).toBe(400);
    expect((await email({ ids, message: '' })).status).toBe(400);
    expect((await email({ ids: [] })).status).toBe(400);
    expect((await email({ ids: Array(PER_SEND + 1).fill('x') })).status).toBe(400);
    expect(resend).not.toHaveBeenCalled();
  });

  it('can be stopped: opening the link only asks, pressing the button unsubscribes', async () => {
    const ids = await setUp();
    await email({ ids });
    const ana = sent().find((e) => e.to[0] === 'anab@example.com')!;
    const url = ana.headers['List-Unsubscribe']!.slice(1, -1);
    expect(ana.text).toContain(url);
    expect(ana.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
    const path = url.replace(ORIGIN, '');

    expect(await (await fetchIt('GET', path)).text()).toContain('<button>Unsubscribe</button>');
    expect((await list()).some((u) => u.unsubscribed)).toBe(false);
    // A mail app's own button comes from another site, or none.
    expect((await fetchIt('POST', path, { Origin: 'null' })).status).toBe(200);
    expect((await list()).filter((u) => u.unsubscribed).map((u) => u.email)).toEqual(['anab@example.com']);

    resend.mockClear();
    expect((await email({ ids })).body.sent.sort()).toEqual(ids.slice(1).sort());
    for (const bad of ['', '?t=', '?t=wrong']) expect((await fetchIt('POST', `/api/unsubscribe${bad}`)).status).toBe(404);
  });
});

it('says so when emails are not set up', async () => {
  const { id } = await account('Ben');
  expect((await email({ ids: [id] })).body.error).toContain('nothing was sent');
  expect((await list())[0]!.emailedAt).toBe(0);
});
