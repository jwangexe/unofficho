import { rng } from '@/engine/template';

/** The items in an order of this card's own, the same each time it is drawn. */
export function shuffled<T>(cardKey: string, items: readonly T[]): T[] {
  const rand = rng([...cardKey].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7));
  return items
    .map((item) => ({ item, at: rand() }))
    .sort((a, b) => a.at - b.at)
    .map(({ item }) => item);
}
