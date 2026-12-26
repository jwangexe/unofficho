/** Signing out must not lose answers the server does not have, nor leave a session open on a shared device. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '@/features/account/api';

const store = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
});

const { useAccount } = await import('@/features/account/store');
const { startSync, syncNow } = await import('@/features/account/sync');
const { db } = await import('@/storage/db');

const user = { id: 'u1', email: 'a@example.com', name: 'A', country: 'GB', emailVerified: true, hasPassword: true, google: false } as User;

/** A server that holds one account's progress; `down` names the calls that get no answer. */
let server: { version: number; data: { tables?: unknown } | null; session: boolean; calls: string[] };
let down: (call: string) => boolean;
let onPut: (() => Promise<unknown>) | undefined;
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
vi.stubGlobal('fetch', async (path: string, init: RequestInit = {}) => {
  const call = `${init.method ?? 'GET'} ${path}`;
  if (down(call)) throw new TypeError('Failed to fetch');
  server.calls.push(call);
  if (call === 'POST /api/auth/logout') server.session = false;
  else if (!server.session) return reply(401, { error: 'Not signed in.' });
  if (call === 'GET /api/auth/me') return reply(200, { user });
  if (call === 'GET /api/progress') return reply(200, { version: server.version, data: server.data });
  if (call === 'PUT /api/progress') {
    server.data = (JSON.parse(init.body as string) as { data: object }).data;
    server.version++;
    const more = onPut;
    onPut = undefined;
    await more?.();
    return reply(200, { version: server.version });
  }
  return reply(200, { ok: true });
});

const answer = (id: string) => db.attempts.add({ itemId: `calc:${id}`, section: 'calc', topic: 'stoich', ts: Date.now(), score: 1 });
const saved = (id: string) => JSON.stringify(server.data).includes(`calc:${id}`);

vi.stubGlobal('document', { addEventListener: () => {}, visibilityState: 'visible' });
vi.stubGlobal('window', { addEventListener: () => {} });

beforeEach(async () => {
  store.clear();
  down = () => false;
  onPut = undefined;
  server = { version: 1, data: null, session: true, calls: [] };
  await Promise.all([db.attempts.clear(), db.srs.clear(), db.flags.clear(), db.settings.clear()]);
  startSync();
  await useAccount.getState().signedIn(user);
  await syncNow();
});

describe('signing out', () => {
  it('saves the last answers, clears the device and ends the session', async () => {
    await answer('one');
    expect(await useAccount.getState().signOut()).toBe(true);
    expect(saved('one')).toBe(true);
    expect(await db.attempts.count()).toBe(0);
    expect(server.session).toBe(false);
    expect(useAccount.getState().user).toBeNull();
  });

  it('stops, keeping everything, when the answers cannot be saved', async () => {
    await answer('one');
    for (const fails of [() => true, (c: string) => c.startsWith('PUT')]) {
      down = fails;
      expect(await useAccount.getState().signOut()).toBe(false);
      expect(await db.attempts.count()).toBe(1);
      expect(useAccount.getState().user).toEqual(user);
      expect(server.session).toBe(true);
    }
  });

  it('includes an answer given while an earlier save was still going', async () => {
    await answer('one');
    onPut = () => answer('two');
    expect(await useAccount.getState().signOut()).toBe(true);
    expect(saved('one') && saved('two')).toBe(true);
  });

  it('signs out anyway when told to, and ends the session once the server can be reached', async () => {
    await answer('one');
    down = () => true;
    expect(await useAccount.getState().signOut(true)).toBe(true);
    expect(await db.attempts.count()).toBe(0);
    expect(useAccount.getState().user).toBeNull();
    // Still offline at the next visit, then online: never signed back in.
    await useAccount.getState().refresh();
    expect(server.session).toBe(true);
    down = () => false;
    await useAccount.getState().refresh();
    expect(server.session).toBe(false);
    expect(useAccount.getState().user).toBeNull();
  });

  it('does not end the session of a student who signs in after that', async () => {
    down = () => true;
    await useAccount.getState().signOut(true);
    down = () => false;
    await useAccount.getState().signedIn(user);
    await useAccount.getState().refresh();
    expect(server.session).toBe(true);
    expect(useAccount.getState().user).toEqual(user);
  });
});
