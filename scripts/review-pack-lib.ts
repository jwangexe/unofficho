/**
 * The reviewer pack: which questions go in, how they are split into sittings, the text of the reviewer's notes, and the
 * page itself. The page runs from file:// with no network: maths is MathML, and its styles and script are inline.
 */
import { createHash } from 'node:crypto';
import katex from 'katex';
import 'katex/contrib/mhchem';
import { skillName, type GcseSkill } from '@/data/levels/courses';
import { describeNode } from '@/engine/approach';
import { withinTolerance } from '@/engine/check';
import { evaluateGraph } from '@/engine/graph';
import { mistakeName } from '@/engine/mistakes';
import { asRelativeMass, convert, formatAnswer, formatQuantity, type Quantity } from '@/engine/quantity';
import { instantiate, massesUsed, startingValues, type CalcInstance, type CalcTemplate } from '@/engine/template';
import { workedExample } from '@/features/practice/practice';
import { breakEquation } from '@/ui/breakEquation';

export const PACK_SKILLS: readonly GcseSkill[] = [
  'formula-mass',
  'isotopes',
  'percentage-by-mass',
  'moles-mass',
  'particles',
  'empirical',
  'molecular',
  'reacting-masses',
  'limiting',
  'balancing',
  'conc-mass',
  'conc-mol',
  'titration',
  'gas-volume',
  'yield',
  'atom-economy',
  'water',
  'purity',
];

/** Each sitting runs from its first question to the next sitting's, in the file's order. */
const SITTINGS = [
  { from: 'calc-gc-mr-nitrate', title: 'Formula mass, isotopes and percentage by mass' },
  { from: 'calc-gc-moles-from-mass', title: 'Moles and numbers of particles' },
  { from: 'calc-gc-empirical-chloride', title: 'Empirical formulas and reacting masses' },
  { from: 'calc-gc-limiting-thermite', title: 'Limiting reactants, balancing and concentration' },
  { from: 'calc-gc-titration-one-to-one', title: 'Titrations, gas volumes and percentage yield' },
  { from: 'calc-gc-atom-economy-oxide', title: 'Atom economy, enthalpy, water of crystallisation and purity' },
];

export interface PackMistake {
  message: string;
  /** The wrong route's answer for the worked example's numbers; null if it comes out right. */
  wrong: string | null;
  /** The answer is wrong, but too close to the right one for the app to report the mistake (see instantiate). */
  unseen: boolean;
  label: string;
}

export interface PackQuestion {
  code: string;
  id: string;
  title: string;
  text: string;
  givens: string[];
  masses: string[];
  steps: { caption: string; latex?: string; value?: string }[];
  answer: string;
  explanation: string;
  mistakes: PackMistake[];
  other: { text: string; answer: string };
}

export interface PackIndex {
  title: string;
  made: string;
  /** Changes with the questions, so that verdicts on old ones are not shown against new ones. */
  version: string;
  sittings: { title: string; questions: { code: string; id: string; mistakes: string[] }[] }[];
}

export interface Pack {
  sittings: { title: string; questions: PackQuestion[] }[];
  index: PackIndex;
}

type Answer = 'agree' | 'disagree';
export interface NotesState {
  name: string;
  q: Record<string, { verdict?: 'correct' | 'change' | 'unsure'; note?: string; m?: Record<string, { message?: Answer; label?: Answer }> }>;
}

export const choose = (templates: readonly CalcTemplate[]) => templates.filter((t) => t.skills?.some((s) => PACK_SKILLS.includes(s)));

function sittingsOf(chosen: CalcTemplate[]) {
  const starts = SITTINGS.map(({ from }) => {
    const at = chosen.findIndex((t) => t.id === from);
    if (at < 0) throw new Error(`review pack: no question ${from} to start a sitting at`);
    return at;
  });
  if (starts[0] !== 0 || starts.some((at, i) => i > 0 && at <= starts[i - 1]!)) {
    throw new Error('review pack: the sittings no longer follow the order of the file');
  }
  return SITTINGS.map((s, i) => ({ title: s.title, templates: chosen.slice(starts[i], starts[i + 1]) }));
}

