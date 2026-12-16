// Course overview, part intro (step card), how you're going on (GO), and the plan screen.
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CHOICES, CHOICE_TEXT, COURSE, DONE, GO, INTRO, MODES, PARTS, PLAN, ROUTE, T } from '../../data/protocol';
import { PART_IDS, type Mode, type PartId, type Store } from '../../storage/schema';
import { mode as modeOf, inFortnight, isDone, closedOut, nextPart, partOrCloseFinishedToday, today, isReady } from '../../engine/schedule';
import { earlierOpen } from '../../engine/guards';
import { restoreFrom, skipPart, startSitting, switchMode } from '../../engine/actions';
import { addDays, dateOf, fmtLong, fmtShort } from '../../engine/dates';
import { fmt, cap } from '../../engine/text';
import type { PlanTarget } from '../../data/protocol.types';
import { useApp } from '../../state/app';
import { Btn, Screen, UndoBar, radio, radioKeys } from '../kit';
import { PlanForm } from '../run/PlanForm';

export function optionName(s: Store, p: PartId): string | null {
  const at = [...s.parts[p].attempts].reverse().find((a) => a.finishedAt);
  if (!at) return null;
  if (at.choice) return CHOICE_TEXT[at.choice].logName;
  if (at.route) return ROUTE[at.route].label.toLowerCase();
  return null;
}

export function statusWord(s: Store, p: PartId, t: string): string {
  const r = s.parts[p];
  if (r.status === 'finished') {
    const at = [...r.attempts].reverse().find((a) => a.finishedAt);
    const opt = optionName(s, p);
    const d = at?.finishedAt ? fmtShort(dateOf(at.finishedAt)) : '';
    return opt ? fmt(COURSE.status.doneWith, { date: d, option: opt }) : fmt(COURSE.status.done, { date: d });
  }
  if (r.status === 'skipped') return COURSE.status.skipped;
  if (s.drafts[`part:${p}`] || r.status === 'leftOpen' || r.status === 'inProgress') return COURSE.status.leftOpen;
  if (closedOut(s, p)) return COURSE.status.notDone;
  if (!r.plannedFor) return p === 'd1' ? COURSE.status.ready : COURSE.status.whenever;
  return isReady(s, p, t) ? COURSE.status.ready : fmt(COURSE.status.opens, { date: fmtShort(r.plannedFor) });
}

