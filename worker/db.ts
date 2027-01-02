/**
 * The accounts database (Cloudflare D1, the same database as suggestions). Typed with the few D1 methods
 * used, so tests can run the same code against Node's built-in SQLite.
 */

import { PRIVILEGES } from './privileges';

export interface Stmt {
  bind(...values: unknown[]): Stmt;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}
export interface Db {
  prepare(sql: string): Stmt;
  batch(statements: Stmt[]): Promise<unknown[]>;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    email_verified INTEGER NOT NULL DEFAULT 0,
    password_hash TEXT,
    google_sub TEXT UNIQUE,
    name TEXT NOT NULL,
    country TEXT, -- ISO 3166 code the student chose, or null
    country_asked INTEGER NOT NULL DEFAULT 0, -- 1 once the student has answered the country question, or skipped it when it was optional
    heard TEXT, -- how they found UnoffIChO, if they said: codes from src/features/account/heard.ts, with commas
    created_at INTEGER NOT NULL,
    failed_logins INTEGER NOT NULL DEFAULT 0,
    locked_until INTEGER NOT NULL DEFAULT 0,
    last_email_at INTEGER NOT NULL DEFAULT 0,
    admin INTEGER NOT NULL DEFAULT 0, -- 1 for a super admin, who has every tool and gives them to others (worker/reviews.ts)
    review_levels TEXT, -- levels this account may review questions at, with commas, or null
    privileges TEXT, -- the owner's tools this account may use, from worker/privileges.ts, with commas, or null
    news_off INTEGER NOT NULL DEFAULT 0, -- 1 once they have unsubscribed from emails sent in the Admin tab (worker/users.ts)
    news_token TEXT, -- for the unsubscribe link, made when the first of those emails is sent
    news_sent_at INTEGER NOT NULL DEFAULT 0 -- when the last of those emails was sent
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id)`,
  `CREATE TABLE IF NOT EXISTS email_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    purpose TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS progress (
    user_id TEXT PRIMARY KEY,
    data TEXT NOT NULL, -- gzip, base64
    version INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    summary TEXT -- JSON counts for the owner's stats (worker/stats.ts)
  )`,
  // Minutes in the app per student per day, as the app reports them (src/features/account/usage.ts).
  `CREATE TABLE IF NOT EXISTS usage (
    user_id TEXT NOT NULL,
    day TEXT NOT NULL, -- YYYY-MM-DD, the student's own date
    seconds INTEGER NOT NULL,
    PRIMARY KEY (user_id, day)
  )`,
  `CREATE INDEX IF NOT EXISTS usage_day ON usage (day)`,
  // What reviewers said about questions (worker/reviews.ts).
  `CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    item TEXT NOT NULL, -- 'template:calc-…', as in src/features/review
    title TEXT NOT NULL,
    verdict TEXT NOT NULL, -- 'ok' or 'problem'
    note TEXT NOT NULL,
    instance TEXT, -- JSON: the numbers the question had
    created_at INTEGER NOT NULL
  )`,
  // Requests from one network this hour (worker/limit.ts). `key` is a hash, not an address.
  `CREATE TABLE IF NOT EXISTS limits (key TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)`,
];

/** Columns added after the first tables were made; each fails harmlessly once it exists. */
const MIGRATIONS = [
  'ALTER TABLE users ADD COLUMN country TEXT',
  'ALTER TABLE progress ADD COLUMN summary TEXT',
  'ALTER TABLE users ADD COLUMN country_asked INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE users ADD COLUMN heard TEXT',
  'ALTER TABLE users ADD COLUMN admin INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE users ADD COLUMN review_levels TEXT',
  'ALTER TABLE users ADD COLUMN privileges TEXT',
  'ALTER TABLE users ADD COLUMN news_off INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE users ADD COLUMN news_token TEXT',
  'ALTER TABLE users ADD COLUMN news_sent_at INTEGER NOT NULL DEFAULT 0',
];

const ready = new WeakMap<Db, Promise<unknown>>();
/** Create the tables on first use, so no separate migration step is needed. */
export function ensureSchema(db: Db): Promise<unknown> {
  let p = ready.get(db);
  if (!p) {
    p = db
      .batch(SCHEMA.map((sql) => db.prepare(sql)))
      .then(() =>
        Promise.all(
          MIGRATIONS.map((sql) =>
            db
              .prepare(sql)
              .run()
              .catch(() => undefined),
          ),
        ),
      )
      .catch((e) => {
        ready.delete(db);
        throw e;
      });
    ready.set(db, p);
  }
  return p;
}

export interface UserRow {
  id: string;
  email: string;
  email_verified: number;
  password_hash: string | null;
  google_sub: string | null;
  name: string;
  country: string | null;
  country_asked: number;
  heard: string | null;
  created_at: number;
  failed_logins: number;
  locked_until: number;
  last_email_at: number;
  admin: number;
  review_levels: string | null;
  privileges: string | null;
  news_off: number;
  news_token: string | null;
  news_sent_at: number;
}

export const reviewLevels = (u: UserRow) => u.review_levels?.split(',') ?? [];
export const privileges = (u: UserRow) => {
  const has = u.privileges?.split(',') ?? [];
  return PRIVILEGES.filter((p) => has.includes(p));
};

/** What the app is told about the signed-in student. */
export const publicUser = (u: UserRow) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  country: u.country ?? null,
  /** False while the app still has to ask for a country (in the popup after a first Google sign-in). */
  countryAsked: u.country_asked === 1 || u.country !== null,
  emailVerified: u.email_verified === 1,
  hasPassword: u.password_hash !== null,
  google: u.google_sub !== null,
  admin: u.admin === 1,
  reviewLevels: reviewLevels(u),
  privileges: privileges(u),
});
export type PublicUser = ReturnType<typeof publicUser>;
