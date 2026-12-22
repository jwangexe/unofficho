/**
 * Which species a quantity belongs to, read from its label ("[SO₂]", "n(H₂) at start"), so that formulas over any number
 * of species (Kc, Kp, ICE) can be written with the question's own species, as on an exam script.
 */

import type { Standard } from './ops';

export interface SpeciesName {
  /** Unicode: "SO₂". */
  text: string;
  /** LaTeX: "\ce{SO2}". */
  tex: string;
}

/** A place in the equation still waiting for its species. */
export const BLANK: SpeciesName = { text: '?', tex: '\\square' };

export interface ReactionSpecies extends SpeciesName {
  /** Stoichiometric coefficient, negative for a reactant. */
  nu: number;
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const SUP: Record<string, string> = {
  '⁺': '+',
  '⁻': '-',
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
};

/** A name as it appears in a label: a formula is set with mhchem, a word ("ester") as text. */
export function speciesName(text: string): SpeciesName {
  if (!/^[A-Z([]/.test(text) || /[a-z]{3}|\s/.test(text)) return { text, tex: `\\text{${text}}` };
  const ascii = text
    .replace(/[₀-₉]/g, (c) => String(SUB.indexOf(c)))
    .replace(/[⁺⁻⁰¹²³⁴-⁹]+/g, (s) => `^{${[...s].map((c) => SUP[c]).join('')}}`);
  return { text, tex: `\\ce{${ascii}}` };
}

/** What is inside the bracket that opens at `at`, its own brackets included. */
function inside(s: string, at: number): string {
  let depth = 0;
  for (let i = at; i < s.length; i++) {
    if (s[i] === '(' || s[i] === '[') depth++;
    if ((s[i] === ')' || s[i] === ']') && --depth === 0) return s.slice(at + 1, i);
  }
  return '';
}

/** The one species a label is about: "[SO₂]", "p(N₂)", "n(HI) at equilibrium". None, or more than one, gives undefined. */
export function speciesIn(label: string): SpeciesName | undefined {
  // "[SO₃] = √(Kc[SO₂]²[O₂])" names the quantity before its working.
  const name = label.split(' = ')[0]!;
  const found = new Set<string>();
  for (const m of name.matchAll(/\[|(?<![\p{L}\p{N}])[cmnpxMV]\(/gu)) found.add(inside(name, m.index + m[0].length - 1));
  for (const x of found) if (!x || /total|\d\s*[+−×÷]|[=×÷]/.test(x)) found.delete(x);
  return found.size === 1 ? speciesName([...found][0]!) : undefined;
}

/** The species of the reaction a question gives, those that appear in K: "N₂ + 3H₂ ⇌ 2NH₃". Empty if it gives none, or several. */
export function reactionIn(text: string): ReactionSpecies[] {
  const reactions = [...new Set([...text.matchAll(/\\ce\{([^$]*?<=>[^$]*)\}/g)].map((m) => m[1]!))];
  if (reactions.length !== 1 || reactions[0]!.split(/<=>|->/).length !== 2) return [];
  const all = reactions[0]!.split('<=>').flatMap((side, right) =>
    side
      .trim()
      .split(/\s\+\s/)
      .flatMap((term) => {
        const [, n, formula, phase] = /^(\d*)\s*(.+?)(\((?:s|l|g|aq)\))?$/.exec(term.trim()) ?? [];
        if (!formula || phase === '(s)' || phase === '(l)') return [];
        // "Cu^2+", "A^{*}", "Ag+" → the way a label writes it.
        const written = formula
          .replace(/\^\{?([^}]*?)\}?$/, (_, x: string) => toSup(x))
          .replace(/([+-])$/, (x) => toSup(x))
          .replace(/(?<=[A-Za-z)\]])\d+/g, (d) => [...d].map((c) => SUB[Number(c)]).join(''));
        return [{ ...speciesName(written), nu: (right ? 1 : -1) * Number(n || 1) }];
      }),
  );
  // In solution, water is the solvent and stays out of K.
  const ions = all.some((s) => /[⁺⁻]/.test(s.text));
  return ions ? all.filter((s) => s.text !== 'H₂O') : all;
}

const toSup = (s: string) => [...s].map((c) => Object.keys(SUP).find((k) => SUP[k] === c) ?? c).join('');

/** What a question tells a formula over species: its reaction, the species it asks about, and what K is relative to. */
export interface QuestionSpecies {
  reaction: readonly ReactionSpecies[];
  answer?: SpeciesName;
  standard?: Standard;
}

/** What is known about each species' place in a formula. */
export interface Place {
  nu: number;
  /** The species of what is in it, if its label tells. */
  species?: SpeciesName;
  /**
   * `empty`: nothing there yet. `filled`: something is. `bare`: it is the unknown, or a plain number such as "0 at the start",
   * so only the question can say which species it is.
   */
  state: 'empty' | 'filled' | 'bare';
}

/**
 * A name for each place: from what is in it; for a `bare` one, the question's answer or the species of its reaction not yet
 * used (the one with the same coefficient, else the only one left). Undefined where something is there but cannot be named.
 */
export function nameSpecies(
  places: readonly Place[],
  question: Pick<QuestionSpecies, 'reaction' | 'answer'> & { unknown?: number },
): (SpeciesName | undefined)[] {
  const names = places.map((p) => (p.state === 'empty' ? BLANK : p.species));
  const used = () => new Set(names.flatMap((n) => (n && n !== BLANK ? [n.text] : [])));
  const { answer, unknown, reaction } = question;
  if (unknown !== undefined && !names[unknown] && answer && !used().has(answer.text)) names[unknown] = answer;
  for (const exact of [true, false])
    places.forEach((p, i) => {
      if (p.state !== 'bare' || names[i]) return;
      const taken = used();
      const left = reaction.filter((s) => !taken.has(s.text));
      const hit = exact ? left.find((s) => s.nu === p.nu) : left.length === 1 ? left[0] : undefined;
      if (hit) names[i] = { text: hit.text, tex: hit.tex };
    });
  return names;
}
