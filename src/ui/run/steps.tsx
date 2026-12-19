// One renderer per step kind. Every step shows its own forward button(s); Run supplies the rest.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ChooseStep, CustomStep, KeepStep, ReadStep, RatingStep, StepDef, TapStep, WriteStep } from '../../data/protocol.types';
import {
  B6, CHOICE_TEXT, CH, GO, KIT, LINE_LAB, M, MODES, MYTH, ROUTE, SB, SBO, T, TH, TH_LEAD, TH_SLOT, TH_TAIL, X12_AREAS, X17, X18, X6,
  PARTS,
} from '../../data/protocol';
import type { MainExercise } from '../../storage/schema';
import { deleteExercise, discardDraft, fieldKey, keepExercise, lineFromScene, saveLine } from '../../engine/actions';
import { doneBefore, parseList } from '../../engine/flows';
import { thenAndNowRows } from '../../engine/rows';
import { fmt } from '../../engine/text';
import { fmtShort } from '../../engine/dates';
import { useApp } from '../../state/app';
import { BodyMap, Btn, ChoiceList, Paras, RatingPad, TextField, Tick } from '../kit';
import { PlanForm } from './PlanForm';

export interface SP {
  step: StepDef; a: Record<string, string>; ctxKey: string; label: string;
  set: (patch: Record<string, string | null>) => void;
  next: () => void; jump: (id: string) => void; switchRoute: (to: 'letter' | 'check') => void; finishNow: () => void;
  /** Id of the step after this one, or null on the last step. */
  nextId: string | null;
}

