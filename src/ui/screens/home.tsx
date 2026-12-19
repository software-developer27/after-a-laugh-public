// Home: the one next thing (spec §2.1), the Steps back card, quiet close, tools, at most one notice.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HOME, PARTS, SB, T, TH_LEAD } from '../../data/protocol';
import { homeModel, type Main } from '../../engine/home';
import { parseCtx, type Ctx } from '../../engine/context';
import { discardDraft, logStep, markStepStuck, patchReminders, restoreFrom, skipPart, stampExport, startSitting, switchMode } from '../../engine/actions';
import { exportBackup, backupFileName } from '../../engine/backup';
import { fmtLong, isoLocal, localDate } from '../../engine/dates';
import { fmt, cap, inline } from '../../engine/text';
import type { PartId, Store } from '../../storage/schema';
import { download, useApp } from '../../state/app';
import { Btn, Screen, UndoBar } from '../kit';

export function runRoute(c: Ctx): string {
  switch (c.kind) {
    case 'part': return `/part/${c.part}/run`;
    case 'daily': return '/write';
    case 'close': return '/close';
    case 'kit': return '/kit/run';
    case 'card': return `/card/${c.card}`;
    case 'stepsFirst': return '/steps';
    case 'stepsCheck': return `/step/${c.n}/check`;
    case 'stepsNext': return `/step/${c.n}/next`;
    case 'stepsEdit': return `/step/${c.n}/edit`;
    case 'stepsDate': return `/step/${c.n}/date`;
    case 'stepsWrite': return `/step/${c.n}/write`;
  }
}

export function useExport() {
  const { update } = useApp();
  // The file carries its own export time, so a restored backup does not ask for a backup straight away (review N20).
  return () => update((s, e) => {
    const x = stampExport(s, e);
    download(backupFileName(e.now), exportBackup(x, e.now), 'application/json');
    return x;
  });
}

