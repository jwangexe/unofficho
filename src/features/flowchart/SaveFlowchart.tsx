import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useAccount } from '@/features/account/store';
import { Logo } from '@/ui/Logo';
import { Rad } from '@/ui/Rad';
import { elementToPng, saveImage } from './image';
import { localeTag, tr } from '@/i18n';

const PAD = 32;
/** Wide enough for the question to read well over a small flowchart. */
const MIN_WIDTH = 640;
/** The problem takes 70% of a wide image's width, and at least this much (or all there is) of a narrower one. */
const TEXT_WIDTH = 760;

/** "22 December 2026, 14:05", in the student's own time zone. */
const stamp = (d: Date) =>
  `${d.toLocaleDateString(localeTag(), { day: 'numeric', month: 'long', year: 'numeric' })}, ${d.toLocaleTimeString(localeTag(), { hour: '2-digit', minute: '2-digit' })}`;

/**
 * "Save as image": the logo, the student's name, Rad and the time along the top, then the problem, then its flowchart,
 * as a PNG on white paper in either theme.
 */
export function SaveFlowchart({
  title,
  problem,
  paneRef,
  width,
  height,
}: {
  title: string;
  /** The question, printed on top; left out when it is a block of the flowchart itself. */
  problem?: ReactNode;
  /** Holds the canvas whose flowchart is copied. */
  paneRef: RefObject<HTMLElement | null>;
  width: number;
  height: number;
}) {
  const [state, setState] = useState<'idle' | 'making' | 'failed'>('idle');
  const name = useAccount((s) => s.user?.name);
  const sheetRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);

  // The sheet is drawn off screen, only while the picture is made.
  useLayoutEffect(() => {
    if (state !== 'making') return;
    const viewport = paneRef.current?.querySelector('.react-flow__viewport')?.cloneNode(true) as HTMLElement | undefined;
    const make = async () => {
      if (!viewport) throw new Error(tr('No flowchart to copy'));
      viewport.style.transform = 'none';
      chartRef.current!.replaceChildren(viewport);
      const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      await saveImage(await elementToPng(sheetRef.current!), `${slug || 'flowchart'}.png`);
    };
    make().then(
      () => setState('idle'),
      () => setState('failed'),
    );
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  const inner = Math.max(MIN_WIDTH, Math.ceil(width));
  return (
    <>
      <button
        type="button"
        disabled={state === 'making'}
        onClick={() => setState('making')}
        className="min-h-11 rounded-xl bg-accent px-4 font-medium text-accent-ink shadow-sm disabled:opacity-60"
      >
        {state === 'making' ? tr('Making the image…') : tr('Save as image')}
      </button>
      {state === 'failed' && (
        <p role="alert" className="mt-1 max-w-56 rounded-lg bg-surface px-2 py-1 text-sm text-bad">
          {tr('The image could not be made. Try again, or take a screenshot.')}
        </p>
      )}
      {state === 'making' &&
        createPortal(
          <div className="pointer-events-none fixed top-0 left-0 -translate-x-[200%]" aria-hidden inert>
            <div
              ref={sheetRef}
              data-theme="light"
              className="flow-sheet bg-surface text-text"
              style={{ width: inner + 2 * PAD, padding: PAD, boxSizing: 'border-box' }}
            >
              <div className="mb-5 flex items-center justify-between gap-6">
                <div className="min-w-0">
                  <p className="text-2xl">
                    <Logo />
                  </p>
                  {name && <p className="text-base break-words text-muted">{name}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <p className="text-base text-muted">{stamp(new Date())}</p>
                  <Rad pose="correct" size={72} />
                </div>
              </div>
              <div className="space-y-2 text-[17px] leading-relaxed" style={{ maxWidth: Math.max(TEXT_WIDTH, 0.7 * (inner + 2 * PAD)) }}>
                <p className="text-xl font-semibold">{title}</p>
                {problem}
              </div>
              <hr className="my-6 border-border" />
              <div className="flow-canvas flow-tidy" style={{ width, height, margin: '0 auto' }}>
                <div
                  ref={chartRef}
                  className="react-flow"
                  style={{ position: 'relative', width: '100%', height: '100%', overflow: 'visible' }}
                />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
