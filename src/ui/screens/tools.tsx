// The kit, Pick your line, Before a gathering, the shelf, Ways, the step log, and sitting starts with soft limits.
import { useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CARDS, GATHERING, KIT, KIT_WHY, LAPSE_NOTE, LINE_TEXT, SB, SHELF, T, TH, WAYS, X6 } from '../../data/protocol';
import type { LineKind } from '../../storage/schema';
import { logStep, markStepStuck, notYetCount, saveLine, startSitting, closeStepsBack } from '../../engine/actions';
import { surprise } from '../../engine/shelf';
import { softLimit } from '../../engine/guards';
import { fmtLong, localDate } from '../../engine/dates';
import { fmt } from '../../engine/text';
import { useApp } from '../../state/app';
import { Btn, ChoiceList, Screen, TextField } from '../kit';
import { Sitting } from '../run/Run';

export function KitIntro() {
  const { store, update } = useApp();
  const nav = useNavigate();
  const [why, setWhy] = useState(false);
  const draft = store.drafts.kit;
  return (
    <Screen title={KIT.heading} kind="kitIntro">
      <Btn kind="quiet" onClick={() => setWhy(!why)}>{KIT_WHY}</Btn>
      {why ? <p className="card-soft">{LAPSE_NOTE}</p> : null}
      <Btn kind="primary" testid="kit-start" onClick={() => { update((s, e) => startSitting(s, { kind: 'kit' }, {}, e)); nav('/kit/run'); }}>
        {draft ? fmt(T.paused.carryOn, {}) : KIT.start}
      </Btn>
    </Screen>
  );
}

export function KitLine() {
  const { store, update } = useApp();
  const nav = useNavigate();
  const [q] = useSearchParams();
  const cur = store.chosenLine;
  const [v, setV] = useState<string>(cur?.source === 'x6' ? cur.kind : '');
  const [own, setOwn] = useState(cur?.kind === 'own' ? cur.text : '');
  const [saved, setSaved] = useState(false);
  const text = v === 'own' ? own : v === 'nothing' ? LINE_TEXT.nothing : v === 'later' ? `${LINE_TEXT.laterPrefix}${X6.options[4].sub}` : X6.options.find((o) => o.id === v)?.label ?? '';
  const back = q.get('return') === 'kit' ? '/kit/run' : q.get('return') === 'gathering' ? '/gathering' : '/kit';
  return (
    <Screen title={X6.heading} kind="kitLine">
      <p>{X6.copy}</p>
      <ChoiceList label={X6.heading} value={v ? [v] : []} onPick={(id) => { setV(id); setSaved(false); }} opts={X6.options.map((o) => ({
        id: o.id, label: o.label, sub: o.sub, extra: o.field ? <TextField single label={o.field} value={own} onChange={setOwn} /> : undefined,
      }))} />
      {saved ? <p className="card-soft" role="status">{X6.saved}</p> : null}
      <Btn kind="primary" disabled={!v || !text.trim()} testid="save-line" onClick={() => { update((s, e) => saveLine(s, v as LineKind, text, 'x6', e)); setSaved(true); setTimeout(() => nav(back), 600); }}>{X6.save}</Btn>
    </Screen>
  );
}

