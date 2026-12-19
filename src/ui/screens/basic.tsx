// Welcome, Entry (S1), Check first (S2), Stop (S4), Settle (S5), About (S8), Damaged data, Not found.
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ABOUT, CHECK_FIRST, CRISIS, NOT_FOUND, RECOVER, SETTINGS, SETTLE_LINES, SOURCES, SUPPORT_LINE, T } from '../../data/protocol';
import { giveConsent, setSettings, startSitting, stopSitting } from '../../engine/actions';
import { COUNT_WORDS, countsOn } from '../../engine/counts';
import { REGIONS } from '../../storage/schema';
import { fmt } from '../../engine/text';
import { fmtDay } from '../../engine/dates';
import { BUILD_DATE, COUNTS, VERSION, showSupport } from '../../config';
import { download, useApp } from '../../state/app';
import { Btn, Screen, Segmented, Segs, Tick } from '../kit';

export function Welcome() {
  const { store, update } = useApp();
  return (
    <Screen title={T.welcome.heading} kind="welcome" sub={T.welcome.line}>
      <p>{T.welcome.body}</p>
      {COUNTS ? (
        <div className="card-soft" data-testid="counts-line">
          <p>
            {countsOn(store) ? T.counts.on : T.counts.off}{' '}
            <button type="button" className="link-button" onClick={() => update((s) => setSettings(s, { counts: !countsOn(s) }))} data-testid="counts-toggle">
              {countsOn(store) ? T.counts.turnOff : T.counts.turnOn}
            </button>
          </p>
        </div>
      ) : <p className="card-soft">{T.welcome.d2}</p>}
      <Btn kind="primary" to="/entry" testid="welcome-start">{T.welcome.start}</Btn>
      <Btn kind="quiet" to="/about">{T.welcome.about}</Btn>
    </Screen>
  );
}

export function Entry() {
  const { store, update } = useApp();
  const nav = useNavigate();
  const [t, setT] = useState([false, false, false]);
  const all = t.every(Boolean) || !!store.consent;
  const start = () => {
    update((s, e) => {
      let x = giveConsent(s, e);
      if (x.parts.d1.status === 'notStarted' && !x.drafts['part:d1']) x = startSitting(x, { kind: 'part', part: 'd1' }, {}, e);
      return x;
    });
    nav(store.parts.d1.status === 'notStarted' ? '/part/d1/run' : '/');
  };
  return (
    <Screen title={T.entry.heading} kind="entry">
      <div className="flex flex-col gap-2">
        {T.entry.ticks.map((x, i) => <Tick key={x} checked={t[i]} onChange={(v) => setT(t.map((y, j) => (j === i ? v : y)))} testid={`entry-tick-${i}`}>{x}</Tick>)}
      </div>
      <Link to="/check-first">{T.entry.checkFirst}</Link>
      {/* Optional: the right emergency and support numbers from the first screen on (owner decision A, 2026-12-15). */}
      <div className="flex flex-col gap-2" data-testid="entry-region">
        <Segmented label={T.entry.region} value={store.settings.region} onPick={(r) => update((s) => setSettings(s, { region: r }))}
          opts={REGIONS.map((r) => [r, SETTINGS.regions[r]])} />
        <p className="muted">{SETTINGS.regionNote}</p>
      </div>
      <Btn kind="primary" disabled={!all} onClick={start} testid="entry-start">{T.entry.start}</Btn>
      {!all ? <p className="muted">{T.entry.hint}</p> : null}
      <Btn kind="quiet" to="/welcome">{T.entry.notNow}</Btn>
    </Screen>
  );
}

