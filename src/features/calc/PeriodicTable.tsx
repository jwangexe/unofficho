import { useEffect, useMemo, useRef, useState } from 'react';
import { ELEMENTS, massText, place, type MassTable } from '@/engine/elements';
import { tr } from '@/i18n';

/** The four blocks, tinted with the theme's own colours: in the table, and more strongly on the small map. */
const TINTS = {
  s: ['bg-accent/25', 'bg-accent/70'],
  p: ['bg-good/20', 'bg-good/60'],
  d: ['bg-warn/20', 'bg-warn/60'],
  f: ['bg-bad/20', 'bg-bad/60'],
} as const;

const CELLS = ELEMENTS.map((e) => {
  const { row, col } = place(e.z);
  const [tint, strong] = TINTS[row > 7 ? 'f' : col <= 2 || e.symbol === 'He' ? 's' : col <= 12 ? 'd' : 'p'];
  return { ...e, row, col, tint, strong };
});

/**
 * The periodic table an exam paper supplies: a small map in the corner of the question, which opens to the whole table.
 * Tapping an element puts its relative atomic mass on the question; tapping it again takes it off.
 */
export function PeriodicTable({
  table,
  used,
  onTap,
  className = '',
}: {
  table: MassTable;
  /** The elements already on the question. */
  used: ReadonlySet<string>;
  /** Returns whether the element was added (true) or taken off. */
  onTap: (symbol: string) => boolean;
  /** Where the small map sits. */
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState('');
  const mapRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) closeRef.current?.focus();
    else if (wasOpen.current) mapRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  const map = useMemo(
    () => (
      <span aria-hidden className="grid grid-cols-[repeat(18,4px)] gap-px">
        {CELLS.map((e) => (
          <span key={e.z} className={`h-1 ${e.strong}`} style={{ gridRow: e.row, gridColumn: e.col }} />
        ))}
        {/* The space above the lanthanides. */}
        <span className="h-px" style={{ gridRow: 8, gridColumn: 1 }} />
      </span>
    ),
    [],
  );

  return (
    <>
      <button
        ref={mapRef}
        type="button"
        data-periodic-map
        aria-label={tr('Periodic table')}
        title={tr('Periodic table')}
        aria-expanded={open}
        onClick={() => {
          setSaid('');
          setOpen(true);
        }}
        className={`absolute right-3 z-10 grid h-[68px] w-[108px] place-items-center rounded-xl border border-border bg-surface shadow-sm active:opacity-70 ${open ? 'invisible' : ''} ${className}`}
      >
        {map}
      </button>
      {open && (
        <section
          aria-label={tr('Periodic table')}
          className="absolute right-2 bottom-2 z-30 flex max-h-[calc(100%-1rem)] max-w-[calc(100%-1rem)] flex-col rounded-2xl border border-border bg-surface shadow-lg"
          onKeyDown={(e) => {
            // Here, the keys are the table's own: not the feed's, nor the canvas's.
            e.stopPropagation();
            if (e.key === 'Escape') setOpen(false);
          }}
        >
          <div className="flex shrink-0 items-center gap-2 pl-3">
            <p className="min-w-0 flex-1 truncate text-sm text-muted" role="status">
              {said || tr('Tap an element for its mass.')}
            </p>
            <button
              ref={closeRef}
              type="button"
              aria-label={tr('Close periodic table')}
              onClick={() => setOpen(false)}
              className="grid size-11 shrink-0 place-items-center text-muted"
            >
              ✕
            </button>
          </div>
          <div className="min-h-0 overflow-auto overscroll-contain p-2 pt-0">
            <div className="grid w-max grid-cols-[repeat(18,44px)] gap-0.5">
              {CELLS.map((e) => {
                const on = used.has(e.symbol);
                return (
                  <button
                    key={e.z}
                    type="button"
                    aria-pressed={on}
                    title={e.name}
                    onClick={() => setSaid(onTap(e.symbol) ? tr('{0} added', e.name) : tr('{0} taken off', e.name))}
                    style={{ gridRow: e.row, gridColumn: e.col }}
                    className={`flex h-11 flex-col items-center justify-center rounded-sm leading-none active:opacity-70 ${on ? 'bg-accent text-accent-ink' : `${e.tint} text-text`}`}
                  >
                    <span className="text-[9px]">{e.z} </span>
                    <span className="text-sm font-bold">{e.symbol}</span>
                    <span className="sr-only"> {e.name} </span>
                    <span className="font-mono text-[9px]">
                      {e.radioactive ? `[${massText(e.symbol, table)}]` : massText(e.symbol, table)}
                    </span>
                  </button>
                );
              })}
              <span aria-hidden className="h-1" style={{ gridRow: 8, gridColumn: 1 }} />
            </div>
          </div>
        </section>
      )}
    </>
  );
}
