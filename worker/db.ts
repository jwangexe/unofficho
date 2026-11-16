/**
 * The accounts database (Cloudflare D1, the same database as suggestions). Typed with the few D1 methods
 * used, so tests can run the same code against Node's built-in SQLite.
 */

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
    created_at INTEGER NOT NULL,
    failed_logins INTEGER NOT NULL DEFAULT 0,
    locked_until INTEGER NOT NULL DEFAULT 0,
    last_email_at INTEGER NOT NULL DEFAULT 0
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
    updated_at INTEGER NOT NULL
  )`,
];

const ready = new WeakMap<Db, Promise<unknown>>();
/** Create the tables on first use, so no separate migration step is needed. */
export function ensureSchema(db: Db): Promise<unknown> {
  let p = ready.get(db);
  if (!p) {
    p = db.batch(SCHEMA.map((sql) => db.prepare(sql))).catch((e) => {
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
  created_at: number;
  failed_logins: number;
  locked_until: number;
  last_email_at: number;
}

/** What the app is told about the signed-in student. */
export const publicUser = (u: UserRow) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  emailVerified: u.email_verified === 1,
  hasPassword: u.password_hash !== null,
  google: u.google_sub !== null,
});
export type PublicUser = ReturnType<typeof publicUser>;