export function CheckFirst() {
  const { store } = useApp();
  const nav = useNavigate();
  const back = () => (((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0 ? nav(-1) : nav(store.consent ? '/' : '/welcome', { replace: true }));
  return (
    <Screen title={CHECK_FIRST.heading} kind="checkFirst">
      <ul className="flex flex-col gap-3 list-disc pl-5">
        {CHECK_FIRST.items.map((x, i) => (
          <li key={x}>
            {x}
            {i === 0 ? <div className="card-soft mt-2" data-testid="crisis-inline">{CRISIS[store.settings.region].map((l, k) => <p key={k}><Segs segs={l} /></p>)}</div> : null}
          </li>
        ))}
      </ul>
      <p className="muted">{CHECK_FIRST.closing}</p>
      <Btn kind="secondary" onClick={back}>{CHECK_FIRST.back}</Btn>
    </Screen>
  );
}

export function StopQ() {
  const { update } = useApp();
  const nav = useNavigate();
  const [q] = useSearchParams();
  const ctx = q.get('ctx') ?? '';
  const go = (reason: 'justStopping' | 'tooMuch' | 'unwell' | 'skip') => {
    update((s, e) => stopSitting(s, ctx, reason, e));
    nav(reason === 'tooMuch' || reason === 'unwell' ? '/settle' : '/', { replace: true });
  };
  return (
    <Screen title={T.stopQ.heading} kind="stop" sub={T.stopQ.sub}>
      <Btn kind="secondary" onClick={() => go('justStopping')} testid="stop-just">{T.stopQ.justStopping}</Btn>
      <Btn kind="secondary" onClick={() => go('tooMuch')} testid="stop-toomuch">{T.stopQ.tooMuch}</Btn>
      <Btn kind="secondary" onClick={() => go('unwell')} testid="stop-unwell">{T.stopQ.unwell}</Btn>
      <Btn kind="quiet" onClick={() => go('skip')}>{T.stopQ.skip}</Btn>
    </Screen>
  );
}

export function Settle() {
  const { store } = useApp();
  return (
    <Screen title={T.settle.heading} kind="settle">
      <p>{T.settle.body}</p>
      <div className="card-soft flex flex-col gap-2" data-testid="settle-lines">
        {SETTLE_LINES[store.settings.region].map((l, i) => <p key={i}><Segs segs={l} /></p>)}
        {store.settings.region === 'unset' ? <Link to="/settings?focus=region">{T.setRegion}</Link> : null}
      </div>
      <p>{T.settle.last}</p>
      <Btn kind="secondary" to="/" testid="settle-home">{T.settle.home}</Btn>
    </Screen>
  );
}

export function About() {
  const { env } = useApp();
  const f = env().flags;
  return (
    <Screen title={ABOUT.heading} kind="about">
      <section className="flex flex-col gap-2"><h2>{ABOUT.whatH}</h2><p>{ABOUT.what}</p></section>
      <section className="flex flex-col gap-2"><h2>{ABOUT.howH}</h2><p>{[ABOUT.how, f.stepsBack ? ABOUT.howSteps : '', ABOUT.howEnd].filter(Boolean).join(' ')}</p></section>
      <section className="flex flex-col gap-2"><h2>{ABOUT.forH}</h2><p>{ABOUT.for}</p></section>
      <section className="flex flex-col gap-2">
        <h2>{ABOUT.notForH}</h2><p>{ABOUT.notFor} <Link to="/check-first">{ABOUT.checkFirst}</Link></p>
        <p>{ABOUT.routes}</p><p>{ABOUT.talk}</p>
      </section>
      <section className="flex flex-col gap-2"><h2>{ABOUT.evidenceH}</h2><p data-testid="evidence">{f.stepsBack ? ABOUT.evidenceWithSteps : ABOUT.evidenceNoSteps}</p></section>
      <section className="flex flex-col gap-2">
        <h2>{ABOUT.sourcesH}</h2>
        <ul className="flex flex-col gap-1">{SOURCES.map((s) => <li key={s.id}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></li>)}</ul>
      </section>
      <section className="flex flex-col gap-2"><h2>{ABOUT.privacyH}</h2><p data-testid="about-privacy">{COUNTS ? ABOUT.privacyCounts : ABOUT.privacy}</p></section>
      {COUNTS ? (
        <section className="flex flex-col gap-2" data-testid="about-words">
          <h2>{ABOUT.wordsH}</h2>
          <ul className="flex flex-col gap-1">
            {COUNT_WORDS.filter((w) => w !== 'steps' || f.stepsBack).map((w) => <li key={w}><code>{w}</code>: {ABOUT.words[w]}</li>)}
          </ul>
          <p className="muted">{ABOUT.wordsNote}</p>
        </section>
      ) : null}
      <section className="flex flex-col gap-2"><h2>{ABOUT.creditsH}</h2><p>{ABOUT.credits}</p></section>
      {showSupport(f) ? <SupportLine url={f.supportUrl} /> : null}
      <p className="muted text-sm">{fmt(ABOUT.version, { version: VERSION, date: BUILD_DATE ? fmtDay(BUILD_DATE) : 'locally' })}</p>
    </Screen>
  );
}

export function SupportLine({ url }: { url: string }) {
  return (
    <section className="flex flex-col gap-2" data-testid="support">
      <h2>{ABOUT.supportH}</h2>
      <p>{SUPPORT_LINE.before}<a href={url} target="_blank" rel="noopener noreferrer">{SUPPORT_LINE.link}</a></p>
    </section>
  );
}

export function Recover() {
  const { raw, resetDamaged } = useApp();
  const nav = useNavigate();
  const [sure, setSure] = useState(false);
  const getRaw = () => download(`after-the-laugh-raw-${new Date().toISOString().slice(0, 10)}.txt`, raw ?? '', 'text/plain');
  return (
    <Screen title={RECOVER.heading} kind="recover">
      <p>{RECOVER.body}</p>
      <Btn kind="primary" onClick={getRaw} testid="recover-download">{RECOVER.download}</Btn>
      {/* Start fresh deletes the saved data, so it asks once (review N19). */}
      {!sure ? <Btn kind="secondary" onClick={() => setSure(true)} testid="recover-fresh">{RECOVER.fresh}</Btn> : (
        <div className="card-soft" role="alert">
          <p>{RECOVER.confirm}</p>
          <Btn kind="secondary" onClick={getRaw}>{RECOVER.download}</Btn>
          <Btn kind="secondary" onClick={() => { resetDamaged(); nav('/welcome', { replace: true }); }} testid="recover-fresh-yes">{RECOVER.fresh}</Btn>
          <Btn kind="quiet" onClick={() => setSure(false)}>{RECOVER.cancel}</Btn>
        </div>
      )}
      <Btn kind="quiet" onClick={() => location.reload()}>{RECOVER.retry}</Btn>
    </Screen>
  );
}

export function NotFound() {
  return (<Screen title={NOT_FOUND.heading} kind="home"><Btn kind="primary" to="/">{NOT_FOUND.home}</Btn></Screen>);
}
