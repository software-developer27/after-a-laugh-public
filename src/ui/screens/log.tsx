// Your log (a plain record, newest first) and the printable summary. No charts, totals, averages or counts.
import { useMemo, useState } from 'react';
import { CARDS, LOG, PARTS, SB, SUMMARY, X22, CHOICE_TEXT, ROUTE } from '../../data/protocol';
import type { PartId, Rating, Store } from '../../storage/schema';
import { dateOf, fmtDay, fmtLong, localDate, ms } from '../../engine/dates';
import { fmt, inline } from '../../engine/text';
import { deleteWriting, setX22Outcome } from '../../engine/actions';
import { useApp } from '../../state/app';
import { Btn, Screen, Tick, radio, radioKeys } from '../kit';

const v = (r: Rating | undefined) => (r === undefined ? null : r.value === 'skip' ? 'skipped' : String(r.value));
function ratingsFor(s: Store, pred: (r: Rating) => boolean) {
  const rs = s.ratings.filter(pred);
  const g = (m: string, mo: string) => v(rs.find((x) => x.measure === m && x.moment === mo));
  return { s: g('M1', 'start') ?? g('M1', 'once'), e: g('M1', 'end'), m2: g('M2', 'once'), m3: rs.find((x) => x.measure === 'M3')?.value as string | undefined };
}
const nameOf = (exerciseId: string) => {
  const c = CARDS.find((x) => x.id === exerciseId || x.exercise === exerciseId);
  if (exerciseId === 'x4') return ROUTE.letter.label;
  if (exerciseId === 'x5') return ROUTE.check.label;
  return c?.title ?? (CHOICE_TEXT as Record<string, { label: string }>)[exerciseId]?.label ?? '';
};

interface Row { at: string; title: string; lines: string[]; key: string }
function rows(s: Store): Row[] {
  const out: Row[] = [];
  const nums = (r: ReturnType<typeof ratingsFor>) => [
    r.s !== null && r.e === null && r.s !== 'skipped' ? fmt(LOG.stingOnce, { a: r.s }) : r.s !== null || r.e !== null ? (r.s === 'skipped' && (r.e === null || r.e === 'skipped') ? LOG.stingSkipped : fmt(LOG.sting, { a: r.s ?? 'skipped', b: r.e ?? 'skipped' })) : '',
    r.m2 && r.m2 !== 'skipped' ? fmt(LOG.replay, { n: r.m2 }) : '',
    r.m3 ? fmt(LOG.worth, { v: LOG.worthV[r.m3] ?? r.m3 }) : '',
  ].filter(Boolean);
  for (const p of Object.keys(s.parts) as PartId[]) {
    const pr = s.parts[p];
    for (const a of pr.attempts) {
      if (!a.finishedAt) continue;
      const opt = a.choice ? CHOICE_TEXT[a.choice].logName : a.route ? ROUTE[a.route].label.toLowerCase() : '';
      out.push({ at: a.finishedAt, key: a.id, title: opt ? `${PARTS[p].name} (${opt})` : PARTS[p].name, lines: nums(ratingsFor(s, (r) => r.context.kind === 'part' && r.context.attemptId === a.id)) });
    }
    if (pr.status === 'skipped' && pr.skippedAt) out.push({ at: pr.skippedAt, key: `skip-${p}`, title: PARTS[p].name, lines: [LOG.skippedPart] });
  }
  for (const d of s.daily) if (d.finishedAt) out.push({ at: d.finishedAt, key: d.id, title: LOG.writing, lines: nums(ratingsFor(s, (r) => r.context.kind === 'daily' && r.context.dailyId === d.id)) });
  for (const k of s.kitRuns) if (k.finishedAt) out.push({ at: k.finishedAt, key: k.id, title: LOG.kit, lines: nums(ratingsFor(s, (r) => r.context.kind === 'kit' && r.context.runId === k.id)) });
  for (const [id, c] of Object.entries(s.cards)) if (c.finishedAt) out.push({ at: c.finishedAt, key: `card-${id}`, title: CARDS.find((x) => x.id === id)?.title ?? id, lines: nums(ratingsFor(s, (r) => r.context.kind === 'card' && r.context.cardId === id)) });
  if (s.course.closedAt) out.push({ at: s.course.closedAt, key: 'close', title: LOG.close, lines: nums(ratingsFor(s, (r) => r.context.kind === 'close')) });
  for (const st of s.stepsBack.steps) {
    const last = st.log[st.log.length - 1];
    out.push({ at: st.compare?.at ?? last?.at ?? st.ticks.at, key: `step-${st.n}`, title: fmt(LOG.step, { n: st.n, what: st.what }), lines: [
      fmt(LOG.planned, { date: fmtLong(st.plannedFor) }),
      last ? fmt(LOG.outcome, { v: SB.outcomes[last.outcome] }) : LOG.notLogged,
      st.expectation ? fmt(LOG.expected, { v: st.expectation }) : '',
      st.compare?.comparedWith ? fmt(LOG.compared, { v: SB.compared[st.compare.comparedWith] }) : '',
      // No expectation written: the question was never asked, so it is not shown as skipped.
      !st.expectation ? '' : fmt(LOG.sure, { a: String(st.sureBefore === 'skip' ? 'skipped' : st.sureBefore), b: st.compare?.sureAfter === undefined || st.compare?.sureAfter === null ? LOG.noAnswerYet : String(st.compare.sureAfter === 'skip' ? 'skipped' : st.compare.sureAfter) }),
      st.compare?.learned ? fmt(LOG.learned, { v: st.compare.learned }) : '',
    ].filter(Boolean) });
  }
  // Newest first by moment in time, not by text (review round 3, unknown 16, Sonnet 6).
  return out.sort((a, b) => ms(b.at) - ms(a.at));
}

