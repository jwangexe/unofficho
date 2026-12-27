/** Signing out must not lose answers the server does not have, nor leave a session open on a shared device. */
import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
const { useLevelStore } = await import('@/features/level/store');

const user = { id: 'u1', email: 'a@example.com', name: 'A', country: 'GB', emailVerified: true, hasPassword: true, google: false } as User;

/** A server that holds one account's progress; `down` names the calls that get no answer. */
let server: { version: number; data: object | null; session: boolean; calls: string[] };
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
  it('leaves neither the owner’s password nor their totals for the next person', async () => {
    localStorage.setItem('unofficho.inboxToken', 'the owner');
    localStorage.setItem('unofficho.stats.3', '{}');
    await useAccount.getState().signOut();
    expect(localStorage.getItem('unofficho.inboxToken')).toBeNull();
    expect(localStorage.getItem('unofficho.stats.3')).toBeNull();
  });

  it('ends the session even if the device cannot note that it is due', async () => {
    const setItem = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    expect(await useAccount.getState().signOut()).toBe(true);
    setItem.mockRestore();
    expect(server.session).toBe(false);
  });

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

const file = (data: object) => ({
  format: 'unofficho-progress',
  version: 1,
  exportedAt: 1,
  data: { srs: [], attempts: [], flags: [], settings: [], ...data },
});
const serverSetting = (key: string) =>
  (server.data as ReturnType<typeof file> | null)?.data.settings.find((s: { key: string }) => s.key === key) as
    { value: unknown } | undefined;
const levelLoaded = () => useLevelStore.getState().load();

describe('the next student on a shared device', () => {
  const ben = { ...user, id: 'u2', name: 'Ben' };

  it("keeps their own level, and starts without the last one's place in the app", async () => {
    await useLevelStore.getState().setLevel('icho');
    for (const k of ['lesson', 'paperProblem', 'bookChapter']) store.set(`unofficho.${k}`, 'x');
    for (const k of ['calcExam', 'calcView', 'calcMode', 'learnView']) store.set(`unofficho.${k}`, '1');
    store.set('unofficho.theme', 'dark');
    await useAccount.getState().signOut();
    await levelLoaded();
    expect(useLevelStore.getState().level).toBeNull();
    expect([...store.keys()]).toEqual(['unofficho.theme']);

    server = { version: 1, data: file({ settings: [{ key: 'level', value: 'gcse' }] }), session: true, calls: [] };
    await useAccount.getState().signedIn(ben);
    await syncNow();
    await levelLoaded();
    expect(useLevelStore.getState().level).toBe('gcse');
    expect(serverSetting('level')?.value).toBe('gcse');
  });

  it('gets the level saved in the account, not one picked here before signing in', async () => {
    await useAccount.getState().signOut();
    await useLevelStore.getState().setLevel('ukcho1');
    server = { version: 1, data: file({ settings: [{ key: 'level', value: 'gcse' }] }), session: true, calls: [] };
    await useAccount.getState().signedIn(ben);
    await syncNow();
    expect(serverSetting('level')?.value).toBe('gcse');
  });

  it('keeps a level picked before signing up, when the account has none', async () => {
    await useAccount.getState().signOut();
    await useLevelStore.getState().setLevel('c3l6');
    server = { version: 0, data: null, session: true, calls: [] };
    await useAccount.getState().signedIn(ben);
    await syncNow();
    expect(serverSetting('level')?.value).toBe('c3l6');
  });
});

describe('changes on two devices', () => {
  it('brings a newer level here, and sends a newer one from here', async () => {
    await useLevelStore.getState().setLevel('gcse');
    const at = Date.now() + 1000;
    server.data = file({ settings: [{ key: 'level', value: 'icho', at }] });
    await syncNow();
    await levelLoaded();
    expect(useLevelStore.getState().level).toBe('icho');
    await useLevelStore.getState().setLevel('alevel');
    await syncNow();
    expect(serverSetting('level')?.value).toBe('alevel');
  });
});

describe('an answer given while a sync is running', () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
  afterEach(() => void vi.useRealTimers());

  it('is saved afterwards, even if the upload outlasts the pause', async () => {
    await answer('one');
    onPut = async () => {
      await answer('two');
      await vi.advanceTimersByTimeAsync(5000);
    };
    await syncNow();
    expect(saved('two')).toBe(false);
    await vi.advanceTimersByTimeAsync(5000);
    await vi.waitFor(() => expect(saved('two')).toBe(true));
  });

  it('is saved when it lands in the middle of a merge', async () => {
    server.data = file({ attempts: [{ itemId: 'calc:remote', section: 'calc', topic: 'stoich', ts: 1, score: 1 }] });
    let given: Promise<unknown> | undefined;
    const during = () => void (given ??= Dexie.ignoreTransaction(() => answer('two')) as unknown as Promise<unknown>);
    db.attempts.hook('creating', during);
    await syncNow();
    db.attempts.hook('creating').unsubscribe(during);
    expect(given).toBeDefined();
    await given;
    await vi.advanceTimersByTimeAsync(5000);
    await vi.waitFor(() => expect(saved('two')).toBe(true));
  });
});
