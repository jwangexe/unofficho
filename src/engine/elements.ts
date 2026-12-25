/**
 * The elements and their relative atomic masses, for the periodic table on every question and for the molar masses the
 * questions leave the student to work out. One table serves both, so an answer always agrees with what the student sees.
 */
import type { LevelId } from '@/data/levels/types';

export interface Element {
  z: number;
  symbol: string;
  name: string;
  /** Standard atomic weight, or the mass number of a long-lived isotope where there is none. */
  mass: number;
  /** No stable isotope: `mass` is a mass number. */
  radioactive: boolean;
}

/** In order of atomic number: symbol, name, mass ([mass number] if it has no standard atomic weight). */
const DATA = `
  H Hydrogen 1.008 · He Helium 4.0026 · Li Lithium 6.94 · Be Beryllium 9.0122 · B Boron 10.81 · C Carbon 12.011 ·
  N Nitrogen 14.007 · O Oxygen 15.999 · F Fluorine 18.998 · Ne Neon 20.180 · Na Sodium 22.990 · Mg Magnesium 24.305 ·
  Al Aluminium 26.982 · Si Silicon 28.085 · P Phosphorus 30.974 · S Sulfur 32.06 · Cl Chlorine 35.45 · Ar Argon 39.95 ·
  K Potassium 39.098 · Ca Calcium 40.078 · Sc Scandium 44.956 · Ti Titanium 47.867 · V Vanadium 50.942 · Cr Chromium 51.996 ·
  Mn Manganese 54.938 · Fe Iron 55.845 · Co Cobalt 58.933 · Ni Nickel 58.693 · Cu Copper 63.546 · Zn Zinc 65.38 ·
  Ga Gallium 69.723 · Ge Germanium 72.630 · As Arsenic 74.922 · Se Selenium 78.971 · Br Bromine 79.904 · Kr Krypton 83.798 ·
  Rb Rubidium 85.468 · Sr Strontium 87.62 · Y Yttrium 88.906 · Zr Zirconium 91.224 · Nb Niobium 92.906 · Mo Molybdenum 95.95 ·
  Tc Technetium [98] · Ru Ruthenium 101.07 · Rh Rhodium 102.91 · Pd Palladium 106.42 · Ag Silver 107.87 · Cd Cadmium 112.41 ·
  In Indium 114.82 · Sn Tin 118.71 · Sb Antimony 121.76 · Te Tellurium 127.60 · I Iodine 126.90 · Xe Xenon 131.29 ·
  Cs Caesium 132.91 · Ba Barium 137.33 · La Lanthanum 138.91 · Ce Cerium 140.12 · Pr Praseodymium 140.91 · Nd Neodymium 144.24 ·
  Pm Promethium [145] · Sm Samarium 150.36 · Eu Europium 151.96 · Gd Gadolinium 157.25 · Tb Terbium 158.93 · Dy Dysprosium 162.50 ·
  Ho Holmium 164.93 · Er Erbium 167.26 · Tm Thulium 168.93 · Yb Ytterbium 173.05 · Lu Lutetium 174.97 · Hf Hafnium 178.49 ·
  Ta Tantalum 180.95 · W Tungsten 183.84 · Re Rhenium 186.21 · Os Osmium 190.23 · Ir Iridium 192.22 · Pt Platinum 195.08 ·
  Au Gold 196.97 · Hg Mercury 200.59 · Tl Thallium 204.38 · Pb Lead 207.2 · Bi Bismuth 208.98 · Po Polonium [209] ·
  At Astatine [210] · Rn Radon [222] · Fr Francium [223] · Ra Radium [226] · Ac Actinium [227] · Th Thorium 232.04 ·
  Pa Protactinium 231.04 · U Uranium 238.03 · Np Neptunium [237] · Pu Plutonium [244] · Am Americium [243] · Cm Curium [247] ·
  Bk Berkelium [247] · Cf Californium [251] · Es Einsteinium [252] · Fm Fermium [257] · Md Mendelevium [258] · No Nobelium [259] ·
  Lr Lawrencium [262] · Rf Rutherfordium [267] · Db Dubnium [268] · Sg Seaborgium [269] · Bh Bohrium [270] · Hs Hassium [269] ·
  Mt Meitnerium [278] · Ds Darmstadtium [281] · Rg Roentgenium [282] · Cn Copernicium [285] · Nh Nihonium [286] · Fl Flerovium [289] ·
  Mc Moscovium [290] · Lv Livermorium [293] · Ts Tennessine [294] · Og Oganesson [294]
`;

export const ELEMENTS: readonly Element[] = DATA.trim()
  .split(/\s*·\s*/)
  .map((row, i) => {
    const [symbol, name, mass] = row.split(' ') as [string, string, string];
    return { z: i + 1, symbol, name, mass: Number(mass.replace(/[[\]]/g, '')), radioactive: mass.startsWith('[') };
  });

