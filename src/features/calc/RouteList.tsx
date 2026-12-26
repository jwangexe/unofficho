import { nodeLatex } from '@/engine/approach';
import { formulaById } from '@/engine/formulas';
import { isFormulaNode, nodeLabel } from '@/engine/graph';
import { formatAnswer, formatQuantity } from '@/engine/quantity';
import type { CalcInstance, CalcTemplate } from '@/engine/template';
import { Tex } from '@/ui/Tex';
import { answerText } from './answerText';
import { ARITH } from './ArithPanel';
import { FLOW_ARITH } from './flow/model';
import { MassesUsed } from './MassesUsed';
import { tr } from '@/i18n';

/** The reference chain of operations, optionally marking which steps you also reached. */
export function RouteList({ template, inst, matched }: { template: CalcTemplate; inst: CalcInstance; matched?: string[] }) {
  const answer = answerText(inst);
  return (
    <ol className="space-y-2">
      <MassesUsed template={template} inst={inst} />
      {template.reference.map((n, i) => {
        const value = inst.referenceValues[n.id]!;
        const hit = matched?.includes(n.id);
        let title: string;
        let latex: string | undefined;
        const label = nodeLabel(n);
        // The last step of a whole-number answer says which number its working is near.
        const near = n.id === template.answer.node && answer !== formatAnswer(inst.expected);
        if (isFormulaNode(n)) {
          const f = formulaById.get(n.formula)!;
          title = f.name;
          latex = nodeLatex(template, n);
        } else {
          // The blocks' names, which leave out Hess's law: most sums here are not one. They have no "scale".
          title = [...FLOW_ARITH, ...ARITH].find((d) => d.op === n.op)?.name ?? n.op;
        }
        return (
          <li key={n.id} className="rounded-xl bg-surface-2 p-3 text-sm">
            <div className="flex items-start justify-between gap-2">
              <span className="text-muted">
                {i + 1}. {title}
              </span>
              {matched && (
                <span
                  className={hit ? 'text-good' : 'text-muted'}
                  aria-label={hit ? tr('You reached this step') : tr('You did not reach this step')}
                >
                  {hit ? '✓' : '·'}
                </span>
              )}
            </div>
            {latex && (
              <div className="my-1 overflow-x-auto overflow-y-hidden">
                <Tex>{latex}</Tex>
              </div>
            )}
            <div className="font-semibold">
              {label} = {formatQuantity(value, 4)}
              {near && ` ≈ ${answer}`}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
