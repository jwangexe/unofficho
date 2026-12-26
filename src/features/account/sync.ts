/**
 * Keeps this device's progress (IndexedDB) and the account's copy on the server in step. Each sync downloads the
 * account's copy, merges it in (src/storage/exportImport.ts: answers are combined, the latest review of each item and
 * the latest choice of each setting win), and uploads the result. The server refuses an upload based on an old version,
 * so two devices never overwrite each other's answers: the loser merges again.
 */
import { create } from 'zustand';
import { db } from '@/storage/db';
import { exportAll, importAll, type ExportFile } from '@/storage/exportImport';
import { useOnboarding } from '../calc/onboarding';
import { usePaperMarks } from '../calc/paperMarks';
import { resetCalcChoices } from '../calc/resetChoices';
import { clearLevelMirror, useLevelStore } from '../level/store';
import { api } from './api';
import { useAccount } from './store';

/** Which account this device's progress belongs to (a row in the settings table). */
const OWNER = 'accountId';
/** Wait for a pause in answering before uploading. */
const DEBOUNCE_MS = 4000;

export const useSync = create<{ status: 'idle' | 'saving' | 'saved' | 'offline' | 'error'; at: number | null }>(() => ({
  status: 'idle',
  at: null,
}));

let applying = false;
let dirty = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<boolean> | null = null;

const tables = () => [db.srs, db.attempts, db.flags, db.settings];

/** Screens that read settings once at startup read them again. */
function reloadStores() {
  void useLevelStore.getState().load();
  void useOnboarding.getState().load();
  void usePaperMarks.getState().load();
}

async function quietly(write: () => Promise<unknown>) {
  applying = true;
  try {
    await write();
  } finally {
    applying = false;
  }
}

/** Where the student had got to, kept in localStorage by LearnFeed, PaperFeed and BookHome. */
const PLACES = ['unofficho.lesson', 'unofficho.paperProblem', 'unofficho.bookChapter'];
function clearPlaces() {
  try {
    for (const key of PLACES) localStorage.removeItem(key);
  } catch {
    // Nothing stored.
  }
}

/** Wipe this device's progress (signing out, or someone else signing in here). */
export async function clearLocalProgress() {
  clearTimeout(timer);
  dirty = false;
  await quietly(() => db.transaction('rw', tables(), () => Promise.all(tables().map((t) => t.clear()))));
  clearLevelMirror();
  clearPlaces();
  resetCalcChoices();
  reloadStores();
}

/**
 * Before the first sync on this device: progress made here without an account (or before accounts existed) joins the
 * account; progress belonging to a different account is wiped first. Settings picked before signing in (the homepage and
 * the Book ask for a level) only fill gaps: `at` -1 is older than anything the account holds, times or not.
 */
export async function adoptLocalProgress(userId: string) {
  const owner = (await db.settings.get(OWNER))?.value;
  if (owner && owner !== userId) await clearLocalProgress();
  if (!owner) await db.settings.toCollection().modify({ at: -1 });
  await db.settings.put({ key: OWNER, value: userId });
}

/** Whether the account now has everything on this device. */
async function run(): Promise<boolean> {
  if (!useAccount.getState().user) return false;
  useSync.setState({ status: 'saving' });
  const fail = (status: number) => {
    dirty = true;
    useSync.setState({ status: status === 0 ? 'offline' : 'error' });
    if (status === 401) void useAccount.getState().refresh();
    return false;
  };
  // Another device may save between our download and upload; then merge its answers and try again.
  for (let attempt = 0; attempt < 3; attempt++) {
    const got = await api<{ version: number; data: ExportFile | null }>('GET', '/api/progress');
    if (!got.data) return fail(got.status);
    dirty = false;
    if (got.data.data) {
      await quietly(() => importAll(got.data!.data, 'merge'));
      reloadStores();
    }
    const put = await api<{ version: number }>('PUT', '/api/progress', { baseVersion: got.data.version, data: await exportAll() });
    if (put.data) {
      useSync.setState({ status: 'saved', at: Date.now() });
      return true;
    }
    if (put.status !== 409) return fail(put.status);
  }
  return fail(409);
}

/** Sync now; a sync already under way is reused. */
export function syncNow(): Promise<boolean> {
  running ??= run()
    .catch(() => {
      dirty = true;
      useSync.setState({ status: 'error' });
      return false;
    })
    .then((ok) => {
      running = null;
      // The pause after an answer given meanwhile may have ended while this sync was still running.
      if (ok && dirty) saveSoon();
      return ok;
    });
  return running;
}

/** Before wiping this device: a sync that starts now, and again if an answer arrives while it runs. */
export async function saveEverything(): Promise<boolean> {
  await running;
  for (let i = 0; i < 3; i++) {
    if (!(await syncNow())) return false;
    if (!dirty) return true;
  }
  return false;
}

function changed() {
  if (applying) return;
  dirty = true;
  saveSoon();
}

function saveSoon() {
  clearTimeout(timer);
  timer = setTimeout(() => void syncNow(), DEBOUNCE_MS);
}

let started = false;
/** Once, at startup: watch for local changes, sync when the app is put away or comes back online, and check the session. */
export function startSync() {
  if (started) return;
  started = true;
  for (const t of tables()) {
    t.hook('creating', changed);
    t.hook('updating', changed);
    t.hook('deleting', changed);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && dirty) void syncNow();
  });
  window.addEventListener('online', () => {
    if (dirty) void syncNow();
    void useAccount.getState().finishSignOut();
  });
  void useAccount
    .getState()
    .refresh()
    .then(() => syncNow());
}
