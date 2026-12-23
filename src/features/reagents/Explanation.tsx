import { ROLE_LABELS, type Reagent } from '@/data/schemas';
import { tr } from '@/i18n';

function Strength({ r }: { r: Reagent }) {
  const s = r.strength;
  if (!s) return null;
  const parts = [
    s.pKaH !== undefined && tr('pKₐ of conjugate acid ≈ {0}', s.pKaH),
    s.pKa !== undefined && `pKₐ ≈ ${s.pKa}`,
    s.E0 !== undefined && `E° = ${s.E0 > 0 ? '+' : ''}${s.E0.toFixed(2)} V`,
  ].filter(Boolean);
  return (
    <p className="text-sm">
      <span className="text-muted">{tr('Strength:')}</span>
      {parts.join(' · ')}
      {s.note && <span className="text-muted"> ({s.note})</span>}
    </p>
  );
}

function List({ title, items, tone }: { title: string; items: string[]; tone?: 'warn' }) {
  return (
    <div>
      <h3 className={`mb-1 text-xs font-semibold ${tone === 'warn' ? 'text-warn' : 'text-muted'}`}>{title}</h3>
      <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  );
}

/** What the reagent is, does and does not do. */
export function ReagentExplanation({ r }: { r: Reagent }) {
  return (
    <section className="space-y-3 rounded-2xl bg-surface p-4" aria-label={tr('Explanation')}>
      <p className="text-sm">
        <span className="text-muted">{tr('Roles:')}</span>
        {r.roles.map((x) => (x === r.primaryRole ? tr('{0} (main)', ROLE_LABELS[x]) : ROLE_LABELS[x])).join(', ')}
        {r.alsoAccept?.length ? (
          <span className="text-muted">{tr(' · also defensible: {0}', r.alsoAccept.map((x) => ROLE_LABELS[x]).join(', '))}</span>
        ) : null}
      </p>
      {r.context && (
        <p className="rounded-xl border border-warn/40 px-3 py-2 text-sm">
          <span className="font-semibold text-warn">{tr('Depends on conditions.')}</span>
          {r.context}
        </p>
      )}
      <Strength r={r} />
      <List title={tr('Typical uses')} items={r.typicalUses} />
      <List title={tr('Selectivity: what it does and does not do')} items={r.chemoselectivity} />
      <List title={tr('Common trap')} items={r.pitfalls} tone="warn" />
    </section>
  );
}
