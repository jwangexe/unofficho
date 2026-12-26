/** Reviews kept on the server: a reviewer's own, or everyone's for the site's owner (worker/reviews.ts). */
import { createContext } from 'react';
import { create } from 'zustand';
import type { LevelId } from '@/data/levels/types';
import { OFFLINE, type User } from '@/features/account/api';
import type { QueueItem, ReviewNote, TeamReview } from './reviewLogic';

export const TOKEN_KEY = 'unofficho.inboxToken';
/** The owner's password, if this device has it. An admin account works without. */
export const readToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
};

export interface Person {
  email: string;
  name: string;
  levels: LevelId[];
}

type Result<T> = { data: T; error: null } | { data: null; error: string };

/** With the owner's password if this device has it, and always with the account's cookie. */
async function send<T>(method: string, path: string, body?: unknown): Promise<Result<T>> {
  const token = readToken();
  try {
    const res = await fetch(path, {
      method,
      headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body !== undefined && { 'Content-Type': 'application/json' }) },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    const data = (await res.json()) as T & { error?: string };
    return res.ok ? { data, error: null } : { data: null, error: data.error ?? `The server said ${res.status}.` };
  } catch {
    return { data: null, error: OFFLINE };
  }
}

export const claimAdmin = () => send<{ user: User }>('POST', '/api/admin/claim', {});
export const loadPeople = () => send<{ people: Person[] }>('GET', '/api/admin/people');
export const setPerson = (email: string, levels: LevelId[]) => send<{ people: Person[] }>('PUT', '/api/admin/people', { email, levels });

/** Whether /review is open as a reviewer: verdicts are sent, not kept in this browser. */
export const AsReviewer = createContext<{ levels: readonly LevelId[] } | null>(null);

export const useTeam = create<{
  /** Null until loaded. */
  reviews: TeamReview[] | null;
  error: string | null;
  load: () => Promise<void>;
  /** What went wrong, or null once it is saved. */
  submit: (
    item: QueueItem,
    levels: readonly LevelId[],
    verdict: TeamReview['verdict'],
    note?: string,
    instance?: ReviewNote['instance'],
  ) => Promise<string | null>;
  remove: (id: number) => Promise<void>;
}>((set, get) => ({
  reviews: null,
  error: null,
  load: async () => {
    const r = await send<{ reviews: TeamReview[] }>('GET', '/api/reviews');
    set(r.data ? { reviews: r.data.reviews, error: null } : { error: r.error });
  },
  submit: async (item, levels, verdict, note, instance) => {
    const level = levels.find((l) => item.levels.includes(l));
    const r = await send('POST', '/api/reviews', { key: item.key, title: item.title, level, verdict, note, instance });
    if (r.error) return r.error;
    await get().load();
    return null;
  },
  remove: async (id) => {
    const r = await send('DELETE', `/api/reviews?id=${id}`);
    if (r.error) return set({ error: r.error });
    await get().load();
  },
}));
