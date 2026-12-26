import type { CheckResult } from '@/engine/check';
import { mistakeName } from '@/engine/mistakes';
import { formatQuantity } from '@/engine/quantity';
import type { CalcInstance, CalcTemplate } from '@/engine/template';
import { answerText } from './answerText';
import { RouteList } from './RouteList';
import { MathText } from '@/ui/MathText';
import { tr } from '@/i18n';

export function ResultPanel({ result, template, inst }: { result: CheckResult; template: CalcTemplate; inst: CalcInstance }) {
  const { correct } = result;
  const total = result.matched.length + result.missed.length;
  /** The step's number in the route below; a question with one step has no use for it. */
  const stepNumber = (id?: string) => (template.reference.length > 1 ? template.reference.findIndex((n) => n.id === id) + 1 : 0);
  return (
    <div role="status" className={`animate-pop rounded-2xl border p-4 ${correct ? 'border-good/50' : 'border-bad/50'}`}>
      <p className={`mb-2 text-lg font-semibold ${correct ? 'text-good' : 'text-bad'}`}>{correct ? tr('✓ Correct') : tr('✗ Not quite')}</p>
      <dl className="mb-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted">{tr('Expected')}</dt>
        <dd>
          {template.answer.label} = {answerText(inst)}
        </dd>
        <dt className="text-muted">{tr('Yours')}</dt>
        <dd>{formatQuantity(result.submitted, 4)}</dd>
      </dl>
      {result.mistakes.length > 0 && (
        <ul className="mb-3 space-y-1 text-sm">
          {result.mistakes.map((m) => {
            const step = stepNumber(m.step);
            return (
              <li key={m.message} className="rounded-lg bg-surface-2 px-3 py-2">
                {m.type && (
                  <p className="mb-0.5 font-semibold">
                    {step ? tr('{0} · went wrong at step {1}', mistakeName(m.type), step) : mistakeName(m.type)}
                  </p>
                )}
                <p>
                  <MathText>{m.message}</MathText>
                </p>
                {m.restRight && step > 0 && <p className="mt-0.5 text-muted">{tr('The rest of your working was right.')}</p>}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mb-2 text-xs text-muted">
        {total === 1
          ? tr('Reference route: you reached {0} of 1 step (any equivalent route counts)', result.matched.length)
          : tr('Reference route: you reached {0} of {1} steps (any order or equivalent route counts)', result.matched.length, total)}
      </p>
      <RouteList template={template} inst={inst} matched={result.matched} />
    </div>
  );
}
