import type { Conversion } from '@/data/schemas';
import { rng } from '@/engine/template';
import { itemId } from '@/storage/progress';
import { Structure } from '@/ui/Structure';
import { answer } from '../answer';
import { CardTop } from './ReagentHeader';
import { emptyCard, useReagentStore } from './store';
import { useShowResult } from './useShowResult';
import { tr } from '@/i18n';

/** Starting material → product, drawn and named. */
export function ConversionScheme({ c }: { c: Conversion }) {
  const side = (x: Conversion['from']) => (
    <div className="min-w-0 flex-1 text-center">
      <Structure smiles={x.smiles} label={tr('Structure of {0}', x.name)} width={170} height={110} everyBond />
      <p className="text-sm leading-tight font-semibold wrap-anywhere">{x.name}</p>
    </div>
  );
  return (
    <div className="flex items-center gap-1 rounded-2xl bg-surface p-3">
      {side(c.from)}
      <span aria-hidden="true" className="shrink-0 text-2xl text-muted">
        →
      </span>
      {side(c.to)}
    </div>
  );
}

/** The four options in an order of this card's own, the same each time it is drawn. */
function optionsFor(cardKey: string, c: Conversion): string[] {
  const rand = rng([...cardKey].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7));
  return [c.reagents, ...c.wrong]
    .map((text) => ({ text, at: rand() }))
    .sort((a, b) => a.at - b.at)
    .map(({ text }) => text);
}

/** A-Level conversions: one tap for the reagents and conditions. */
export function ConversionCard({ cardKey, c, onNext }: { cardKey: string; c: Conversion; onNext: () => void }) {
  const { choice } = useReagentStore((s) => s.cards[cardKey]) ?? emptyCard;
  const right = choice === c.reagents;
  const { scroller, explanation, justAnswered } = useShowResult(!!choice);

  const choose = (text: string) => {
    if (choice) return;
    justAnswered();
    useReagentStore.getState().update(cardKey, { choice: text });
    void answer({
      itemId: itemId.conversion(c.id),
      section: 'reagents',
      topic: c.topic,
      score: text === c.reagents ? 1 : 0,
      mode: 'conversions',
      meta: { choice: text },
    });
  };

  const tone = (text: string) =>
    !choice
      ? 'border-border bg-surface-2'
      : text === c.reagents
        ? 'border-good bg-good/10'
        : text === choice
          ? 'border-bad bg-bad/10'
          : 'border-border bg-surface-2 text-muted';

  return (
    <article className="mx-auto flex h-full max-w-xl flex-col" aria-label={tr('{0} to {1}', c.from.name, c.to.name)}>
      <CardTop topic={c.topic} reviewed={c.reviewed} itemId={itemId.conversion(c.id)} context="conversions" />
      <div ref={scroller} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pt-2 pb-4" tabIndex={0}>
        <ConversionScheme c={c} />
        <h2 className="text-sm font-semibold">{tr('Which reagents and conditions?')}</h2>
        <div className="grid gap-2" role="group" aria-label={tr('Options')}>
          {optionsFor(cardKey, c).map((text) => (
            <button
              key={text}
              type="button"
              onClick={() => choose(text)}
              aria-disabled={!!choice}
              className={`min-h-12 rounded-xl border px-3 py-2 text-left text-[0.95rem] leading-snug ${tone(text)}`}
            >
              {text}
              {choice && text === c.reagents && <span className="sr-only"> {tr('(correct answer)')}</span>}
              {choice === text && !right && <span className="sr-only"> {tr('(your answer, incorrect)')}</span>}
            </button>
          ))}
        </div>
        {choice && (
          <section
            ref={explanation}
            role="status"
            className={`animate-pop rounded-2xl border p-4 text-sm leading-relaxed ${right ? 'border-good/50' : 'border-bad/50'}`}
          >
            <p className={`mb-1 font-semibold ${right ? 'text-good' : 'text-bad'}`}>{right ? tr('✓ Correct') : tr('✗ Not those')}</p>
            {c.explanation}
          </section>
        )}
      </div>
      {choice && (
        <div className="border-t border-border bg-bg px-4 py-2">
          <button type="button" onClick={onNext} className="min-h-12 w-full rounded-xl bg-accent font-semibold text-accent-ink">
            {tr('Next ↓')}
          </button>
        </div>
      )}
    </article>
  );
}
