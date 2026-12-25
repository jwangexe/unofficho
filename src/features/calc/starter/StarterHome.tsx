/** /start: three problems that teach the flowchart, from one missing block to a blank canvas. Open to guests. */
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { tr } from '@/i18n';
import { Rad } from '@/ui/Rad';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { Panel, stepButton } from '../learn/Coach';
import { LAST_STARTER, useOnboarding } from '../onboarding';
import { usePaperMarks } from '../paperMarks';
import { QuestionCard } from '../QuestionCard';
import { useCalcStore } from '../store';
import { useAccount } from '@/features/account/store';
import { checkAnswer } from '@/engine/check';
import { massTableOf } from '@/engine/elements';
import type { StarterFlows } from '@/storage/starterFlows';
import { evaluateBlocks } from '../flow/model';
import { claimGuestFlows, useStarterFlows } from './flows';
import { useFullScreenPage } from '../view';
import { STARTERS, starterHint, starterQuestion } from './starter';
import type { CalcInstance } from '@/engine/template';

/** Sign-up, only for those who ask to keep what they made. It comes back here. */
const SAVE = '/signin?next=/start&save=1';

let runs = 0;
/** Fresh cards for each time through, so the sequence can be replayed. One with a saved flowchart opens on it, solved. */
function deal(saved: StarterFlows = {}): CalcInstance[] {
  runs++;
  return STARTERS.map((s) => {
    const inst = { ...starterQuestion(s), key: `${s.template.id}~${runs}` };
    const { ensure, setFlow, setResult } = useCalcStore.getState();
    ensure(inst);
    const flow = saved[s.template.id];
    const { chips } = useCalcStore.getState().cards[inst.key]!;
    const values = flow && evaluateBlocks(flow.nodes, flow.edges, chips, false, { reaction: [] }, massTableOf(s.template.levels));
    const q = values?.answer?.value;
    const result = q && checkAnswer(s.template, inst, q, []);
    if (flow && result?.correct) {
      setFlow(inst.key, { nodes: flow.nodes, edges: flow.edges });
      setResult(inst.key, result, true);
    }
    return inst;
  });
}

