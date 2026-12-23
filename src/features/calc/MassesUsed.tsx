import { massesUsed, type CalcInstance, type CalcTemplate } from '@/engine/template';
import { tr } from '@/i18n';

/** First in a worked route: the masses it takes from the periodic table, and how each adds up. */
export function MassesUsed({ template, inst }: { template: CalcTemplate; inst: CalcInstance }) {
  const masses = massesUsed(template, inst);
  if (masses.length === 0) return null;
  return (
    <li className="rounded-xl bg-surface-2 p-3 text-sm">
      <p className="text-muted">{tr('From the periodic table')}</p>
      {masses.map((m) => (
        <p key={m} className="font-semibold">
          {m}
        </p>
      ))}
    </li>
  );
}
