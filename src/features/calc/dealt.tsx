/** Feeds that deal questions in batches, some of them past-paper tasks whose paper has to be downloaded first. */
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { papers, templateOf, yearsOf } from '@/data/templates/papers/load';
import type { CalcInstance, CalcTemplate } from '@/engine/template';
import { Feed, type FeedHandle } from '@/ui/Feed';
import { tr } from '@/i18n';

/** The next questions, by id, and how to turn the ones that are loaded into cards. */
export interface Batch {
  ids: readonly string[];
  deal: (templates: CalcTemplate[]) => CalcInstance[];
}

const dealLoaded = ({ ids, deal }: Batch) => deal(ids.flatMap((id) => templateOf(id) ?? []));

/**
 * Cards from `next`, which chooses the batch to follow a question, with more dealt as the student nears the end. `next`
 * must not change between renders. A feed that starts again needs a new `key`: a paper still loading is then ignored.
 */
export function useDealt(next: (last?: string) => Batch) {
  const [items, setItems] = useState<CalcInstance[]>(() => {
    const first = next();
    return papers.has(yearsOf(first.ids)) ? dealLoaded(first) : [];
  });
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<'ready' | 'loading' | 'failed'>(items.length ? 'ready' : 'loading');
  const [tries, setTries] = useState(0);
  const short = index >= items.length - 3;

  useEffect(() => {
    if (!short) return;
    let live = true;
    const batch = next(items.at(-1)?.templateId);
    const years = yearsOf(batch.ids);
    if (!papers.has(years)) setStatus('loading');
    void papers.load(years).then(() => {
      if (!live) return;
      // Offline, some papers may be missing: deal what there is.
      const dealt = dealLoaded(batch);
      if (dealt.length) {
        setItems([...items, ...dealt]);
        setTries(0);
      }
      setStatus(dealt.length ? 'ready' : 'failed');
    });
    return () => {
      live = false;
    };
  }, [short, items, next, tries]);

  return { items, index, setIndex, status, retried: tries > 0, retry: useCallback(() => setTries((n) => n + 1), []) };
}

/** The feed itself: the dealt cards, then a card that says so while the next ones load or if they could not. */
export function DealtFeed({
  dealt: { items, setIndex, status, retried, retry },
  feed,
  locked,
  render,
}: {
  dealt: ReturnType<typeof useDealt>;
  feed: React.Ref<FeedHandle>;
  locked: boolean;
  render: (inst: CalcInstance, index: number, active: boolean) => ReactNode;
}) {
  const failed = status === 'failed';
  return (
    <Feed<CalcInstance | null>
      ref={feed}
      items={status === 'ready' ? items : [...items, null]}
      getKey={(i) => i?.key ?? 'more'}
      locked={locked}
      itemLabel={tr('Question')}
      onIndexChange={setIndex}
      render={(inst, i, active) =>
        inst ? (
          render(inst, i, active)
        ) : (
          <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center gap-3 px-6 text-center">
            <p role="status" className="text-muted">
              {failed ? tr('These questions could not be loaded. Check your connection and try again.') : tr('Loading…')}
            </p>
            {/* It stays while trying again, so the keyboard focus is not lost. */}
            {(failed || retried) && (
              <button type="button" onClick={retry} className="min-h-11 rounded-xl bg-accent px-4 font-semibold text-accent-ink">
                {tr('Try again')}
              </button>
            )}
          </div>
        )
      }
    />
  );
}
