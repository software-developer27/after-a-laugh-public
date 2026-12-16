// The practice screen: one step per screen, sticky header with Pause and Stop [LS §4.3], draft after every change.
import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { T } from '../../data/protocol';
import type { StepDef } from '../../data/protocol.types';
import { buildSteps } from '../../engine/flows';
import { ctxHeader, parseCtx, type Ctx } from '../../engine/context';
import {
  clearPause, commitStep, ensurePause, finishSitting, holdPause, leaveOpen, resumePause, setAnswers, setStepIndex, startSitting,
} from '../../engine/actions';
import { ms } from '../../engine/dates';
import { fmt } from '../../engine/text';
import { useApp } from '../../state/app';
import { Btn, Screen } from '../kit';
import { ChooseView, CustomView, KeepView, PlanView, RatingView, ReadView, TapView, WriteView, type SP } from './steps';

function finishLabel(c: Ctx): string {
  switch (c.kind) {
    case 'part': return c.part === 'd1' ? 'Finish first aid' : `Finish ${c.part === 'd2' ? 'check-in 1' : c.part === 'd3' ? 'check-in 2' : c.part === 'd4' ? 'follow-up 1' : 'follow-up 2'}`;
    case 'daily': return "Finish today's writing";
    case 'close': return 'Close the course for now';
    case 'kit': return 'Finish the kit';
    case 'card': return 'Finish this card';
    case 'stepsEdit': case 'stepsDate': return 'Save the step';
    default: return 'Finish for now';
  }
}

function fallback(c: Ctx): string {
  if (c.kind === 'part') return `/part/${c.part}`;
  if (c.kind === 'kit') return '/kit';
  return '/';
}

