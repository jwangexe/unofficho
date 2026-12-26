/** What a focus (a weak spot, "Practise this", Review) deals in Calculations, and which filter it opens. */
import { ALL_TEMPLATES, CASE_PARTS } from '@/data/templates';
import { PAPER_TASK_LIST, questionFormulas, type Question } from '@/data/templates/papers/catalogue';
import type { CalcModeId } from '@/data/levels';
import { inLevel, weightedPool, type LevelPrefs, type Weighted } from '@/data/levels/pool';
import { MECHANISMS } from '@/data/mechanisms';
import type { Mechanism } from '@/engine/mechanism';
import { templateAt } from '@/engine/standardK';
import { itemId } from '@/storage/progress';
import type { Focus } from '../focus';
import { filterPool } from './filters';

/** The filters dealt from a pool of templates (Case studies, Past papers and Mechanisms deal their own cards). */
export type TemplateMode = Exclude<CalcModeId, 'case' | 'papers' | 'mechanisms'>;

/** Mechanisms matching a focus (only topic, item and due focuses apply). */
export function focusMechanisms(focus: Focus | null, due: Set<string> | null, prefs: LevelPrefs): Mechanism[] {
  if (!focus) return MECHANISMS.filter((m) => inLevel(m.levels, prefs));
  if (focus.formula) return [];
  return MECHANISMS.filter(
    (m) =>
      (!focus.topic || m.topic === focus.topic) &&
      (!focus.ids || focus.ids.includes(itemId.mech(m.id))) &&
      (!focus.due || !!due?.has(itemId.mech(m.id))),
  );
}

/** The version of a question for a level. Past-paper tasks have only one. */
const atLevel = (q: Question, level: LevelPrefs['level']): Question => ('formulas' in q ? q : templateAt(q, level));

/**
 * Templates matching a focus within a mode. A focused feed draws from every template,
 * multi-step problems included, since a weak spot may be one. Topic and formula focuses stay
 * within the level; due items and specific items are the student's own, so any level.
 */
export function focusPool(mode: TemplateMode, focus: Focus, due: Set<string> | null, prefs: LevelPrefs): Weighted<Question>[] {
  const base: readonly Question[] =
    mode === 'feed' ? [...ALL_TEMPLATES, ...CASE_PARTS, ...PAPER_TASK_LIST] : filterPool(mode, prefs.level, false);
  const ownItems = !!focus.ids || focus.due;
  return (ownItems ? base.map((item) => ({ item, weight: 1 })) : weightedPool(base, prefs)).filter(
    ({ item: t }) =>
      (!focus.topic || t.topic === focus.topic) &&
      (!focus.formula || [t, atLevel(t, prefs.level)].some((x) => questionFormulas(x).includes(focus.formula!))) &&
      (!focus.ids || focus.ids.includes(itemId.calc(t.id))) &&
      (!focus.due || !!due?.has(itemId.calc(t.id))),
  );
}

/**
 * The filter a focus opens in, whichever one was saved: All, so that nothing it asks for is hidden, or Mechanisms when only
 * those match.
 */
export const focusMode = (focus: Focus, due: Set<string> | null, prefs: LevelPrefs): 'feed' | 'mechanisms' =>
  focusPool('feed', focus, due, prefs).length === 0 && focusMechanisms(focus, due, prefs).length > 0 ? 'mechanisms' : 'feed';
