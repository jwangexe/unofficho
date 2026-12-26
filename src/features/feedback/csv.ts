import type { SuggestionKind } from '../../../worker/suggestions';

/** A suggestion, as the Worker lists it. */
export interface Row {
  id: number;
  created_at: string;
  kind: SuggestionKind;
  message: string;
  name: string | null;
  page: string | null;
}

/** Quoted, and with an apostrophe in front of anything a spreadsheet would run as a formula: suggestions come from anyone. */
const cell = (v: unknown) => {
  const s = String(v ?? '').replace(/^(?=\s*[=+\-@])/, "'");
  return `"${s.replace(/"/g, '""')}"`;
};

export const toCsv = (rows: Row[]): string =>
  [['id', 'created_at', 'kind', 'message', 'name', 'page'], ...rows.map((r) => [r.id, r.created_at, r.kind, r.message, r.name, r.page])]
    .map((r) => r.map(cell).join(','))
    .join('\n');