export function Gathering() {
  const { store, update } = useApp();
  const [c, setC] = useState(1);
  const [way, setWay] = useState(store.gathering.wayOut ?? '');
  const line = store.chosenLine;
  const saveWay = () => update((s) => ({ ...s, gathering: { wayOut: s.settings.keepWriting && way.trim() ? way.trim() : null } }));
  // Keep on: saved as it is typed, so a reload or "Change" loses nothing (review round 3, unknown 6). Keep off: on screen only.
  const typeWay = (v: string) => { setWay(v); if (store.settings.keepWriting) update((s) => ({ ...s, gathering: { wayOut: v.trim() ? v : null } })); };
  return (
    <Screen key={c} title={c === 1 ? GATHERING.c1.title : c === 2 ? GATHERING.c2.title : GATHERING.c3.title} kind="gathering" sub={GATHERING.heading}>
      {c === 1 ? (
        <>
          <p>{GATHERING.c1.pick}</p>
          <p className="card-soft">{line ? line.text : GATHERING.c1.noLine}</p>
          <Btn kind="quiet" to="/kit/line?return=gathering">{line ? GATHERING.c1.change : GATHERING.c1.pickOne}</Btn>
          <TextField label={GATHERING.c1.wayOut} value={way} onChange={typeWay} />
          <Btn kind="primary" onClick={() => { saveWay(); setC(2); }}>{GATHERING.c1.next}</Btn>
        </>
      ) : c === 2 ? (
        <>
          <ul className="flex flex-col gap-2">{X6.options.slice(0, 3).map((o) => <li key={o.id} className="card-soft">{o.label}</li>)}</ul>
          {line ? <p><strong>{GATHERING.c2.yours}</strong> {line.text}</p> : null}
          <p>{GATHERING.c2.nothing}</p>
          <Btn kind="primary" onClick={() => setC(3)}>{GATHERING.c2.next}</Btn>
        </>
      ) : (
        <>
          <p>{GATHERING.c3.text}</p>
          <Btn kind="primary" to="/">{T.goHome}</Btn>
        </>
      )}
      {c > 1 ? <Btn kind="quiet" onClick={() => setC(c - 1)}>{T.back}</Btn> : null}
    </Screen>
  );
}

export function Shelf() {
  const { store } = useApp();
  const nav = useNavigate();
  const pick = () => { const c = surprise(store, localDate(new Date())); if (c) nav(`/card/${c.id}`); };
  return (
    <Screen title={SHELF.heading} kind="shelf" sub={SHELF.sub}>
      <Btn kind="primary" onClick={pick} testid="surprise">{SHELF.surprise}</Btn>
      <ul className="flex flex-col gap-2">
        {CARDS.map((c) => (
          <li key={c.id}>
            <button type="button" className="choice" onClick={() => nav(`/card/${c.id}`)} data-testid={`card-${c.id}`}>
              <span className="row-split w-full"><span className="font-medium">{c.title}</span><span className="muted ml-auto">{fmt(SHELF.minutes, { n: c.minutes })}</span></span>
              <span className="sub">{c.line}</span>
            </button>
          </li>
        ))}
      </ul>
    </Screen>
  );
}

export function Ways() {
  const nav = useNavigate();
  return (
    <Screen title={WAYS.heading} kind="ways" sub={WAYS.sub}>
      <ul className="flex flex-col gap-2">
        {TH.map((p) => <li key={p.id}><button type="button" className="choice" onClick={() => nav(`/card/${p.id}`)}><span className="font-medium">{p.title}</span></button></li>)}
      </ul>
    </Screen>
  );
}

export function CardRoute() {
  const { id } = useParams();
  if (!id || !CARDS.some((c) => c.id === id)) return <Navigate to="/shelf" replace />;
  return <Sitting key={id} ctxKey={`card:${id}`} auto />;
}

/** #/write, #/close, #/steps and #/step/:n/... start their sitting on arrival (after the R8 message where it applies). */
export function AutoSitting({ ctxKey, limit }: { ctxKey: string; limit?: 'daily' | 'close' }) {
  const { store } = useApp();
  const nav = useNavigate();
  const [ok, setOk] = useState(false);
  // The daily writing opens only while it is on: mode 2 and the course not closed (review round 3, unknown 11).
  if (ctxKey === 'daily' && !store.drafts.daily && (store.goOn?.mode !== 'checkinsDaily' || store.course.closedAt)) return <Navigate to="/course" replace />;
  const t = localDate(new Date());
  const msg = limit && !store.drafts[ctxKey] ? softLimit(store, limit === 'daily' ? 'daily' : 'close', t) : null;
  if (msg && !ok) {
    return (
      <Screen title={msg === 'daily' ? T.softLimit.daily : limit === 'close' ? T.softLimit.close : T.softLimit.part} kind="practice">
        <Btn kind="primary" onClick={() => setOk(true)} testid="start-anyway">{msg === 'daily' ? T.softLimit.dailyYes : limit === 'close' ? T.softLimit.closeYes : T.softLimit.partYes}</Btn>
        <Btn kind="secondary" onClick={() => nav('/')}>{T.goHome}</Btn>
      </Screen>
    );
  }
  return <Sitting key={ctxKey} ctxKey={ctxKey} auto />;
}

