/**
 * The finished flowcharts of the starter problems. One row in the `settings` table, so they travel with progress export and sync.
 */
import { z } from 'zod';
import { db as defaultDb, type UnoffIChODB } from './db';

export const FLOWS_KEY = 'starterFlows';

const Block = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('problem') }),
  z.object({ kind: z.literal('answer') }),
  z.object({ kind: z.literal('given'), chipId: z.string() }),
  z.object({ kind: z.literal('const'), constId: z.string() }),
  z.object({ kind: z.literal('number'), text: z.string() }),
  z.object({ kind: z.literal('formula'), formula: z.string(), solveFor: z.string(), steps: z.record(z.string(), z.number()) }),
  z.object({
    kind: z.literal('arith'),
    op: z.enum(['add', 'sub', 'mul', 'div', 'ln', 'log10', 'exp', 'pow10', 'pow', 'sum', 'convert']),
    param: z.number(),
    unit: z.string().optional(),
    coefs: z.array(z.string()).optional(),
  }),
]);

const SavedFlow = z.object({
  /** Epoch ms when it was finished: the latest wins. */
  at: z.number(),
  nodes: z
    .array(z.object({ id: z.string(), position: z.object({ x: z.number(), y: z.number() }), data: Block }))
    .min(1)
    .max(100),
  edges: z.array(z.object({ id: z.string(), source: z.string(), target: z.string(), targetHandle: z.string() })).max(300),
});
export type SavedFlow = z.infer<typeof SavedFlow>;
/** By starter problem id. */
export type StarterFlows = Record<string, SavedFlow>;

/** The flowcharts in a stored value, leaving out anything malformed. */
export function readFlows(value: unknown): StarterFlows {
  if (typeof value !== 'object' || value === null) return {};
  return Object.fromEntries(
    Object.entries(value).flatMap(([id, flow]) => {
      const parsed = SavedFlow.safeParse(flow);
      return /^start-\d+$/.test(id) && parsed.success ? [[id, parsed.data]] : [];
    }),
  );
}

/** Both sets, with the one finished later of two for the same problem. */
export function mergeFlows(a: StarterFlows, b: StarterFlows): StarterFlows {
  const out = { ...a };
  for (const [id, flow] of Object.entries(b)) if (!out[id] || flow.at > out[id].at) out[id] = flow;
  return out;
}

export async function saveFlows(flows: StarterFlows, db: UnoffIChODB = defaultDb) {
  await db.transaction('rw', db.settings, async () => {
    const saved = readFlows((await db.settings.get(FLOWS_KEY))?.value);
    await db.settings.put({ key: FLOWS_KEY, value: mergeFlows(saved, flows) });
  });
}
