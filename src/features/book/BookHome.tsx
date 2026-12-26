import { useState } from 'react';
import { Link, Route, Routes } from 'react-router';
import { BOOK_OUTLINE, bookPages } from '@/data/book';
import { CHAPTERS, type Chapter } from '@/data/schemas';
import { Page } from '@/ui/Page';
import { BookPageView } from './BookPageView';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { TITLES } from '@/app/seo';
import { LEVELS, topicInScope } from '@/data/levels';
import { inLevel } from '@/data/levels/pool';
import { LevelChip } from '../level/LevelChip';
import { useLevelPrefs } from '../level/store';
import { tr } from '@/i18n';

const CHAPTER_KEY = 'unofficho.bookChapter';

function readChapter(): Chapter {
  try {
    const c = localStorage.getItem(CHAPTER_KEY);
    return CHAPTERS.includes(c as Chapter) ? (c as Chapter) : 'physical';
  } catch {
    return 'physical';
  }
}

function Contents() {
  useDocumentTitle(TITLES.book);
  const chosen = useLevelPrefs();
  // A level with no pages of its own (GCSE) shows the A-Level ones, and says so.
  const none = !bookPages.some((p) => p.levels.includes(chosen.level));
  const prefs = none ? { ...chosen, level: 'alevel' as const } : chosen;
  // Pages at this level (and easier ones, if on); sections and chapters outside the level's syllabus are hidden.
  const pages = bookPages.filter((p) => inLevel(p.levels, prefs));
  const sectionShown = (c: Chapter, s: string) =>
    topicInScope(prefs.level, `${c}/${s}`) || pages.some((p) => p.chapter === c && p.section === s);
  const chapters = CHAPTERS.filter((c) => BOOK_OUTLINE[c].sections.some((s) => sectionShown(c, s.id)));
  const [saved, setChapter] = useState<Chapter>(readChapter);
  const chapter = chapters.includes(saved) ? saved : (chapters[0] ?? saved);
  const pick = (c: Chapter) => {
    setChapter(c);
    try {
      localStorage.setItem(CHAPTER_KEY, c);
    } catch {
      // Not persisted in private mode; fine.
    }
  };
  const written = pages.filter((p) => !p.stub).length;

  return (
    <Page title={tr('Book')} wide>
      <div className="-mt-2 mb-4 flex items-center gap-2">
        <p className="min-w-0 flex-1 text-sm text-muted">{tr('{0} pages written · {1} outlined', written, pages.length - written)}</p>
        <LevelChip />
      </div>
      {none && (
        <p className="mb-4 rounded-xl border border-border p-3 text-sm text-muted">
          {tr('There are no {0} pages yet. These are the A-Level ones.', LEVELS[chosen.level].name)}
        </p>
      )}
      <nav aria-label={tr('Chapters')} className="mb-4 flex gap-1 overflow-x-auto">
        {chapters.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => pick(c)}
            aria-current={c === chapter ? 'page' : undefined}
            className={`min-h-11 shrink-0 rounded-md px-3 text-sm ${c === chapter ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`}
          >
            {BOOK_OUTLINE[c].title}
          </button>
        ))}
      </nav>
      <div className="lg:columns-2 lg:gap-6">
        {BOOK_OUTLINE[chapter].sections
          .filter((s) => sectionShown(chapter, s.id))
          .map((s) => {
            const here = pages.filter((p) => p.chapter === chapter && p.section === s.id);
            return (
              <section key={s.id} className="mb-5 break-inside-avoid" aria-labelledby={`sec-${s.id}`}>
                <h2 id={`sec-${s.id}`} className="mb-1.5 text-xs font-semibold text-muted">
                  {s.title}
                </h2>
                {here.length === 0 ? (
                  <p className="text-sm text-muted">{tr('No pages yet.')}</p>
                ) : (
                  <ul className="divide-y divide-border overflow-hidden rounded-xl bg-surface">
                    {here.map((p) => (
                      <li key={p.id}>
                        <Link to={p.id} className="flex min-h-12 items-center gap-3 px-4 py-2.5">
                          <span className={`min-w-0 flex-1 ${p.stub ? 'text-muted' : ''}`}>{p.title}</span>
                          <span className="shrink-0 text-xs text-muted">{p.stub ? tr('outline') : tr('{0} min', p.minutes)}</span>
                          {!p.reviewed && (
                            <span
                              className="size-1.5 shrink-0 rounded-full bg-muted/50"
                              title={tr('Not yet reviewed')}
                              aria-label={tr('not yet reviewed')}
                            />
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
      </div>
    </Page>
  );
}

export default function BookHome() {
  return (
    <Routes>
      <Route index element={<Contents />} />
      <Route path=":pageId" element={<BookPageView />} />
    </Routes>
  );
}