export const elementBySymbol: ReadonlyMap<string, Element> = new Map(ELEMENTS.map((e) => [e.symbol, e]));

/** Whole numbers (GCSE), one decimal place (A-Level and C3L6) or two (the olympiads), as on each one's printed table. */
export type MassTable = 'gcse' | 'school' | 'olympiad';

/** The table that goes with a question, so its numbers and the table's match at every level that shows it. */
export const massTableOf = (levels: readonly LevelId[]): MassTable =>
  levels.includes('gcse') ? 'gcse' : levels.includes('alevel') || levels.includes('c3l6') ? 'school' : 'olympiad';

/** An element's mass as the table prints it. */
export function massText(symbol: string, table: MassTable): string {
  const e = elementBySymbol.get(symbol);
  if (!e) throw new Error(`Unknown element ${symbol}`);
  if (e.radioactive) return String(e.mass);
  // GCSE tables round to whole numbers, except for these two.
  const places = { gcse: symbol === 'Cl' || symbol === 'Cu' ? 1 : 0, school: 1, olympiad: symbol === 'H' ? 3 : 2 }[table];
  // The nudge rounds 24.305 up, which floating point holds as slightly less.
  return (e.mass + 1e-7).toFixed(places);
}

export const atomicMass = (symbol: string, table: MassTable) => Number(massText(symbol, table));

/** The atoms in a formula, e.g. Mg(NO3)2 → Mg 1, N 2, O 6, in the order written. */
export function atomsIn(formula: string): Map<string, number> {
  const stack = [new Map<string, number>()];
  const add = (to: Map<string, number>, symbol: string, n: number) => to.set(symbol, (to.get(symbol) ?? 0) + n);
  const tokens = formula.match(/[A-Z][a-z]?\d*|\(|\)\d*/g) ?? [];
  if (tokens.join('') !== formula) throw new Error(`Cannot read the formula ${formula}`);
  for (const t of tokens) {
    const n = Number(/\d+$/.exec(t)?.[0] ?? 1);
    if (t === '(') stack.push(new Map());
    else if (t.startsWith(')')) {
      const group = stack.pop()!;
      for (const [s, k] of group) add(stack.at(-1)!, s, k * n);
    } else add(stack.at(-1)!, t.replace(/\d+$/, ''), n);
  }
  return stack[0]!;
}

/** The unit those masses are shown in: GCSE uses Ar and Mr, which have none; later levels use molar masses. */
export const massUnit = (table: MassTable) => (table === 'gcse' ? 'rel' : 'g/mol');

/** What a question calls a substance's mass: Mr(CaCO₃) or Ar(C) on GCSE papers, M(CaCO₃) on later ones. */
export function massLabel(formula: string, table: MassTable): string {
  const symbol = table !== 'gcse' ? 'M' : /^[A-Z][a-z]?$/.test(formula) ? 'Ar' : 'Mr';
  return `${symbol}(${prettyFormula(formula)})`;
}

/** Molar mass in g/mol, from the table's own rounded masses, as a student would add it up. */
export function molarMass(formula: string, table: MassTable): number {
  let sum = 0;
  for (const [s, n] of atomsIn(formula)) sum += n * atomicMass(s, table);
  return Number(sum.toFixed(4));
}

/** "40 + 12 + 3 × 16" */
export const spellMass = (formula: string, table: MassTable) =>
  [...atomsIn(formula)].map(([s, n]) => (n > 1 ? `${n} × ` : '') + massText(s, table)).join(' + ');

/** The most decimal places among a formula's masses: how a total of them is written. */
export const massDecimals = (formula: string, table: MassTable) =>
  Math.max(...[...atomsIn(formula).keys()].map((s) => massText(s, table).split('.')[1]?.length ?? 0));

/** Mg(NO3)2 → Mg(NO₃)₂ */
export const prettyFormula = (formula: string) => formula.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]!);

/** Where an element sits: rows 1–7, with the lanthanides and actinides set below as rows 9 and 10. */
export function place(z: number): { row: number; col: number } {
  if (z >= 57 && z <= 71) return { row: 9, col: z - 54 };
  if (z >= 89 && z <= 103) return { row: 10, col: z - 86 };
  const starts = [1, 3, 11, 19, 37, 55, 87, 119];
  const row = starts.findIndex((s) => z < s);
  const from = z - starts[row - 1]!;
  if (row === 1) return { row, col: z === 1 ? 1 : 18 };
  if (row <= 3) return { row, col: from < 2 ? from + 1 : from + 11 };
  if (row <= 5) return { row, col: from + 1 };
  return { row, col: from < 2 ? from + 1 : from - 13 };
}