const answerLine = (t: CalcTemplate, i: CalcInstance) => `${t.answer.label} = ${formatAnswer(i.expected)}`;

/** A wrong answer in the unit the question asks for, so that a fraction reads as the percentage a student would give. */
function inAnswerUnit(q: Quantity, unit: string) {
  const res = convert(asRelativeMass(q, unit), unit);
  return formatQuantity(res.ok ? res.value : q, 3);
}

function otherExample(t: CalcTemplate, first: CalcInstance): CalcInstance {
  for (let seed = first.seed + 1; seed < first.seed + 200; seed++) {
    const r = instantiate(t, seed);
    if (r.ok && r.value.text !== first.text && answerLine(t, r.value) !== answerLine(t, first)) return r.value;
  }
  throw new Error(`${t.id}: no second example`);
}

function question(t: CalcTemplate, code: string): PackQuestion {
  const inst = workedExample(t);
  const other = otherExample(t, inst);
  return {
    code,
    id: t.id,
    title: t.title,
    text: inst.text,
    givens: inst.givens.map((g) => `${g.label} = ${formatQuantity(g.q, g.sig)}`),
    masses: massesUsed(t, inst),
    steps: t.reference.map((n) => {
      const { caption, latex } = describeNode(t, n);
      const value = inst.referenceValues[n.id];
      return { caption, ...(latex && { latex }), ...(value && { value: formatQuantity(value, 4) }) };
    }),
    answer: answerLine(t, inst),
    explanation: t.explanation,
    mistakes: (t.misconceptions ?? []).map((m) => {
      const seen = inst.misconceptionValues.find((v) => v.message === m.message)?.q;
      const res = evaluateGraph(m.reference, startingValues(inst));
      const q = seen ?? (res.ok ? res.value[`n.${m.answer}`] : undefined);
      const wrong = q && !withinTolerance(q.value, inst.expected.value, t.tolerance);
      if (!m.type || !m.skill) throw new Error(`${t.id}: a mistake has no label`);
      return {
        message: m.message,
        wrong: wrong ? inAnswerUnit(q, t.answer.unit) : null,
        unseen: !!wrong && !seen,
        label: `${mistakeName(m.type)}, ${skillName(m.skill)}`,
      };
    }),
    other: { text: other.text, answer: answerLine(t, other) },
  };
}

export function buildPack(templates: readonly CalcTemplate[], made: string): Pack {
  let n = 0;
  const sittings = sittingsOf(choose(templates)).map((s) => ({
    title: s.title,
    questions: s.templates.map((t) => question(t, `Q${++n}`)),
  }));
  const index: PackIndex = {
    title: 'GCSE stoichiometry',
    made,
    version: createHash('sha256').update(JSON.stringify(sittings)).digest('hex').slice(0, 12),
    sittings: sittings.map((s) => ({
      title: s.title,
      questions: s.questions.map((q) => ({ code: q.code, id: q.id, mistakes: q.mistakes.map((m) => m.message) })),
    })),
  };
  return { sittings, index };
}

/**
 * The reviewer's notes as plain text. The page carries this function's own source, so it must use nothing from outside
 * itself.
 */
