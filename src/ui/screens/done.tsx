// Done screens (§9.6): a clear end, "Your numbers are in your log.", one button home.
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DONE, PARTS, SB, T } from '../../data/protocol';
import { closeStepsBack } from '../../engine/actions';
import { PART_IDS, type PartId } from '../../storage/schema';
import { fmtLong, localDate } from '../../engine/dates';
import { fmt } from '../../engine/text';
import { isDone, mode as modeOf } from '../../engine/schedule';
import { showSupport } from '../../config';
import { useApp } from '../../state/app';
import { Btn, Screen } from '../kit';
import { SupportLine } from './basic';

export function PartDone() {
  const { id } = useParams();
  const { store, env } = useApp();
  const p = id as PartId;
  if (!PART_IDS.includes(p)) return <Navigate to="/" replace />;
  const d = (q: PartId) => store.parts[q].plannedFor;
  const t = localDate(new Date());
  // After "Do it again" the next part may be done already, or its date may be past: never announce it (language review v5, no. 3).
  const old = (q: PartId) => isDone(store, q) || (d(q) ?? t) < t;
  let line = '';
  if (p === 'd1') line = modeOf(store) !== 'justThis' && old('d2') ? DONE.again : fmt(DONE[`d1_${modeOf(store)}`], { date: d('d2') ? fmtLong(d('d2') as string) : '' });
  if (p === 'd2') line = old('d3') ? DONE.again : d('d3') ? fmt(DONE.d2, { date: fmtLong(d('d3') as string) }) : DONE.d2_undated;
  if (p === 'd3') line = old('d5') ? DONE.again : old('d4') ? fmt(DONE.d4, { date: fmtLong(d('d5') as string) }) : d('d4') && d('d5') ? fmt(DONE.d3, { date: fmtLong(d('d4') as string), date2: fmtLong(d('d5') as string) }) : DONE.d3_undated;
  if (p === 'd4') line = old('d5') ? DONE.again : d('d5') ? fmt(DONE.d4, { date: fmtLong(d('d5') as string) }) : DONE.d4_undated;
  if (p === 'd5') line = DONE.d5;
  const f = env().flags;
  return (
    <Screen title={p === 'd1' ? DONE.headingFirstAid : fmt(DONE.headingPart, { part: PARTS[p].name })} kind="done">
      <p data-testid="done-line">{line}</p>
      {p === 'd5' ? <Link to="/summary">{DONE.summaryLink}</Link> : null}
      {p === 'd5' && showSupport(f) ? <SupportLine url={f.supportUrl} /> : null}
      <p>{T.numbersInLog}</p>
      <Btn kind="primary" to="/" testid="go-home">{T.goHome}</Btn>
    </Screen>
  );
}

export function CloseDone() {
  const { store, env } = useApp();
  const f = env().flags;
  const d4 = store.parts.d4.plannedFor, d5 = store.parts.d5.plannedFor;
  return (
    <Screen title={DONE.headingClose} kind="done">
      <p data-testid="done-line">{DONE.close}</p>
      {store.course.followUps === 'yes' && d4 && d5 ? <p>{fmt(DONE.close_followups, { date: fmtLong(d4), date2: fmtLong(d5) })}</p> : null}
      <p>{DONE.close_rest}</p>
      <Link to="/summary">{DONE.summaryLink}</Link>
      {showSupport(f) ? <SupportLine url={f.supportUrl} /> : null}
      <p>{T.numbersInLog}</p>
      <Btn kind="primary" to="/" testid="go-home">{T.goHome}</Btn>
    </Screen>
  );
}

export function DailyDone() {
  return (
    <Screen title={DONE.headingDaily} kind="done">
      <p data-testid="done-line">{DONE.daily}</p>
      <Btn kind="primary" to="/" testid="go-home">{T.goHome}</Btn>
    </Screen>
  );
}

export function KitDone() {
  return (
    <Screen title={DONE.headingKit} kind="kitDone">
      <p data-testid="done-line">{DONE.kit}</p>
      <Btn kind="primary" to="/" testid="go-home">{T.goHome}</Btn>
    </Screen>
  );
}

export function StepsDone() {
  const [q] = useSearchParams();
  const { store, update } = useApp();
  const nav = useNavigate();
  const line = q.get('line');
  // "Skip this step" on the five ticks: the part stays open, the person chooses what next (review O17, N14).
  if (line === 'skip') {
    const k = store.stepsBack.steps.length;
    return (
      <Screen title={DONE.headingSteps} kind="done">
        <p data-testid="done-line">{k < 3 ? SB.c4.skipped : SB.c4.skippedLast}</p>
        {k < 3 ? <Btn kind="primary" to={k === 0 ? '/steps' : `/step/${k}/next`} testid="plan-another">{SB.c4.another}</Btn> : null}
        <Btn kind="secondary" onClick={() => { update((s, e) => closeStepsBack(s, e)); nav('/steps/done?line=closed', { replace: true }); }} testid="close-steps">{SB.c4.close}</Btn>
        <Btn kind="quiet" to="/" testid="go-home">{T.goHome}</Btn>
      </Screen>
    );
  }
  const n = Number(q.get('n')) || store.stepsBack.steps.length;
  const st = store.stepsBack.steps[n - 1];
  let text = DONE.stepsNone;
  if (line === 'first' && st) text = fmt(DONE.stepsFirst, { date: fmtLong(st.plannedFor) });
  if (line === 'planned' && st) text = fmt(DONE.stepsPlanned, { n, date: fmtLong(st.plannedFor) });
  if (line === 'last') text = DONE.stepsLast;
  if (line === 'closed') text = DONE.stepsClosed;
  return (
    <Screen title={DONE.headingSteps} kind="done">
      <p data-testid="done-line">{text}</p>
      <Btn kind="primary" to="/" testid="go-home">{T.goHome}</Btn>
    </Screen>
  );
}
