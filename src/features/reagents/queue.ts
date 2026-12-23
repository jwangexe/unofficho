import type { SrsState } from '@/storage/db';
import { endOfDay, RELEARN_MS } from '@/storage/srs';
import { weightedPass, type Weighted } from '@/data/levels/pool';

/** Cards dealt at a time: few, so that one just missed can come back in the same sitting. */
const BATCH = 5;

/**
 * The next cards for the feed, by their review schedule: due ones first (longest overdue first), then ones never answered,
 * then the rest, soonest due first, so the feed never ends. Cards already dealt and not answered go last.
 * `dealt`: when each card was last dealt in this feed.
 */
export function nextCards<T>(
  pool: readonly Weighted<T>[],
  idOf: (item: T) => string,
  schedule: ReadonlyMap<string, Pick<SrsState, 'due' | 'lastReviewed'>>,
  dealt: ReadonlyMap<string, number>,
  now: number,
  rand: () => number = Math.random,
): T[] {
  const due: [number, T][] = [];
  const passed: [number, T][] = [];
  const rest: Weighted<T>[] = [];
  for (const x of pool) {
    const id = idOf(x.item);
    const s = schedule.get(id);
    const shown = dealt.get(id);
    if (shown !== undefined && shown > (s?.lastReviewed ?? 0)) passed.push([shown, x.item]);
    // A card missed a moment ago is due today, but waits for its short gap.
    else if (s && s.due < endOfDay(now) && now >= s.lastReviewed + RELEARN_MS) due.push([s.due, x.item]);
    else rest.push(x);
  }
  const sorted = (xs: [number, T][]) => xs.sort(([a], [b]) => a - b).map(([, item]) => item);
  // Every due card is dealt; the others keep the level's share of warm-ups.
  const others = rest.length ? weightedPass(rest, rand) : [];
  const fresh = others.filter((x) => !schedule.has(idOf(x)));
  const ahead = others.flatMap((x): [number, T][] => (schedule.has(idOf(x)) ? [[schedule.get(idOf(x))!.due, x]] : []));
  return [...sorted(due), ...fresh, ...sorted(ahead), ...sorted(passed)].slice(0, BATCH);
}
