/** Teacher worksheets: choose a GCSE course and topics, then print a sheet with answers. No account needed. */
import { useId, useState } from 'react';
import { useSearchParams } from 'react-router';
import { TITLES } from '@/app/seo';
import { BOARD_IDS, BOARDS, changeBoard, hasCombined, GCSE_SKILLS, skillName, type BoardId, type Course } from '@/data/levels/courses';
import { nodeLatex } from '@/engine/approach';
import { formatNumber } from '@/engine/format';
import { formatAnswer, formatQuantity } from '@/engine/quantity';
import { massesUsed, type CalcInstance } from '@/engine/template';
import { MathText } from '@/ui/MathText';
import { Page } from '@/ui/Page';
import { Tex } from '@/ui/Tex';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import printCss from './print.css?inline';
import {
  answerText,
  buildSheet,
  COUNTS,
  englishCaption,
  GCSE_NA,
  needsAvogadro,
  parseOptions,
  serialiseOptions,
  sheetVersion,
  skillsWithQuestions,
  templateOf,
  type SheetOptions,
} from './worksheet';

const CHANGED =
  'The questions have changed since this link was made, so this is not the same sheet. Do not use these answers for copies printed earlier.';
const UNCHECKED = 'These questions have not all been checked by a chemist yet, so check the answers before use.';

const button = 'min-h-12 rounded-xl px-5 font-semibold disabled:opacity-50';
const secondary = `${button} bg-surface-2`;
const field = 'min-h-11 w-full rounded-md border border-border bg-surface-2 px-2 text-base';
const choice = 'flex min-h-11 cursor-pointer items-center gap-3';
const box = 'size-5 shrink-0 accent-accent';

