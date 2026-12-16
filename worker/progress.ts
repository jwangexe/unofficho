/**
 * Each student's progress, as one file: the app's own export format (src/storage/exportImport.ts), gzipped. The app
 * merges before it saves, and `version` stops two devices from overwriting each other's answers.
 *
 *   GET /api/progress   { version, data }: data is null before the first save
 *   PUT /api/progress   { baseVersion, data }: 409 { version } if another device saved since baseVersion
 */
import { fromBase64, toBase64 } from './crypto';
import type { Db } from './db';
import { body, json } from './http';

/** Uncompressed. Years of daily practice is a few MB. */
const MAX_BYTES = 8_000_000;

export interface Summary {
  answers: number;
  /** Answers per section: calc, reagents, book. */
  sections: Record<string, number>;
  /** Different questions answered. */
  items: number;
  level: string | null;
  lastAnswer: number | null;
}

/** The counts the owner's stats need, so they never have to unpack everyone's progress. */
export function summarise(data: unknown): Summary {
  const d = (data as { data?: { attempts?: unknown; settings?: unknown } }).data ?? {};
  const attempts = Array.isArray(d.attempts) ? (d.attempts as { itemId?: unknown; section?: unknown; ts?: unknown }[]) : [];
  const settings = Array.isArray(d.settings) ? (d.settings as { key?: unknown; value?: unknown }[]) : [];
  const sections: Record<string, number> = {};
  const items = new Set<unknown>();
  let lastAnswer: number | null = null;
  for (const a of attempts) {
    const section = typeof a.section === 'string' ? a.section : 'other';
    sections[section] = (sections[section] ?? 0) + 1;
    items.add(a.itemId);
    if (typeof a.ts === 'number' && (lastAnswer === null || a.ts > lastAnswer)) lastAnswer = a.ts;
  }
  const level = settings.find((s) => s.key === 'level')?.value;
  return { answers: attempts.length, sections, items: items.size, level: typeof level === 'string' ? level : null, lastAnswer };
}

const pipe = async (data: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());

export async function handleProgress(request: Request, db: Db, userId: string): Promise<Response> {
  const row = await db
    .prepare('SELECT data, version FROM progress WHERE user_id = ?')
    .bind(userId)
    .first<{ data: string; version: number }>();

  if (request.method === 'GET') {
    if (!row) return json({ version: 0, data: null });
    const text = new TextDecoder().decode(await pipe(fromBase64(row.data), new DecompressionStream('gzip')));
    return json({ version: row.version, data: JSON.parse(text) });
  }

  if (request.method === 'PUT') {
    const b = await body(request, MAX_BYTES);
    if (!b || typeof b.baseVersion !== 'number' || !b.data || (b.data as { format?: unknown }).format !== 'unofficho-progress') {
      return json({ error: 'Expected { baseVersion, data } with a progress file, under 8 MB.' }, 400);
    }
    const current = row?.version ?? 0;
    if (b.baseVersion !== current) return json({ error: 'Saved from another device meanwhile.', version: current }, 409);
    const packed = toBase64(await pipe(new Uint8Array(new TextEncoder().encode(JSON.stringify(b.data))), new CompressionStream('gzip')));
    const version = current + 1;
    // The version check is repeated in the write, in case two saves arrive at once.
    const res = (await db
      .prepare(
        row
          ? 'UPDATE progress SET data = ?, version = ?, updated_at = ?, summary = ? WHERE user_id = ? AND version = ?'
          : 'INSERT OR IGNORE INTO progress (data, version, updated_at, summary, user_id) VALUES (?, ?, ?, ?, ?)',
      )
      .bind(...[packed, version, Date.now(), JSON.stringify(summarise(b.data)), userId, ...(row ? [current] : [])])
      .run()) as { meta?: { changes?: number }; changes?: number };
    const changes = res.meta?.changes ?? res.changes;
    if (changes === 0) return json({ error: 'Saved from another device meanwhile.', version: current + 1 }, 409);
    return json({ version });
  }

  return json({ error: 'Method not allowed.' }, 405);
}
