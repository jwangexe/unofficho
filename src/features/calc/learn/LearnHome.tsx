import { useEffect, useMemo } from 'react';
import { TITLES } from '@/app/seo';
import { LEVELS } from '@/data/levels';
import { ANY_COURSE } from '@/data/levels/courses';
import { LevelChip } from '@/features/level/LevelChip';
import { useLevelPrefs } from '@/features/level/store';
import { tr } from '@/i18n';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { useOnboarding } from '../onboarding';
import { usePaperMarks } from '../paperMarks';
import { useFullScreenPage, useLearnView } from '../view';
import { LearnFeed } from './LearnFeed';
import { lessonsFor } from './lessons';

/** The Learn tab: lessons at GCSE; the other levels have none yet, and say so. */
export default function LearnHome() {
  useDocumentTitle(TITLES.learn);
  const { level } = useLevelPrefs();
  if (level === 'gcse') return <Lessons />;
  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-2">
      <div className="flex justify-end">
        <LevelChip />
      </div>
      <h1 className="mt-6 text-xl font-semibold">{tr('Lessons are for GCSE so far')}</h1>
      <p className="mt-2 text-muted">{tr('There are none for {0} yet. Change your level to try them.', LEVELS[level].name)}</p>
    </div>
  );
}

function Lessons() {
  const course = useLevelPrefs().course ?? ANY_COURSE;
  const lessons = useMemo(() => lessonsFor(course), [course]);
  const loadOnboarding = useOnboarding((s) => s.load);
  useEffect(() => void loadOnboarding(), [loadOnboarding]);
  const loadPaperMarks = usePaperMarks((s) => s.load);
  useEffect(() => void loadPaperMarks(), [loadPaperMarks]);
  // Blocks use the whole width of the screen, and at full screen its whole height too.
  const blocks = useLearnView((s) => s.view === 'blocks');
  const full = useFullScreenPage(blocks);
  return (
    <div
      className={`flex h-full flex-col ${blocks ? '[--w-app:120rem]' : ''} ${full ? 'pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]' : ''}`}
    >
      <LearnFeed key={lessons.map((l) => l.id).join(',')} lessons={lessons} course={course} full={full} />
    </div>
  );
}
