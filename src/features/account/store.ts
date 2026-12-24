/**
 * The signed-in student. A copy is kept in localStorage so the app opens signed in, offline too; the server is
 * asked in the background and only an explicit "not signed in" (401) signs the device out.
 */
import { create } from 'zustand';
import { api, type User } from './api';
import { clearLocalProgress, adoptLocalProgress, syncNow } from './sync';
import { clearUsage, flushUsage } from './usage';
import { tr } from '@/i18n';

const CACHE = 'unofficho.account';

function readCache(): User | null {
  try {
    const v = JSON.parse(localStorage.getItem(CACHE) ?? 'null') as User | null;
    return v && typeof v.id === 'string' ? v : null;
  } catch {
    return null;
  }
}
function writeCache(user: User | null) {
  try {
    if (user) localStorage.setItem(CACHE, JSON.stringify(user));
    else localStorage.removeItem(CACHE);
  } catch {
    // Private mode: the student signs in again next visit.
  }
}

interface AccountState {
  user: User | null;
  /** Ask the server who is signed in; keeps the cached student if the server cannot be reached. */
  refresh: () => Promise<void>;
  /** After sign-in or sign-up: take over this device's progress and sync it. */
  signedIn: (user: User) => Promise<void>;
  update: (user: User) => void;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<string | null>;
}

export const useAccount = create<AccountState>((set, get) => ({
  user: readCache(),
  refresh: async () => {
    const r = await api<{ user: User }>('GET', '/api/auth/me');
    if (r.status === 401 && get().user) {
      // The session ended (expired, or a password reset elsewhere). Keep this device's progress: it is still marked as
      // this student's, so it merges back in when they sign in again.
      writeCache(null);
      clearUsage();
      set({ user: null });
    } else if (r.data) {
      // Signed in elsewhere, as after Google sign-in: this device's progress joins this account, or is cleared first if it
      // belongs to someone else.
      if (get().user?.id !== r.data.user.id) await adoptLocalProgress(r.data.user.id);
      writeCache(r.data.user);
      set({ user: r.data.user });
    }
  },
  signedIn: async (user) => {
    await adoptLocalProgress(user.id);
    writeCache(user);
    set({ user });
    void syncNow();
  },
  update: (user) => {
    writeCache(user);
    set({ user });
  },
  signOut: async () => {
    // Save the last answers first: this device's copy is wiped, so the next person starts clean.
    await Promise.all([syncNow(), flushUsage()]);
    await api('POST', '/api/auth/logout');
    clearUsage();
    await clearLocalProgress();
    writeCache(null);
    set({ user: null });
  },
  deleteAccount: async () => {
    const r = await api('DELETE', '/api/auth/me');
    if (r.status !== 200) return r.error ?? tr('Could not reach UnoffIChO. Check your connection and try again.');
    clearUsage();
    await clearLocalProgress();
    writeCache(null);
    set({ user: null });
    return null;
  },
}));

/** Routes that need an account. Public pages (Book, guides, worked examples) stay open, for readers and search engines. */
export const ACCOUNT_ROUTE = /^\/(learn|calc|reagents|progress|settings)(\/|$)/;