export default function StarterHome() {
  useDocumentTitle(tr('Learn the flowchart'));
  /** The cards, and the problem on screen; past the last, the end. Null until what is saved is read, which says where to carry on. */
  const [insts, setInsts] = useState<CalcInstance[]>([]);
  const [at, setAt] = useState<number | null>(null);
  const user = useAccount((s) => s.user);
  const flows = useStarterFlows((s) => s.flows);
  const marks = usePaperMarks((s) => s.marks);
  // The marks on this device may be another student's, whose session has ended: a guest goes by their own flowcharts.
  const isDone = (id: string) => !!flows[id] || (!!user && !!marks[id]?.done);
  useEffect(() => {
    void claimGuestFlows()
      .then(() => Promise.all([useStarterFlows.getState().load(), usePaperMarks.getState().load()]))
      .then(() => {
        const { flows } = useStarterFlows.getState();
        const { marks } = usePaperMarks.getState();
        const signedIn = !!useAccount.getState().user;
        const next = STARTERS.findIndex(({ template: { id } }) => !flows[id] && !(signedIn && marks[id]?.done));
        setInsts(deal(flows));
        // All done before: the end, where they can be looked at or started again.
        setAt(next === -1 ? STARTERS.length : next);
      });
  }, []);
  const full = useFullScreenPage(true);
  const { dismissInvite, finishHints } = useOnboarding.getState();
  if (at === null) return null;
  const starter = STARTERS[at];
  const again = () => {
    setInsts(deal());
    setAt(0);
  };

  const problems = (
    <nav aria-label={tr('Problems')} className="flex shrink-0 gap-1">
      {STARTERS.map((s, i) => (
        <button
          key={s.template.id}
          type="button"
          aria-current={i === at ? 'step' : undefined}
          aria-label={isDone(s.template.id) ? tr('Problem {0}, done', i + 1) : tr('Problem {0}', i + 1)}
          onClick={() => setAt(i)}
          className={`size-11 rounded-md text-sm font-medium ${i === at ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`}
        >
          {isDone(s.template.id) && i !== at ? '✓' : i + 1}
        </button>
      ))}
    </nav>
  );
  const bar = {
    start: (
      <>
        <h1 className="mr-1 truncate text-sm font-semibold max-sm:sr-only">{tr('Learn the flowchart')}</h1>
        {problems}
      </>
    ),
    end: (
      <Link
        to="/calc"
        onClick={dismissInvite}
        aria-label={tr('Skip to Calculations')}
        className="flex min-h-11 min-w-11 shrink-0 items-center justify-center px-1 text-sm text-muted"
      >
        {tr('Skip')}
      </Link>
    ),
  };

  return (
    <div
      className={`flex h-full flex-col [--w-app:120rem] ${full ? 'pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]' : ''}`}
    >
      <div className="min-h-0 flex-1">
        {starter ? (
          <QuestionCard
            key={insts[at]!.key}
            inst={insts[at]!}
            template={starter.template}
            prefill={starter.prefill}
            bar={bar}
            // It teaches the canvas, so it says nothing about the student's chemistry: only the problem's mark is saved.
            demo
            coach={<StarterCoach key={insts[at]!.key} index={at} inst={insts[at]!} />}
            onCorrect={(flow) => {
              if (flow) useStarterFlows.getState().finish(starter.template.id, flow);
              if (starter.template.id !== LAST_STARTER) return;
              dismissInvite();
              finishHints();
            }}
            onNext={() => setAt(at + 1)}
            onSheetChange={() => {}}
          />
        ) : (
          <div className="mx-auto flex h-full max-w-sm flex-col items-center justify-center gap-4 px-4 text-center">
            <Rad pose="celebrating" size={96} />
            <h2 className="text-xl font-semibold">{tr('That’s how flowcharts work')}</h2>
            <p className="text-muted">
              {user
                ? tr('Every calculation is built the same way. You can come back to these from Settings.')
                : tr('Every calculation is built the same way. The rest need a free account, which also keeps the flowcharts you made.')}
            </p>
            <Link
              to="/calc"
              onClick={dismissInvite}
              className="flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-4 font-semibold text-accent-ink"
            >
              {tr('Go to Calculations')}
            </Link>
            {!user && (
              <Link to={SAVE} className="flex min-h-12 w-full items-center justify-center rounded-xl bg-surface-2 px-4 font-medium">
                {tr('Save my flowcharts')}
              </Link>
            )}
            <div className="flex items-center gap-3 text-sm text-muted">
              {tr('Look at them again:')} {problems}
            </div>
            <button type="button" onClick={again} className="min-h-11 text-sm font-medium text-accent">
              {tr('Start again')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Rad's one hint. Always there on the first problem; on the others only when asked for, until the student's next move. */
function StarterCoach({ index, inst }: { index: number; inst: CalcInstance }) {
  const card = useCalcStore((s) => s.cards[inst.key]);
  const [asked, setAsked] = useState<string | null>(null);
  const guest = useAccount((s) => s.user === null);
  if (!card || (card.result && !card.result.correct)) return null;
  if (card.result)
    return (
      <Panel
        title={tr('Solved')}
        pose="correct"
        buttons={
          guest && (
            <Link to={SAVE} className={`${stepButton} flex items-center bg-surface-2`}>
              {tr('Save my flowchart')}
            </Link>
          )
        }
      >
        <p>
          {index === 0
            ? tr('Next, two blocks are missing.')
            : index === 1
              ? tr('Next, a blank canvas.')
              : tr('You built that one yourself.')}
        </p>
      </Panel>
    );
  const prefilled = new Set(STARTERS[index]!.prefill.nodes.map((n) => n.id));
  const hint = starterHint(STARTERS[index]!.template.id, inst, card);
  const shown = index === 0 || asked === hint;
  const started = card.flow?.nodes.some((n) => !['problem', 'given', 'answer'].includes(n.data.kind) && !prefilled.has(n.id));
  const intro = started
    ? tr('Tap Hint if you get stuck.')
    : index === 1
      ? tr('Two blocks are missing this time.')
      : tr('This one is all yours, from a blank canvas.');
  return (
    <Panel
      title={tr('Problem {0} of {1}', index + 1, STARTERS.length)}
      pose="pointing"
      buttons={
        !shown && (
          <button type="button" className={`${stepButton} bg-surface-2`} onClick={() => setAsked(hint)}>
            {tr('Hint')}
          </button>
        )
      }
    >
      <p>{shown ? hint : intro}</p>
    </Panel>
  );
}