export function Sitting({ ctxKey, auto }: { ctxKey: string; auto?: boolean }) {
  const { store, update } = useApp();
  const nav = useNavigate();
  const ctx = parseCtx(ctxKey);
  const draft = store.drafts[ctxKey];
  const started = useRef(false);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (ctx && !draft && auto && !started.current) { started.current = true; update((s, e) => startSitting(s, ctx, {}, e)); }
  }, [ctx, draft, auto, update]);
  if (!ctx) return <Navigate to="/" replace />;
  // Started here but the draft is gone (finished in another copy, or no longer allowed): go back, never a blank page.
  if (!draft) return auto && !started.current ? null : <Navigate to={fallback(ctx)} replace />;

  const steps = buildSteps(ctx, store, draft.answers);
  const i = Math.max(0, Math.min(draft.stepIndex, steps.length - 1));
  const step = steps[i];
  const isLast = i === steps.length - 1;

  const finish = () => {
    let done: { route: string; next?: string } = { route: '#/' };
    update((s, e) => { const r = finishSitting(s, ctxKey, e); done = r.done; return r.store; });
    if (done.next) {
      const nc = parseCtx(done.next) as Ctx;
      update((s, e) => startSitting(s, nc, {}, e));
      nav(`/step/${(nc as { n: number }).n}/next`);
      return;
    }
    nav(done.route.replace(/^#/, ''));
  };
  const next = () => {
    const s1 = update((s, e) => commitStep(s, ctxKey, step, e));
    const d1 = s1.drafts[ctxKey];
    if (!d1) return;
    const after = buildSteps(ctx, s1, d1.answers);
    const at = after.findIndex((x) => x.id === step.id);
    const ni = (at >= 0 ? at : i) + 1;
    if (ni >= after.length) finish();
    else update((s, e) => setStepIndex(s, ctxKey, ni, e));
    window.scrollTo(0, 0);
  };
  const set = (patch: Record<string, string | null>) => update((s, e) => setAnswers(s, ctxKey, patch, e));
  const jump = (id: string) => {
    const k = steps.findIndex((x) => x.id === id);
    if (k >= 0) update((s, e) => setStepIndex(s, ctxKey, k, e));
  };
  const switchRoute = (to: 'letter' | 'check') => {
    const from = to === 'check' ? 'x4' : 'x5';
    const into = to === 'check' ? 'x5' : 'x4';
    update((s, e) => {
      const d = s.drafts[ctxKey];
      const moment = d.answers[`w:${from}.s1.a`] ?? '';
      let s2 = setAnswers(s, ctxKey, { route: to, [`w:${into}.s1.a`]: moment }, e);
      const list = buildSteps(ctx, s2, s2.drafts[ctxKey].answers);
      const k = list.findIndex((x) => x.id === `${into}.s1`);
      s2 = setStepIndex(s2, ctxKey, k >= 0 ? k + 1 : i, e);
      return s2;
    });
  };
  const back = () => update((s, e) => setStepIndex(s, ctxKey, i - 1, e));
  const pauseNow = () => { if (step.kind === 'pause') update((s, e) => holdPause(s, ctxKey, e)); setPaused(true); };
  const carryOn = () => { if (step.kind === 'pause') update((s, e) => resumePause(s, ctxKey, e)); setPaused(false); };
  const leave = () => { update((s, e) => leaveOpen(s, ctxKey, e)); nav('/'); };

  const nextTitle = steps[i + 1]?.title ?? '';
  const label = isLast ? finishLabel(ctx) : fmt(T.next, { title: nextTitle });
  const props: SP = { step, a: draft.answers, ctxKey, label, set, next, jump, switchRoute, finishNow: finish, nextId: steps[i + 1]?.id ?? null };

  const head = (
    <div className="runhead no-print">
      <div className="page flex-row items-center gap-2 py-2">
        <div className="flex-1 min-w-0">
          <p className="font-semibold truncate" data-testid="run-name">{ctxHeader(ctx)}</p>
          <p className="muted text-[0.9rem]" data-testid="step-count">{fmt(T.stepOf, { n: i + 1, total: steps.length })}</p>
        </div>
        <button type="button" className="btn btn-secondary px-3" style={{ minHeight: 44 }} onClick={pauseNow} data-testid="pause">{T.pause}</button>
        <button type="button" className="btn btn-secondary px-3" style={{ minHeight: 44 }} onClick={() => nav(`/stop?ctx=${encodeURIComponent(ctxKey)}`)} data-testid="stop">{T.stop}</button>
      </div>
    </div>
  );

  if (paused) {
    return (
      <Screen key="paused" title={T.paused.heading} kind="practice" head={head}>
        <Btn kind="primary" onClick={carryOn} testid="carry-on">{T.paused.carryOn}</Btn>
        <Btn kind="secondary" onClick={leave} testid="leave-open">{T.paused.leaveOpen}</Btn>
      </Screen>
    );
  }
  return (
    <Screen key={`${ctxKey}:${step.id}`} title={step.heading} kind={step.kind === 'pause' ? 'pause' : step.kind === 'rating' ? 'rating' : 'practice'} head={head}
      sub={step.kind === 'read' && step.sub ? step.sub : undefined}>
      <StepBody p={props} />
      {i > 0 && step.kind !== 'pause' ? <Btn kind="quiet" onClick={back} testid="back">{T.back}</Btn> : null}
    </Screen>
  );
}

function StepBody({ p }: { p: SP }) {
  const s: StepDef = p.step;
  switch (s.kind) {
    case 'read': return <ReadView {...p} step={s} />;
    case 'write': return <WriteView {...p} step={s} />;
    case 'keep': return <KeepView {...p} step={s} />;
    case 'choose': return <ChooseView {...p} step={s} />;
    case 'rating': return <RatingView {...p} step={s} />;
    case 'tapArea': return <TapView {...p} step={s} />;
    case 'plan': return <PlanView {...p} step={s} />;
    case 'custom': return <CustomView {...p} step={s} />;
    case 'pause': return <PauseView ctxKey={p.ctxKey} next={p.next} text={s.text} />;
  }
}

/** The 20-second pause: no countdown number, no footer (R35). */
function PauseView({ ctxKey, next, text }: { ctxKey: string; next: () => void; text: string }) {
  const { store, update } = useApp();
  const d = store.drafts[ctxKey];
  useEffect(() => { update((s, e) => ensurePause(s, ctxKey, e)); }, [ctxKey, update]);
  const end = d?.pauseEndsAt;
  useEffect(() => {
    if (!end) return;
    const go = () => { update((s) => clearPause(s, ctxKey)); next(); };
    const left = ms(end) - Date.now();
    if (left <= 0) { go(); return; }
    const t = setTimeout(go, left);
    const onVis = () => { if (document.visibilityState === 'visible' && ms(end) <= Date.now()) go(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', onVis); };
  }, [end]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="flex flex-col gap-6" data-testid="pause-step">
      <p className="text-[1.08rem]">{text}</p>
      <Btn kind="quiet" onClick={() => { update((s) => clearPause(s, ctxKey)); next(); }} testid="skip-wait">{T.pauseStep.skip}</Btn>
    </div>
  );
}
