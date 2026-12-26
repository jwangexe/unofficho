import type { ReactNode } from 'react';
import type { Reagent } from '@/data/schemas';
import type { Section } from '@/storage/db';
import { FlagButton } from '@/ui/FlagButton';
import { Structure } from '@/ui/Structure';
import { tr } from '@/i18n';

export const topicLabel = (t: string) =>
  t
    .split('/')
    .map((x) => x.replace(/-/g, ' '))
    .map((x, i) => (i === 0 ? x[0]!.toUpperCase() + x.slice(1) : x))
    .join(' · ');

export function CardTop({
  topic,
  reviewed,
  itemId,
  context,
  section = 'reagents',
  extra,
  end,
}: {
  /** Left out while the topic would give the answer away. */
  topic?: string;
  reviewed: boolean;
  itemId: string;
  context?: string;
  section?: Section;
  /** Shown just before the flag button, e.g. the Blocks toggle on a mechanism card. */
  extra?: ReactNode;
  /** Shown after the flag button, e.g. a skip arrow. */
  end?: ReactNode;
}) {
  return (
    <header className="flex items-center gap-2 px-4 pt-2">
      {topic && <span className="min-w-0 truncate rounded-md bg-surface-2 px-2.5 py-1 text-xs text-muted">{topicLabel(topic)}</span>}
      {!reviewed && (
        <span className="text-xs whitespace-nowrap text-muted" title={tr('Not yet checked for accuracy')}>
          {tr('unreviewed')}
        </span>
      )}
      <span className="flex-1" />
      {extra}
      <FlagButton itemId={itemId} section={section} context={context} />
      {end}
    </header>
  );
}

/** Name, formula, aliases and (where useful) the structure. */
export function ReagentIdentity({ r, compact = false }: { r: Reagent; compact?: boolean }) {
  return (
    <div className="text-center">
      <h2 className={`${compact ? 'text-xl' : 'text-2xl'} font-semibold leading-tight`}>{r.name}</h2>
      <p className="mt-1 text-lg">{r.formula}</p>
      {r.aliases.length > 0 && <p className="text-sm text-muted">{r.aliases.join(' · ')}</p>}
      {r.smiles && (
        <div className="mt-2">
          <Structure smiles={r.smiles} label={tr('Structure of {0}', r.name)} width={compact ? 200 : 240} height={compact ? 110 : 140} />
        </div>
      )}
    </div>
  );
}
