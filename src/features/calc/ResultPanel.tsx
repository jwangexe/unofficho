import type { CheckResult } from '@/engine/check';
import { formatQuantity } from '@/engine/quantity';
import type { CalcInstance, CalcTemplate } from '@/engine/template';
import type { Fault } from './flow/fault';
import { RouteList } from './RouteList';
import { tr } from '@/i18n';

export function ResultPanel({
  result,
  template,
  inst,
  fault,
  onShow,
}: {
  result: CheckResult;
  template: CalcTemplate;
  inst: CalcInstance;
  /** Answered from the Blocks view: where that flowchart goes wrong, in place of a guess from the answer alone. */
  fault?: Fault | undefined;
  /** Hold back the answer and the worked route, with a button for them. */
  onShow?: (() => void) | undefined;
}) {
  const { correct } = result;
  const known = new Set(inst.misconceptionValues.map((m) => m.message));
  const diagnoses = fault ? [fault.message, ...result.diagnoses.filter((d) => known.has(d))] : result.diagnoses;
  return (
    <div role="status" className={`animate-pop rounded-2xl border p-4 ${correct ? 'border-good/50' : 'border-bad/50'}`}>
      <p className={`mb-2 text-lg font-semibold ${correct ? 'text-good' : 'text-bad'}`}>{correct ? tr('✓ Correct') : tr('✗ Not quite')}</p>
      <dl className="mb-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        {!onShow && (
          <>
            <dt className="text-muted">{tr('Expected')}</dt>
            <dd>
              {template.answer.label} = {formatQuantity(result.expected, 3)}
            </dd>
          </>
        )}
        <dt className="text-muted">{tr('Yours')}</dt>
        <dd>{formatQuantity(result.submitted, 4)}</dd>
      </dl>
      {diagnoses.length > 0 && (
        <ul className="mb-3 space-y-1 text-sm">
          {diagnoses.map((d) => (
            <li key={d} className="rounded-lg bg-surface-2 px-3 py-2">
              {d}
            </li>
          ))}
        </ul>
      )}
      {onShow ? (
        <>
          <p className="mb-3 text-sm text-muted">{tr('Tap Try again to change your flowchart. It is all still there.')}</p>
          <button type="button" onClick={onShow} className="min-h-11 rounded-xl bg-surface-2 px-4 text-sm font-medium">
            {tr('Show the answer and route')}
          </button>
        </>
      ) : (
        <>
          <p className="mb-2 text-xs text-muted">
            {tr(
              'Reference route: you reached {0} of {1} steps (any order or equivalent route counts)',
              result.matched.length,
              result.matched.length + result.missed.length,
            )}
          </p>
          <RouteList template={template} inst={inst} matched={result.matched} />
        </>
      )}
    </div>
  );
}
