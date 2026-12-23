import { localeTag, tr } from '@/i18n';
import { COUNTRY_CODES } from './countryCodes';

/** Names the author has chosen over the browser's. */
const OWN_NAMES: Record<string, string> = { HK: tr('Hong Kong (China)'), MO: tr('Macau (China)'), TW: tr('Taiwan (China)') };

let names: Intl.DisplayNames | null = null;
/** The country's name in the app's language, from the browser (Intl.DisplayNames), or the code itself if the browser cannot name it. */
export function countryName(code: string): string {
  if (OWN_NAMES[code]) return OWN_NAMES[code];
  try {
    names ??= new Intl.DisplayNames([localeTag()], { type: 'region' });
    return names.of(code) ?? code;
  } catch {
    return code;
  }
}

let sorted: { code: string; name: string }[] | null = null;
/** Every country, by name. */
export function countries() {
  sorted ??= COUNTRY_CODES.map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name, localeTag()));
  return sorted;
}
