/** Calls to the Worker's account and progress routes (worker/auth.ts, worker/progress.ts). */
import type { LevelId } from '@/data/levels/types';
import { tr } from '@/i18n';
import type { Privilege } from '../../../worker/privileges';

export interface User {
  id: string;
  email: string;
  name: string;
  /** ISO 3166 code the student chose, or null. */
  country: string | null;
  /** False until the student has answered the country question (or skipped it, when it was optional); then the popup does not show. */
  countryAsked?: boolean;
  emailVerified: boolean;
  hasPassword: boolean;
  google: boolean;
  /** A super admin: every tool, and who else may use them. Absent from a copy kept on the device before there were admins. */
  admin?: boolean;
  /** Levels this account may review questions at (/review). */
  reviewLevels?: LevelId[];
  /** The owner's tools this account may open. */
  privileges?: Privilege[];
}

/** `status` 0: no answer from the server (offline, or a build without the Worker such as `vite preview`). */
export interface ApiResult<T> {
  status: number;
  data: T | null;
  error: string | null;
}

export async function api<T = Record<string, unknown>>(method: string, path: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!(res.headers.get('Content-Type') ?? '').includes('application/json')) return { status: 0, data: null, error: null };
    const data = (await res.json()) as T & { error?: string };
    return { status: res.status, data: res.ok ? data : null, error: res.ok ? null : tr(data.error ?? 'Something went wrong.') };
  } catch {
    return { status: 0, data: null, error: null };
  }
}

export const OFFLINE = tr('Could not reach UnoffIChO. Check your connection and try again.');
