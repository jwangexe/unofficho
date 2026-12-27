/**
 * The signed-in student. A copy is kept in localStorage so the app opens signed in, offline too; the server is
 * asked in the background and only an explicit "not signed in" (401) signs the device out.
 */
import { create } from 'zustand';
import { api, type User } from './api';
import { clearLocalProgress, adoptLocalProgress, saveEverything, syncNow } from './sync';
import { forgetOwner } from './ownerPassword';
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

/** Set when a student signed out but the server could not be told, so its session is still open. */
const SIGN_OUT_DUE = 'unofficho.signOutDue';
const signOutDue = () => {
  try {
    return localStorage.getItem(SIGN_OUT_DUE) !== null;
  } catch {
    return false;
  }
};
/** Also called before Google sign-in: the new session replaces the old one, and must not be ended in its place. */
export function setSignOutDue(due: boolean) {
  try {
    if (due) localStorage.setItem(SIGN_OUT_DUE, '1');
    else localStorage.removeItem(SIGN_OUT_DUE);
  } catch {
    // Private mode: nothing is kept.
  }
}

/** False if the server could not be told. */
async function endSession(): Promise<boolean> {
  const { status } = await api('POST', '/api/auth/logout');
  // 401: that session had already ended.
  if (status !== 200 && status !== 401) return false;
  setSignOutDue(false);
  return true;
}

interface AccountState {
  user: User | null;
  /** Ask the server who is signed in; keeps the cached student if the server cannot be reached. */
  refresh: () => Promise<void>;
  /** After sign-in or sign-up: take over this device's progress and sync it. */
  signedIn: (user: User) => Promise<void>;
  update: (user: User) => void;
  /** Saves, then wipes this device. False, with nothing changed, if the last answers could not be saved and `anyway` is not set. */
  signOut: (anyway?: boolean) => Promise<boolean>;
  /** Tell the server about a sign-out it has not heard of; false if it still cannot be reached. */
  finishSignOut: () => Promise<boolean>;
  deleteAccount: () => Promise<string | null>;
}

export const useAccount = create<AccountState>((set, get) => ({
  user: readCache(),
  refresh: async () => {
    if (!(await get().finishSignOut())) return;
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
    setSignOutDue(false);
    await adoptLocalProgress(user.id);
    writeCache(user);
    set({ user });
    void syncNow();
  },
  update: (user) => {
    writeCache(user);
    set({ user });
  },
  signOut: async (anyway = false) => {
    // Save the last answers first: this device's copy is wiped, so the next person starts clean.
    const [saved] = await Promise.all([saveEverything(), flushUsage()]);
    if (!saved && !anyway) return false;
    setSignOutDue(true);
    // Sent whether or not the device could note that it is due.
    await endSession();
    clearUsage();
    forgetOwner();
    await clearLocalProgress();
    writeCache(null);
    set({ user: null });
    return true;
  },
  finishSignOut: async () => {
    return !signOutDue() || endSession();
  },
  deleteAccount: async () => {
    const r = await api('DELETE', '/api/auth/me');
    if (r.status !== 200) return r.error ?? tr('Could not reach UnoffIChO. Check your connection and try again.');
    clearUsage();
    forgetOwner();
    await clearLocalProgress();
    writeCache(null);
    set({ user: null });
    return null;
  },
}));

/** Routes that need an account. Public pages (Book, guides, worked examples) stay open, for readers and search engines. */
export const ACCOUNT_ROUTE = /^\/(learn|calc|reagents|progress|settings)(\/|$)/;
