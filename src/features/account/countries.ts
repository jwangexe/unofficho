import { localeTag, tr } from '@/i18n';

/** ISO 3166-1 two-letter codes, named in the app's language by the browser (Intl.DisplayNames). */
const CODES =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(
    ' ',
  );

/** Names the author has chosen over the browser's. */
const OWN_NAMES: Record<string, string> = { HK: tr('Hong Kong (China)'), MO: tr('Macau (China)'), TW: tr('Taiwan (China)') };

let names: Intl.DisplayNames | null = null;
/** The country's name, or the code itself if the browser cannot name it. */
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
  sorted ??= CODES.map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name, localeTag()));
  return sorted;
}