export function notesText(index: PackIndex, state: NotesState): string {
  const verdicts = { correct: 'Correct', change: 'Needs a change', unsure: 'Not sure' };
  const answers = { agree: 'Agree', disagree: 'Disagree' };
  const body: string[] = [];
  let total = 0;
  let marked = 0;
  index.sittings.forEach((sitting, s) => {
    const lines: string[] = [];
    for (const q of sitting.questions) {
      total++;
      const given = state.q[q.id];
      if (!given) continue;
      if (given.verdict) marked++;
      const note = (given.note || '').trim();
      const mistakes: string[] = [];
      q.mistakes.forEach((message, i) => {
        const a = given.m && given.m[i];
        if (!a || (!a.message && !a.label)) return;
        const said = [a.message && 'message ' + answers[a.message], a.label && 'label ' + answers[a.label]].filter(Boolean);
        mistakes.push('  Mistake ' + (i + 1) + ': ' + said.join(', '), '    "' + message + '"');
      });
      if (!given.verdict && !note && !mistakes.length) continue;
      lines.push('', q.code + ' (' + q.id + '): ' + (given.verdict ? verdicts[given.verdict] : 'no verdict'));
      if (note) lines.push('  Note: ' + note.split('\n').join('\n    '));
      lines.push(...mistakes);
    }
    if (lines.length) body.push('', 'Sitting ' + (s + 1) + ': ' + sitting.title, ...lines);
  });
  return [
    'UnoffIChO review notes: ' + index.title,
    'Pack made: ' + index.made,
    'Name for the Credits page: ' + (state.name.trim() || '(left blank)'),
    'Verdicts given: ' + marked + ' of ' + total + ' questions',
    ...(body.length ? body : ['', 'No notes yet.']),
    '',
  ].join('\n');
}

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ENTITIES[c]!);

/** MathML only, so no fonts or styles are needed. The TeX annotation and namespace address are left out. */
const tex = (source: string) =>
  `<span class="m">${katex
    .renderToString(source, { output: 'mathml', throwOnError: true })
    .replace(/<annotation[\s\S]*?<\/annotation>/g, '')
    .replace(/ xmlns="[^"]*"/g, '')}</span>`;

/** Prose with $…$ maths, as MathText sets it. */
export const mathText = (text: string) =>
  text
    .split('$')
    .map((part, i) => (i % 2 ? breakEquation(part).map(tex).join(' ') : esc(part)))
    .join('');

const radios = (name: string, legend: string, data: string, options: [string, string][]) =>
  `<fieldset><legend>${legend}</legend><div class="options">${options
    .map(([value, label]) => `<label class="choice"><input type="radio" name="${name}" value="${value}" ${data}> ${label}</label>`)
    .join('')}</div></fieldset>`;

const list = (items: string[]) => `<ul>${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;

const AGREE: [string, string][] = [
  ['agree', 'Agree'],
  ['disagree', 'Disagree'],
];

function mistakeHtml(q: PackQuestion, m: PackMistake, i: number) {
  const data = (kind: string) => `data-q="${q.id}" data-mistake="${i}" data-kind="${kind}"`;
  return `<li class="mistake">
<p>${m.wrong === null ? 'With these numbers this route happens to give the right answer.' : `Wrong answer: <strong>${esc(m.wrong)}</strong>`}</p>
${m.unseen ? '<p class="sub">With these numbers this is within 2% of the right answer, so the app does not show this message.</p>' : ''}
<p>The student sees: <q>${esc(m.message)}</q></p>
<p>Label: <strong>${esc(m.label)}</strong></p>
${radios(`${q.id}-${i}-message`, `${q.code}, mistake ${i + 1}: is the message right and fair?`, data('message'), AGREE)}
${radios(`${q.id}-${i}-label`, `${q.code}, mistake ${i + 1}: is the label right?`, data('label'), AGREE)}
</li>`;
}

function questionHtml(q: PackQuestion) {
  const h = `h-${q.id}`;
  return `<article class="question" aria-labelledby="${h}">
<h3 id="${h}">${q.code}. ${esc(q.title)}</h3>
<p class="id">${q.id}</p>
<h4>Worked example</h4>
<p class="ask">${mathText(q.text)}</p>
${q.givens.length ? `<p class="sub">Given</p>${list(q.givens)}` : ''}
${q.masses.length ? `<p class="sub">From the periodic table</p>${list(q.masses)}` : ''}
<ol class="steps">${q.steps
    .map(
      (s) =>
        `<li><p>${esc(s.caption)}</p>${s.latex ? `<p>${tex(s.latex)}</p>` : ''}${s.value ? `<p><strong>= ${esc(s.value)}</strong></p>` : ''}</li>`,
    )
    .join('')}</ol>
