import { describe, expect, it } from 'vitest';
import { gcseTemplates } from '@/data/templates/gcse';
import type { CalcTemplate } from '@/engine/template';
import { workedExample } from '@/features/practice/practice';
import { buildPack, choose, mathText, notesText, PACK_SKILLS, renderPack, type NotesState } from '../scripts/review-pack-lib';

const pack = buildPack(gcseTemplates, '2026-01-02');
const questions = pack.sittings.flatMap((s) => s.questions);
const html = renderPack(pack);

describe('choosing and grouping', () => {
  it('takes every question with a stoichiometry skill, once, in the file’s order', () => {
    const wanted = gcseTemplates.filter((t) => t.skills?.some((s) => PACK_SKILLS.includes(s))).map((t) => t.id);
    expect(choose(gcseTemplates).map((t) => t.id)).toEqual(wanted);
    expect(questions.map((q) => q.id)).toEqual(wanted);
    expect(new Set(wanted).size).toBe(wanted.length);
    expect(wanted).not.toContain('calc-gc-rf-value');
  });

  it('numbers questions Q1 onwards and keeps sittings near 8', () => {
    expect(questions.map((q) => q.code)).toEqual(questions.map((_, i) => `Q${i + 1}`));
    for (const s of pack.sittings) {
      expect(s.title).not.toBe('');
      expect(s.questions.length).toBeGreaterThanOrEqual(6);
      expect(s.questions.length).toBeLessThanOrEqual(10);
    }
  });
});

describe('each question', () => {
  it('has a worked example, a second one with other numbers, and every mistake', () => {
    for (const q of questions) {
      const t = gcseTemplates.find((x) => x.id === q.id)!;
      expect(q.text).toBe(workedExample(t).text);
      expect(q.steps).toHaveLength(t.reference.length);
      expect(q.other.text).not.toBe(q.text);
      expect(q.mistakes.map((m) => m.message)).toEqual((t.misconceptions ?? []).map((m) => m.message));
      for (const m of q.mistakes) expect(m.label).toMatch(/.+, .+/);
    }
  });

  it('says when the app would not show a message, because the wrong answer is too close to the right one', () => {
    const q = questions.find((x) => x.id === 'calc-gc-isotopes-two')!;
    // The app explains these however close they are, as long as they are marked wrong.
    expect(q.mistakes[0]).toMatchObject({ unseen: false });
    expect(html.includes('the app does not show this message')).toBe(questions.some((x) => x.mistakes.some((m) => m.unseen)));
  });

  it('gives a percentage mistake as a percentage', () => {
    const q = questions.find((x) => x.id === 'calc-gc-percent-oxygen')!;
    expect(q.mistakes[0]!.wrong).toMatch(/%$/);
  });
});

describe('the page', () => {
  it('keeps notes on changed questions apart from notes on the old ones', () => {
    const [first, ...rest] = gcseTemplates;
    const version = (ts: readonly CalcTemplate[]) => buildPack(ts, '2026-12-25').index.version;
    expect(version(gcseTemplates)).toBe(version(gcseTemplates));
    expect(version([{ ...first!, explanation: 'Reworded.' }, ...rest])).not.toBe(version(gcseTemplates));
  });

  it('sets maths as MathML and escapes the rest', () => {
    const out = mathText('<b> & $\\ce{H2O}$');
    expect(out).toContain('&lt;b&gt; &amp; ');
    expect(out).toContain('<math');
    expect(out).not.toContain('annotation');
  });

  it('needs no network and leaves no raw maths', () => {
    expect(html).not.toMatch(/https?:|<link[^>]+href="(?!data:)|\ssrc=|@import|url\(/);
    const visible = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ');
    expect(visible).not.toMatch(/\$|\\ce|undefined|NaN|\[object/);
  });

  it('has a script that parses and data that cannot close its own tag', () => {
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    expect(scripts).toHaveLength(1);
    expect(() => new Function(scripts[0]![1]!)).not.toThrow();
    const data = /<script type="application\/json" id="pack">([\s\S]*?)<\/script>/.exec(html)![1]!;
    expect(data).not.toContain('<');
  });
});

describe('the notes', () => {
  const [a, b] = questions;
  const state: NotesState = {
    name: '  Sam  ',
    q: {
      [a!.id]: { verdict: 'change', note: 'Say which.\nPlease.', m: { 0: { message: 'disagree', label: 'agree' } } },
      [b!.id]: { note: '   ' },
    },
  };

  it('lists verdicts, notes and mistake answers with template ids', () => {
    const text = notesText(pack.index, state);
    expect(text).toContain('Name for the Credits page: Sam');
    expect(text).toContain(`Q1 (${a!.id}): Needs a change`);
    expect(text).toContain('Note: Say which.\n    Please.');
    expect(text).toContain('message Disagree, label Agree');
    expect(text).toContain(a!.mistakes[0]!.message);
    expect(text).not.toContain(b!.id);
    expect(text).toContain(`1 of ${questions.length} questions`);
  });

  it('says so when there is nothing yet', () => {
    const text = notesText(pack.index, { name: '', q: {} });
    expect(text).toContain('left blank');
    expect(text).toContain('No notes yet.');
  });
});
