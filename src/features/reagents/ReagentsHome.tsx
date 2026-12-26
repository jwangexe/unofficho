import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { conversions, reactItems, reagents } from '@/data';
import type { Conversion, ReactItem, Reagent } from '@/data/schemas';
import { db } from '@/storage/db';
import { itemId } from '@/storage/progress';
import { Feed, type FeedHandle } from '@/ui/Feed';
import { EmptyFocus, FocusBanner, useDueIds, useFocus, type Focus } from '../focus';
import { useSavedMode } from '../useSavedMode';
import { ClassifyCard, FastCard } from './ClassifyCard';
import { ConversionCard } from './ConversionCard';
import { nextCards } from './queue';
import { ReactCard } from './ReactCard';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { TITLES } from '@/app/seo';
import { LEVELS, type ReagentModeId } from '@/data/levels';
import { weightedPool, type LevelPrefs, type Weighted } from '@/data/levels/pool';
import { LevelChip } from '../level/LevelChip';
import { useLevelPrefs } from '../level/store';
import { tr } from '@/i18n';

type Mode = ReagentModeId;
const MODES: { id: Mode; label: string }[] = [
  { id: 'conversions', label: tr('Conversions') },
  { id: 'classify', label: tr('Classify') },
  { id: 'fast', label: tr('Fast') },
  { id: 'react', label: tr('Will it react?') },
];
const MODE_KEY = 'unofficho.reagentMode';

const reagentId = (r: Reagent) => itemId.reagent(r.id);
const reactId = (x: ReactItem) => itemId.react(x.id);
const conversionId = (c: Conversion) => itemId.conversion(c.id);

type Item = { key: string; reagent?: Reagent; react?: ReactItem; conversion?: Conversion };

interface Deck {
  reagents: readonly Weighted<Reagent>[];
  reactItems: readonly Weighted<ReactItem>[];
  conversions: readonly Weighted<Conversion>[];
}

/** The deck at a level: core items, plus warm-ups from easier levels if that is on. */
const levelDeck = (prefs: LevelPrefs): Deck => ({
  reagents: weightedPool(reagents, prefs),
  reactItems: weightedPool(reactItems, prefs),
  conversions: weightedPool(conversions, prefs),
});

/**
 * The part of the deck a focus selects; due ids come from the SRS store. A topic focus stays
 * within the level; due items and specific items are the student's own, so any level.
 */
function focusDeck(focus: Focus, due: Set<string> | null, prefs: LevelPrefs): Deck {
  const all = <T,>(xs: readonly T[]) => xs.map((item) => ({ item, weight: 1 }));
  const deck =
    focus.ids || focus.due ? { reagents: all(reagents), reactItems: all(reactItems), conversions: all(conversions) } : levelDeck(prefs);
  const keep = (id: string, topic: string) =>
    (!focus.topic || topic === focus.topic) && (!focus.ids || focus.ids.includes(id)) && (!focus.due || !!due?.has(id));
  return {
    reagents: deck.reagents.filter(({ item: r }) => keep(itemId.reagent(r.id), r.topic)),
    reactItems: deck.reactItems.filter(({ item: x }) => keep(reactId(x), x.topic)),
    conversions: deck.conversions.filter(({ item: c }) => keep(conversionId(c), c.topic)),
  };
}

const deckSize = (deck: Deck, mode: Mode) =>
  (mode === 'conversions' ? deck.conversions : mode === 'react' ? deck.reactItems : deck.reagents).length;

let counter = 0;

