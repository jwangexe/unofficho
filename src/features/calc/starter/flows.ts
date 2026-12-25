/**
 * The starter problems' finished flowcharts: in the student's progress when signed in, or, for a guest, in this browser only until
 * they sign up or in. A guest's are kept out of the progress database, because what is in there may belong to a student whose
 * session has ended, and is wiped when someone else signs in.
 */
import { create } from 'zustand';
import { useAccount } from '@/features/account/store';
import { db } from '@/storage/db';
import { FLOWS_KEY, mergeFlows, readFlows, saveFlows, type StarterFlows } from '@/storage/starterFlows';
import { usePaperMarks } from '../paperMarks';
import type { FlowState } from '../store';

const GUEST = 'unofficho.guest.starter';

export function guestFlows(): StarterFlows {
  try {
    return readFlows(JSON.parse(localStorage.getItem(GUEST) ?? '{}'));
  } catch {
    return {};
  }
}
function writeGuest(flows: StarterFlows) {
  try {
    if (Object.keys(flows).length > 0) localStorage.setItem(GUEST, JSON.stringify(flows));
    else localStorage.removeItem(GUEST);
  } catch {
    // Private mode: it lasts until the page is closed.
  }
}

interface Store {
  flows: StarterFlows;
  load: () => Promise<void>;
  /** A starter problem was answered correctly from this canvas. */
  finish: (id: string, flow: FlowState) => void;
}

export const useStarterFlows = create<Store>((set, get) => ({
  flows: {},
  load: async () => {
    const user = useAccount.getState().user?.id;
    const before = get().flows;
    const flows = user ? readFlows((await db.settings.get(FLOWS_KEY).catch(() => undefined))?.value) : guestFlows();
    // Signed in or out, or finished another, while this was reading: what was read is out of date.
    if (useAccount.getState().user?.id !== user || get().flows !== before) return get().load();
    set({ flows });
  },
  finish: (id, { nodes, edges }) => {
    const at = Math.max(Date.now(), (get().flows[id]?.at ?? 0) + 1);
    // Read back, so that only what belongs in a saved flowchart is kept.
    const done = readFlows({ [id]: { at, nodes, edges } });
    set((s) => ({ flows: mergeFlows(s.flows, done) }));
    if (!useAccount.getState().user) return writeGuest(mergeFlows(guestFlows(), done));
    usePaperMarks.getState().mark(id, true);
    void saveFlows(done).catch(() => {});
  },
}));

let claiming: Promise<void> | null = null;
/** Move what a guest finished here into the account they have just signed in to. It leaves the browser only once it is saved. */
export function claimGuestFlows(): Promise<void> {
  claiming ??= (async () => {
    const flows = guestFlows();
    if (!useAccount.getState().user || Object.keys(flows).length === 0) return;
    await saveFlows(flows);
    for (const id of Object.keys(flows)) usePaperMarks.getState().mark(id, true);
    writeGuest({});
  })()
    .catch(() => {})
    .finally(() => (claiming = null));
  return claiming;
}

let started = false;
/** Once, at startup: the account changes when someone signs in, by email or on coming back from Google. */
export function startClaiming() {
  if (started) return;
  started = true;
  const claim = () => void claimGuestFlows().then(() => useStarterFlows.getState().load());
  claim();
  useAccount.subscribe((s, was) => {
    if (s.user?.id !== was.user?.id) claim();
  });
}
