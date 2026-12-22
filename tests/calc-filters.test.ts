import { describe, expect, it } from 'vitest';
import { LEVEL_IDS, LEVELS } from '@/data/levels';
import { CALC_TEMPLATES, PROBLEMS } from '@/data/templates';
import { difficultyAt, FILTERS, filterPool } from '@/features/calc/filters';

const ids = (ts: readonly { id: string }[]) => ts.map((t) => t.id).sort();

describe('Calculations filters', () => {
  it('All is single questions and multi-step problems', () => {
    expect(ids(filterPool('feed', 'icho', false))).toEqual(ids([...CALC_TEMPLATES, ...PROBLEMS]));
  });

  it('Single questions and Multi-step split All', () => {
    expect(ids(filterPool('single', 'icho', false))).toEqual(ids(CALC_TEMPLATES));
    expect(ids(filterPool('multi', 'icho', false))).toEqual(ids(PROBLEMS));
  });

  it('Exam leaves out easy questions at the level', () => {
    const pool = filterPool('feed', 'ukcho1', true);
    expect(pool.length).toBeGreaterThan(0);
    for (const t of pool) expect(difficultyAt(t, 'ukcho1'), t.id).toBeGreaterThanOrEqual(2);
  });

  it('every level offers All and Single questions, and no level offers Approach or Exam', () => {
    for (const l of LEVEL_IDS) {
      const modes: readonly string[] = LEVELS[l].modes.calc;
      expect(modes, l).toContain('feed');
      expect(modes, l).toContain('single');
      expect(modes, l).not.toContain('approach');
      expect(modes, l).not.toContain('exam');
    }
  });

  it('filter labels are in order', () => {
    expect(FILTERS.map((f) => f.label)).toEqual(['All', 'Single questions', 'Multi-step', 'Case studies', 'Past papers', 'Mechanisms']);
  });
});
