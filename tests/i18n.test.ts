import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AUTHOR, DISCLAIMER } from '@/app/brand';
import { TITLES } from '@/app/seo';
import { LOCALES, matchLocale, tr, type Dictionary } from '@/i18n';
import { SUGGESTION_KIND_LABEL } from '../worker/suggestions';

const read = (path: string) => readFileSync(path, 'utf8');
const unquote = (literal: string) => new Function(`return ${literal}`)() as string;
const literals = (source: string, call: RegExp) => [...source.matchAll(call)].map((m) => unquote(m[1]!));
const STRING = `('(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*")`;

/** Text passed to `tr` or `rich` from a constant or the server, so not written in the call. */
const ELSEWHERE = [
  DISCLAIMER,
  AUTHOR.intro,
  AUTHOR.byline,
  'Foundation',
  'Higher',
  'step {0}',
  'step {0} forward',
  'step {0} backward',
  'Something went wrong.',
  'Please write a little more.',
  ...Object.values(SUGGESTION_KIND_LABEL),
  // These sections have pages in the interface; the others are for reading, in English.
  TITLES.home,
  TITLES.calc,
  TITLES.reagents,
  TITLES.book,
  ...literals(read('worker/auth.ts'), new RegExp(`\\berr\\(${STRING}`, 'g')),
];

const sources = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !f.startsWith('i18n'));
const used = new Set([
  ...ELSEWHERE,
  ...sources.flatMap((f) => literals(read(join('src', f)), new RegExp(`\\b(?:tr|rich)\\(\\s*${STRING}`, 'g'))),
]);
const placeholders = (s: string) => (s.match(/\{\d+\}/g) ?? []).sort();

describe('translations', () => {
  for (const id of Object.keys(LOCALES).filter((l) => l !== 'en')) {
    it(`${id} has every string, with the same placeholders, and none left over`, () => {
      const dictionary = JSON.parse(read(`src/i18n/${id}.json`)) as Dictionary;
      expect([...used].filter((k) => !dictionary[k]?.trim())).toEqual([]);
      expect(Object.keys(dictionary).filter((k) => !used.has(k))).toEqual([]);
      expect(Object.keys(dictionary).filter((k) => String(placeholders(k)) !== String(placeholders(dictionary[k]!)))).toEqual([]);
    });
  }
});

describe('language', () => {
  it('fills placeholders, and shows English without a translation', () => {
    expect(tr('Solve for {0}', 'K')).toBe('Solve for K');
    expect(tr('{1} then {0}', 'a', 2)).toBe('2 then a');
  });

  it('matches browser language tags', () => {
    expect(['zh-CN', 'zh', 'zh-SG', 'zh-Hans-HK'].map(matchLocale)).toEqual(Array(4).fill('zh-Hans'));
    expect(['zh-TW', 'zh-HK', 'zh-MO', 'zh-Hant'].map(matchLocale)).toEqual(Array(4).fill('zh-Hant'));
    expect(['es-MX', 'fr-CA', 'en-US', 'de-DE', 'constructor'].map(matchLocale)).toEqual(['es', 'fr', 'en', null, null]);
  });
});