function ModeFeed({ mode, deck }: { mode: Mode; deck: Deck }) {
  const [items, setItems] = useState<Item[]>([]);
  const feed = useRef<FeedHandle>(null);
  const dealt = useRef(new Map<string, number>());
  const dealing = useRef(false);

  /** Add the next few cards, going by the review schedule as it stands now. */
  const deal = useCallback(async () => {
    if (dealing.current) return;
    dealing.current = true;
    // Without the schedule (storage blocked) every card counts as new.
    const rows = await db.srs
      .where('section')
      .equals('reagents')
      .toArray()
      .catch(() => []);
    const schedule = new Map(rows.map((s) => [s.itemId, s]));
    const now = Date.now();
    const cards = <T,>(pool: readonly Weighted<T>[], idOf: (item: T) => string, toItem: (item: T) => Omit<Item, 'key'>): Item[] =>
      nextCards(pool, idOf, schedule, dealt.current, now).map((x) => {
        dealt.current.set(idOf(x), now);
        return { key: `${idOf(x)}#${counter++}`, ...toItem(x) };
      });
    const next =
      mode === 'conversions'
        ? cards(deck.conversions, conversionId, (conversion) => ({ conversion }))
        : mode === 'react'
          ? cards(deck.reactItems, reactId, (react) => ({ react }))
          : cards(deck.reagents, reagentId, (reagent) => ({ reagent }));
    dealing.current = false;
    setItems((cur) => [...cur, ...next]);
  }, [mode, deck]);

  useEffect(() => void deal(), [deal]);
  const onIndexChange = (i: number) => {
    if (i >= items.length - 3) void deal();
  };
  if (items.length === 0) return null;
  return (
    <Feed
      ref={feed}
      items={items}
      getKey={(x) => x.key}
      onIndexChange={onIndexChange}
      itemLabel={mode === 'react' || mode === 'conversions' ? tr('Question') : tr('Reagent')}
      render={(x, i) => {
        const next = () => feed.current?.scrollTo(i + 1);
        if (x.conversion) return <ConversionCard cardKey={x.key} c={x.conversion} onNext={next} />;
        if (x.react) return <ReactCard cardKey={x.key} item={x.react} onNext={next} />;
        return mode === 'fast' ? (
          <FastCard cardKey={x.key} r={x.reagent!} onNext={next} />
        ) : (
          <ClassifyCard cardKey={x.key} r={x.reagent!} onNext={next} />
        );
      }}
    />
  );
}

/** A level with no reagents (GCSE) says so, unless the student followed a link to particular ones. */
export default function ReagentsHome() {
  useDocumentTitle(TITLES.reagents);
  const { level } = useLevelPrefs();
  const [focus] = useFocus();
  if (focus || LEVELS[level].modes.reagents.length > 0) return <Reagents />;
  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-2">
      <div className="flex justify-end">
        <LevelChip />
      </div>
      <h1 className="mt-6 text-xl font-semibold">{tr('Reagents start at A-Level')}</h1>
      <p className="mt-2 text-muted">{tr('There are none to learn for {0} here. Change your level to try them.', LEVELS[level].name)}</p>
    </div>
  );
}

function Reagents() {
  const prefs = useLevelPrefs();
  const own = MODES.filter((m) => LEVELS[prefs.level].modes.reagents.includes(m.id));
  const modes = own.length ? own : MODES;
  // Until the student picks a mode, the level's first.
  const [chosen, pick] = useSavedMode<Mode>(
    MODE_KEY,
    MODES.map((m) => m.id),
    modes[0]!.id,
  );
  const [focus, clearFocus] = useFocus();
  const due = useDueIds('reagents', !!focus?.due);
  const deck = useMemo(() => (focus ? (focus.due && !due ? null : focusDeck(focus, due, prefs)) : levelDeck(prefs)), [focus, due, prefs]);
  // A mode the level does not have (saved from another level) falls back to the level's first.
  const levelMode = modes.some((m) => m.id === chosen) ? chosen : modes[0]!.id;
  // A focus with nothing in this mode opens one that has something, without changing the saved choice.
  const mode: Mode =
    (deck &&
      focus &&
      [levelMode, ...MODES.map((m) => m.id)].find((m) => m !== 'fast' && deckSize(deck, m) > 0 && deckSize(deck, levelMode) === 0)) ||
    levelMode;
  return (
    <div className="flex h-full flex-col">
      <h1 className="sr-only">{tr('Reagents')}</h1>
      <div className="mx-auto flex w-full max-w-xl items-center gap-1 px-4 pt-2">
        <nav aria-label={tr('Reagent modes')} className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => pick(m.id)}
              aria-current={m.id === mode ? 'page' : undefined}
              className={`min-h-11 shrink-0 rounded-md px-3 text-sm ${m.id === mode ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`}
            >
              {m.label}
            </button>
          ))}
        </nav>
        <LevelChip />
      </div>
      {focus && deck && (
        <FocusBanner focus={focus} count={deck.reagents.length + deck.reactItems.length + deck.conversions.length} onClear={clearFocus} />
      )}
      <div className="min-h-0 flex-1">
        {!deck ? null : deckSize(deck, mode) === 0 ? (
          <EmptyFocus
            message={focus?.due ? tr('Nothing is due for review in Reagents today.') : tr('Nothing in this mode matches the focus.')}
            onClear={clearFocus}
          />
        ) : (
          <ModeFeed
            key={`${mode}|${prefs.level}|${prefs.includeEasier}|${focus ? JSON.stringify(focus) : ''}|${due?.size ?? ''}`}
            mode={mode}
            deck={deck}
          />
        )}
      </div>
    </div>
  );
}
