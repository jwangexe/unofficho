import { describe, expect, it } from 'vitest';
import { countries, countryName } from '@/features/account/countries';

describe('countries', () => {
  it("uses the author's names for Hong Kong, Macau and Taiwan", () => {
    const listed = new Map(countries().map((c) => [c.code, c.name]));
    expect(listed.get('HK')).toBe('Hong Kong (China)');
    expect(listed.get('MO')).toBe('Macau (China)');
    expect(listed.get('TW')).toBe('Taiwan (China)');
  });

  it('offers real places only: no "Unknown Region", and nothing the browser cannot name', () => {
    const unknown = countryName('ZZ');
    for (const { code, name } of countries()) {
      expect(name, code).not.toBe(code);
      expect(name, code).not.toBe(unknown);
      expect(name, code).not.toMatch(/unknown/i);
    }
  });

  it('leaves other names to the browser', () => {
    expect(countryName('CN')).toBe('China');
    expect(countryName('GB')).toBe('United Kingdom');
  });
});
