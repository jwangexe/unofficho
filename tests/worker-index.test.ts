/** The Worker's front door: who may reach which route. The routes themselves are tested in worker-auth.test.ts. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Db } from '../worker/db';
import { memoryD1 } from './memoryD1';

const ORIGIN = 'https://unofficho.org';
const ADMIN_TOKEN = 'the owner';

interface Env {
  DB: Db;
  ASSETS: { fetch: (r: Request) => Promise<Response> };
  ADMIN_TOKEN?: string;
}
let worker: { fetch: (request: Request, env: Env) => Promise<Response> };
let env: Env;

beforeEach(async () => {
  // A fresh Worker each time, as it remembers having made the suggestions table. Loaded by address because it uses
  // Cloudflare's types, which the app's type check does not have.
  vi.resetModules();
  worker = ((await import(/* @vite-ignore */ new URL('../worker/index.ts', import.meta.url).href)) as { default: typeof worker }).default;
  env = { DB: memoryD1(), ASSETS: { fetch: async () => new Response('page') }, ADMIN_TOKEN };
});

const call = (method: string, path: string, { data, ...headers }: Record<string, unknown> = {}) =>
  worker.fetch(
    new Request(`${ORIGIN}${path}`, {
      method,
      headers: headers as Record<string, string>,
      body: data === undefined ? undefined : JSON.stringify(data),
    }),
    env,
  );

const suggest = () => call('POST', '/api/suggestions', { data: { kind: 'idea', message: 'More questions', name: 'Ana' } });

describe("the owner's routes", () => {
  const ROUTES = ['/api/admin/check', '/api/admin/stats', '/api/suggestions'];

  it('open with the password', async () => {
    expect((await suggest()).status).toBe(201);
    const [check, stats, inbox] = await Promise.all(ROUTES.map((r) => call('GET', r, { Authorization: `Bearer ${ADMIN_TOKEN}` })));
    expect(check!.status).toBe(204);
    expect(await stats!.json()).toHaveProperty('users.total', 0);
    expect(await inbox!.json()).toMatchObject({ suggestions: [{ kind: 'idea', message: 'More questions', name: 'Ana', page: null }] });
  });

  it.each(ROUTES)('%s refuses everyone else, students included', async (route) => {
    await suggest();
    const signup = await call('POST', '/api/auth/signup', {
      data: { email: 'sam@example.com', password: 'correct horse', name: 'Sam', country: 'GB' },
    });
    const Cookie = signup.headers.getSetCookie()[0]!.split(';')[0]!;
    expect((await call('GET', '/api/auth/me', { Cookie })).status).toBe(200);
    for (const headers of [
      {},
      { Cookie },
      { Authorization: ADMIN_TOKEN },
      { Authorization: 'Bearer ' },
      { Authorization: `Bearer ${ADMIN_TOKEN}x` },
      { Authorization: `Bearer ${ADMIN_TOKEN.slice(0, -1)}` },
    ]) {
      const res = await call('GET', route, headers);
      expect(res.status).toBe(401);
      expect(Object.keys(await res.json())).toEqual(['error']);
    }
  });

  it.each(ROUTES)('%s stays shut when no password is set', async (route) => {
    env.ADMIN_TOKEN = undefined;
    for (const Authorization of ['', 'Bearer ', 'Bearer undefined']) expect((await call('GET', route, { Authorization })).status).toBe(503);
  });
});

describe('students’ routes', () => {
  it('need a signed-in student', async () => {
    for (const [method, path] of [
      ['GET', '/api/progress'],
      ['PUT', '/api/progress'],
      ['POST', '/api/usage'],
      ['GET', '/api/auth/me'],
      ['DELETE', '/api/auth/me'],
    ] as const)
      expect((await call(method, path)).status, `${method} ${path}`).toBe(401);
  });

  it('refuse a change sent from another site', async () => {
    for (const path of ['/api/progress', '/api/usage', '/api/auth/logout'])
      expect((await call('POST', path, { Origin: 'https://evil.example' })).status, path).toBe(403);
  });
});

it('answers an unknown API address with 404, and anything else with a page', async () => {
  expect((await call('GET', '/api/nope')).status).toBe(404);
  expect(await (await call('GET', '/about')).text()).toBe('page');
});
