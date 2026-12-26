import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { questionById, questionFormulas } from '@/data/templates/papers/catalogue';
import { db, type Attempt, type Section, type SrsState } from '@/storage/db';
import { downloadJson, exportAll, exportFlags, importAll } from '@/storage/exportImport';
import { parseItemId } from '@/storage/itemIds';
import { DAY } from '@/storage/srs';
import { Page } from '@/ui/Page';
import { focusQuery } from '../focus';
import { formulaHref, formulaName, itemHref, itemLevels, itemName, SECTION_LABEL, SECTION_PATH, topicHref, topicName } from './labels';
import { SkillMap } from './SkillMap';
import { dueToday, recent, RECENT_DAYS, streaks, tallyBy, weakSpots, type Tally } from './stats';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { LEVEL_LIST, type LevelId } from '@/data/levels';
import { useLevelStore } from '../level/store';
import { tr } from '@/i18n';

const SECTIONS: Section[] = ['calc', 'reagents', 'book'];
const btn = 'min-h-11 rounded-xl bg-surface-2 px-4 text-sm font-medium active:opacity-70';
const pct = (x: number) => `${Math.round(x * 100)}%`;

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-surface p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-0.5 text-2xl font-semibold">{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  );
}

/** Accuracy meter: accent fill on a lighter accent track; the number is in normal ink. */
function Meter({ label, tally, href }: { label: string; tally: Tally; href?: string }) {
  const name = href ? (
    <Link to={href} className="block truncate leading-11 underline decoration-border underline-offset-4">
      {label}
    </Link>
  ) : (
    label
  );
  return (
    <div className="py-1.5">
      <div className="flex items-baseline gap-2 text-sm">
        <span className="min-w-0 flex-1 truncate">{name}</span>
        <span className="font-semibold tabular-nums">{pct(tally.accuracy)}</span>
        <span className="w-14 text-right text-xs text-muted tabular-nums">{tr('{0} ans.', tally.n)}</span>
      </div>
      <div
        className="mt-1 h-1.5 rounded-full bg-accent/15"
        role="meter"
        aria-label={tr('{0} accuracy', label)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(tally.accuracy * 100)}
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(2, tally.accuracy * 100)}%` }} />
      </div>
    </div>
  );
}

function Card({ title, children, note }: { title: string; children: React.ReactNode; note?: string }) {
  return (
    <section className="mb-4 break-inside-avoid rounded-2xl bg-surface p-4" aria-label={title}>
      <h2 className="font-semibold">{title}</h2>
      {note && <p className="mb-1 text-xs text-muted">{note}</p>}
      {children}
    </section>
  );
}

interface Weak {
  key: string;
  kind: 'topic' | 'item' | 'formula';
  label: string;
  sub: string;
  href: string;
  tally: Tally;
}

function useProgress(version: number) {
  const [data, setData] = useState<{ attempts: Attempt[]; srs: SrsState[]; flags: number } | null>(null);
  useEffect(() => {
    void Promise.all([db.attempts.toArray(), db.srs.toArray(), db.flags.count()]).then(([attempts, srs, flags]) =>
      setData({ attempts, srs, flags }),
    );
  }, [version]);
  return data;
}

export default function ProgressHome() {
  useDocumentTitle(tr('Progress'));
  const [version, setVersion] = useState(0);
  const data = useProgress(version);
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  // Show progress on every item, or only on items tagged with one level.
  const [levelFilter, setLevelFilter] = useState<LevelId | 'all'>('all');
  const level = useLevelStore((s) => s.level);

  const stats = useMemo(() => {
    if (!data) return null;
    const now = Date.now();
    const atLevel = (id: string) => levelFilter === 'all' || !!itemLevels(id)?.includes(levelFilter);
    const attempts = data.attempts.filter((a) => atLevel(a.itemId));
    const srs = data.srs.filter((s) => atLevel(s.itemId));
    const last = recent(attempts, now);
    const bySection = tallyBy(last, (a) => a.section);
    const byTopic = tallyBy(last, (a) => `${a.section}|${a.topic}`);
    const byItem = tallyBy(last, (a) => a.itemId);
    const formulasOf = (a: Attempt) => {
      const p = parseItemId(a.itemId);
      const q = p?.kind === 'calc' ? questionById.get(p.id) : undefined;
      return q ? questionFormulas(q) : undefined;
    };
    const byFormula = tallyBy(last, formulasOf);
    // The questions each formula was practised on.
    const questions = new Map<string, Set<string>>();
    for (const a of last) for (const f of formulasOf(a) ?? []) questions.set(f, (questions.get(f) ?? new Set()).add(a.itemId));

    const weak: Weak[] = [
      ...weakSpots(byTopic, { minAttempts: 4 }).map(({ key, tally }) => {
        const [section, topic] = key.split('|') as [Section, string];
        return {
          key,
          kind: 'topic' as const,
          label: topicName(section, topic),
          sub: tr('{0} topic', SECTION_LABEL[section]),
          href: topicHref(section, topic),
          tally,
        };
      }),
      ...weakSpots(byFormula, { minAttempts: 3 }).map(({ key, tally }) => ({
        key: `f|${key}`,
        kind: 'formula' as const,
        label: formulaName(key),
        sub: tr('Formula'),
        href: formulaHref(key),
        tally,
      })),
      ...weakSpots(byItem, { minAttempts: 2 }).map(({ key, tally }) => ({
        key,
        kind: 'item' as const,
        label: itemName(key),
        sub: SECTION_LABEL[attempts.find((a) => a.itemId === key)!.section],
        href: itemHref(key),
        tally,
      })),
    ]
      // A formula used by only one practised question just repeats that question's row.
      .filter((w, _, all) => {
        if (w.kind !== 'formula') return true;
        const [only, ...more] = questions.get(w.key.slice('f|'.length))!;
        return more.length > 0 || !all.some((o) => o.key === only);
      })
      .sort((a, b) => a.tally.accuracy - b.tally.accuracy || b.tally.n - a.tally.n)
      .slice(0, 8);

    return {
      streak: streaks(attempts, now),
      week: attempts.filter((a) => a.ts > now - 7 * DAY).length,
      due: dueToday(srs, now),
      bySection,
      byTopic,
      weak,
    };
  }, [data, levelFilter]);

  const stamp = () => new Date().toISOString().slice(0, 10);
  async function onImport(file: File) {
    try {
      const res = await importAll(JSON.parse(await file.text()), 'merge');
      setMsg(tr('Imported {0} answers, {1} flags and {2} review states.', res.attempts, res.flags, res.srs));
      setVersion((v) => v + 1);
      // The file may carry a level choice.
      await useLevelStore.getState().load();
    } catch (e) {
      console.error(e);
      setMsg(tr('That file could not be imported. Choose a progress file exported from UnoffIChO.'));
    }
  }

  const dueTotal = stats ? SECTIONS.reduce((n, s) => n + stats.due[s].length, 0) : 0;
  const bookDuePages = stats ? [...new Set(stats.due.book.map((s) => parseItemId(s.itemId)?.id).filter((x): x is string => !!x))] : [];

  return (
    <Page title={tr('Progress')} wide>
      <label className="-mt-2 mb-4 flex items-center gap-2 text-sm text-muted">
        {tr('Show')}
        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value as LevelId | 'all')}
          className="min-h-11 rounded-md border border-border bg-surface px-3 text-text"
        >
          <option value="all">{tr('All levels')}</option>
          {LEVEL_LIST.map((l) => (
            <option key={l.id} value={l.id}>
              {tr('{0} items', l.name)}
            </option>
          ))}
        </select>
      </label>
      {!stats ? (
        // Hold the space until the stats load, so the cards below do not jump (layout shift).
        <div className="min-h-[100dvh]" aria-busy="true" />
      ) : (
        <>
          <div className="mb-4 grid grid-cols-3 gap-2">
            <Tile
              label={tr('Streak')}
              value={stats.streak.current === 1 ? tr('1 day') : tr('{0} days', stats.streak.current)}
              sub={tr('best {0}', stats.streak.best)}
            />
            <Tile label={tr('Due today')} value={String(dueTotal)} sub={tr('to review')} />
            <Tile label={tr('Answered')} value={String(stats.week)} sub={tr('last 7 days')} />
          </div>
          {!stats.streak.today && stats.streak.current > 0 && (
            <p className="-mt-2 mb-4 text-xs text-muted">{tr('Answer one question today to keep your streak.')}</p>
          )}

          {data && (level === 'gcse' || levelFilter === 'gcse') && <SkillMap attempts={data.attempts} />}

          {/* A column drops its last card’s margin, so the columns keep their own gap below. */}
          <div className="lg:mb-4 lg:columns-2 lg:gap-4">
            <Card title={tr('Due today')} note={tr('Items come back on a spaced-repetition schedule after you answer them.')}>
              <ul className="divide-y divide-border">
                {(['calc', 'reagents'] as const).map((s) => (
                  <li key={s} className="flex min-h-12 items-center gap-3">
                    <span className="flex-1">{SECTION_LABEL[s]}</span>
                    <span className="text-sm text-muted tabular-nums">{stats.due[s].length}</span>
                    {stats.due[s].length > 0 ? (
                      <Link
                        to={`${SECTION_PATH[s]}${focusQuery({ due: true })}`}
                        className="grid min-h-11 place-items-center rounded-md bg-accent px-3 text-sm font-semibold text-accent-ink"
                      >
                        {tr('Review')}
                      </Link>
                    ) : (
                      <span className="px-3 text-sm text-muted">{tr('Done')}</span>
                    )}
                  </li>
                ))}
                <li className="py-2">
                  <div className="flex min-h-8 items-center gap-3">
                    <span className="flex-1">{tr('Book quick checks')}</span>
                    <span className="text-sm text-muted tabular-nums">{stats.due.book.length}</span>
                    {stats.due.book.length === 0 && <span className="px-3 text-sm text-muted">{tr('Done')}</span>}
                  </div>
                  {bookDuePages.length > 0 && (
                    <ul className="text-sm">
                      {bookDuePages.map((id) => (
                        <li key={id}>
                          <Link to={`/book/${id}`} className="inline-flex min-h-11 items-center text-accent underline underline-offset-4">
                            {itemName(`book:${id}:`)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              </ul>
            </Card>

            <Card title={tr('Weak spots')} note={tr('Lowest accuracy over the last {0} days. Tap one to practise just that.', RECENT_DAYS)}>
              {stats.weak.length === 0 ? (
                <p className="py-2 text-sm text-muted">
                  {tr('Nothing below 70% yet. Weak spots appear once a topic or item has a few answers.')}
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {stats.weak.map((w) => (
                    <li key={w.key}>
                      <Link to={w.href} className="flex min-h-14 items-center gap-3 py-2">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{w.label}</span>
                          <span className="text-xs text-muted">{tr('{0} · {1} answers', w.sub, w.tally.n)}</span>
                        </span>
                        <span className="font-semibold tabular-nums">{pct(w.tally.accuracy)}</span>
                        <span aria-hidden className="text-muted">
                          ›
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title={tr('Accuracy')} note={tr('Mean score over the last {0} days, with partial credit.', RECENT_DAYS)}>
              {stats.bySection.size === 0 ? (
                <p className="py-2 text-sm text-muted">{tr('No answers yet. Your accuracy by section and topic will appear here.')}</p>
              ) : (
                SECTIONS.filter((s) => stats.bySection.has(s)).map((s) => {
                  const topics = [...stats.byTopic].filter(([k]) => k.startsWith(`${s}|`)).sort(([, a], [, b]) => a.accuracy - b.accuracy);
                  return (
                    <details key={s} className="group border-t border-border first:border-t-0">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
                        <div className="min-w-0 flex-1">
                          <Meter label={SECTION_LABEL[s]} tally={stats.bySection.get(s)!} />
                        </div>
                        <span aria-hidden className="text-muted transition-transform group-open:rotate-90">
                          ›
                        </span>
                      </summary>
                      <div className="mb-2 border-l-2 border-border pl-3">
                        {topics.map(([k, t]) => {
                          const topic = k.slice(s.length + 1);
                          return <Meter key={k} label={topicName(s, topic)} tally={t} href={topicHref(s, topic)} />;
                        })}
                      </div>
                    </details>
                  );
                })
              )}
            </Card>
          </div>
        </>
      )}

      <Card title={tr('Your data')} note={tr('Saved to your account, and on this device for offline use.')}>
        <p className="mb-3 text-sm text-muted">
          {data ? tr('{0} answers recorded · {1} flagged items', data.attempts.length, data.flags) : '…'}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} onClick={async () => downloadJson(await exportAll(), `unofficho-progress-${stamp()}.json`)}>
            {tr('Export progress')}
          </button>
          <button type="button" className={btn} onClick={() => fileRef.current?.click()}>
            {tr('Import progress')}
          </button>
          <button type="button" className={btn} onClick={async () => downloadJson(await exportFlags(), `unofficho-flags-${stamp()}.json`)}>
            {tr('Export flagged list')}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onImport(f);
              e.target.value = '';
            }}
          />
        </div>
        <p className="mt-2 text-xs text-muted">
          {tr('Importing merges with what is here; for each item the more recent review schedule wins.')}
        </p>
        {msg && (
          <p className="mt-3 text-sm whitespace-pre-wrap" role="status">
            {msg}
          </p>
        )}
      </Card>
    </Page>
  );
}