export function Log() {
  const { store, update } = useApp();
  const list = useMemo(() => rows(store), [store]);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const kept = [...store.writings].reverse();
  const x22 = store.missions.x22;
  return (
    <Screen title={LOG.heading} kind="log">
      <Btn kind="primary" to="/summary" testid="print-summary">{LOG.print}</Btn>
      {x22?.plannedFor ? (
        <section className="card">
          <p>{fmt(X22.logLine, { date: fmtLong(x22.plannedFor) })}</p>
          <p className="font-semibold">{X22.logAsk}</p>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={X22.logAsk} onKeyDown={radioKeys}>
            {(['yes', 'partly', 'notYet', 'skip'] as const).map((o, i) => (
              <button key={o} type="button" className="choice" {...radio(x22.outcome === o, i, !!x22.outcome)} onClick={() => update((s) => setX22Outcome(s, o))}>{X22[o]}</button>
            ))}
          </div>
        </section>
      ) : null}
      {list.length === 0 ? <p className="muted">{LOG.empty}</p> : (
        <ul className="flex flex-col gap-2" data-testid="log-list">
          {list.map((r) => (
            <li key={r.key} className="card">
              <p className="muted text-[0.94rem]">{fmtLong(dateOf(r.at))}</p>
              <p className="font-semibold">{r.title}</p>
              {r.lines.map((l, i) => <p key={i}>{l}</p>)}
            </li>
          ))}
        </ul>
      )}
      {kept.length ? (
        <section className="flex flex-col gap-2">
          <h2>{LOG.keptWriting}</h2>
          <ul className="flex flex-col gap-2">
            {kept.map((w) => (
              <li key={w.id} className="card">
                <p className="muted text-[0.94rem]">{fmtLong(dateOf(w.at))}</p>
                <p className="font-semibold">{nameOf(w.exerciseId)}</p>
                {open === w.id ? <div className="letter flex flex-col gap-2">{w.answers.map((a) => <p key={a.promptId}>{a.text}</p>)}</div> : null}
                <div className="flex gap-4 flex-wrap">
                  <Btn kind="quiet" onClick={() => setOpen(open === w.id ? null : w.id)}>{open === w.id ? LOG.hide : LOG.show}</Btn>
                  {confirm === w.id ? (
                    <>
                      <span>{LOG.deleteConfirm}</span>
                      <Btn kind="quiet" onClick={() => { update((s) => deleteWriting(s, w.id)); setConfirm(null); }}>{LOG.yesDelete}</Btn>
                      <Btn kind="quiet" onClick={() => setConfirm(null)}>{LOG.cancel}</Btn>
                    </>
                  ) : <Btn kind="quiet" onClick={() => setConfirm(w.id)}>{LOG.del}</Btn>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Screen>
  );
}

export function Summary() {
  const { store } = useApp();
  const [inc, setInc] = useState(false);
  const from = store.consent ? dateOf(store.consent.at) : localDate(new Date());
  const table = useMemo(() => {
    const out: { date: string; part: string; s: string; e: string; m2: string }[] = [];
    for (const p of Object.keys(store.parts) as PartId[]) for (const a of store.parts[p].attempts) {
      if (!a.finishedAt) continue;
      const r = ratingsFor(store, (x) => x.context.kind === 'part' && x.context.attemptId === a.id);
      out.push({ date: dateOf(a.finishedAt), part: PARTS[p].name, s: r.s ?? '', e: r.e ?? '', m2: r.m2 ?? '' });
    }
    return out.sort((a, b) => (a.date < b.date ? -1 : 1));
  }, [store]);
  return (
    <Screen title={SUMMARY.heading} kind="summary" sub={fmt(SUMMARY.range, { from: fmtDay(from), to: fmtDay(localDate(new Date())) })}>
      <div className="no-print flex flex-col gap-3">
        <Tick checked={inc} onChange={setInc}>{SUMMARY.include}</Tick>
        <Btn kind="primary" onClick={() => print()} testid="print">{SUMMARY.print}</Btn>
        <Btn kind="quiet" to="/log">{SUMMARY.back}</Btn>
      </div>
      <section className="flex flex-col gap-2">
        <h2>{SUMMARY.numbers}</h2>
        <table className="table-plain text-left">
          <thead><tr>{[SUMMARY.date, SUMMARY.part, SUMMARY.start, SUMMARY.end, SUMMARY.replay].map((h) => <th key={h} className="py-1 pr-2 font-medium align-bottom">{h}</th>)}</tr></thead>
          <tbody>{table.map((r, i) => <tr key={i} className="border-t" style={{ borderColor: 'var(--line)' }}><td className="py-1 pr-2">{fmtDay(r.date)}</td><td className="pr-2">{r.part}</td><td className="pr-2">{r.s}</td><td className="pr-2">{r.e}</td><td>{r.m2}</td></tr>)}</tbody>
        </table>
      </section>
      {store.stepsBack.steps.length ? (
        <section className="flex flex-col gap-2">
          <h2>{SUMMARY.steps}</h2>
          {store.stepsBack.steps.map((st) => {
            const last = st.log[st.log.length - 1];
            return <p key={st.n}>{fmt(LOG.step, { n: st.n, what: inline(st.what) })}. {last ? fmt(LOG.outcome, { v: SB.outcomes[last.outcome] }) : LOG.notLogged}.{st.compare?.comparedWith ? ` ${fmt(LOG.compared, { v: SB.compared[st.compare.comparedWith] })}.` : ''}</p>;
          })}
        </section>
      ) : null}
      <section className="flex flex-col gap-2"><h2>{SUMMARY.line}</h2><p>{store.chosenLine?.text ?? SUMMARY.noLine}</p></section>
      {inc && store.writings.length ? (
        <section className="flex flex-col gap-2">
          <h2>{SUMMARY.kept}</h2>
          {store.writings.map((w) => <div key={w.id} className="card letter"><p className="font-semibold">{nameOf(w.exerciseId)}, {fmtDay(dateOf(w.at))}</p>{w.answers.map((a) => <p key={a.promptId}>{a.text}</p>)}</div>)}
        </section>
      ) : null}
    </Screen>
  );
}