const Forward = ({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) =>
  <Btn kind="primary" onClick={onClick} disabled={disabled} testid="forward">{label}</Btn>;

// ---------------------------------------------------------------- read
export function ReadView({ step, label, next }: SP & { step: ReadStep }) {
  return (
    <div className="flex flex-col gap-5">
      {step.lead ? <p className="muted">{step.lead}</p> : null}
      <Paras paras={step.paras} className={step.quote ? 'quote' : ''} />
      {step.tail ? <p className="muted">{step.tail}</p> : null}
      <Forward label={label} onClick={next} />
    </div>
  );
}

// ---------------------------------------------------------------- write
export function WriteView({ step, a, set, next, label, ctxKey, switchRoute, finishNow }: SP & { step: WriteStep }) {
  const { store, update } = useApp();
  const keepOn = store.settings.keepWriting;
  const keys = step.fields.map((f) => fieldKey(step, f.id));
  useEffect(() => {
    if (step.prefill && a[keys[0]] === undefined) set({ [keys[0]]: step.prefill });
  }, [step.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const empty = keys.every((k) => !(a[k] ?? '').trim());
  const ik = step.inlineKeep;
  const several = step.fields.length > 1 || !!step.fields[0].label;
  const firstNote = !store.seen.includes('keepNote');
  return (
    <div className="flex flex-col gap-4">
      {step.lead ? <p className="muted">{step.lead}</p> : null}
      {step.greyed && a[step.greyed] ? <p className="muted italic" style={{ opacity: 0.75 }} aria-label="Your sentence">{a[step.greyed]}</p> : null}
      {several ? <p className="text-[1.08rem] font-medium">{step.prompt}</p> : null}
      {step.fields.map((f, i) => (
        <TextField key={f.id} label={several ? (f.label ?? step.prompt) : step.prompt} single={f.single} placeholder={f.placeholder}
          value={a[keys[i]] ?? ''} onChange={(v) => set({ [keys[i]]: v })} testid={`field-${step.id}-${f.id}`} />
      ))}
      {step.examples ? (
        <div className="card-soft">
          <ul className="list-disc pl-5 flex flex-col gap-1">{step.examples.map((x) => <li key={x}>I could {x}</li>)}</ul>
          {step.examplesNote ? <p>{step.examplesNote}</p> : null}
        </div>
      ) : null}
      {step.sub ? <p className="muted">{step.sub}</p> : null}
      {ik && !empty && keepOn ? (
        <>
          <Btn kind="primary" testid="keep" onClick={() => { update((s, e) => keepExercise(s, ctxKey, ik.exerciseId, keys.filter((k) => k.startsWith('w:')), e)); next(); }}>{ik.keep}</Btn>
          <Btn kind="secondary" testid="delete" onClick={() => { update((s, e) => deleteExercise(s, ctxKey, ik.exerciseId, e)); next(); }}>{ik.skip}</Btn>
          {firstNote ? <p className="muted text-[0.94rem]">{T.keep.firstNote}</p> : null}
        </>
      ) : (
        <>
          {ik && !empty && !keepOn ? <p className="muted">{T.keep.offNote}</p> : null}
          {step.required
            // A step needs its words (review S6): forward waits for them, and skipping says what it does.
            ? <Forward label={step.forwardLabel ?? label} onClick={next} disabled={empty} />
            : <Forward label={empty ? (step.emptyLabel ?? T.skipThisOne) : (step.forwardLabel ?? label)} onClick={next} />}
        </>
      )}
      {step.required ? <Btn kind="quiet" testid="skip-step" onClick={() => { set({ 'c3.ticks': 'skip' }); finishNow(); }}>{SB.c4.skip}</Btn> : null}
      {step.quietSkip ? <Btn kind="quiet" onClick={() => { set(Object.fromEntries(keys.map((k) => [k, null]))); next(); }}>{step.quietSkip}</Btn> : null}
      {step.switchTo ? <Btn kind="quiet" testid="switch-route" onClick={() => switchRoute(step.switchTo!)}>{step.switchTo === 'check' ? ROUTE.switchToCheck : ROUTE.switchToLetter}</Btn> : null}
    </div>
  );
}

// ---------------------------------------------------------------- read back, Keep or Delete
export function KeepView({ step, a, next, label, ctxKey }: SP & { step: KeepStep }) {
  const { store, update } = useApp();
  const keepOn = store.settings.keepWriting;
  const main = step.show.map((x) => (a[x.key] ?? '').trim()).filter(Boolean);
  const all = Object.keys(a).filter((k) => k.startsWith(`w:${step.exerciseId}.`)).map((k) => a[k].trim()).filter(Boolean);
  const any = all.length > 0;
  // Never point at text that is not there: show what there is, or say that there is nothing (language review v5, no. 7).
  const shown = main.length ? main : all;
  const intro = main.length ? step.intro : any ? T.keep.other : T.keep.nothing;
  const firstNote = !store.seen.includes('keepNote');
  return (
    <div className="flex flex-col gap-4">
      {step.lead ? <p className="text-[1.08rem] font-semibold">{step.lead}</p> : null}
      <p>{intro}</p>
      {shown.length ? <div className="card-soft letter" data-testid="readback">{shown.map((t, i) => <p key={i}>{t}</p>)}</div> : null}
      {!any ? <Forward label={label} onClick={next} />
        : keepOn ? (
          <>
            <Btn kind="primary" testid="keep" onClick={() => { update((s, e) => keepExercise(s, ctxKey, step.exerciseId, null, e)); next(); }}>{T.keep.keep}</Btn>
            <Btn kind="secondary" testid="delete" onClick={() => { update((s, e) => deleteExercise(s, ctxKey, step.exerciseId, e)); next(); }}>{T.keep.del}</Btn>
            {firstNote ? <p className="muted text-[0.94rem]">{T.keep.firstNote}</p> : null}
          </>
        ) : (<><p className="muted">{T.keep.offNote}</p><Forward label={label} onClick={next} /></>)}
    </div>
  );
}

// ---------------------------------------------------------------- choose
export function ChooseView({ step, a, set, next, label }: SP & { step: ChooseStep }) {
  const val = step.multi ? parseList(a[step.id]) : a[step.id] ? [a[step.id]] : [];
  const pick = (id: string) => {
    if (!step.multi) { set({ [step.id]: id }); return; }
    let v = val.includes(id) ? val.filter((x) => x !== id) : [...val, id];
    if (step.exclusive) v = id === step.exclusive && v.includes(id) ? [id] : v.filter((x) => x !== step.exclusive || id === step.exclusive);
    set({ [step.id]: JSON.stringify(v) });
  };
  const opts = step.options.map((o) => ({
    id: o.id, label: o.label,
    sub: [o.sub, step.defaultId === o.id ? step.defaultLine : undefined].filter(Boolean).join(' ') || undefined,
    extra: o.field ? <TextField single label={o.field} value={a[`${step.id}:${o.id}`] ?? ''} onChange={(v) => set({ [`${step.id}:${o.id}`]: v })} /> : undefined,
  }));
  const note = !step.multi && val[0] && step.notes?.[val[0]];
  return (
    <div className="flex flex-col gap-4">
      {step.prompt ? <p className="text-[1.08rem] font-medium">{step.prompt}</p> : null}
      {step.body ? <Paras paras={step.body} /> : null}
      {step.sub ? <p className="muted">{step.sub}</p> : null}
      <ChoiceList opts={opts} value={val} onPick={pick} multi={step.multi} label={step.heading} />
      {note ? <p className="card-soft" role="status">{note}</p> : null}
      <Forward label={label} onClick={next} disabled={!step.optional && val.length === 0} />
    </div>
  );
}

// ---------------------------------------------------------------- ratings
export function RatingView({ step, a, set, next, label }: SP & { step: RatingStep }) {
  const [showTh8, setShowTh8] = useState(false);
  const th8 = TH.find((p) => p.id === 'th8')!;
  if (step.measure === 'M3') {
    const v = a[step.id];
    const pick = (id: string) => { set({ [step.id]: id }); if (!(step.th8 && id === 'notForMe')) setTimeout(next, 0); };
    return (
      <div className="flex flex-col gap-4">
        <ChoiceList label={step.question} value={v ? [v] : []} onPick={pick}
          opts={[{ id: 'yes', label: M.m3.yes }, { id: 'notSure', label: M.m3.notSure }, { id: 'notForMe', label: M.m3.notForMe }]} />
        <Btn kind="quiet" onClick={() => { set({ [step.id]: 'skip' }); setTimeout(next, 0); }} testid="rate-skip">{M.skip}</Btn>
        {step.th8 && v === 'notForMe' ? (
          <>
            {!showTh8 ? <Btn kind="quiet" onClick={() => setShowTh8(true)}>{TH_SLOT.th8Link}</Btn> : (
              <div className="card-soft" data-testid="th8-inline"><h2>{th8.title}</h2><p className="muted">{TH_LEAD}</p><Paras paras={th8.paras} /><p className="font-medium">{th8.question}</p><p className="muted">{TH_TAIL}</p></div>
            )}
            <Forward label={label} onClick={next} />
          </>
        ) : null}
      </div>
    );
  }
  const lo = step.lo ?? '', hi = step.hi ?? '';
  return (
    <div className="flex flex-col gap-4">
      {step.lead ? <p className="card-soft">{step.lead}</p> : null}
      {step.measure === 'M4' ? <p className="text-[1.08rem] font-medium">{step.question}</p> : null}
      {step.sub ? <p className="muted">{step.sub}</p> : null}
      <RatingPad question={step.question} value={a[step.id]} lo={lo} hi={hi} onPick={(v) => { set({ [step.id]: v }); setTimeout(next, 0); }} />
    </div>
  );
}

// ---------------------------------------------------------------- tap an area
export function TapView({ step, a, set, next, label }: SP & { step: TapStep }) {
  const val = parseList(a[step.id]);
  const toggle = (id: string) => {
    let v = val.includes(id) ? val.filter((x) => x !== id) : [...val, id];
    v = id === 'nowhere' && v.includes('nowhere') ? ['nowhere'] : v.filter((x) => x !== 'nowhere' || id === 'nowhere');
    set({ [step.id]: JSON.stringify(v) });
  };
  return (
    <div className="flex flex-col gap-4">
      <p className="muted">{step.sub}</p>
      <BodyMap value={val} onToggle={toggle} />
      <ChoiceList multi label={step.heading} value={val} onPick={toggle} opts={X12_AREAS.map((x) => ({ id: x.id, label: x.label }))} />
      <Forward label={label} onClick={next} />
    </div>
  );
}

// ---------------------------------------------------------------- custom steps
export function CustomView(p: SP & { step: CustomStep }) {
  switch (p.step.component) {
    case 'route': return <RouteChoice {...p} />;
    case 'go': return <GoChoice {...p} />;
    case 'ch': return <ChChoice {...p} />;
    case 'thslot': return <ThSlot {...p} />;
    case 'myth': return <Myth {...p} />;
    case 'linelab': return <LineLab {...p} />;
    case 'x6': return <PickLine {...p} />;
    case 'x17end': return <X17End {...p} />;
    case 'x18table': return <ThenAndNow {...p} />;
    case 'kitline': return <KitLine {...p} />;
    case 'kitwords': return <KitWords {...p} />;
    case 'sbo': return <Sbo {...p} />;
    case 'b6b': return <B6b {...p} />;
    case 'c0b': return <Scope {...p} />;
    case 'c3ticks': return <Ticks {...p} />;
  }
}

function RouteChoice({ step, a, set, next }: SP & { step: CustomStep }) {
  const first = step.params?.first === 'check' ? 'check' : 'letter';
  const order = first === 'check' ? (['check', 'letter'] as const) : (['letter', 'check'] as const);
  return (
    <div className="flex flex-col gap-4">
      <ChoiceList label={step.heading} value={a.route ? [a.route] : []} onPick={(id) => { set({ route: id }); setTimeout(next, 0); }}
        opts={order.map((r) => ({ id: r, label: ROUTE[r].label, sub: ROUTE[r].sub }))} />
      <p className="muted">{ROUTE.line}</p>
    </div>
  );
}

function GoChoice({ step, a, set, next }: SP & { step: CustomStep }) {
  return (
    <div className="flex flex-col gap-4">
      <ChoiceList label={step.heading} value={a.go ? [a.go] : []} onPick={(id) => { set({ go: id }); setTimeout(next, 0); }}
        opts={(['checkins', 'checkinsDaily', 'justThis'] as const).map((m) => ({ id: m, label: MODES[m].label, sub: MODES[m].sub }))} />
      <p className="muted">{GO.line}</p>
      <Btn kind="quiet" onClick={() => { set({ go: 'skip' }); setTimeout(next, 0); }} testid="go-skip">{GO.skip}</Btn>
    </div>
  );
}

function ChChoice({ step, a, set, next }: SP & { step: CustomStep }) {
  const { store } = useApp();
  const opts = step.params?.options as MainExercise[];
  const def = step.params?.defaultId as MainExercise;
  return (
    <div className="flex flex-col gap-4">
      <ChoiceList label={CH.heading} value={a.ch ? [a.ch] : []} onPick={(id) => { set({ ch: id }); setTimeout(next, 0); }}
        opts={opts.map((o) => ({ id: o, label: CHOICE_TEXT[o].label,
          sub: [CHOICE_TEXT[o].sub, o === def ? T.notSure : '', doneBefore(store, o) ? T.doneBefore : ''].filter(Boolean).join(' ') }))} />
      <p className="muted">{T.otherOnShelf}</p>
    </div>
  );
}

function ThSlot({ step, set, next }: SP & { step: CustomStep }) {
  const offer = (step.params?.offer as string[]) ?? [];
  const title = (id: string) => TH.find((p) => p.id === id)?.title ?? '';
  if (offer.length === 2) {
    return (
      <div className="flex flex-col gap-4">
        <p>{TH_SLOT.pick}</p>
        <ChoiceList label={TH_SLOT.pick} value={[]} onPick={(id) => { set({ thslot: id }); setTimeout(next, 0); }} opts={offer.map((id) => ({ id, label: title(id) }))} />
        <Btn kind="quiet" onClick={() => { set({ thslot: 'skip' }); setTimeout(next, 0); }}>{TH_SLOT.skip}</Btn>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <p>{fmt(TH_SLOT.offer, { title: title(offer[0]) })}</p>
      <Btn kind="primary" onClick={() => { set({ thslot: offer[0] }); setTimeout(next, 0); }} testid="th-read">{TH_SLOT.read}</Btn>
      <Btn kind="secondary" onClick={() => { set({ thslot: 'skip' }); setTimeout(next, 0); }} testid="th-skip">{TH_SLOT.skip}</Btn>
    </div>
  );
}

function Myth({ step, a, set, next, label }: SP & { step: CustomStep }) {
  const item = MYTH.sets[step.params?.set as number][step.params?.i as number];
  const v = a[step.id];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-[1.15rem] font-semibold">{item.statement}</p>
      <p>{MYTH.ask}</p>
      <ChoiceList label={MYTH.ask} value={v ? [v] : []} onPick={(id) => set({ [step.id]: id })}
        opts={[{ id: 't', label: MYTH.t }, { id: 'f', label: MYTH.f }, { id: 'ns', label: MYTH.ns }]} />
      {v ? <div className="card-soft" role="status"><p><strong>{MYTH.known}</strong> {item.known}</p></div> : null}
      <Forward label={label} onClick={next} />
    </div>
  );
}

function LineLab({ step, a, set, next, label, nextId }: SP & { step: CustomStep }) {
  const { update } = useApp();
  const n = step.params?.scene as number;
  const sc = LINE_LAB.scenes[n - 1];
  const v = a[step.id] as 'calm' | 'nothing' | 'later' | 'own' | undefined;
  const own = a[`w:${step.id}.own`] ?? '';
  const [saved, setSaved] = useState(false);
  const note = v === 'calm' ? sc.calmNote : v === 'nothing' ? sc.nothingNote : v === 'later' ? sc.laterNote : v === 'own' ? sc.ownNote : '';
  const canSave = v === 'calm' || v === 'later' || (v === 'own' && own.trim());
  return (
    <div className="flex flex-col gap-4">
      {step.params?.intro ? <p className="muted">{LINE_LAB.intro}</p> : null}
      <p className="card-soft text-[1.08rem]">{sc.text}</p>
      <ChoiceList label={sc.text} value={v ? [v] : []} onPick={(id) => { set({ [step.id]: id }); setSaved(false); }} opts={[
        { id: 'calm', label: LINE_LAB.calm, sub: sc.calm },
        { id: 'nothing', label: LINE_LAB.nothing },
        { id: 'later', label: LINE_LAB.later, sub: sc.later },
        { id: 'own', label: LINE_LAB.own, extra: <TextField single label={LINE_LAB.ownField} value={own} onChange={(x) => set({ [`w:${step.id}.own`]: x })} /> },
      ]} />
      {note ? <p className="card-soft" role="status">{note}</p> : null}
      {canSave ? (saved ? <p role="status">{LINE_LAB.saved}</p> : (
        <Btn kind="quiet" onClick={() => { update((s, e) => saveLine(s, v === 'own' ? 'own' : v === 'later' ? 'later' : (`calm${n}` as 'calm1'), lineFromScene(n, v as 'calm', own), 'x14', e)); setSaved(true); }}>{LINE_LAB.saveLine}</Btn>
      )) : null}
      {/* "Next scene" only when a scene follows; the shorter version has one scene (review O18). */}
      <Forward label={(nextId ?? '').startsWith('x14.') ? LINE_LAB.nextScene : label} onClick={next} disabled={!v} />
    </div>
  );
}

function PickLine({ a, set, next, label }: SP) {
  const v = a.x6;
  return (
    <div className="flex flex-col gap-4">
      <p>{X6.copy}</p>
      <ChoiceList label={X6.heading} value={v ? [v] : []} onPick={(id) => set({ x6: id })} opts={X6.options.map((o) => ({
        id: o.id, label: o.label, sub: o.sub,
        extra: o.field ? <TextField single label={o.field} value={a['x6:own'] ?? ''} onChange={(x) => set({ 'x6:own': x })} /> : undefined,
      }))} />
      {v && (v !== 'own' || (a['x6:own'] ?? '').trim()) ? <p className="card-soft" role="status">{X6.saved}</p> : null}
      <Forward label={v ? label : T.skipThisOne} onClick={next} />
    </div>
  );
}

function X17End({ a, set, next, label, ctxKey }: SP) {
  const { store, update } = useApp();
  const [mode, setMode] = useState<'pick' | 'edit' | null>(null);
  const [line, setLine] = useState('');
  const [msg, setMsg] = useState('');
  // No lookbehind: older Safari (before 16.4) cannot parse it and the whole app would fail to load (review U6).
  const sentences = useMemo(() => ((a['w:x17.s1.a'] ?? '').match(/[^.?!;:\n]+[.?!;:]?/g) ?? []).map((x) => x.trim()).filter((x) => x.length > 1), [a]);
  const keepOn = store.settings.keepWriting;
  const has = Object.keys(a).some((k) => k.startsWith('w:x17.') && (a[k] ?? '').trim());
  const deleted = a['x17.end'] === 'delete';
  return (
    <div className="flex flex-col gap-4">
      {!has ? (deleted || msg ? null : <p>{T.keep.nothing}</p>) : mode === null ? (
        <>
          <Btn kind="secondary" testid="x17-delete" onClick={() => { set({ 'x17.end': 'delete' }); update((s, e) => deleteExercise(s, ctxKey, 'x17', e)); setMsg(X17.end.deletedNote); }}>{X17.end.del}</Btn>
          {keepOn ? <Btn kind="secondary" testid="x17-keep" onClick={() => { set({ 'x17.end': 'keep' }); update((s, e) => keepExercise(s, ctxKey, 'x17', null, e)); setMsg(X17.end.keptNote); }}>{X17.end.keep}</Btn> : null}
          {sentences.length ? <Btn kind="secondary" testid="x17-turn" onClick={() => setMode('pick')}>{X17.end.turn}</Btn> : null}
        </>
      ) : mode === 'pick' ? (
        <>
          <p>{X17.end.pick}</p>
          <ChoiceList label={X17.end.pick} value={[]} onPick={(id) => { setLine(sentences[Number(id)]); setMode('edit'); }} opts={sentences.map((x, i) => ({ id: String(i), label: x }))} />
        </>
      ) : (
        <>
          <TextField label={X17.end.edit} value={line} onChange={setLine} />
          <Btn kind="secondary" disabled={!line.trim()} onClick={() => { update((s, e) => saveLine(s, 'own', line, 'x17', e)); setMsg(X17.end.saved); setMode(null); }}>{X17.end.save}</Btn>
        </>
      )}
      {msg || (!has && deleted) ? <p role="status" className="card-soft">{msg || X17.end.deletedNote}</p> : null}
      {!keepOn && has ? <p className="muted">{T.keep.offNote}</p> : null}
      <Forward label={label} onClick={next} />
    </div>
  );
}

function ThenAndNow({ a, set, next, label, ctxKey }: SP) {
  const { store, update } = useApp();
  // Finished parts and skipped parts only, in time order (review N9, S8).
  const rows = useMemo(() => thenAndNowRows(store).map((r) => ({
    date: fmtShort(r.date), part: PARTS[r.part].name,
    sting: r.skippedPart ? X18.skipped : r.start || r.end ? `${r.start ?? X18.skipped} → ${r.end ?? X18.skipped}` : X18.skipped,
    replay: r.replay ?? '',
  })), [store]);
  const k = 'w:x18.a';
  const has = !!(a[k] ?? '').trim();
  return (
    <div className="flex flex-col gap-4">
      {rows.length ? (
        <table className="table-plain text-left">
          <thead><tr className="muted">{[X18.cols.date, X18.cols.part, X18.cols.sting, X18.cols.replay].map((h) => <th key={h} className="py-1 pr-2 font-medium">{h}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i} className="border-t" style={{ borderColor: 'var(--line)' }}><td className="py-1 pr-2">{r.date}</td><td className="pr-2">{r.part}</td><td className="pr-2">{r.sting}</td><td>{r.replay}</td></tr>)}</tbody>
        </table>
      ) : <p className="muted">{X18.none}</p>}
      <TextField label={X18.q} value={a[k] ?? ''} onChange={(v) => set({ [k]: v })} />
      {has && store.settings.keepWriting ? (
        <>
          <Btn kind="primary" onClick={() => { update((s, e) => keepExercise(s, ctxKey, 'x18', [k], e)); next(); }}>{T.keep.keep}</Btn>
          <Btn kind="secondary" onClick={() => { update((s, e) => deleteExercise(s, ctxKey, 'x18', e)); next(); }}>{T.keep.del}</Btn>
        </>
      ) : <Forward label={has ? label : T.skipThisOne} onClick={next} />}
    </div>
  );
}

function KitLine({ next, label }: SP) {
  const { store } = useApp();
  const nav = useNavigate();
  const l = store.chosenLine;
  return (
    <div className="flex flex-col gap-4">
      {l ? <p className="card-soft text-[1.15rem]">{l.text}</p> : <p>{KIT.line.none}</p>}
      {l ? <Forward label={label} onClick={next} /> : (
        <>
          <Btn kind="primary" onClick={() => nav('/kit/line?return=kit')}>{KIT.line.pick}</Btn>
          <Btn kind="secondary" onClick={next}>{KIT.line.go}</Btn>
        </>
      )}
    </div>
  );
}

function KitWords(p: SP) {
  const { store } = useApp();
  // The newest letter or thought check that has something to read back (language review v5, no. 8).
  const texts = [...store.writings].reverse().filter((x) => x.exerciseId === 'x4' || x.exerciseId === 'x5').map((w) => {
    const show = w.exerciseId === 'x4' ? ['x4.s3.a', 'x4.s4.a', 'x4.s5.a', 'x4.s6.a'] : ['x5.s5.a', 'x5.s6.a'];
    return show.map((k) => w.answers.find((x) => x.promptId === k)?.text).filter(Boolean) as string[];
  }).find((x) => x.length);
  if (texts) {
    return (
      <div className="flex flex-col gap-4">
        <p className="muted">{KIT.words.from}</p>
        <div className="card-soft letter">{texts.map((t, i) => <p key={i}>{t}</p>)}</div>
        <Forward label={p.label} onClick={p.next} />
      </div>
    );
  }
  const ws: WriteStep = { kind: 'write', id: 'kit.words', title: KIT.words.title, heading: KIT.words.heading, prompt: KIT.words.write, fields: [{ id: 'a' }],
    inlineKeep: { exerciseId: 'kit', keep: T.keep.keep, skip: T.keep.del } };
  return <WriteView {...p} step={ws} />;
}

function Sbo({ a, set, next, label }: SP) {
  return (
    <div className="flex flex-col gap-4">
      <p>{SBO.body}</p>
      {a.sbo === 'add' ? (<><p className="card-soft" role="status">{SBO.added}</p><Forward label={label} onClick={next} /></>) : (
        <>
          <Btn kind="secondary" testid="sbo-add" onClick={() => set({ sbo: 'add' })}>{SBO.add}</Btn>
          <Btn kind="secondary" testid="sbo-no" onClick={() => { set({ sbo: 'no' }); setTimeout(next, 0); }}>{SBO.no}</Btn>
          <p className="muted">{SBO.either}</p>
        </>
      )}
    </div>
  );
}

function B6b(p: SP & { step: CustomStep }) {
  const { a, set } = p;
  const ticked = (p.step.params?.ticked as string[]) ?? [];
  const opts = B6.a.options.filter((o) => ticked.includes(o.id));
  const pick = a.b6b;
  const ws: WriteStep = { kind: 'write', id: 'b6b', title: B6.b.title, heading: B6.b.heading, prompt: ticked.length ? B6.b.prompt : B6.b.none, fields: [{ id: 'a' }],
    inlineKeep: { exerciseId: 'b6b', keep: T.keep.keep, skip: T.keep.del } };
  if (!ticked.length) return <WriteView {...p} step={ws} />;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-[1.08rem] font-medium">{B6.b.prompt}</p>
      <ChoiceList label={B6.b.prompt} value={pick ? [pick] : []} onPick={(id) => set({ b6b: id })} opts={opts.map((o) => ({ id: o.id, label: o.label }))} />
      {pick && B6.b.examples[pick] ? <p className="muted">{fmt(B6.b.example, { text: B6.b.examples[pick] })}</p> : null}
      <WriteView {...p} step={{ ...ws, prompt: B6.b.heading }} />
    </div>
  );
}

function Scope({ next, ctxKey }: SP) {
  const nav = useNavigate();
  const { update } = useApp();
  // "Not now" leaves nothing behind and goes Home (review N13).
  const notNow = () => { update((s, e) => discardDraft(s, ctxKey, e)); nav('/'); };
  return (
    <div className="flex flex-col gap-4">
      <p>{SB.scope.text}</p>
      <Btn kind="quiet" onClick={() => nav('/check-first')}>{SB.scope.checkFirst}</Btn>
      <Btn kind="primary" onClick={next} testid="forward">{SB.scope.next}</Btn>
      <Btn kind="quiet" onClick={notNow} testid="scope-not-now">{SB.scope.notNow}</Btn>
    </div>
  );
}

function Ticks({ a, set, next, jump, finishNow }: SP) {
  const [on, setOn] = useState<boolean[]>(() => SB.c3.ticks.map(() => a['c3.ticks'] === 'ok'));
  const all = on.every(Boolean);
  return (
    <div className="flex flex-col gap-3">
      {SB.c3.ticks.map((t, i) => <Tick key={t} checked={on[i]} onChange={(v) => setOn(on.map((x, j) => (j === i ? v : x)))} testid={`tick-${i}`}>{t}</Tick>)}
      <Btn kind="primary" disabled={!all} onClick={() => { set({ 'c3.ticks': 'ok' }); setTimeout(next, 0); }} testid="forward">{SB.c3.ticksNext}</Btn>
      {!all ? <p className="muted">{SB.c3.ticksHint}</p> : null}
      <Btn kind="secondary" onClick={() => jump('c3.what')}>{SB.c3.change}</Btn>
      <Btn kind="quiet" onClick={() => { set({ 'c3.ticks': 'skip' }); setTimeout(finishNow, 0); }}>{SB.c3.skip}</Btn>
    </div>
  );
}

export function PlanView({ step, ctxKey, next }: SP & { step: Extract<StepDef, { kind: 'plan' }> }) {
  return <PlanForm target={step.target} ctxKey={ctxKey} onDone={() => next()} />;
}
