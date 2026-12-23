/**
 * The interface in other languages. The English text is the key: `tr('Sign in')`. A language's file in this folder maps it to
 * the translation, and anything missing shows in English. src/main.tsx loads the file before the app, so `tr` can be used
 * anywhere, including in constants; changing language reloads the page. Chemistry content is not translated.
 */
import { createElement, Fragment, type ReactNode } from 'react';

export const LOCALES = {
  en: { name: 'English', lang: 'en-GB' },
  'zh-Hans': { name: '简体中文', lang: 'zh-Hans' },
  'zh-Hant': { name: '繁體中文', lang: 'zh-Hant' },
  es: { name: 'Español', lang: 'es' },
  fr: { name: 'Français', lang: 'fr' },
} as const;
export type Locale = keyof typeof LOCALES;
export type Dictionary = Record<string, string>;

const FILES: Record<Exclude<Locale, 'en'>, () => Promise<{ default: Dictionary }>> = {
  'zh-Hans': () => import('./zh-Hans.json'),
  'zh-Hant': () => import('./zh-Hant.json'),
  es: () => import('./es.json'),
  fr: () => import('./fr.json'),
};

const KEY = 'unofficho.language';
const isLocale = (v: string | null): v is Locale => v !== null && Object.hasOwn(LOCALES, v);

/** The app's language for a browser language tag such as "zh-TW", or null if it has none. */
export function matchLocale(tag: string): Locale | null {
  const [base, ...rest] = tag.toLowerCase().split('-');
  if (base === 'zh') {
    if (rest.includes('hans')) return 'zh-Hans';
    return rest.some((r) => ['hant', 'tw', 'hk', 'mo'].includes(r)) ? 'zh-Hant' : 'zh-Hans';
  }
  return base !== undefined && isLocale(base) ? base : null;
}

/** The student's choice once they have made one; until then, the first of the browser's languages that the app has. */
function readLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = localStorage.getItem(KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Storage unavailable (private mode): go by the browser.
  }
  for (const tag of navigator.languages ?? []) {
    const match = matchLocale(tag);
    if (match) return match;
  }
  return 'en';
}

let locale: Locale = 'en';
let dictionary: Dictionary = {};

export const currentLocale = () => locale;
/** The tag for dates, numbers and sorting. */
export const localeTag = (): string => LOCALES[locale].lang;

/** Use a language. Call before importing anything that calls `tr`. */
export async function loadLocale(to: Locale = readLocale()) {
  if (to !== 'en') {
    try {
      dictionary = (await FILES[to]()).default;
      locale = to;
    } catch {
      // Its file did not arrive (offline before the first visit finished): stay in English.
    }
  }
  if (typeof document !== 'undefined') document.documentElement.lang = LOCALES[locale].lang;
}

export function chooseLocale(to: Locale) {
  try {
    localStorage.setItem(KEY, to);
  } catch {
    return; // Reloading would lose the choice.
  }
  location.reload();
}

const PLACEHOLDER = /\{(\d+)\}/;

/** The text in the student's language, with {0}, {1}… replaced by `values`. */
export function tr(text: string, ...values: (string | number)[]): string {
  const found = Object.hasOwn(dictionary, text) ? dictionary[text]! : text;
  return values.length ? found.replace(/\{(\d+)\}/g, (whole, i) => String(values[Number(i)] ?? whole)) : found;
}

/** Like `tr`, for a sentence with elements (links, bold words) in it. */
export function rich(text: string, ...values: ReactNode[]): ReactNode {
  return tr(text)
    .split(PLACEHOLDER)
    .map((part, i) => createElement(Fragment, { key: i }, i % 2 ? values[Number(part)] : part));
}
