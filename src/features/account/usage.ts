/**
 * Time in the app: while a student is signed in, the app is in front, and they have touched it in the last two minutes,
 * the seconds are added to today's total and sent to the Worker every few minutes (worker/stats.ts). Only daily totals
 * leave the device; what was open, and when, does not. Listed on /privacy.
 */
import { useAccount } from './store';

const KEY = 'unofficho.usage';
const TICK_MS = 15_000;
const IDLE_MS = 2 * 60_000;
const SEND_MS = 5 * 60_000;

type Days = Record<string, number>;

/** The student's own date, YYYY-MM-DD. */
const today = () => new Date().toLocaleDateString('en-CA');

function read(): Days {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as unknown;
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Days) : {};
  } catch {
    return {};
  }
}
function write(days: Days) {
  try {
    if (Object.keys(days).length) localStorage.setItem(KEY, JSON.stringify(days));
    else localStorage.removeItem(KEY);
  } catch {
    // Private mode: the time is lost, which only makes the totals a little low.
  }
}

let pending: Days = {};
let sending: Promise<void> | null = null;
let lastSent = 0;

/** Send the time not yet sent; it stays on the device if the server cannot be reached. */
export function flushUsage(): Promise<void> {
  if (sending) return sending;
  const batch = { ...pending };
  if (!Object.keys(batch).length || !useAccount.getState().user) return Promise.resolve();
  lastSent = Date.now();
  sending = fetch('/api/usage', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ days: batch }),
    // Lets the last few minutes go out as the app is closed.
    keepalive: true,
  })
    .then((res) => {
      if (!res.ok && res.status !== 400 && res.status !== 401) return;
      // Sent (or refused for good): take off what went, keeping what was added meanwhile.
      for (const [day, s] of Object.entries(batch)) {
        const left = (pending[day] ?? 0) - s;
        if (left > 0) pending[day] = left;
        else delete pending[day];
      }
      write(pending);
    })
    .catch(() => undefined)
    .finally(() => {
      sending = null;
    });
  return sending;
}

/** On sign-out or account deletion: the time not yet sent belonged to that student. */
export function clearUsage() {
  pending = {};
  write(pending);
}

let started = false;
export function startUsage() {
  if (started) return;
  started = true;
  pending = read();
  let lastInput = Date.now();
  let lastTick = Date.now();
  const touched = () => {
    lastInput = Date.now();
  };
  for (const e of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll']) {
    window.addEventListener(e, touched, { capture: true, passive: true });
  }
  setInterval(() => {
    const now = Date.now();
    // A sleeping laptop resumes with a long gap: count at most two ticks.
    const elapsed = Math.min(now - lastTick, 2 * TICK_MS);
    lastTick = now;
    if (!useAccount.getState().user || document.visibilityState !== 'visible' || now - lastInput > IDLE_MS) return;
    const day = today();
    pending[day] = (pending[day] ?? 0) + Math.round(elapsed / 1000);
    write(pending);
    if (now - lastSent > SEND_MS) void flushUsage();
  }, TICK_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flushUsage();
    else {
      lastTick = Date.now();
      lastInput = Date.now();
    }
  });
  window.addEventListener('online', () => void flushUsage());
}
