import { db as defaultDb, type UnoffIChODB } from './db';

/**
 * Saves a choice with the time it was made, so that the latest choice wins when two devices sync. It counts as later
 * than the one it replaces, even one from a device whose clock runs fast.
 */
export async function putSetting(key: string, value: unknown, db: UnoffIChODB = defaultDb, now = Date.now()) {
  await db.transaction('rw', db.settings, async () => {
    const before = (await db.settings.get(key))?.at ?? 0;
    await db.settings.put({ key, value, at: Math.max(now, before + 1) });
  });
}
