import { useEffect, useRef } from 'react';
import { reagentById } from '@/data';
import type { ReactItem } from '@/data/schemas';
import { itemId } from '@/storage/progress';
import { answer } from '../answer';
import { prefersReducedMotion } from '@/ui/Feed';
import { Structure } from '@/ui/Structure';
import { CardTop } from './ReagentHeader';
import { emptyCard, useReagentStore } from './store';
import { tr } from '@/i18n';

/** "Will it react?": which groups react, then which product forms. */
export function ReactCard({ cardKey, item, onNext }: { cardKey: string; item: ReactItem; onNext: () => void }) {
  const state = useReagentStore((s) => s.cards[cardKey]) ?? emptyCard;
  const update = useReagentStore.getState().update;
  const reagent = reagentById.get(item.reagentId)!;
  const picked = new Set(state.groups ?? []);
  const groupsRight = item.groups.every((g) => g.reacts === picked.has(g.name));
  const done = state.product !== undefined;
  const productRight = done && item.products[state.product!]!.correct;
  const scroller = useRef<HTMLDivElement>(null);
  const explanation = useRef<HTMLElement>(null);
  const justPicked = useRef(false);

  // The explanation appears below the products, often off screen on a phone: bring it into view within the card
  // (never the feed), so the card stops on it until the student taps Next.
  useEffect(() => {
    const box = scroller.current;
    const el = explanation.current;
    if (!done || !justPicked.current || !box || !el) return;
    justPicked.current = false;
    const view = box.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    // Show all of it if it fits, otherwise its start.
    const down = Math.min(r.bottom - view.bottom + 16, r.top - view.top - 8);
    if (down > 0) box.scrollTo({ top: box.scrollTop + down, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [done]);

  const toggleGroup = (name: string) => {
    if (state.groupsChecked) return;
    const next = new Set(picked);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    update(cardKey, { groups: [...next] });
  };

  const pickProduct = (i: number) => {
    if (done) return;
    justPicked.current = true;
    update(cardKey, { product: i });
    const score = (groupsRight ? 0.5 : 0) + (item.products[i]!.correct ? 0.5 : 0);
    void answer({
      itemId: itemId.react(item.id),
      section: 'reagents',
      topic: item.topic,
      score,
      mode: 'react',
      meta: { groups: [...picked], product: i },
    });
  };

  return (
    <article
      className="mx-auto flex h-full max-w-xl flex-col"
      aria-label={tr('Will it react: {0} with {1}', item.substrate.name, reagent.name)}
    >
      <CardTop topic={item.topic} reviewed={item.reviewed} itemId={itemId.react(item.id)} context={'will it react'} />
      <div ref={scroller} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 pb-4">
        <div className="rounded-2xl bg-surface p-3 text-center">
          <Structure smiles={item.substrate.smiles} label={tr('Structure of {0}', item.substrate.name)} width={260} height={130} />
          <p className="font-semibold">{item.substrate.name}</p>
          <p className="mt-2 text-sm">
            + <span className="font-semibold">{reagent.name}</span> ({reagent.formula})
          </p>
          {item.conditions && <p className="text-xs text-muted">{item.conditions}</p>}
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold">{tr('1. Which group(s) react?')}</p>
          <div className="flex flex-wrap gap-2">
            {item.groups.map((g) => {
              const on = picked.has(g.name);
              const tone = !state.groupsChecked
                ? on
                  ? 'border-accent bg-accent/15'
                  : 'border-border bg-surface-2'
                : g.reacts
                  ? on
                    ? 'border-good bg-good/15'
                    : 'border-good border-dashed'
                  : on
                    ? 'border-bad bg-bad/15'
                    : 'border-border text-muted';
              return (
                <button
                  key={g.name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleGroup(g.name)}
                  className={`min-h-11 rounded-md border px-3 text-sm ${tone}`}
                >
                  {g.name}
                  {state.groupsChecked && (g.reacts ? tr(' · reacts') : tr(' · untouched'))}
                </button>
              );
            })}
          </div>
          {state.groupsChecked && (
            <p role="status" className={`animate-pop mt-2 text-sm ${groupsRight ? 'text-good' : 'text-bad'}`}>
              {groupsRight ? tr('✓ Right groups') : tr('✗ Not quite: reacting groups are in green')}
            </p>
          )}
        </div>

        {state.groupsChecked && (
          <div>
            <p className="mb-2 text-sm font-semibold">{tr('2. Which product forms?')}</p>
            <ul className="grid grid-cols-2 gap-2">
              {item.products.map((p, i) => {
                const tone = !done
                  ? 'border-border'
                  : p.correct
                    ? 'border-good bg-good/10'
                    : state.product === i
                      ? 'border-bad bg-bad/10'
                      : 'border-border text-muted';
                return (
                  <li key={p.smiles}>
                    <button
                      type="button"
                      onClick={() => pickProduct(i)}
                      aria-label={`${p.label}${done ? (p.correct ? tr(', correct') : '') : ''}`}
                      className={`flex w-full flex-col items-center rounded-xl border p-2 ${tone}`}
                    >
                      <Structure smiles={p.smiles} label={p.label} width={160} height={100} />
                      <span className="text-xs leading-tight">{p.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {done && (
          <section
            ref={explanation}
            role="status"
            className={`animate-pop rounded-2xl border p-4 text-sm leading-relaxed ${productRight ? 'border-good/50' : 'border-bad/50'}`}
          >
            <p className={`mb-1 font-semibold ${productRight ? 'text-good' : 'text-bad'}`}>
              {productRight ? tr('✓ Correct product') : tr('✗ Not that one')}
            </p>
            {item.explanation}
          </section>
        )}
      </div>
      <div className="border-t border-border bg-bg px-4 py-2">
        {!state.groupsChecked ? (
          <button
            type="button"
            disabled={picked.size === 0}
            onClick={() => update(cardKey, { groupsChecked: true })}
            className="min-h-12 w-full rounded-xl bg-accent font-semibold text-accent-ink disabled:opacity-40"
          >
            {tr('Check groups')}
          </button>
        ) : (
          <button
            type="button"
            disabled={!done}
            onClick={onNext}
            className="min-h-12 w-full rounded-xl bg-accent font-semibold text-accent-ink disabled:opacity-40"
          >
            {done ? tr('Next ↓') : tr('Pick a product')}
          </button>
        )}
      </div>
    </article>
  );
}
