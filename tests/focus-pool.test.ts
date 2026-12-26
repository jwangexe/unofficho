import { describe, expect, it } from 'vitest';
import { CALC_TEMPLATES, PROBLEMS } from '@/data/templates';
import { MECHANISMS } from '@/data/mechanisms';
import { focusMechanisms, focusMode, focusPool } from '@/features/calc/focusPool';
import { itemId } from '@/storage/progress';

const prefs = { level: 'icho', includeEasier: false } as Parameters<typeof focusPool>[3];
const mech = itemId.mech(MECHANISMS[0]!.id);
const multi = itemId.calc(PROBLEMS[0]!.id);
const single = itemId.calc(CALC_TEMPLATES[0]!.id);

describe('what a focus opens in Calculations', () => {
  it('Review finds a due problem of any kind', () => {
    for (const id of [multi, single]) {
      const due = new Set([id]);
      expect(focusMode({ due: true }, due, prefs)).toBe('feed');
      expect(focusPool('feed', { due: true }, due, prefs).map(({ item }) => itemId.calc(item.id))).toEqual([id]);
    }
  });

  it('Review opens Mechanisms when only mechanisms are due', () => {
    const due = new Set([mech]);
    expect(focusMode({ due: true }, due, prefs)).toBe('mechanisms');
    expect(focusMechanisms({ due: true }, due, prefs)).toHaveLength(1);
    expect(focusMode({ due: true }, new Set([mech, single]), prefs)).toBe('feed');
  });

  it('is All when nothing matches, or the due items are not known yet', () => {
    expect(focusMode({ due: true }, new Set(), prefs)).toBe('feed');
    expect(focusMode({ due: true }, null, prefs)).toBe('feed');
  });

  it('goes by the items named', () => {
    expect(focusMode({ ids: [mech] }, null, prefs)).toBe('mechanisms');
    expect(focusMode({ ids: [multi] }, null, prefs)).toBe('feed');
  });
});