export function Course() {
  const { store, update, env } = useApp();
  const nav = useNavigate();
  const [undo, setUndo] = useState<{ before: Store; after: Store } | null>(null);
  const t = today(new Date());
  const m = modeOf(store);
  const f = env().flags;
  const d1Open = store.parts.d1.status === 'finished' || store.parts.d1.status === 'leftOpen';
  const sb = store.stepsBack;
  const sbStatus = sb.status === 'closed' ? (sb.steps.length < 3 ? COURSE.stepsStatus.openAgain : fmt(COURSE.stepsStatus.closed, { date: fmtShort(dateOf(sb.closedAt as string)) }))
    : sb.steps.length ? fmt(COURSE.stepsStatus.step, { n: sb.steps.length, date: fmtShort(sb.steps[sb.steps.length - 1].plannedFor) })
      : COURSE.stepsStatus.notStarted;
  // Opening a screen never changes anything; the part opens again only when a new step is saved (review O9).
  const stepsFull = sb.status === 'closed' && sb.steps.length >= 3;
  const openSteps = () => {
    const last = sb.steps[sb.steps.length - 1];
    if (!last) nav('/steps');
    else if (sb.status === 'closed') nav(`/step/${last.n}/next`);
    else nav(`/step/${last.n}`);
  };
  // ?focus=steps from Home: bring the Getting back to things row into view and focus it (review U14).
  const [q] = useSearchParams();
  useEffect(() => {
    if (q.get('focus') !== 'steps') return;
    const el = document.getElementById('steps');
    if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); }
  }, [q]);
  return (
    <Screen title={COURSE.heading} kind="course">
      {undo ? <UndoBar text={T.dailyStopped} onUndo={() => { update((s) => restoreFrom(s, undo.before, undo.after)); setUndo(null); }} onDone={() => setUndo(null)} /> : null}
      {store.course.closedAt ? <p data-testid="course-closed">{DONE.close}</p> : store.goOn ? (
        <p className="flex flex-wrap gap-x-2 items-center">
          <span>{fmt(COURSE.goOn, { mode: fmt(MODES[m].course, { date: store.goOn.dailyTo ? fmtLong(store.goOn.dailyTo) : '' }) })}</span>
          <Link to="/go-on">{COURSE.change}</Link>
        </p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {PART_IDS.map((p) => (
          <li key={p}>
            <Link to={`/part/${p}`} className="card no-underline" style={{ color: 'var(--ink)', textDecoration: 'none' }} data-testid={`course-${p}`}>
              <span className="row-split"><span className="font-semibold">{PARTS[p].name}</span><span className="muted text-right ml-auto">{statusWord(store, p, t)}</span></span>
              <span>{PARTS[p].line}</span>
              <span className="muted text-[0.94rem]">{PARTS[p].length}</span>
            </Link>
          </li>
        ))}
      </ul>
      {m === 'checkinsDaily' && inFortnight(store, store.goOn?.dailyTo ?? t) && (store.goOn?.dailyTo ?? '') >= t ? (
        <div className="card flex-row flex-wrap items-center justify-between">
          <span>{fmt(COURSE.daily, { date: fmtLong(store.goOn?.dailyTo as string) })}</span>
          <Btn kind="quiet" onClick={() => { const before = store; const after = update((s, e) => switchMode(s, 'checkins', e).store); setUndo({ before, after }); }}>{COURSE.dailyStop}</Btn>
        </div>
      ) : null}
      {d1Open && !store.course.closedAt ? (
        <Link to="/close" className="card" style={{ color: 'var(--ink)', textDecoration: 'none' }}>
          <span className="font-semibold">{COURSE.close}</span><span>{COURSE.closeLine}</span>
        </Link>
      ) : null}
      {f.stepsBack && d1Open ? (stepsFull ? (
        <div id="steps" tabIndex={-1} className="card" data-testid="course-steps">
          <span className="row-split"><span className="font-semibold">{COURSE.steps}</span><span className="muted ml-auto">{sbStatus}</span></span>
          <span>{COURSE.stepsLine}</span>
        </div>
      ) : (
        <button type="button" id="steps" className="card text-left" onClick={openSteps} data-testid="course-steps">
          <span className="row-split"><span className="font-semibold">{COURSE.steps}</span><span className="muted ml-auto">{sbStatus}</span></span>
          <span>{COURSE.stepsLine}</span>
        </button>
      )) : null}
    </Screen>
  );
}

export function PartIntro() {
  const { id } = useParams();
  const p = id as PartId;
  const { store, update } = useApp();
  const nav = useNavigate();
  const [ask, setAsk] = useState<null | { kind: 'limit' | 'earlier'; go: () => void }>(null);
  const [undo, setUndo] = useState<{ before: Store; after: Store } | null>(null);
  if (!PART_IDS.includes(p)) return <Navigate to="/course" replace />;
  const info = PARTS[p];
  const r = store.parts[p];
  const t = today(new Date());
  const draft = store.drafts[`part:${p}`];
  const done = r.status === 'finished';
  const start = (o: { fresh?: boolean; shorter?: boolean }) => {
    const go = () => { update((s, e) => startSitting(s, { kind: 'part', part: p }, o, e)); nav(`/part/${p}/run`); };
    const earlier = earlierOpen(store, p);
    const limit = !draft && partOrCloseFinishedToday(store, t);
    if (earlier && !draft && !ask) { setAsk({ kind: 'earlier', go }); return; }
    if (limit && ask?.kind !== 'limit') { setAsk({ kind: 'limit', go }); return; }
    go();
  };
  const earlier = earlierOpen(store, p);
  const lastDone = [...r.attempts].reverse().find((a) => a.finishedAt);
  const rs = lastDone ? store.ratings.filter((x) => x.context.kind === 'part' && x.context.attemptId === lastDone.id) : [];
  const val = (m: string, mo: string) => rs.find((x) => x.measure === m && x.moment === mo)?.value;
  const shown = (v: unknown) => (v === undefined || v === null || v === 'skip' ? 'skipped' : String(v)); // review O19
  const kept = lastDone ? store.writings.filter((w) => w.context === `part:${p}:${lastDone.id}`) : [];
  return (
    <Screen title={info.name} kind="partIntro" sub={info.length}>
      {undo ? <UndoBar text={T.undoSkipped} onUndo={() => { update((s) => restoreFrom(s, undo.before, undo.after)); setUndo(null); }} onDone={() => setUndo(null)} /> : null}
      {done && lastDone?.finishedAt ? (
        <div className="card">
          <p>{fmt(INTRO.finishedOn, { date: fmtLong(dateOf(lastDone.finishedAt)) })}</p>
          {optionName(store, p) ? <p>{fmt(INTRO.optionPicked, { option: optionName(store, p) as string })}</p> : null}
          {val('M1', 'start') !== undefined || val('M1', 'end') !== undefined ? <p>{fmt(INTRO.sting, { a: shown(val('M1', 'start')), b: shown(val('M1', 'end')) })}</p> : null}
          {typeof val('M2', 'once') === 'number' ? <p>{fmt(INTRO.replay, { n: String(val('M2', 'once')) })}</p> : null}
          {kept.length ? <><p className="font-semibold">{INTRO.keptWriting}</p>{kept.map((w) => <div key={w.id} className="card-soft letter">{w.answers.map((x) => <p key={x.promptId}>{x.text}</p>)}</div>)}</> : null}
        </div>
      ) : null}
      {!done ? <p>{info.line}</p> : null}
      {p !== 'd1' && !done ? (
        <div className="flex flex-col gap-2">
          <p className="muted">{INTRO.options}</p>
          <ul className="flex flex-col gap-2">{CHOICES[p as 'd2'].map((o) => <li key={o} className="card-soft"><span className="font-semibold">{CHOICE_TEXT[o].label}</span><span>{CHOICE_TEXT[o].sub}</span></li>)}</ul>
        </div>
      ) : null}
      <p>{T.quietPlace}</p>
      {r.plannedFor && !done && r.status !== 'skipped' && !isReady(store, p, t) ? <p className="muted">{fmt(INTRO.opens, { date: fmtLong(r.plannedFor) })}</p> : null}
      {ask?.kind === 'earlier' && earlier ? (
        <div className="card-soft" role="status">
          <p>{fmt(T.earlierOpen.text, { earlier: PARTS[earlier].name })}</p>
          <Btn kind="primary" onClick={() => { const g = ask.go; setAsk({ kind: 'limit', go: g }); if (!partOrCloseFinishedToday(store, t)) g(); }}>{T.earlierOpen.yes}</Btn>
          <Btn kind="secondary" onClick={() => { setAsk(null); nav(`/part/${earlier}`); }}>{fmt(T.earlierOpen.go, { earlierLower: PARTS[earlier].lower })}</Btn>
        </div>
      ) : null}
      {ask?.kind === 'limit' ? (
        <div className="card-soft" role="status">
          <p>{T.softLimit.part}</p>
          <Btn kind="primary" onClick={ask.go} testid="start-anyway">{T.softLimit.partYes}</Btn>
        </div>
      ) : null}
      {!ask ? (
        draft ? (
          <>
            <Btn kind="primary" onClick={() => start({})} testid="intro-start">{fmt(INTRO.carryOn, { part: info.lower })}</Btn>
            <Btn kind="quiet" onClick={() => start({ fresh: true })}>{INTRO.fresh}</Btn>
          </>
        ) : done ? <Btn kind="secondary" onClick={() => start({ fresh: true })} testid="intro-again">{INTRO.again}</Btn>
          : r.status === 'skipped' ? <Btn kind="primary" onClick={() => start({ fresh: true })} testid="intro-start">{INTRO.anyway}</Btn>
            : <Btn kind="primary" onClick={() => start({})} testid="intro-start">{fmt(INTRO.start, { part: info.lower })}</Btn>
      ) : null}
      {!done ? <Btn kind="quiet" onClick={() => start({ fresh: true, shorter: true })} testid="intro-shorter">{fmt(INTRO.shorter, { n: info.shorterMinutes })}</Btn> : null}
      {!done && r.status !== 'skipped' ? <Btn kind="quiet" onClick={() => { const before = store; const after = update((s, e) => skipPart(s, p, e)); setUndo({ before, after }); }} testid="intro-skip">{INTRO.skip}</Btn> : null}
      {p !== 'd1' && !done && r.status !== 'skipped' ? <Btn kind="quiet" to={`/plan/${p}`}>{r.plannedFor ? INTRO.changeDate : INTRO.setDate}</Btn> : null}
    </Screen>
  );
}

export function GoOn() {
  const { store, update } = useApp();
  const nav = useNavigate();
  const [switched, setSwitched] = useState(false);
  const cur = modeOf(store);
  const pick = (m: Mode) => {
    if (m === cur) return;
    let next: string | null = null;
    update((s, e) => { const r = switchMode(s, m, e); next = r.next.plan; return r.store; });
    if (next) nav(`/plan/${next}`);
    else setSwitched(true);
  };
  return (
    <Screen title={GO.heading} kind="goOn">
      <div className="flex flex-col gap-2" role="radiogroup" aria-label={GO.heading} onKeyDown={radioKeys}>
        {(['checkins', 'checkinsDaily', 'justThis'] as Mode[]).map((m, i) => (
          <button key={m} type="button" className="choice" {...radio(m === cur, i, true)} onClick={() => pick(m)} data-testid={`mode-${m}`}>
            <span className="font-medium">{MODES[m].label}</span>
            <span className="sub">{MODES[m].sub}</span>
            {m === cur ? <span className="font-semibold">{GO.yourChoice}</span> : null}
          </button>
        ))}
      </div>
      {switched ? <p className="card-soft" role="status">{T.calendarUnchanged}</p> : <p className="muted">{T.calendarUnchanged}</p>}
      <Btn kind="secondary" to="/course">{COURSE.heading}</Btn>
    </Screen>
  );
}

export function PlanScreen() {
  const { target } = useParams();
  const [q] = useSearchParams();
  const nav = useNavigate();
  const { store } = useApp();
  let tg: PlanTarget | null = null;
  let heading = '';
  // The address is checked: a finished part is never planned, and ?part= must name a part still to do (review U3, O4).
  if (target && PART_IDS.includes(target as PartId) && !isDone(store, target as PartId)) { tg = { type: 'part', part: target as PartId }; heading = fmt(PLAN.x10.heading, { part: PARTS[target as PartId].lower }); }
  if (target === 'daily') {
    const asked = q.get('part') as PartId | null;
    const np = nextPart(store);
    const wp = asked && PART_IDS.includes(asked) && asked !== 'd1' && !isDone(store, asked) ? asked : np && np !== 'd1' ? np : null;
    tg = { type: 'daily', withPart: wp }; heading = PLAN.daily.heading;
  }
  if (target === 'followups') { tg = { type: 'followups' }; heading = PLAN.follow.heading; }
  if (!tg) return <Navigate to="/course" replace />;
  const preset = q.get('from') === 'tomorrow' ? addDays(today(new Date()), 1) : undefined;
  void cap;
  // Back to where the person came from; opened from a link with no history, go to Course instead of leaving the app.
  const back = () => ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0 ? nav(-1) : nav('/course', { replace: true });
  return (
    <Screen title={heading} kind="plan">
      <PlanForm key={`${target}:${tg.type === 'daily' ? tg.withPart : ''}`} target={tg} ctxKey="plan" presetDate={preset} onDone={back} />
      <p className="sr-only">{PLAN.saved}</p>
    </Screen>
  );
}
