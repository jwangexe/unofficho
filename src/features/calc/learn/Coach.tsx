import { useMemo, useState, type ReactNode } from 'react';
import type { Example } from '@/data/learn/types';
import type { CalcInstance, CalcTemplate } from '@/engine/template';
import { MathText } from '@/ui/MathText';
import { Rad } from '@/ui/Rad';
import { tr } from '@/i18n';
import { useCalcStore } from '../store';
import { canvasValues, coachSteps, slipOn, stepsDone } from './steps';

export const stepButton = 'min-h-11 min-w-11 rounded-xl px-3 text-sm font-medium active:opacity-70 disabled:opacity-40';

/** Rad's words under the canvas (also the starter sequence's). Folded, they leave a small screen's room to the canvas. */
export function Panel({
  title,
  pose,
  buttons,
  children,
}: {
  title: string;
  pose: 'pointing' | 'correct';
  buttons?: ReactNode;
  children: ReactNode;
}) {
  const [folded, setFolded] = useState(false);
  return (
    <aside aria-label={tr('Rad’s guide')} className="border-t border-border bg-surface px-3 py-1.5">
      <div className="flex items-center gap-2">
        <Rad pose={pose} size={32} className="shrink-0" />
        <p className="min-w-0 flex-1 text-xs font-semibold text-accent">{title}</p>
        <button
          type="button"
          aria-expanded={!folded}
          aria-label={folded ? tr('Show the guide') : tr('Hide the guide')}
          className="min-h-11 min-w-11 shrink-0 text-muted"
          onClick={() => setFolded(!folded)}
        >
          {folded ? '▴' : '▾'}
        </button>
        {buttons}
      </div>
      {!folded && (
        // Focusable, so a long step on a short screen can be scrolled from the keyboard.
        <div
          aria-live="polite"
          tabIndex={0}
          role="group"
          aria-label={title}
          className="max-h-[26dvh] space-y-1 overflow-y-auto text-sm leading-snug sm:pl-10"
        >
          {children}
        </div>
      )}
    </aside>
  );
}

/** Talks the student through a question one step at a time. It moves on by itself as each value appears on their canvas. */
export function Coach({ inst, template, idea, say }: { inst: CalcInstance; template: CalcTemplate; idea: string; say: Example['say'] }) {
  const card = useCalcStore((s) => s.cards[inst.key]);
  const steps = useMemo(() => coachSteps(template, inst), [template, inst]);
  const values = useMemo(() => (card ? canvasValues(card) : []), [card]);
  const done = stepsDone(steps, values);
  const slip = slipOn(inst, steps, values);
  // Where the student has paged to, -1 for the idea; it lasts until another step is done, then the coach leads again.
  const [paged, setPaged] = useState<{ at: number; done: number }>({ at: -1, done: 0 });
  const next = steps.findIndex((s) => !done.has(s.id));
  const lead = next === -1 ? steps.length : next;
  const at = paged.done === done.size ? paged.at : lead;
  const go = (to: number) => setPaged({ at: to, done: done.size });

  if (!card || (card.result && !card.result.correct)) return null;
  if (card.result)
    return (
      <Panel title={tr('Solved')} pose="correct">
        <p>{tr('That’s it. Next, try one like it by yourself.')}</p>
      </Panel>
    );
  if (at === -1)
    return (
      <Panel
        title={tr('The idea')}
        pose="pointing"
        buttons={
          <button type="button" className={`${stepButton} bg-accent text-accent-ink`} onClick={() => go(lead)}>
            {tr('Start')}
          </button>
        }
      >
        <p>
          <MathText>{idea}</MathText>
        </p>
        <p className="text-muted">{tr('To connect blocks, tap a value and then a gap, or drag from its dot.')}</p>
      </Panel>
    );

  const step = steps[at];
  const buttons = (
    <>
      <button type="button" className={`${stepButton} bg-surface-2`} aria-label={tr('Previous step')} onClick={() => go(at - 1)}>
        ‹
      </button>
      <button
        type="button"
        className={`${stepButton} bg-surface-2`}
        aria-label={tr('Next step')}
        disabled={!step}
        onClick={() => go(at + 1)}
      >
        ›
      </button>
    </>
  );
  if (!step)
    return (
      <Panel title={tr('Last step: submit')} pose="pointing" buttons={buttons}>
        <p>{tr('Connect {0} to the Answer block, then tap Submit.', steps.find((s) => s.id === template.answer.node)!.label)}</p>
      </Panel>
    );
  return (
    <Panel
      title={`${done.has(step.id) ? '✓ ' : ''}${tr('Step {0} of {1}: {2}', at + 1, steps.length, step.label)}`}
      pose="pointing"
      buttons={buttons}
    >
      <p>
        <MathText>{say[step.id]!}</MathText>
      </p>
      <p className="font-medium">{step.how}</p>
      {slip && (
        <p className="text-warn">
          <MathText>{slip}</MathText>
        </p>
      )}
    </Panel>
  );
}

/** On the question after the worked one, until the student starts on it. */
export function OnYourOwn({ inst }: { inst: CalcInstance }) {
  const started = useCalcStore((s) => {
    const card = s.cards[inst.key];
    return !!card?.result || !!card?.flow?.nodes.some((n) => n.data.kind === 'formula' || n.data.kind === 'arith');
  });
  if (started) return null;
  return (
    <Panel title={tr('Your turn')} pose="pointing">
      <p>{tr('The same type of question with new numbers, and no steps this time. Tap Explain if you get stuck.')}</p>
    </Panel>
  );
}
