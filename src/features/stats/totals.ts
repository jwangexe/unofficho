/** The owner's totals: fetched with the owner's password, and the last ones kept on this device. Shared by /stats and /demo. */

const TOKEN_KEY = 'unofficho.inboxToken';

export interface Stats {
  generatedAt: number;
  users: { total: number; confirmed: number; google: number; password: number; new1: number; new30: number };
  signupsByDay: { day: string; n: number }[];
  countries: { country: string | null; users: number; active30: number; minutes30: number }[];
  heard: { answered: number; sources: { source: string; users: number }[] };
  active: { day1: number; day7: number; day30: number };
  time: {
    totalMinutes: number;
    minutes7: number;
    minutes30: number;
    perActiveUser30: number;
    daily: { day: string; minutes: number; users: number }[];
  };
  practice: { answers: number; answered7: number; sections: Record<string, number>; levels: Record<string, number> };
}

export const n = (v: number) => v.toLocaleString('en-GB');
export const hours = (minutes: number) => (minutes < 120 ? `${n(minutes)} min` : `${n(Math.round(minutes / 6) / 10)} h`);

export const readToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
};

/** The last totals seen here. Change the key if `Stats` changes shape, so that old ones are not shown. */
const LAST_KEY = 'unofficho.stats.3';
export const readLast = (): Stats | null => {
  try {
    return JSON.parse(localStorage.getItem(LAST_KEY) ?? 'null') as Stats | null;
  } catch {
    return null;
  }
};

/** The totals, or why not: the server's status, or null if it could not be reached. A wrong password forgets the last ones. */
export async function fetchStats(token: string): Promise<{ ok: true; stats: Stats } | { ok: false; status: number | null }> {
  try {
    const res = await fetch('/api/admin/stats', { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) {
      const stats = (await res.json()) as Stats;
      try {
        if (token) localStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(LAST_KEY, JSON.stringify(stats));
      } catch {
        // Kept for this visit only.
      }
      return { ok: true, stats };
    }
    if (res.status === 401) {
      try {
        localStorage.removeItem(LAST_KEY);
      } catch {
        // Nothing was kept.
      }
    }
    return { ok: false, status: res.status };
  } catch {
    return { ok: false, status: null };
  }
}
