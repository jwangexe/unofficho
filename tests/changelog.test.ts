import { describe, expect, it } from 'vitest';
import { CHANGELOG, VERSION } from '@/data/changelog';
import pkg from '../package.json';

describe("What's new", () => {
  it('numbers releases newest first, with one date for each version', () => {
    const rank = (v: string) => {
      expect(v).toMatch(/^\d+\.\d+(\.\d+)?$/);
      const [major = 0, minor = 0, patch = 0] = v.split('.').map(Number);
      return major * 1e6 + minor * 1e3 + patch;
    };
    CHANGELOG.slice(1).forEach((e, i) => {
      const newer = CHANGELOG[i]!;
      expect(rank(e.version)).toBeLessThanOrEqual(rank(newer.version));
      expect(e.date <= newer.date).toBe(true);
      if (e.version === newer.version) expect(e.date).toBe(newer.date);
    });
  });

  it('package.json has the same version', () => {
    expect(pkg.version).toBe(VERSION.split('.').length === 2 ? `${VERSION}.0` : VERSION);
  });
});