export function Home() {
  const { store, update, env, device } = useApp();
  const nav = useNavigate();
  const m = homeModel(store, env(), device);
  const [session, setSession] = useState<Main | null>(() => (m.main.kind === 'gentle' || m.main.kind === 'stuck' ? m.main : null));
  const [undo, setUndo] = useState<{ before: Store; after: Store } | null>(null);
  const exp = useExport();
  useEffect(() => {
    const t = localDate(new Date());
    if (session?.kind === 'gentle') update((s) => patchReminders(s, { gentleReturnShownOn: t }));
    if (session?.kind === 'stuck') update((s) => patchReminders(s, { stuckHelpShownOn: t }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (m.main.kind === 'redirect') { setTimeout(() => nav('/welcome', { replace: true }), 0); return null; }
  const main = session ?? m.main;
  const startD1 = () => { update((s, e) => (s.drafts['part:d1'] ? s : startSitting(s, { kind: 'part', part: 'd1' }, {}, e))); nav('/part/d1/run'); };
  const carry = (key: string) => { const c = parseCtx(key) as Ctx; update((s, e) => startSitting(s, c, {}, e)); nav(runRoute(c)); };
  const shorter = (p: PartId) => { update((s, e) => startSitting(s, { kind: 'part', part: p }, { fresh: true, shorter: true }, e)); nav(`/part/${p}/run`); };
  const stopDaily = () => { const before = store; const after = update((s, e) => switchMode(s, 'checkins', e).store); setUndo({ before, after }); };

  return (
    <Screen title={HOME.heading} kind="home">
      {undo ? <UndoBar text={T.dailyStopped} onUndo={() => { update((s) => restoreFrom(s, undo.before, undo.after)); setUndo(null); }} onDone={() => setUndo(null)} /> : null}
      <section className="card" data-testid="home-main" data-state={session ? (session.kind === 'gentle' ? 'H5' : 'H6') : m.state}>
        <MainCard main={main} startD1={startD1} carry={carry} shorter={shorter} stopDaily={stopDaily}
          dismiss={() => setSession(null)} skipStuck={(key, part) => { update((s, e) => (part ? skipPart(s, part, e) : discardDraft(s, key, e))); setSession(null); }} />
      </section>
      {m.steps ? <StepsCard /> : null}
      {m.showClose ? <Btn kind="quiet" to="/close" testid="close-course">{HOME.closeCourse}</Btn> : null}
      {m.notice === 'backup' ? (
        <section className="card-soft" data-testid="notice-backup">
          <p>{HOME.backup}</p>
          {device.iosSafari ? <p>{HOME.backupIphone}</p> : null}
          <Btn kind="secondary" onClick={exp}>{HOME.exportBackup}</Btn>
          <Btn kind="quiet" onClick={() => update((s, e) => patchReminders(s, { backupSnoozedAt: isoLocal(e.now) }))}>{HOME.notNow}</Btn>
        </section>
      ) : m.notice === 'tip' ? (
        <section className="card-soft" data-testid="notice-tip">
          <p>{HOME.tip}</p>
          <Btn kind="quiet" onClick={() => update((s) => patchReminders(s, { homeScreenTipShown: true }))}>{HOME.gotIt}</Btn>
        </section>
      ) : null}
      <nav aria-label="Tools" className="flex flex-col">
        <ul className="flex flex-col gap-1">
          {m.tools ? (
            <>
              <li><Link className="btn-quiet inline-flex items-center" to="/kit">{HOME.tools.kit}</Link></li>
              <li><Link className="btn-quiet inline-flex items-center" to="/gathering">{HOME.tools.gathering}</Link></li>
              <li><Link className="btn-quiet inline-flex items-center" to="/ways">{HOME.tools.ways}</Link></li>
              <li><Link className="btn-quiet inline-flex items-center" to="/shelf">{HOME.tools.shelf}</Link></li>
              {env().flags.stepsBack && store.stepsBack.status !== 'notStarted' && store.stepsBack.status !== 'declined' ? <li><Link className="btn-quiet inline-flex items-center" to="/course?focus=steps">{HOME.tools.steps}</Link></li> : null}
            </>
          ) : null}
          {/* Course and Your log stay reachable from consent on, also after first aid was skipped (review U4, O10). */}
          {m.tools || m.courseAndLog ? (
            <>
              <li><Link className="btn-quiet inline-flex items-center" to="/log">{HOME.tools.log}</Link></li>
              <li><Link className="btn-quiet inline-flex items-center" to="/course">{HOME.tools.course}</Link></li>
            </>
          ) : null}
          <li><Link className="btn-quiet inline-flex items-center" to="/settings">{HOME.tools.settings}</Link></li>
          <li><Link className="btn-quiet inline-flex items-center" to="/about">{HOME.tools.about}</Link></li>
        </ul>
      </nav>
    </Screen>
  );
}

function MainCard({ main, startD1, carry, shorter, stopDaily, dismiss, skipStuck }: {
  main: Main; startD1: () => void; carry: (k: string) => void; shorter: (p: PartId) => void; stopDaily: () => void;
  dismiss: () => void; skipStuck: (key: string, part: PartId | null) => void;
}) {
  const { store, update } = useApp();
  const nav = useNavigate();
  const sug = homeModel(store, useApp().env(), useApp().device).suggestion;
  const suggestion = sug ? (
    <p className="flex flex-wrap items-center gap-x-2" data-testid="suggestion">
      <span>{fmt(HOME.suggestion, { title: sug.title, length: sug.minutes === 1 ? HOME.minute : fmt(HOME.minutes, { n: sug.minutes }) })} {sug.type === 'readingPage' ? TH_LEAD : sug.line}</span>
      <Link to={`/card/${sug.id}`}>{HOME.open}</Link>
    </p>
  ) : null;
  switch (main.kind) {
    case 'start': {
      const p = PARTS[main.part];
      if (main.part === 'd1') return <Btn kind="primary" onClick={startD1} testid="home-primary">{fmt(HOME.startPart, { part: p.lower, n: p.minutes })}</Btn>;
      return <Btn kind="primary" to={`/part/${main.part}`} testid="home-primary">{fmt(HOME.startPart, { part: p.lower, n: p.minutes })}</Btn>;
    }
    case 'carry': return <Btn kind="primary" onClick={() => carry(main.key)} testid="home-primary">{main.key === 'close' ? HOME.carryOnClose : fmt(HOME.carryOn, { name: main.name })}</Btn>;
    case 'gentle': {
      const part = main.part ? PARTS[main.part].lower : '';
      return (
        <>
          <p>{main.part ? fmt(HOME.gentle, { part }) : HOME.gentleStep}</p>
          {main.part ? <Btn kind="primary" to={`/part/${main.part}`} testid="home-primary">{fmt(HOME.gentleStart, { part })}</Btn> : <Btn kind="primary" to={`/step/${main.stepN}`}>{HOME.steps.logNow}</Btn>}
          {main.part ? <Btn kind="quiet" onClick={() => shorter(main.part as PartId)}>{`${HOME.shorter} (about ${PARTS[main.part].shorterMinutes} minutes)`}</Btn> : null}
          <Btn kind="secondary" to="/kit">{HOME.beginKit}</Btn>
          <Btn kind="quiet" onClick={dismiss}>{HOME.notToday}</Btn>
        </>
      );
    }
    case 'stuck': return (
      <>
        <p>{main.key === 'close' ? HOME.stuckClose : fmt(HOME.stuck, { name: main.name })}</p>
        <Btn kind="primary" onClick={() => carry(main.key)} testid="home-primary">{HOME.carry}</Btn>
        {main.part ? <Btn kind="secondary" onClick={() => shorter(main.part as PartId)}>{HOME.shorter}</Btn> : null}
        <Btn kind="quiet" onClick={() => skipStuck(main.key, main.part)}>{HOME.skipOne}</Btn>
      </>
    );
    case 'stepStuck': return (
      <>
        <p>{SB.c4.stuck}</p>
        {/* R24: the offer stays until one of these is chosen (review U8, O15). */}
        <Btn kind="secondary" onClick={() => { update((s) => markStepStuck(s, main.n)); nav(`/step/${main.n}/edit`); }}>{SB.c4.smaller}</Btn>
        <Btn kind="secondary" onClick={() => { update((s) => markStepStuck(s, main.n)); nav(`/step/${main.n}/write`); }}>{SB.c4.writeInstead}</Btn>
        <Btn kind="quiet" onClick={() => { update((s, e) => markStepStuck(logStep(s, main.n, 'skipped', e), main.n)); nav(`/step/${main.n}?after=skipped`); }}>{SB.c4.skip}</Btn>
      </>
    );
    case 'daily': return (
      <>
        <Btn kind="primary" to="/write" testid="home-primary">{HOME.write}</Btn>
        <p className="muted">{fmt(HOME.focus, { focus: main.focus })}</p>
        <Btn kind="quiet" onClick={stopDaily} testid="stop-daily">{HOME.stopDaily}</Btn>
      </>
    );
    case 'next': {
      const p = PARTS[main.part];
      return (
        <>
          <p className="text-[1.08rem] font-semibold">{main.ready || !main.date ? fmt(HOME.nextReady, { part: p.lower }) : fmt(HOME.nextOn, { part: p.lower, date: fmtLong(main.date) })}</p>
          <Btn kind="secondary" to={`/part/${main.part}`} testid="open-now">{HOME.openNow}</Btn>
          <Btn kind="quiet" to={`/plan/${main.part}`}>{HOME.changeDate}</Btn>
          {suggestion}
        </>
      );
    }
    case 'undated': {
      const p = PARTS[main.part];
      return (
        <>
          <p className="text-[1.08rem]">{fmt(HOME.undated, { Part: cap(p.lower) })}</p>
          <Btn kind="secondary" to={`/part/${main.part}`}>{fmt(HOME.startPartPlain, { part: p.lower })}</Btn>
          <Btn kind="quiet" to={`/plan/${main.part}`}>{HOME.setDate}</Btn>
          {suggestion}
        </>
      );
    }
    case 'closed': return <p>{HOME.closed}</p>;
    case 'done': return <p>{HOME.courseDone}</p>;
    default: return null;
  }
}

function StepsCard() {
  const { store, update, env } = useApp();
  const nav = useNavigate();
  const c = homeModel(store, env()).steps;
  if (!c) return null;
  const log = (n: number, o: 'did' | 'part' | 'notYet' | 'skipped') => { update((s, e) => logStep(s, n, o, e)); nav(`/step/${n}?after=${o}`); };
  return (
    <section className="card" data-testid="steps-card" data-kind={c.kind}>
      {c.kind === 'first' ? (<><p className="font-semibold">{HOME.steps.first}</p><Btn kind="secondary" to="/steps">{HOME.steps.start}</Btn></>) : null}
      {c.kind === 'planned' ? (<>
        <p>{fmt(HOME.steps.planned, { what: inline(c.step.what), date: fmtLong(c.step.plannedFor) })}</p>
        <Btn kind="quiet" to={`/step/${c.n}`}>{HOME.steps.logNow}</Btn>
        <Btn kind="quiet" to={`/step/${c.n}/edit`}>{HOME.steps.change}</Btn>
      </>) : null}
      {c.kind === 'due' ? (<>
        <p>{fmt(HOME.steps.due, { what: inline(c.step.what) })}</p>
        <div className="grid grid-cols-2 gap-2">
          <Btn kind="secondary" onClick={() => log(c.n, 'did')}>{SB.c4.did}</Btn>
          <Btn kind="secondary" onClick={() => log(c.n, 'part')}>{SB.c4.part}</Btn>
          <Btn kind="secondary" onClick={() => log(c.n, 'notYet')}>{SB.c4.notYet}</Btn>
          <Btn kind="secondary" onClick={() => log(c.n, 'skipped')}>{SB.c4.skip}</Btn>
        </div>
      </>) : null}
      {c.kind === 'compare' ? (<><p className="font-semibold">{HOME.steps.compare}</p><Btn kind="secondary" to={`/step/${c.n}/check`}>{HOME.steps.start}</Btn></>) : null}
      {c.kind === 'next' ? (<><p className="font-semibold">{HOME.steps.next}</p><Btn kind="secondary" to={`/step/${c.n}/next`}>{HOME.steps.start}</Btn></>) : null}
      {c.kind === 'quiet' ? <Btn kind="quiet" to={`/step/${c.n}`}>{HOME.steps.whenYouLike}</Btn> : null}
    </section>
  );
}