/** Two radio buttons under a legend. */
function Either({
  legend,
  options,
  second,
  onChange,
}: {
  legend: string;
  options: readonly [string, string];
  second: boolean;
  onChange: (second: boolean) => void;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="text-sm text-muted">{legend}</legend>
      <div className="flex flex-wrap gap-x-6">
        {options.map((o, i) => (
          <label key={o} className={choice}>
            <input type="radio" name={name} checked={second === (i === 1)} onChange={() => onChange(i === 1)} className={box} />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** As CourseControls, but the choice stays on this page: a teacher's sheet must not change their own saved course. */
function CourseFields({ course, onChange }: { course: Course; onChange: (c: Course) => void }) {
  const id = useId();
  const board = course.board && BOARDS[course.board];
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm text-muted">
        Exam board
      </label>
      <select
        id={id}
        value={course.board ?? ''}
        onChange={(e) => onChange(changeBoard(course, (e.target.value || null) as BoardId | null))}
        className={field}
      >
        <option value="">Any board (every GCSE topic)</option>
        {BOARD_IDS.map((b) => (
          <option key={b} value={b}>
            {BOARDS[b].name}
          </option>
        ))}
      </select>
      {board?.tiers && (
        <Either legend="Tier" options={board.tiers} second={course.higher} onChange={(higher) => onChange({ ...course, higher })} />
      )}
      {course.board && hasCombined(course.board) && (
        <Either
          legend="Course"
          options={['Combined', 'Chemistry']}
          second={course.separate}
          onChange={(separate) => onChange({ ...course, separate })}
        />
      )}
    </div>
  );
}

/** "AQA · Higher tier · Chemistry", or nothing for any board. */
function courseName({ board, higher, separate }: Course): string {
  if (!board) return '';
  const { name, tiers } = BOARDS[board];
  return [name, tiers && `${tiers[higher ? 1 : 0]} tier`, hasCombined(board) && (separate ? 'Chemistry' : 'Combined Science')]
    .filter(Boolean)
    .join(' · ');
}

function Question({ inst }: { inst: CalcInstance }) {
  return (
    <li className="worksheet-item">
      <div className="wrap-break-word leading-relaxed">
        <MathText>{inst.text}</MathText>
        {inst.tagged.untold.map((u) => (
          <p key={u}>
            <MathText>{u}</MathText>
          </p>
        ))}
      </div>
      <div className="worksheet-working h-20" />
      <p className="flex items-end gap-2 text-sm">
        Answer
        <span className="max-w-64 flex-1 border-b border-border" />
      </p>
    </li>
  );
}

function Answer({ inst, number }: { inst: CalcInstance; number: number }) {
  const t = templateOf(inst);
  // With the Avogadro constant, a fourth figure would show which value of it was used.
  const sig = needsAvogadro(t) ? 3 : 4;
  const answer = answerText(inst);
  const masses = massesUsed(t, inst);
  return (
    <li className="worksheet-item pb-3">
      <h3 className="font-semibold">
        {number}. {t.answer.label} = {answer}
      </h3>
      <ul className="mt-1 space-y-1 border-l-2 border-border pl-3 text-sm">
        {/* MassesUsed, but in English: the key is, like the questions. */}
        {masses.length > 0 && (
          <li className="rounded-xl bg-surface-2 p-3 text-sm">
            <p className="text-muted">From the periodic table</p>
            {masses.map((m) => (
              <p key={m} className="font-semibold">
                {m}
              </p>
            ))}
          </li>
        )}
        {t.reference.map((n) => {
          const latex = nodeLatex(t, n);
          const value = inst.referenceValues[n.id];
          const shown = value && formatQuantity(value, sig);
          // The last step of a whole-number answer says which number its working is near.
          const near = n.id === t.answer.node && answer !== formatAnswer(inst.expected);
          return (
            <li key={n.id}>
              <p className="text-muted">{englishCaption(t, n)}</p>
              {latex && (
                <div className="overflow-x-auto overflow-y-hidden" tabIndex={0}>
                  <Tex>{latex}</Tex>
                </div>
              )}
              {shown && (
                <p>
                  = {shown}
                  {near && ` ≈ ${answer}`}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </li>
  );
}

/** The link to a sheet: its options, then the version that says what it came out as. */
const linkQuery = (query: string, version: string) => `${query}&v=${version}`;

/** The link to this sheet, copied, or shown to copy by hand. */
function CopyLink({ query }: { query: string }) {
  // Which sheet the message is about, so it goes when the sheet changes.
  const [done, setDone] = useState<{ query: string; url: string; copied: boolean } | null>(null);
  const id = useId();
  const result = done?.query === query ? done : null;
  const copy = async () => {
    const url = `${location.origin}/worksheets?${query}`;
    try {
      await navigator.clipboard.writeText(url);
      setDone({ query, url, copied: true });
    } catch {
      setDone({ query, url, copied: false });
    }
  };
  return (
    <>
      <button type="button" onClick={() => void copy()} className={secondary}>
        Copy link
      </button>
      <p role="status" className="order-last w-full text-sm text-muted empty:hidden">
        {result &&
          (result.copied
            ? 'Link copied. It opens this same sheet, and says so if the questions have changed.'
            : 'Couldn’t copy. Select the link below.')}
      </p>
      {result && !result.copied && (
        <div className="order-last w-full">
          <label htmlFor={id} className="block text-sm text-muted">
            Link to this sheet
          </label>
          <input id={id} readOnly value={result.url} onFocus={(e) => e.target.select()} className={field} />
        </div>
      )}
    </>
  );
}

export default function Worksheets() {
  useDocumentTitle(TITLES.worksheets);
  const [params, setParams] = useSearchParams();
  const [show, setShow] = useState(false);
  const [printAnswers, setPrintAnswers] = useState(true);
  const countId = useId();

  // Held here, and mirrored to the address: the router commits a change too late for a controlled box to keep its tick.
  const [options, setOptions] = useState(() => parseOptions(params));
  const { course, skills, count } = options;
  const query = serialiseOptions(options);
  // What the link we arrived by said its sheet was. Links made before versions have none, and open without a word.
  const [arrived] = useState(() => ({ query, version: params.get('v') }));
  const update = (change: Partial<SheetOptions>) => {
    const next = { ...options, ...change };
    setOptions(next);
    setParams(new URLSearchParams(linkQuery(serialiseOptions(next), sheetVersion(buildSheet(next)))), { replace: true });
  };

  const offered = skillsWithQuestions(course);
  const chosen = skills.filter((s) => offered.includes(s));
  const sheet = buildSheet(options);
  const version = sheetVersion(sheet);
  const changed = arrived.version !== null && arrived.query === query && arrived.version !== version;
  const templates = sheet.map(templateOf);
  const unchecked = templates.some((t) => !t.reviewed);
  const subtitle = courseName(course);

  return (
    <Page>
      <style>{printCss}</style>

      <div className="print:hidden">
        <h1 className="mb-3 text-2xl font-semibold">GCSE chemistry worksheets</h1>
        <p className="leading-relaxed">
          Make a calculation worksheet for your class. Choose the exam board and topics, then print it or save it as a PDF. Each sheet has
          room for working, and the answers with brief working go on a separate page. It is free and needs no account.
        </p>

        <div className="mt-4 space-y-4 rounded-2xl bg-surface p-4">
          <CourseFields course={course} onChange={(c) => update({ course: c })} />
          <fieldset>
            <legend className="text-sm text-muted">Topics</legend>
            <div className="grid gap-x-4 min-[480px]:grid-cols-2">
              {offered.map((s) => (
                <label key={s} className={choice}>
                  <input
                    type="checkbox"
                    checked={skills.includes(s)}
                    onChange={(e) => update({ skills: GCSE_SKILLS.filter((o) => (o === s ? e.target.checked : skills.includes(o))) })}
                    className={box}
                  />
                  {skillName(s)}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor={countId} className="block text-sm text-muted">
              Number of questions
            </label>
            <select id={countId} value={count} onChange={(e) => update({ count: Number(e.target.value) })} className={field}>
              {COUNTS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <label className={choice}>
            <input type="checkbox" checked={printAnswers} onChange={(e) => setPrintAnswers(e.target.checked)} className={box} />
            Print the answers too
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => update({ seed: 1 + Math.floor(Math.random() * 999_999) })} className={secondary}>
              New numbers
            </button>
            <CopyLink query={linkQuery(query, version)} />
            <button
              type="button"
              disabled={sheet.length === 0}
              onClick={() => window.print()}
              className={`${button} bg-accent text-accent-ink`}
            >
              Print
            </button>
          </div>
        </div>

        {changed && (
          <p role="alert" className="mt-3 rounded-xl border border-warn p-3 text-sm text-warn">
            {CHANGED}
          </p>
        )}
        {unchecked && <p className="mt-3 text-sm text-warn">{UNCHECKED}</p>}
      </div>

      {sheet.length === 0 ? (
        <p className="mt-6 print:hidden">
          {chosen.length === 0 ? 'Choose at least one topic to make a sheet.' : 'There are no questions for those topics on this course.'}
        </p>
      ) : (
        <>
          {sheet.length < count && (
            <p className="mt-3 text-sm print:hidden">
              These topics only make {sheet.length} different questions. Tick more topics for a longer sheet.
            </p>
          )}
          <section aria-label="Worksheet" className="mt-6 rounded-2xl bg-surface p-4 print:mt-0 print:p-0">
            <h2 className="text-xl font-semibold">Chemistry calculations</h2>
            {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-3 text-sm">
              {['Name', 'Class', 'Date'].map((label) => (
                <p key={label} className={`flex items-end gap-2 ${label === 'Name' ? 'w-full' : 'min-w-32 flex-1'}`}>
                  {label}
                  <span className="flex-1 border-b border-border" />
                </p>
              ))}
            </div>
            <p className="mt-4 text-sm">
              Show your working.
              {sheet.some((i) => i.masses.length > 0) && ' You need a periodic table.'}
              {templates.some(needsAvogadro) && ` The Avogadro constant is ${formatNumber(GCSE_NA, 3)} per mole.`}
            </p>
            <ol className="mt-4 list-outside list-decimal space-y-6 pl-6">
              {sheet.map((inst) => (
                <Question key={inst.key} inst={inst} />
              ))}
            </ol>
          </section>

          <button type="button" aria-pressed={show} onClick={() => setShow(!show)} className={`${secondary} mt-4 print:hidden`}>
            {show ? 'Hide answers' : 'Show answers'}
          </button>

          <section
            aria-label="Answers"
            className={`worksheet-answers mt-4 rounded-2xl bg-surface p-4 print:mt-0 print:p-0 ${show ? '' : 'hidden'} ${printAnswers ? 'print:block' : 'print:hidden'}`}
          >
            <h2 className="mb-3 text-xl font-semibold">Answers</h2>
            {unchecked && <p className="mb-3 hidden text-sm print:block">{UNCHECKED}</p>}
            <ol className="space-y-3">
              {sheet.map((inst, i) => (
                <Answer key={inst.key} inst={inst} number={i + 1} />
              ))}
            </ol>
          </section>
        </>
      )}
    </Page>
  );
}
