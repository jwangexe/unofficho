import { useState } from 'react';
import { CONSTANTS } from '@/engine/constants';
import { constantQuantity } from '@/engine/graph';
import { qty } from '@/engine/quantity';
import { isGcseConstant } from './arithmeticOnly';
import { ChipButton } from './ChipButton';
import { useChipPicks } from './pick';
import type { Chip } from './store';
import { tr } from '@/i18n';

export const CONSTANT_CHIPS: Chip[] = CONSTANTS.map((c) => ({
  id: `c.${c.id}`,
  label: c.label,
  q: constantQuantity(c.id),
  sig: 4,
  source: 'const',
}));

/** The same number with the other sign: a phone's number pad has no minus key. */
export const flipSign = (s: string) => (/^\s*[-−]/.test(s) ? s.replace(/^\s*[-−]\s*/, '') : `−${s.trim()}`);

/** A plain number, for a step such as × 100. */
function NumberEntry({ onPick }: { onPick: (chip: Chip) => void }) {
  const [text, setText] = useState('');
  const n = text.trim() === '' ? NaN : Number(text.trim().replace('−', '-'));
  return (
    <form
      className="mt-2 flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!Number.isFinite(n)) return;
        onPick({ id: `num.${n}`, label: String(n), q: qty(n, '1'), sig: 6, source: 'const' });
        setText('');
      }}
    >
      <input
        className="min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-surface-2 px-2 text-base placeholder:text-muted"
        inputMode="decimal"
        aria-label={tr('Type a number')}
        placeholder={tr('Type a number')}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {/* A phone's number pad has no minus key. */}
      <button
        type="button"
        aria-label={tr('Change the sign')}
        onClick={() => setText(flipSign)}
        className="grid size-11 shrink-0 place-items-center rounded-md bg-surface-2 text-lg"
      >
        ±
      </button>
      <button type="submit" disabled={!Number.isFinite(n)} className="min-h-11 rounded-md bg-surface-2 px-4 text-sm disabled:opacity-40">
        {tr('Use')}
      </button>
    </form>
  );
}

/**
 * Chips available to fill a slot: givens, your results, and the constants tray. Inside a
 * question card the givens and results are tapped where they already are, above the panel,
 * so only the constants are listed here.
 */
export function ChipTray({
  chips,
  onPick,
  hint,
  arithmeticOnly = false,
}: {
  chips: Chip[];
  onPick: (chip: Chip) => void;
  hint?: string;
  /** Exam at GCSE: numbers can be typed, and only GCSE constants are listed. */
  arithmeticOnly?: boolean;
}) {
  const [showConstants, setShowConstants] = useState(false);
  const routed = useChipPicks(onPick);
  const given = chips.filter((c) => c.source === 'given' || c.source === 'element');
  const steps = chips.filter((c) => c.source === 'step');
  return (
    <div>
      {routed ? (
        <p className="mb-1 text-xs text-muted">
          {hint ? tr('{0}. Tap one of the question’s chips.', hint) : tr('Tap one of the question’s chips.')}
        </p>
      ) : (
        <>
          {hint && <p className="mb-2 text-xs text-muted">{hint}</p>}
          <div className="flex flex-wrap gap-2">
            {given.map((c) => (
              <ChipButton key={c.id} chip={c} onClick={() => onPick(c)} />
            ))}
            {steps.map((c) => (
              <ChipButton key={c.id} chip={c} onClick={() => onPick(c)} />
            ))}
          </div>
        </>
      )}
      {arithmeticOnly && <NumberEntry onPick={onPick} />}
      <button
        type="button"
        onClick={() => setShowConstants((x) => !x)}
        aria-expanded={showConstants}
        className="mt-1 min-h-11 text-sm text-muted"
      >
        {tr('{0} Constants', showConstants ? '▾' : '▸')}
      </button>
      {showConstants && (
        <div className="flex flex-wrap gap-2">
          {CONSTANT_CHIPS.filter((c) => !arithmeticOnly || isGcseConstant(c.id.slice(2))).map((c) => (
            <ChipButton key={c.id} chip={c} onClick={() => onPick(c)} />
          ))}
        </div>
      )}
    </div>
  );
}