export function StepRoute({ kind }: { kind: 'check' | 'next' | 'edit' | 'date' | 'write' }) {
  const { n } = useParams();
  const k = Number(n);
  if (!(k >= 1 && k <= 3)) return <Navigate to="/" replace />;
  return <AutoSitting ctxKey={`steps:${kind}:${k}`} />;
}

/** C4: say how a real-life step went. */
export function StepLog() {
  const { n } = useParams();
  const k = Number(n);
  const { store, update } = useApp();
  const nav = useNavigate();
  const [q] = useSearchParams();
  const [after, setAfter] = useState<string | null>(q.get('after'));
  const st = store.stepsBack.steps[k - 1];
  if (!st) return <Navigate to="/" replace />;
  const log = (o: 'did' | 'part' | 'notYet' | 'skipped') => { update((s, e) => logStep(s, k, o, e)); setAfter(o); };
  const stuck = after === 'notYet' && notYetCount(st) >= 2;
  const planned = store.stepsBack.steps.length;
  return (
    <Screen title={SB.c4.heading} kind="stepLog">
      <p className="card-soft text-[1.08rem]">{st.what}</p>
      <p className="muted">{fmt(SB.c4.planned, { date: fmtLong(st.plannedFor) })}</p>
      {!after ? (
        <>
          <p className="font-semibold">{SB.c4.how}</p>
          <Btn kind="secondary" onClick={() => log('did')} testid="log-did">{SB.c4.did}</Btn>
          <Btn kind="secondary" onClick={() => log('part')}>{SB.c4.part}</Btn>
          <Btn kind="secondary" onClick={() => log('notYet')} testid="log-notyet">{SB.c4.notYet}</Btn>
          <Btn kind="secondary" onClick={() => log('skipped')}>{SB.c4.skip}</Btn>
        </>
      ) : after === 'did' || after === 'part' ? (
        <>
          <p>{SB.c4.saved}</p>
          <Btn kind="primary" to={`/step/${k}/check`}>{SB.c4.compareNow}</Btn>
          <Btn kind="secondary" to="/">{SB.c4.later}</Btn>
        </>
      ) : stuck ? (
        <>
          <p>{SB.c4.stuck}</p>
          <Btn kind="secondary" onClick={() => { update((s) => markStepStuck(s, k)); nav(`/step/${k}/edit`); }}>{SB.c4.smaller}</Btn>
          <Btn kind="secondary" onClick={() => { update((s) => markStepStuck(s, k)); nav(`/step/${k}/write`); }}>{SB.c4.writeInstead}</Btn>
          <Btn kind="quiet" onClick={() => { update((s, e) => markStepStuck(logStep(s, k, 'skipped', e), k)); setAfter('skipped'); }}>{SB.c4.skip}</Btn>
        </>
      ) : after === 'notYet' ? (
        <>
          <p>{SB.c4.notYetQ}</p>
          <Btn kind="secondary" to={`/step/${k}/date`}>{SB.c4.keepNewDate}</Btn>
          <Btn kind="secondary" to={`/step/${k}/edit`}>{SB.c4.change}</Btn>
          <Btn kind="quiet" onClick={() => log('skipped')}>{SB.c4.skip}</Btn>
        </>
      ) : (
        <>
          <p>{planned < 3 ? SB.c4.skipped : SB.c4.skippedLast}</p>
          {planned < 3 ? <Btn kind="secondary" to={`/step/${k}/next`}>{SB.c4.another}</Btn> : null}
          <Btn kind="secondary" onClick={() => { update((s, e) => closeStepsBack(s, e)); nav('/steps/done?line=closed'); }}>{SB.c4.close}</Btn>
        </>
      )}
    </Screen>
  );
}
