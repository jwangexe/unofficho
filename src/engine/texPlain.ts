/**
 * Plain Unicode text from prose with $…$ maths, for places that cannot render KaTeX: meta
 * descriptions and other plain-text summaries. "$\Delta G^\circ = -RT \ln K$" → "ΔG° = −RT ln K".
 * It covers the notation used in question text, not LaTeX in general.
 */
const SUP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
  '−': '⁻',
  '(': '⁽',
  ')': '⁾',
  n: 'ⁿ',
  m: 'ᵐ',
  g: 'ᵍ',
  '•': '•',
  '°': '°',
  '‡': '‡',
  '†': '†',
  '*': '*',
};
const SUB: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  '+': '₊',
  '-': '₋',
  '−': '₋',
  '(': '₍',
  ')': '₎',
};
const FUNCTIONS = new Set(['ln', 'log', 'exp']);
const SYMBOLS: Record<string, string> = {
  Delta: 'Δ',
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  epsilon: 'ε',
  lambda: 'λ',
  mu: 'μ',
  nu: 'ν',
  pi: 'π',
  rho: 'ρ',
  sigma: 'σ',
  Sigma: 'Σ',
  tau: 'τ',
  xi: 'ξ',
  chi: 'χ',
  theta: 'θ',
  Theta: 'Θ',
  omega: 'ω',
  Omega: 'Ω',
  circ: '°',
  ddagger: '‡',
  dagger: '†',
  times: '×',
  cdot: '·',
  div: '÷',
  pm: '±',
  approx: '≈',
  le: '≤',
  leq: '≤',
  ge: '≥',
  geq: '≥',
  rightarrow: '→',
  to: '→',
  infty: '∞',
  ln: 'ln',
  log: 'log',
  exp: 'exp',
  sqrt: '√',
  '%': '%',
  ',': ' ',
  ';': ' ',
  ' ': ' ',
  '!': '',
};

/**
 * Unicode super- or subscripts. A subscript with no Unicode form runs on, as in the chip
 * labels ("Kc"); a superscript with none is kept as ^x or ^(…).
 */
function script(s: string, map: Record<string, string>, mark: '^' | '_'): string {
  if (mark === '_' && s === '1/2') return '½';
  // Two charges: 3+/2+.
  if (mark === '^' && /^\d*[-+−](?:\/\d*[-+−])+$/.test(s))
    return s
      .split('/')
      .map((c) => script(c, map, mark))
      .join('/');
  const chars = [...s];
  if (chars.every((c) => map[c])) return chars.map((c) => map[c]).join('');
  if (mark === '_') return s;
  return chars.length === 1 ? `^${s}` : `^(${s})`;
}

/** Read a {…} group or a single character at i; returns its text and the index after it. */
function arg(s: string, i: number): [string, number] {
  while (s[i] === ' ') i++;
  if (s[i] === '\\') {
    const name = s.slice(i + 1).match(/^[A-Za-z]+/)?.[0];
    if (name) return [`\\${name}`, i + 1 + name.length];
    return [s.slice(i, i + 2), i + 2];
  }
  if (s[i] !== '{') return [s[i] ?? '', i + 1];
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '{') depth++;
    else if (s[j] === '}' && --depth === 0) return [s.slice(i + 1, j), j + 1];
  }
  return [s.slice(i + 1), s.length];
}

/** mhchem: "Fe2O3 + 3CO -> 2Fe" → "Fe₂O₃ + 3CO → 2Fe", "Cu^2+" → "Cu²⁺", "Cl-" → "Cl⁻", "^{13}C" → "¹³C". */
function chem(s: string): string {
  return (
    s
      .replace(/<=>/g, '⇌')
      .replace(/->/g, '→')
      .replace(/\^\{([^{}]*)\}/g, (_, c: string) => script(c.replace('.', '•'), SUP, '^'))
      // A − with a letter after it is a bond: HO-R^2-OH.
      .replace(/\^([0-9]*(?:\+|-(?![A-Za-z]))|[0-9]+|\*)/g, (_, c: string) => script(c, SUP, '^'))
      // A sign that ends a formula is its charge.
      .replace(/(?<=[A-Za-z0-9)\]])(?:\+(?=[A-Z])|[+-](?=$|[\s)\],/]|\((?:aq|s|l|g)\)))/g, (c) => script(c, SUP, '^'))
      .replace(/([A-Za-z)\]])(\d+)/g, (_, a: string, d: string) => a + script(d, SUB, '_'))
      .replace(/_\{([^{}]*)\}/g, (_, c: string) => script(c, SUB, '_'))
  );
}

/** One piece of maths, LaTeX → Unicode. */
export function texToPlain(tex: string): string {
  let out = '';
  for (let i = 0; i < tex.length;) {
    const c = tex[i]!;
    if (c === '\\') {
      const word = tex.slice(i + 1).match(/^[A-Za-z]+/)?.[0];
      const name = word ?? tex[i + 1] ?? '';
      i += 1 + name.length;
      // A space after a command word only ends the word: "\Delta G" is ΔG. Function names keep it: "ln K".
      if (word && tex[i] === ' ' && !FUNCTIONS.has(word)) i++;
      if (name === 'ce') {
        const [a, j] = arg(tex, i);
        out += chem(a);
        i = j;
      } else if (['mathrm', 'text', 'mathit', 'mathbf', 'operatorname', 'textrm'].includes(name)) {
        const [a, j] = arg(tex, i);
        out += texToPlain(a);
        i = j;
      } else if (name === 'frac' || name === 'dfrac' || name === 'tfrac') {
        const [a, j] = arg(tex, i);
        const [b, k] = arg(tex, j);
        const wrap = (x: string) => (/^[\w°]+$/.test(x) ? x : `(${x})`);
        out += `${wrap(texToPlain(a))}/${wrap(texToPlain(b))}`;
        i = k;
      } else if (name === 'xrightarrow') {
        const [a, j] = arg(tex, i);
        out += ` →${texToPlain(a)}→ `;
        i = j;
      } else if (name === 'left' || name === 'right' || name === 'big' || name === 'Big') {
        // Sizing only.
      } else out += SYMBOLS[name] ?? name;
    } else if (c === '^' || c === '_') {
      const [a, j] = arg(tex, i + 1);
      const inner = texToPlain(a);
      out += c === '^' ? script(inner, SUP, '^') : script(inner, SUB, '_');
      i = j;
    } else if (c === '{' || c === '}') i++;
    else if (c === '~') {
      out += ' ';
      i++;
    } else {
      out += c === '-' ? '−' : c;
      i++;
    }
  }
  return out.replace(/ {2,}/g, ' ');
}

/** Prose with $…$ maths → plain text. */
export const mathTextToPlain = (text: string): string =>
  text
    .split('$')
    .map((part, i) => (i % 2 ? texToPlain(part).trim() : part))
    .join('');
