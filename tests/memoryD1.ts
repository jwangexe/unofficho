import { DatabaseSync } from 'node:sqlite';
import type { Db, Stmt } from '../worker/db';

/** D1's interface over Node's built-in SQLite, so the real handlers run against a real database. */
export function memoryD1(): Db {
  const sqlite = new DatabaseSync(':memory:');
  const stmt = (sql: string, params: unknown[] = []): Stmt => {
    const args = params.map((v) => (typeof v === 'boolean' ? Number(v) : v)) as never[];
    return {
      bind: (...v) => stmt(sql, v),
      first: async <T>() => (sqlite.prepare(sql).get(...args) as T | undefined) ?? null,
      all: async <T>() => ({ results: sqlite.prepare(sql).all(...args) as T[] }),
      run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } }),
    };
  };
  return { prepare: (sql) => stmt(sql), batch: async (all) => Promise.all(all.map((s) => s.all())) };
}
