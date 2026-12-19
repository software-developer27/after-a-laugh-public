// Plan steps (X10, the daily plan, follow-up dates, a step's when and where, X22). Neutral calendar titles (N5).
import { useMemo, useState } from 'react';
import { PARTS, PLAN } from '../../data/protocol';
import type { PlanTarget } from '../../data/protocol.types';
import { planDefaults, savePlan } from '../../engine/actions';
import { addDays, fmtLong } from '../../engine/dates';
import { fmt } from '../../engine/text';
import { download, useApp } from '../../state/app';
import { Btn, TextField, Tick } from '../kit';

export function PlanForm({ target, ctxKey, onDone, presetDate }: { target: PlanTarget; ctxKey: string; onDone: (how: 'calendar' | 'save' | 'skip') => void; presetDate?: string }) {
  const { store, update, env } = useApp();
  const defs = useMemo(() => planDefaults(store, ctxKey, target, env()), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [date, setDate] = useState<string>(presetDate ?? defs.date ?? '');
  const [date2, setDate2] = useState<string>(defs.date2 ?? '');
  const [time, setTime] = useState(defs.time);
  const [place, setPlace] = useState(target.type === 'part' ? store.parts[target.part].place ?? '' : '');
  const [alert, setAlert] = useState(true);
  const td = defs.min;
  // "Keep these dates" only when both follow-ups are still ahead (review N10).
  const hasDates = target.type === 'followups' && (store.parts.d4.plannedFor ?? '') >= td && (store.parts.d5.plannedFor ?? '') >= td;
  const noDate = !!defs.noDate; // daily writing with no check-in left to date (review U3)
  // "2 and 5 weeks from now" only while that is what the dates say (language review v5, no. 11).
  const followBody = defs.date === addDays(td, 14) && defs.date2 === addDays(td, 35) ? PLAN.follow.body : PLAN.follow.bodyDated;
  const checkinLeft = target.type === 'daily' && !noDate && (target.withPart === 'd2' || target.withPart === 'd3');
  const [editing, setEditing] = useState(!hasDates);

  const inRange = (d: string) => !!d && d >= defs.min && (!defs.max || d <= defs.max);
  const ok = (noDate || inRange(date)) && (target.type !== 'followups' || (inRange(date2) && date2 >= date)) && /^\d\d:\d\d$/.test(time);
  const go = (how: 'calendar' | 'save' | 'skip') => {
    let ics: { name: string; content: string } | null = null;
    update((s, e) => { const r = savePlan(s, ctxKey, target, { date, date2, time, place, alert }, how, e); ics = r.ics; return r.store; });
    if (ics) { const f = ics as { name: string; content: string }; download(f.name, f.content, 'text/calendar'); }
    onDone(how);
  };
  const rangeHint = defs.max ? fmt(PLAN.pickerRange, { from: fmtLong(defs.min), to: fmtLong(defs.max) }) : PLAN.fromToday;
  const isStep = target.type === 'step' || target.type === 'x22';
  const dateLabel = target.type === 'daily'
    ? (target.withPart && target.withPart !== 'd2' ? PARTS[target.withPart].name : PLAN.daily.checkin)
    : target.type === 'followups' ? PLAN.follow.f1 : PLAN.date;

  if (!editing) {
    return (
      <div className="flex flex-col gap-3">
        <p>{followBody}</p>
        <p>{PLAN.follow.f1}: {fmtLong(store.parts.d4.plannedFor as string)}. {PLAN.follow.f2}: {fmtLong(store.parts.d5.plannedFor as string)}.</p>
        <Btn kind="primary" onClick={() => onDone('save')} testid="plan-keep">{PLAN.follow.keep}</Btn>
        <Btn kind="secondary" onClick={() => setEditing(true)}>{PLAN.follow.change}</Btn>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {target.type === 'followups' ? <p>{followBody}</p> : null}
      {noDate ? null : <div className="flex flex-col gap-1">
        <label className="font-medium" htmlFor="plan-date">{dateLabel}</label>
        <input id="plan-date" className="field" type="date" value={date} min={defs.min} max={defs.max} onChange={(e) => setDate(e.target.value)} data-testid="plan-date" />
        {!inRange(date) ? <p className="muted text-sm">{rangeHint}</p> : null}
      </div>}
      {target.type === 'followups' ? (
        <div className="flex flex-col gap-1">
          <label className="font-medium" htmlFor="plan-date2">{PLAN.follow.f2}</label>
          <input id="plan-date2" className="field" type="date" value={date2} min={date || defs.min} onChange={(e) => setDate2(e.target.value)} />
        </div>
      ) : null}
      <div className="flex flex-col gap-1">
        <label className="font-medium" htmlFor="plan-time">{target.type === 'daily' ? PLAN.daily.writing : PLAN.time}</label>
        <input id="plan-time" className="field" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        {!/^\d\d:\d\d$/.test(time) ? <p className="muted text-sm" data-testid="plan-time-hint">{PLAN.timeHint}</p> : null}
      </div>
      {target.type === 'part' || target.type === 'step' ? (
        <TextField single label={target.type === 'step' ? PLAN.step.where : PLAN.where} value={place} onChange={setPlace} />
      ) : null}
      <Tick checked={alert} onChange={setAlert}>{PLAN.alert}</Tick>
      {checkinLeft ? <><p className="muted">{PLAN.daily.l1}</p><p className="muted">{PLAN.daily.l2}</p></> : null}
      <p className="muted">{isStep ? PLAN.step.note : PLAN.note}</p>
      <Btn kind="primary" disabled={!ok} onClick={() => go('calendar')} testid="plan-calendar">{PLAN.add}</Btn>
      <Btn kind="secondary" disabled={!ok} onClick={() => go('save')} testid="plan-save">{PLAN.save}</Btn>
      {target.type !== 'step' ? <Btn kind="quiet" onClick={() => go('skip')} testid="plan-skip">{PLAN.skip}</Btn> : null}
    </div>
  );
}
