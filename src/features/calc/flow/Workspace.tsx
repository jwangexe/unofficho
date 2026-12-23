import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { tr } from '@/i18n';

const isLaptop = () => window.matchMedia?.('(width >= 64rem)').matches ?? false;

/**
 * A Blocks card as one window: the question always in sight and the canvas taking all the room left, so nothing scrolls
 * while building. A calculation's question is a block on the canvas itself; a mechanism's is beside it. Laptop: the question, then the tools, down the left and the canvas at full height on the right. Phone:
 * the question on top, then the tools and the canvas. A question that would take more than its share of a phone is
 * folded, and opens over the canvas, so reading it moves nothing. Once answered, `rest` (the explanation) goes under the
 * canvas on a phone, and only then does the card scroll. A very short screen scrolls too, rather than squash the canvas.
 */
export function Workspace({
  question,
  onCanvas = false,
  short,
  ask,
  tools,
  canvas,
  rest,
}: {
  question: ReactNode;
  /** The question is a block on the canvas: a phone, where that block is small, keeps only the button that opens it large. */
  onCanvas?: boolean;
  /** The question in a few lines, for when all of it does not fit. */
  short?: ReactNode;
  /** What to find, beside the button that opens the whole question. */
  ask?: ReactNode;
  /** The palette, while building. */
  tools?: ReactNode;
  canvas: ReactNode;
  /** The result and explanation, once answered. */
  rest?: ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);
  const [tooTall, setFolded] = useState(false);
  const folded = onCanvas || tooTall;
  const [open, setOpen] = useState(false);
  // Folded or not is decided by measuring the whole question, again whenever the card changes size. Before it is painted.
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setHeight(box.clientHeight));
    ro.observe(box);
    return () => ro.disconnect();
  }, []);
  const [measuredAt, setMeasuredAt] = useState(-1);
  if (measuredAt !== height && tooTall) setFolded(false);
  useLayoutEffect(() => {
    if (onCanvas || measuredAt === height || tooTall) return;
    setMeasuredAt(height);
    setFolded(!isLaptop() && height > 0 && questionRef.current!.offsetHeight > height * 0.3);
  }, [height, measuredAt, tooTall, onCanvas]);

  // Opened over the canvas, it closes with a tap anywhere else, so a block can be picked up straight away.
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!questionRef.current?.contains(e.target as Element)) setOpen(false);
    };
    document.addEventListener('pointerdown', close, true);
    return () => document.removeEventListener('pointerdown', close, true);
  }, [open]);

  const shown = open && folded;
  // Down the left on a laptop: one thing takes the whole height, two share it.
  const left = [!onCanvas && 'question', tools && 'tools', rest && 'rest'].filter(Boolean);
  const row = (name: string) =>
    left.length < 2 ? 'lg:row-start-1 lg:row-span-2' : left[0] === name ? 'lg:row-start-1 lg:max-h-[45dvh]' : 'lg:row-start-2';
  return (
    <div
      ref={boxRef}
      className={`flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-4 pb-3 lg:grid ${onCanvas && !rest ? 'lg:grid-cols-[17rem_minmax(0,1fr)]' : 'lg:grid-cols-[22rem_minmax(0,1fr)]'} lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-x-4 lg:gap-y-3 lg:overflow-hidden`}
    >
      <div
        ref={questionRef}
        className={`relative shrink-0 lg:col-start-1 lg:min-h-0 lg:overflow-y-auto ${onCanvas ? 'lg:hidden' : row('question')}`}
      >
        {folded ? (
          <>
            {/* Keeps its place while the whole question is open over it. */}
            <div className={shown ? 'invisible' : ''}>
              {short}
              <div className="flex items-center justify-between gap-3">
                {ask && <p className="min-w-0 truncate text-sm text-muted">{ask}</p>}
                <button type="button" aria-expanded={false} onClick={() => setOpen(true)} className={`shrink-0 ${foldButton}`}>
                  {onCanvas ? tr('Read the question') : tr('Read the whole question')} ▾
                </button>
              </div>
            </div>
            {shown && (
              <div className="absolute inset-x-0 top-0 z-20 -mx-2 max-h-[70dvh] overflow-y-auto rounded-2xl border border-border bg-surface px-2 pt-1 shadow-lg">
                <div className="space-y-2">{question}</div>
                <button type="button" aria-expanded onClick={() => setOpen(false)} className={foldButton}>
                  {tr('Close ▴')}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-2 lg:space-y-4">{question}</div>
        )}
      </div>
      {tools && <div className={`shrink-0 lg:col-start-1 lg:min-h-0 lg:overflow-y-auto lg:pr-1 ${row('tools')}`}>{tools}</div>}
      <div
        key="canvas"
        className={`flex min-w-0 flex-col gap-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-auto lg:min-h-0 ${rest ? 'h-[42dvh] shrink-0' : 'min-h-48 flex-1'}`}
      >
        {canvas}
      </div>
      {rest && <div className={`shrink-0 space-y-4 lg:col-start-1 lg:min-h-0 lg:overflow-y-auto lg:pr-1 ${row('rest')}`}>{rest}</div>}
    </div>
  );
}

const foldButton = 'min-h-11 text-sm font-medium text-accent';