<p class="answer">Answer: <strong>${esc(q.answer)}</strong></p>
<h4>Explanation</h4>
<p>${mathText(q.explanation)}</p>
<h4>A second example, with other numbers</h4>
<p class="ask">${mathText(q.other.text)}</p>
<p class="answer">Answer: <strong>${esc(q.other.answer)}</strong></p>
<h4>Mistakes the app recognises</h4>
${q.mistakes.length ? `<ol class="mistakes">${q.mistakes.map((m, i) => mistakeHtml(q, m, i)).join('')}</ol>` : '<p>None for this question. If students often make one, please say so in your notes.</p>'}
<div class="verdict">
${radios(`${q.id}-verdict`, `Your verdict on ${q.code}`, `data-q="${q.id}" data-kind="verdict"`, [
  ['correct', 'Correct'],
  ['change', 'Needs a change'],
  ['unsure', 'Not sure'],
])}
<label for="note-${q.id}">Notes on ${q.code}</label>
<textarea id="note-${q.id}" rows="3" data-q="${q.id}" data-kind="note"></textarea>
</div>
</article>`;
}

/* The app's light theme (src/index.css). System fonts, because nothing may be fetched. */
const CSS = `
:root { color-scheme: light; --bg: #faf8f3; --surface: #fff; --surface-2: #f1ede4; --border: #e3ddd1; --text: #1f2a44; --muted: #5c574e; --accent: #0b6e5d; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); font: 1rem/1.55 system-ui, sans-serif; overflow-wrap: break-word; }
main { max-width: 44rem; margin: 0 auto; padding: 1rem; }
h1, h2, h3 { font-family: Georgia, serif; line-height: 1.25; }
h2 { margin-top: 2.5rem; border-bottom: 2px solid var(--border); padding-bottom: .4rem; }
h3 { margin: 0; font-size: 1.2rem; }
h4 { margin: 1.25rem 0 .4rem; font-size: 1rem; }
a { color: var(--accent); }
nav a, .jump { display: inline-flex; align-items: center; min-height: 44px; }
nav ul { list-style: none; padding: 0; }
nav li > span { display: block; }
p { margin: .5rem 0; }
ul, ol { padding-left: 1.4rem; }
.question { background: var(--surface); border: 1px solid var(--border); border-radius: .75rem; padding: 1rem; margin: 1rem 0; }
.id, .sub, .progress { color: var(--muted); font-size: .85rem; }
.id { font-family: ui-monospace, monospace; margin: .2rem 0; }
.ask, .steps li, .mistake { background: var(--surface-2); border-radius: .5rem; padding: .75rem; }
.steps, .mistakes { padding: 0; list-style: none; }
.steps { counter-reset: step; }
.steps li { counter-increment: step; margin: .5rem 0; }
.steps li > p:first-child::before { content: counter(step) ". "; }
.mistake { margin: .75rem 0; }
.verdict { border-top: 2px solid var(--border); margin-top: 1.25rem; padding-top: .75rem; }
fieldset { border: 0; margin: .5rem 0; padding: 0; min-width: 0; }
legend { font-weight: 600; padding: 0; }
.options { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .3rem; }
.choice { display: inline-flex; align-items: center; gap: .5rem; min-height: 44px; padding: 0 .9rem; border: 1px solid #857f73; border-radius: .5rem; background: var(--surface); cursor: pointer; }
.choice:has(:checked) { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
input[type=radio] { width: 1.15rem; height: 1.15rem; margin: 0; accent-color: var(--accent); }
textarea, input[type=text] { display: block; width: 100%; font: inherit; color: inherit; background: var(--surface); border: 1px solid #857f73; border-radius: .5rem; padding: .6rem; min-height: 44px; margin-top: .3rem; }
textarea { resize: vertical; }
button { min-height: 44px; padding: 0 1.2rem; font: inherit; font-weight: 600; border: 0; border-radius: .6rem; background: var(--accent); color: #fff; cursor: pointer; margin: 0 .5rem .5rem 0; }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
progress { width: 100%; accent-color: var(--accent); }
math { font-size: 1.05em; }
.m.wide { display: block; max-width: 100%; overflow-x: auto; overflow-y: hidden; padding: .25rem 0; }
.warn { border: 2px solid #9a5b00; border-radius: .5rem; padding: .75rem; }
[hidden] { display: none; }
@media print {
  body { background: #fff; }
  main { max-width: none; padding: 0; }
  button, .jump { display: none; }
  h2, h3, h4 { break-after: avoid; }
  li, fieldset { break-inside: avoid; }
  .m.wide { overflow: visible; }
}
`;

const SCRIPT = `
'use strict';
var index = JSON.parse(document.getElementById('pack').textContent);
var KEY = 'unofficho-review-gcse-stoichiometry-' + index.version;
var state = { name: '', q: {} };
var saving = true;
try {
  var saved = JSON.parse(localStorage.getItem(KEY));
  if (saved && typeof saved.name === 'string' && saved.q) state = saved;
  localStorage.setItem(KEY, JSON.stringify(state));
} catch (e) {
  saving = false;
}
function warn() {
  saving = false;
  document.getElementById('unsaved').hidden = false;
}
if (!saving) warn();
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    warn();
  }
}
var fields = Array.prototype.slice.call(document.querySelectorAll('[data-kind]'));
function entry(id) {
  return state.q[id] || (state.q[id] = {});
}
function read(el) {
  var d = el.dataset;
  var q = state.q[d.q] || {};
  if (d.mistake === undefined) return q[d.kind];
  return q.m && q.m[d.mistake] && q.m[d.mistake][d.kind];
}
function write(el) {
  var d = el.dataset;
  var q = entry(d.q);
  if (d.mistake === undefined) q[d.kind] = el.value;
  else {
    q.m = q.m || {};
    q.m[d.mistake] = q.m[d.mistake] || {};
    q.m[d.mistake][d.kind] = el.value;
  }
}
function progress() {
  index.sittings.forEach(function (s, i) {
    var done = s.questions.filter(function (q) {
      return state.q[q.id] && state.q[q.id].verdict;
    }).length;
    var text = done + ' of ' + s.questions.length + ' questions have a verdict';
    document.querySelectorAll('[data-progress="' + i + '"]').forEach(function (el) {
      if (el.tagName === 'PROGRESS') el.value = done;
      else if (el.textContent !== text) el.textContent = text;
    });
  });
}
fields.forEach(function (el) {
  var value = read(el);
  if (el.type === 'radio') el.checked = value === el.value;
  else el.value = value || '';
  el.addEventListener(el.type === 'radio' ? 'change' : 'input', function () {
    write(el);
    save();
    progress();
  });
});
var nameField = document.getElementById('name');
nameField.value = state.name;
nameField.addEventListener('input', function () {
  state.name = nameField.value;
  save();
});
progress();

var status = document.getElementById('status');
var fallback = document.getElementById('fallback');
var output = document.getElementById('output');
function showText(text) {
  fallback.hidden = false;
  output.value = text;
  output.focus();
  output.select();
}
document.getElementById('copy').addEventListener('click', function () {
  var text = notesText(index, state);
  function failed() {
    showText(text);
    status.textContent = 'Copying did not work. Your notes are in the box below: select them all and copy them.';
  }
  function copied() {
    fallback.hidden = true;
    status.textContent = 'Copied. Paste your notes into a message to whoever sent you this file.';
  }
  if (!navigator.clipboard) return failed();
  navigator.clipboard.writeText(text).then(copied, failed);
});
document.getElementById('download').addEventListener('click', function () {
  var text = notesText(index, state);
  try {
    var url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = 'review-notes-gcse-stoichiometry.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 10000);
    status.textContent = 'Download started. Send the .txt file back. If no file appeared, use Copy my notes.';
  } catch (e) {
    showText(text);
    status.textContent = 'Downloading did not work. Your notes are in the box below: select them all and copy them.';
  }
});

/* An equation wider than its line scrolls on its own, and can be reached with the keyboard to do so. */
function fit() {
  document.querySelectorAll('.m').forEach(function (m) {
    m.classList.remove('wide');
    m.removeAttribute('tabindex');
    var box = m.parentElement.getBoundingClientRect();
    var math = m.querySelector('math').getBoundingClientRect();
    if (math.width > box.width - 24) {
      m.classList.add('wide');
      if (m.scrollWidth > m.clientWidth) m.setAttribute('tabindex', '0');
    }
  });
}
window.addEventListener('resize', fit);
fit();
window.addEventListener('beforeprint', function () {
  document.querySelectorAll('textarea[data-kind]').forEach(function (t) {
    t.style.height = 'auto';
    t.style.height = t.scrollHeight + 2 + 'px';
  });
});
`;

export function renderPack({ sittings, index }: Pack): string {
  const count = index.sittings.reduce((n, s) => n + s.questions.length, 0);
  const contents = sittings
    .map(
      (s, i) =>
        `<li><a href="#sitting-${i + 1}">Sitting ${i + 1}: ${esc(s.title)}</a> <span class="progress">(${s.questions[0]!.code} to ${s.questions.at(-1)!.code}). <span data-progress="${i}"></span></span></li>`,
    )
    .join('');
  const body = sittings
    .map(
      (s, i) => `<section aria-labelledby="sitting-${i + 1}">
<h2 id="sitting-${i + 1}">Sitting ${i + 1}: ${esc(s.title)}</h2>
<p class="progress" role="status" data-progress="${i}"></p>
<progress data-progress="${i}" max="${s.questions.length}" value="0" aria-label="Sitting ${i + 1} progress"></progress>
${s.questions.map(questionHtml).join('\n')}
<p>That is the end of sitting ${i + 1}. You can stop here. <a class="jump" href="#send">Send your notes</a></p>
</section>`,
    )
    .join('\n');
  // "<" is escaped so that nothing in the data can end the script element.
  const data = JSON.stringify(index).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>Question review: ${index.title} · UnoffIChO</title>
<link rel="icon" href="data:,">
<style>${CSS}</style>
</head>
<body>
<main>
<h1>Question review: ${index.title}</h1>
<p>Thank you for looking at these. They are calculation questions from UnoffIChO, a chemistry revision app, and they have not been marked as reviewed yet. There are ${count} questions in ${sittings.length} sittings.</p>
<p>For each question, please check:</p>
<ul>
<li><strong>Chemistry:</strong> is it correct, including the working, the answer and the explanation?</li>
<li><strong>Wording:</strong> is it clear, with only one way to read it?</li>
<li><strong>Numbers:</strong> are they realistic?</li>
<li><strong>Level:</strong> is it right for GCSE?</li>
<li><strong>Mistakes:</strong> is each message fair to a student who gave that wrong answer, and is its label right?</li>
</ul>
<p>Each sitting can be done on its own, in any order. Doing only one is useful.</p>
<p>The app draws new numbers each time, so you see one worked example and then a second set of numbers. It takes relative atomic masses from its own periodic table, so questions do not state them.</p>
<p><strong>Nothing is sent anywhere.</strong> This file works offline. Your answers are saved in this browser as you go. When you have finished, use the buttons under <a href="#send">Your notes</a> and send the notes to whoever sent you this file.</p>
<p id="unsaved" class="warn" hidden>Your answers cannot be saved in this browser. Copy or download your notes before you close this page.</p>
<noscript><p class="warn">JavaScript is off, so answers cannot be saved or copied here. Please open this file in a web browser with JavaScript on.</p></noscript>
<nav aria-label="Sittings"><ul>${contents}</ul></nav>
${body}
<section aria-labelledby="send">
<h2 id="send">Your notes</h2>
<label for="name">Name to show on the Credits page (optional)</label>
<input type="text" id="name" autocomplete="name" aria-describedby="name-help">
<p id="name-help" class="progress">You may leave this blank. It is only used if you want to be credited as a reviewer.</p>
<p><button type="button" id="copy">Copy my notes</button><button type="button" id="download">Download my notes</button></p>
<p id="status" role="status"></p>
<div id="fallback" hidden>
<label for="output">Your notes as text</label>
<textarea id="output" rows="12" readonly></textarea>
</div>
</section>
</main>
<script type="application/json" id="pack">${data}</script>
<script>var notesText = ${notesText.toString()};
${SCRIPT}</script>
</body>
</html>
`;
}
