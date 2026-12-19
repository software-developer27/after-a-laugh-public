// Every change to the store is a pure function here: (store, ..., env) => new store.
import { CARDS, CHOICES, PARTS, SB } from '../data/protocol';
import type { CustomStep, PlanTarget, StepDef, WriteStep } from '../data/protocol.types';
import {
  emptyStore, PART_IDS, type CardType, type Draft, type LineKind, type MainExercise, type Mode, type PartId,
  type Rating, type RatingContext, type Route, type Step, type Store,
} from '../storage/schema';
import { addDays, dateOf, isoLocal, maxDate, ms, type LocalDate } from './dates';
import { buildSteps, chDefault, parseList, thOffer, writingKeys } from './flows';
import { ctxKey, parseCtx, type Ctx } from './context';
import { buildIcs, icsEvent, icsFileName, type IcsEvent } from './ics';
import { defaultDate, fillDefaults, isDone, mode as modeOf, nextPart, plannedPartDates, today } from './schedule';
import { durations, type Env } from './env';
import { fmt, inline } from './text';
import { LINE_LAB, LINE_TEXT, X6 } from '../data/protocol';

const clone = <T>(x: T): T => structuredClone(x);
const nowT = (env: Env) => isoLocal(env.now);

export function cardType(cardId: string, s: Store, a?: Record<string, string>): CardType {
  const c = CARDS.find((x) => x.id === cardId);
  if (!c) return 'letter';
  if (c.type === 'route') {
    // In a sitting: the route chosen or switched to now (review round 3, unknown 15). Outside one: the last route.
    const r = a ? (a.route || a._route || (s.routeOrder === 'checkFirst' ? 'check' : 'letter')) : s.lastRoute;
    return r === 'check' ? 'skillDrill' : 'letter';
  }
  return c.type;
}
const exerciseCardType = (ex: MainExercise): CardType => CARDS.find((c) => c.exercise === ex)?.type as CardType;

// ------------------------------------------------------------------ consent, settings, reset
export function giveConsent(s0: Store, env: Env): Store {
  const s = clone(s0);
  if (!s.consent) s.consent = { adult: true, selfHelp: true, pauseStop: true, at: nowT(env) };
  return s;
}
export function resetAll(env: Env): Store { return emptyStore(nowT(env)); }
export function setSettings(s0: Store, patch: Partial<Store['settings']>): Store {
  const s = clone(s0);
  s.settings = { ...s.settings, ...patch };
  return s;
}

// ------------------------------------------------------------------ starting a sitting
export interface StartOpts { shorter?: boolean; fresh?: boolean }

function lastKeptMoment(s: Store): string {
  for (const w of [...s.writings].reverse()) {
    const a = w.answers.find((x) => x.promptId === 'x4.s1.a' || x.promptId === 'x5.s1.a');
    if (a && a.text.trim()) return a.text.trim();
  }
  return '';
}

export function startSitting(s0: Store, ctx: Ctx, o: StartOpts, env: Env): Store {
  const s = clone(s0);
  const key = ctxKey(ctx);
  const t = nowT(env);
  const existing = s.drafts[key];
  if (existing && !o.fresh) {
    existing.status = 'inProgress';
    existing.lastChangeAt = t;
    // A part done before stays done while it is done again (review round 3, Sonnet 2).
    if (ctx.kind === 'part' && !s.parts[ctx.part].attempts.some((x) => x.finishedAt)) s.parts[ctx.part].status = 'inProgress';
    return s;
  }
  if (existing && o.fresh && ctx.kind === 'part') {
    const old = existing.answers._attempt;
    const p = s.parts[ctx.part];
    p.attempts = p.attempts.filter((a) => a.id !== old || a.finishedAt);
    s.ratings = s.ratings.filter((r) => !(r.context.kind === 'part' && r.context.attemptId === old));
  }
  const a: Record<string, string> = { _order: s.routeOrder };
  const td = today(env.now);
  switch (ctx.kind) {
    case 'part': {
      const p = s.parts[ctx.part];
      const id = env.uuid();
      p.attempts.push({ id, startedAt: t, finishedAt: null, version: o.shorter ? 'shorter' : 'full' });
      // A part done before stays done while it is done again (review N1): the draft carries the new attempt.
      if (!p.attempts.some((x) => x.finishedAt)) p.status = 'inProgress';
      p.updatedAt = t;
      a._attempt = id;
      a._v = o.shorter ? 'shorter' : 'full';
      if (ctx.part === 'd1') {
        a._x4first = s.seen.includes('x4') ? '0' : '1';
        a._goAsked = s.seen.includes('go') || p.attempts.some((x) => x.finishedAt) ? '1' : '0';
      } else {
        const prev = [...p.attempts].reverse().find((x) => x.finishedAt && x.choice);
        a._chDefault = chDefault(s, ctx.part as 'd2', prev?.choice);
        const idx = PART_IDS.indexOf(ctx.part);
        const nxt = PART_IDS[idx + 1];
        // Do it again: don't plan a part that is already done.
        if (nxt && isDone(s, nxt)) a._planNext = '0';
        if (ctx.part === 'd3' && s.course.closedAt && s.course.followUps === 'no') a._planNext = '0';
      }
      if (ctx.part === 'd3') a._sbo = env.flags.stepsBack && s.stepsBack.status === 'notStarted' && !s.stepsBack.offeredAt ? '1' : '0';
      break;
    }
    case 'daily': {
      const id = env.uuid();
      const route: Route = s.lastRoute ?? (s.routeOrder === 'checkFirst' ? 'check' : 'letter');
      s.daily.push({ id, date: td, focus: s.focusNext, route, startedAt: t, finishedAt: null });
      a._daily = id;
      a._focus = String(s.focusNext);
      a._route = route;
      a._prefill = lastKeptMoment(s);
      if (s.seen.includes('askRoute')) { a._askRoute = '1'; s.seen = s.seen.filter((x) => x !== 'askRoute'); }
      break;
    }
    case 'close': a._x11read = s.seen.includes('x11') ? '1' : '0'; break;
    case 'kit': {
      const id = env.uuid();
      s.kitRuns.push({ id, startedAt: t, finishedAt: null });
      a._kit = id;
      break;
    }
    case 'card': {
      const c = s.cards[ctx.card];
      a._rot = String(c?.rotation ?? 0);
      s.cards[ctx.card] = { firstOpenedAt: c?.firstOpenedAt ?? t, lastOpenedAt: t, finishedAt: c?.finishedAt ?? null, rotation: c?.rotation ?? 0, ...(c?.doneOn ? { doneOn: c.doneOn } : {}) };
      s.shelf.lastCardType = cardType(ctx.card, s);
      if (ctx.card === 'x24') {
        a._route = s.lastRoute ?? '';
        a._focus = String(s.focusNext);
        a._prefill = lastKeptMoment(s);
      }
      break;
    }
    case 'stepsFirst':
      a._x2read = s.seen.includes('x2') ? '1' : '0';
      a._examples = s.stepsBack.steps.length === 0 ? '1' : '0';
      break;
    case 'stepsEdit':
    case 'stepsDate': {
      const st = s.stepsBack.steps[ctx.n - 1];
      if (st) {
        a['sb:c3.what.a'] = st.what;
        a['sb:c3.expect.a'] = st.expectation;
        a['c3.m4'] = String(st.sureBefore);
        a['c3.helper'] = st.helperLeftOut;
        if (st.helperOther) a['c3.helper:other'] = st.helperOther;
        if (ctx.kind === 'stepsDate') a['c3.ticks'] = 'ok';
        a['plan.date'] = st.plannedFor;
        if (st.plannedTime) a['plan.time'] = st.plannedTime;
        if (st.place) a['plan.place'] = st.place;
      }
      break;
    }
    case 'stepsCheck':
    case 'stepsNext': {
      const st = s.stepsBack.steps[ctx.n - 1];
      if (st) a['sb:c3.what.a'] = st.what; // prefill for the next step (C7 then C3 screen 1)
      break;
    }
    case 'stepsWrite': {
      const st = s.stepsBack.steps[ctx.n - 1];
      a._prefill = fmt(SB.gotInTheWay, { what: inline(st?.what ?? '') });
      break;
    }
  }
  a._ask0 = s.seen.includes('askRoute') ? '1' : '0';
  s.drafts[key] = { context: key, stepIndex: 0, answers: a, pauseEndsAt: null, pauseHeldMs: null, lastChangeAt: t, startedAt: t, status: 'inProgress' };
  return s;
}

// ------------------------------------------------------------------ draft edits
export function setAnswers(s0: Store, key: string, patch: Record<string, string | null>, env: Env): Store {
  const s = clone(s0);
  const d = s.drafts[key];
  if (!d) return s0;
  let edited = false;
  for (const [k, v] of Object.entries(patch)) {
    if (isFreeText(k) && (d.answers[k] ?? null) !== v) edited = true;
    if (v === null) delete d.answers[k]; else d.answers[k] = v;
  }
  d.lastChangeAt = nowT(env);
  if (edited) d.editedAt = nowT(env); // R34 counts 24 hours from the last edit, not from moving between screens
  return s;
}
export function setStepIndex(s0: Store, key: string, i: number, env: Env): Store {
  const s = clone(s0);
  const d = s.drafts[key];
  if (!d) return s0;
  d.stepIndex = Math.max(0, i);
  d.lastChangeAt = nowT(env);
  if (d.status === 'leftOpen') d.status = 'inProgress';
  return s;
}

/** The writing key for a field. */
export function fieldKey(step: WriteStep, fieldId: string): string {
  return `${step.keepAlways ? 'sb' : 'w'}:${step.id}.${fieldId}`;
}

function ratingContext(ctx: Ctx, d: Draft): RatingContext | null {
  switch (ctx.kind) {
    case 'part': return { kind: 'part', partId: ctx.part, attemptId: d.answers._attempt };
    case 'card': return { kind: 'card', cardId: ctx.card };
    case 'kit': return { kind: 'kit', runId: d.answers._kit };
    case 'daily': return { kind: 'daily', dailyId: d.answers._daily };
    case 'close': return { kind: 'close' };
    case 'stepsFirst': return { kind: 'steps', sitting: 'first', n: 0 };
    case 'stepsCheck': case 'stepsNext': case 'stepsWrite': return { kind: 'steps', sitting: 'check', n: ctx.n };
    default: return null;
  }
}
const sameCtx = (a: RatingContext, b: RatingContext) => JSON.stringify(a) === JSON.stringify(b);

export function writingContext(ctx: Ctx, d: Draft): string {
  switch (ctx.kind) {
    case 'part': return `part:${ctx.part}:${d.answers._attempt}`;
    case 'daily': return `daily:${d.answers._daily}`;
    case 'kit': return `kit:${d.answers._kit}`;
    case 'card': return `card:${ctx.card}:${d.startedAt}`;
    default: return `${ctxKey(ctx)}:${d.startedAt}`;
  }
}

function dropKeys(d: Draft, keys: string[]) { for (const k of keys) delete d.answers[k]; }
/** Free text that follows "Keep what I write" (R34): writing fields, own words and "something else" (review S4, N16). */
export const isFreeText = (k: string) => k.startsWith('w:') || /:(other|own)$/.test(k);

/** Called when the person moves forward from a step. Saves what the step decides (idempotent). */
export function commitStep(s0: Store, key: string, step: StepDef, env: Env): Store {
  const ctx = parseCtx(key);
  if (!ctx || !s0.drafts[key]) return s0;
  const s = clone(s0);
  const d = s.drafts[key];
  const a = d.answers;
  const t = nowT(env);
  const keepOn = s.settings.keepWriting;
  d.lastChangeAt = t;

  switch (step.kind) {
    case 'rating': {
      if (step.measure === 'M4') break;
      const rc = ratingContext(ctx, d);
      const raw = a[step.id];
      if (!rc || raw === undefined) break;
      const value: Rating['value'] = /^\d+$/.test(raw) ? Number(raw) : (raw as Rating['value']);
      s.ratings = s.ratings.filter((r) => !(r.measure === step.measure && r.moment === step.moment && sameCtx(r.context, rc)));
      s.ratings.push({ id: env.uuid(), measure: step.measure, value, moment: step.moment as Rating['moment'], context: rc, at: t });
      if (step.measure === 'M3') {
        // Going Back and answering again replaces this sitting's earlier answer (review O12, N22).
        s.shelf.notForMe = s.shelf.notForMe.filter((x) => ms(x.at) < ms(d.startedAt));
        if (a._order === 'letterFirst' || a._order === 'checkFirst') s.routeOrder = a._order;
        if (a._ask0 !== '1') s.seen = s.seen.filter((x) => x !== 'askRoute');
        if (value === 'notForMe') applyNotForMe(s, ctx, step.m3About ?? '', a, t);
      }
      break;
    }
    case 'read':
      if (step.marks && !s.seen.includes(step.marks)) s.seen.push(step.marks);
      if (step.thId && !s.thRead.some((r) => r.thId === step.thId)) s.thRead.push({ thId: step.thId, at: t });
      break;
    case 'tapArea': {
      const areas = parseList(a[step.id]) as Store['bodyMap'][number]['areas'];
      const c = writingContext(ctx, d);
      s.bodyMap = s.bodyMap.filter((b) => b.context !== c);
      s.bodyMap.push({ at: t, areas, context: c });
      break;
    }
    case 'choose': {
      if (step.commit === 'helpers') {
        const ticked = parseList(a[step.id]) as Store['helpers'][number]['ticked'];
        s.helpers = s.helpers.filter((h) => ms(h.at) < ms(d.startedAt));
        s.helpers.push({ at: t, ticked, picked: null });
      }
      if (step.commit === 'whatChanged') {
        const ticked = parseList(a[step.id]);
        s.stepsBack.whatChanged = { at: t, ticked, ...(a['c2a:other'] && s.settings.keepWriting ? { other: a['c2a:other'] } : {}), picked: null };
      }
      if (step.id === 'c2p' && s.stepsBack.whatChanged) s.stepsBack.whatChanged.picked = a.c2p ?? null;
      if (step.id === 'c2n' && a.c2n === 'close') { /* applied at finish */ }
      break;
    }
    case 'write':
      if (step.drop) dropKeys(d, step.drop);
      if (step.inlineKeep && !keepOn) dropKeys(d, writingKeys(a, step.id));
      if (step.id === 'c5.l') saveCompare(s, ctx, d, t);
      break;
    case 'keep':
      if (!keepOn) dropKeys(d, writingKeys(a, step.exerciseId));
      break;
    case 'custom':
      commitCustom(s, ctx, d, step, env);
      break;
    default: break;
  }
  return s;
}

function applyNotForMe(s: Store, ctx: Ctx, about: string, a: Record<string, string>, t: string) {
  const ownType = ctx.kind === 'card' ? cardType(ctx.card, s, a) : null; // before routeOrder changes below
  if (about === 'route' || (ctx.kind === 'card' && ctx.card === 'x24')) {
    const r = (a.route as Route) || (a._route as Route) || 'letter';
    s.routeOrder = r === 'letter' ? 'checkFirst' : 'letterFirst';
    if (!s.seen.includes('askRoute')) s.seen.push('askRoute');
  }
  let type: CardType | null = null;
  if (ctx.kind === 'card') type = ownType;
  else if (about && about !== 'route' && about !== 'steps') type = exerciseCardType(about as MainExercise);
  if (type) s.shelf.notForMe.push({ type, at: t });
}

function commitCustom(s: Store, ctx: Ctx, d: Draft, step: CustomStep, env: Env) {
  const a = d.answers;
  const t = nowT(env);
  switch (step.component) {
    case 'route':
      if (ctx.kind === 'part' && (a.route === 'letter' || a.route === 'check')) setAttempt(s, ctx.part, a._attempt, { route: a.route });
      break;
    case 'x6': {
      const k = a.x6 as LineKind | undefined;
      if (!k) break;
      const text = k === 'own' ? (a['x6:own'] ?? '').trim() : k === 'nothing' ? LINE_TEXT.nothing : k === 'later' ? LINE_TEXT.laterPrefix + (X6.options.find((o) => o.id === 'later')?.sub ?? '') : X6.options.find((o) => o.id === k)?.label ?? '';
      if (k === 'own' && !text) break;
      s.chosenLine = { kind: k, text, source: 'x6', at: t };
      break;
    }
    case 'linelab': {
      const n = Number(step.params?.scene) as 1 | 2 | 3;
      const choice = a[step.id] as 'calm' | 'nothing' | 'later' | 'own' | undefined;
      if (!choice) break;
      s.lineLab = s.lineLab.filter((x) => !(x.scene === n && ms(x.at) >= ms(d.startedAt)));
      const own = (a[`w:${step.id}.own`] ?? '').trim();
      s.lineLab.push({ at: t, scene: n, choice, ...(choice === 'own' && own && s.settings.keepWriting ? { ownText: own } : {}) });
      if (!s.settings.keepWriting) delete a[`w:${step.id}.own`];
      break;
    }
    case 'go': {
      const m: Mode = a.go === 'checkinsDaily' || a.go === 'justThis' ? a.go : 'checkins';
      const td = today(env.now);
      const prevHistory = s.goOn?.history ?? [];
      s.goOn = {
        mode: m, chosenAt: t,
        dailyFrom: m === 'checkinsDaily' ? addDays(td, 1) : null, dailyTo: m === 'checkinsDaily' ? addDays(td, 14) : null,
        dailyTime: s.goOn?.dailyTime ?? null, history: [...prevHistory.filter((h) => ms(h.at) < ms(d.startedAt)), { mode: m, at: t }],
      };
      if (!s.seen.includes('go')) s.seen.push('go');
      break;
    }
    case 'ch': {
      if (ctx.kind !== 'part') break;
      const choice = a.ch as MainExercise | undefined;
      if (!choice) break;
      setAttempt(s, ctx.part, a._attempt, { choice });
      const opts = CHOICES[ctx.part as 'd2'];
      const other = opts.find((o) => o !== choice) as MainExercise;
      s.shelf.passedOver = s.shelf.passedOver.filter((p) => p.cardId !== other && p.cardId !== choice);
      s.shelf.passedOver.push({ cardId: other, at: t });
      break;
    }
    case 'thslot': {
      if (ctx.kind !== 'part') break;
      const choice = (a.ch as MainExercise) || (a._chDefault as MainExercise);
      if (!a._th) a._th = thOffer(s, ctx.part, choice);
      const read = a.thslot && a.thslot !== 'skip' ? a.thslot : null;
      setAttempt(s, ctx.part, a._attempt, { thOffered: read ?? a._th });
      break;
    }
    case 'sbo': {
      if (a.sbo !== 'add' && a.sbo !== 'no') break;
      s.stepsBack.offeredAt = s.stepsBack.offeredAt ?? t;
      if (a.sbo === 'add' && (s.stepsBack.status === 'notStarted' || s.stepsBack.status === 'declined')) { s.stepsBack.status = 'added'; s.stepsBack.addedAt = t; }
      if (a.sbo === 'no' && s.stepsBack.status === 'notStarted') s.stepsBack.status = 'declined';
      break;
    }
    case 'b6b': {
      const last = s.helpers[s.helpers.length - 1];
      if (last && ms(last.at) >= ms(d.startedAt)) last.picked = a.b6b ?? null;
      if (!s.settings.keepWriting) delete a['w:b6b.a'];
      break;
    }
    case 'kitwords':
      if (!s.settings.keepWriting) delete a['w:kit.words.a'];
      break;
    case 'x18table':
      if (!s.settings.keepWriting) delete a['w:x18.a'];
      break;
    case 'x17end':
      if (!s.settings.keepWriting || a['x17.end'] === 'delete') dropKeys(d, writingKeys(a, 'x17'));
      break;
    default: break;
  }
}

function setAttempt(s: Store, p: PartId, attemptId: string, patch: Partial<Store['parts']['d1']['attempts'][number]>) {
  const at = s.parts[p].attempts.find((x) => x.id === attemptId);
  if (at) Object.assign(at, patch);
}

function saveCompare(s: Store, ctx: Ctx, d: Draft, t: string) {
  if (ctx.kind !== 'stepsCheck') return;
  const st = s.stepsBack.steps[ctx.n - 1];
  if (!st) return;
  const a = d.answers;
  const keep = s.settings.keepWriting;
  const sure = a['c5.m4'];
  st.compare = {
    at: t,
    happened: keep ? (a['w:c5.h.a'] ?? '').trim() || null : null,
    comparedWith: (a['c5.cmp'] as 'better') ?? null,
    sureAfter: sure === undefined ? null : /^\d+$/.test(sure) ? Number(sure) : 'skip',
    learned: keep ? (a['w:c5.l.a'] ?? '').trim() || null : null,
  };
  st.updatedAt = t;
  if (!keep) { delete a['w:c5.h.a']; delete a['w:c5.l.a']; }
}

// ------------------------------------------------------------------ Keep or Delete (§9.5, R34)
export function keepExercise(s0: Store, key: string, exerciseId: string, keys: string[] | null, env: Env): Store {
  const ctx = parseCtx(key);
  const s = clone(s0);
  const d = s.drafts[key];
  if (!ctx || !d || !s.settings.keepWriting) return s0;
  const ks = keys ?? writingKeys(d.answers, exerciseId);
  const answers = ks.map((k) => ({ promptId: k.slice(2), text: (d.answers[k] ?? '').trim() })).filter((x) => x.text);
  const c = writingContext(ctx, d);
  s.writings = s.writings.filter((w) => !(w.exerciseId === exerciseId && w.context === c));
  if (answers.length) s.writings.push({ id: env.uuid(), exerciseId, answers, context: c, at: nowT(env) });
  if (!s.seen.includes('keepNote')) s.seen.push('keepNote');
  return s;
}
export function deleteExercise(s0: Store, key: string, exerciseId: string, env: Env): Store {
  const ctx = parseCtx(key);
  const s = clone(s0);
  const d = s.drafts[key];
  if (!ctx || !d) return s0;
  dropKeys(d, writingKeys(d.answers, exerciseId));
  const c = writingContext(ctx, d);
  s.writings = s.writings.filter((w) => !(w.exerciseId === exerciseId && w.context === c));
  d.lastChangeAt = nowT(env);
  if (!s.seen.includes('keepNote')) s.seen.push('keepNote');
  return s;
}
export function deleteWriting(s0: Store, id: string): Store {
  const s = clone(s0);
  s.writings = s.writings.filter((w) => w.id !== id);
  return s;
}

/** R34 with Keep off: free writing in drafts goes 24 hours after the last edit. */
export function purgeOldWriting(s0: Store, env: Env): Store {
  if (s0.settings.keepWriting) return s0;
  const limit = durations(env.speed).purgeMs;
  let changed = false;
  const s = clone(s0);
  for (const d of Object.values(s.drafts)) {
    if (env.now.getTime() - ms(d.editedAt ?? d.lastChangeAt) >= limit) {
      const ks = Object.keys(d.answers).filter(isFreeText);
      if (ks.length) { dropKeys(d, ks); changed = true; }
    }
  }
  return changed ? s : s0;
}

// ------------------------------------------------------------------ the X17 ending and line saving
export function saveLine(s0: Store, kind: LineKind, text: string, source: 'x6' | 'x14' | 'x17', env: Env): Store {
  const s = clone(s0);
  const tx = text.trim();
  if (!tx) return s0;
  s.chosenLine = { kind, text: tx, source, at: nowT(env) };
  return s;
}
export function lineFromScene(scene: number, choice: 'calm' | 'later' | 'own', own: string): string {
  const sc = LINE_LAB.scenes[scene - 1];
  if (choice === 'calm') return sc.calm;
  if (choice === 'later') return sc.later;
  return own;
}

// ------------------------------------------------------------------ plan steps (R17, R22, R39, §6.2)
export interface PlanValues { date: LocalDate | null; time: string | null; place?: string | null; alert: boolean; date2?: LocalDate | null }
export interface PlanResult { store: Store; ics: { name: string; content: string } | null }

/** The part a daily plan sets a date for: never one that is already done (review U3, O4, N11). */
export function dailyPart(s: Store, target: { withPart?: PartId | null }): PartId | null {
  const p = target.withPart ?? null;
  return p && !isDone(s, p) ? p : null;
}

export function planDefaults(s: Store, key: string, target: PlanTarget, env: Env): { date: LocalDate | null; date2?: LocalDate | null; time: string; min: LocalDate; max?: LocalDate; noDate?: boolean } {
  const td = today(env.now);
  const time = '19:00';
  switch (target.type) {
    case 'part': {
      const p = target.part;
      const existing = s.parts[p].plannedFor;
      const inD1 = key === 'part:d1' && p === 'd2';
      if (inD1) return { date: existing ?? addDays(td, 3), time: s.parts[p].plannedTime ?? time, min: addDays(td, 2), max: addDays(td, 4) };
      const future = existing && existing >= td ? existing : null;
      return { date: future ?? maxDate(defaultDate(s, p, td), td), time: s.parts[p].plannedTime ?? time, min: td };
    }
    case 'daily': {
      const inD1 = key === 'part:d1';
      if (inD1) return { date: s.parts.d2.plannedFor ?? addDays(td, 3), time: s.goOn?.dailyTime ?? time, min: addDays(td, 2), max: addDays(td, 4) };
      const p = dailyPart(s, target);
      if (!p) return { date: null, time: s.goOn?.dailyTime ?? time, min: td, noDate: true };
      const ex = s.parts[p].plannedFor;
      const def = modeOf(s) === 'justThis' ? addDays(td, 1) : maxDate(defaultDate(s, p, td), td);
      return { date: ex && ex >= td ? ex : def, time: s.goOn?.dailyTime ?? time, min: td };
    }
    case 'followups': {
      // Never a date in the past; from Close the course, "2 and 5 weeks from now" (review N10).
      const fresh4 = key === 'close' ? addDays(td, 14) : maxDate(defaultDate(s, 'd4', td), td);
      const fresh5 = key === 'close' ? addDays(td, 35) : maxDate(defaultDate(s, 'd5', td), td);
      const e4 = s.parts.d4.plannedFor, e5 = s.parts.d5.plannedFor;
      const keep = !!e4 && !!e5 && e4 >= td && e5 >= td;
      return { date: keep ? e4 : fresh4, date2: keep ? e5 : fresh5, time: s.parts.d4.plannedTime ?? time, min: td };
    }
    case 'step': {
      const d = s.drafts[key];
      return { date: d?.answers['plan.date'] ?? addDays(td, 2), time: d?.answers['plan.time'] ?? time, min: td };
    }
    case 'x22': return { date: s.missions.x22?.plannedFor ?? addDays(td, 2), time, min: td };
  }
}

/** how: 'calendar' (save and download .ics), 'save' (save only), 'skip' (save the default date, R39). */
export function savePlan(s0: Store, key: string, target: PlanTarget, v: PlanValues, how: 'calendar' | 'save' | 'skip', env: Env): PlanResult {
  const s = clone(s0);
  const td = today(env.now);
  const events: IcsEvent[] = [];
  let kind: 'part' | 'daily' | 'step' = 'part';
  const justThis = modeOf(s) === 'justThis';
  const defs = planDefaults(s0, key, target, env);
  const shown = (d?: string | null): d is string => !!d && d >= defs.min && (!defs.max || d <= defs.max);
  const t = nowT(env);
  switch (target.type) {
    case 'part': {
      const r = s.parts[target.part];
      // Skip keeps the date the screen showed, so mode 3 to 1 gives tomorrow either way (review round 3, unknown 8).
      if (how === 'skip') { r.plannedFor = justThis && !r.plannedFor ? null : r.plannedFor ?? (shown(v.date) ? v.date : defs.date); }
      else { r.plannedFor = v.date; r.plannedTime = v.time; r.place = v.place?.trim() || null; }
      r.updatedAt = t;
      if (how === 'calendar' && r.plannedFor) events.push(icsEvent('part', r.plannedFor, v.time ?? '19:00', v.alert, r.place));
      break;
    }
    case 'daily': {
      const p = key === 'part:d1' ? 'd2' : dailyPart(s0, target);
      const r = p ? s.parts[p] : null;
      if (r) {
        if (how === 'skip') r.plannedFor = r.plannedFor ?? (shown(v.date) ? v.date : defs.date);
        else { r.plannedFor = v.date; r.plannedTime = v.time; }
        r.updatedAt = t;
      }
      if (s.goOn && how !== 'skip') s.goOn.dailyTime = v.time;
      if (how === 'calendar' && s.goOn?.dailyFrom && s.goOn.dailyTo) {
        kind = 'daily';
        if (r?.plannedFor) events.push(icsEvent('part', r.plannedFor, v.time ?? '19:00', v.alert));
        const skip = new Set(plannedPartDates(s));
        if (!isDone(s, 'd3') && s.parts.d3.plannedFor === null) skip.add(defaultDate(s, 'd3', td));
        for (let d = s.goOn.dailyFrom; d <= s.goOn.dailyTo; d = addDays(d, 1)) if (!skip.has(d)) events.push(icsEvent('daily', d, v.time ?? '19:00', v.alert));
      }
      break;
    }
    case 'followups': {
      const r4 = s.parts.d4, r5 = s.parts.d5;
      if (how === 'skip') {
        if (!justThis) { r4.plannedFor = r4.plannedFor ?? defs.date ?? null; r5.plannedFor = r5.plannedFor ?? defs.date2 ?? null; }
      } else { r4.plannedFor = v.date; r5.plannedFor = v.date2 ?? null; r4.plannedTime = v.time; r5.plannedTime = v.time; }
      r4.updatedAt = t; r5.updatedAt = t;
      if (key === 'close' && how !== 'skip') s.course.followUps = 'yes';
      if (how === 'calendar') {
        if (r4.plannedFor) events.push(icsEvent('part', r4.plannedFor, v.time ?? '19:00', v.alert));
        if (r5.plannedFor) events.push(icsEvent('part', r5.plannedFor, v.time ?? '19:00', v.alert));
      }
      break;
    }
    case 'step': {
      kind = 'step';
      const d = s.drafts[key];
      const ctx = parseCtx(key);
      if (!d || !ctx) break;
      d.answers['plan.date'] = v.date ?? defs.date ?? td;
      if (v.time) d.answers['plan.time'] = v.time;
      if (v.place) d.answers['plan.place'] = v.place; else delete d.answers['plan.place'];
      const st = upsertStep(s, ctx, d, env);
      if (how === 'calendar' && st) events.push(icsEvent('step', st.plannedFor, st.plannedTime ?? '19:00', v.alert, st.place));
      break;
    }
    case 'x22': {
      s.missions.x22 = { plannedFor: how === 'skip' ? defs.date : v.date, outcome: null };
      kind = 'step';
      if (how === 'calendar' && v.date) events.push(icsEvent('step', v.date, v.time ?? '19:00', v.alert));
      break;
    }
  }
  const ics = events.length ? { name: icsFileName(kind, events[0].date), content: buildIcs(events, env.now, env.uuid) } : null;
  return { store: s, ics };
}

const SIZE: Record<string, Step['size']> = { bigger: 'bigger', sameNewPlace: 'sameNewPlace', easier: 'easier' };

/** Creates the planned step (C3 screen 6) or replaces it when editing. */
function upsertStep(s: Store, ctx: Ctx, d: Draft, env: Env): Step | null {
  const a = d.answers;
  const t = nowT(env);
  const sure = a['c3.m4'];
  const helper = (a['c3.helper'] as Step['helperLeftOut']) || 'none';
  const base = {
    what: (a['sb:c3.what.a'] ?? '').trim(), expectation: (a['sb:c3.expect.a'] ?? '').trim(),
    sureBefore: (sure !== undefined && /^\d+$/.test(sure) ? Number(sure) : 'skip') as Step['sureBefore'],
    helperLeftOut: helper, ...(helper === 'other' && a['c3.helper:other'] && s.settings.keepWriting ? { helperOther: a['c3.helper:other'] } : {}),
    ticks: { small: true, chosen: true, notThem: true, noPower: true, safe: true, at: t } as Step['ticks'],
    plannedFor: a['plan.date'], plannedTime: a['plan.time'] ?? null, place: a['plan.place'] ?? null, updatedAt: t,
  };
  if (!base.what && ctx.kind !== 'stepsDate') return null; // a step needs its text (review S6)
  if (ctx.kind === 'stepsEdit' || ctx.kind === 'stepsDate') {
    const st = s.stepsBack.steps[ctx.n - 1];
    if (!st) return null;
    if (ctx.kind === 'stepsDate') { st.plannedFor = base.plannedFor; st.plannedTime = base.plannedTime; st.place = base.place; st.updatedAt = t; }
    else Object.assign(st, base, { helperOther: base.helperOther });
    if (helper !== 'other') delete st.helperOther;
    return st;
  }
  const mark = a._stepN ? Number(a._stepN) : 0;
  if (mark && s.stepsBack.steps[mark - 1]) { Object.assign(s.stepsBack.steps[mark - 1], base); return s.stepsBack.steps[mark - 1]; }
  if (s.stepsBack.steps.length >= 3) return null; // R25
  const n = (s.stepsBack.steps.length + 1) as 1 | 2 | 3;
  const size: Step['size'] = ctx.kind === 'stepsFirst' ? 'first' : SIZE[a.c7] ?? 'sameNewPlace';
  const st: Step = { n, size, ...base, log: [], compare: null, stuckShown: false };
  s.stepsBack.steps.push(st);
  s.stepsBack.status = 'active';
  s.stepsBack.closedAt = null; // a new step after Close this part opens the part again
  s.stepsBack.addedAt = s.stepsBack.addedAt ?? nowT(env);
  a._stepN = String(n);
  return st;
}

// ------------------------------------------------------------------ finishing
export interface DoneInfo { route: string; ctx: Ctx; next?: string }

export function finishSitting(s0: Store, key: string, env: Env): { store: Store; done: DoneInfo } {
  const ctx = parseCtx(key) as Ctx;
  const s = clone(s0);
  const d = s.drafts[key];
  const a = d?.answers ?? {};
  const t = nowT(env);
  const td = today(env.now);
  const steps = d ? buildSteps(ctx, s0, a) : [];
  const usedLetter = steps.some((x) => x.id.startsWith('x4.'));
  if (usedLetter && !s.seen.includes('x4')) s.seen.push('x4');
  let done: DoneInfo = { route: '#/', ctx };
  switch (ctx.kind) {
    case 'part': {
      const p = s.parts[ctx.part];
      const at = p.attempts.find((x) => x.id === a._attempt);
      if (at) { at.finishedAt = t; if (ctx.part === 'd1' && (a.route === 'letter' || a.route === 'check')) at.route = a.route; }
      p.status = 'finished';
      p.updatedAt = t;
      if (ctx.part === 'd1' && (a.route === 'letter' || a.route === 'check')) s.lastRoute = a.route;
      if (ctx.part === 'd1' && !s.goOn) s.goOn = { mode: 'checkins', chosenAt: t, dailyFrom: null, dailyTo: null, dailyTime: null, history: [{ mode: 'checkins', at: t }] };
      fillDefaults(s, td);
      done = { route: `#/part/${ctx.part}/done`, ctx };
      break;
    }
    case 'daily': {
      const e = s.daily.find((x) => x.id === a._daily);
      if (e) { e.finishedAt = t; if (a.route === 'letter' || a.route === 'check') e.route = a.route; s.lastRoute = e.route; }
      if (Number(a._focus) === s.focusNext) s.focusNext = (s.focusNext + 1) % 7; // used only when finished (review S5)
      done = { route: '#/write/done', ctx };
      break;
    }
    case 'close': {
      s.course.closedAt = t;
      s.course.followUps = a['cl.fu'] === 'no' ? 'no' : 'yes';
      for (const p of ['d2', 'd3'] as PartId[]) if (!isDone(s, p)) s.parts[p].plannedFor = null;
      if (s.course.followUps === 'no') for (const p of ['d4', 'd5'] as PartId[]) if (!isDone(s, p)) s.parts[p].plannedFor = null;
      if (!s.seen.includes('x11')) s.seen.push('x11');
      done = { route: '#/close/done', ctx };
      break;
    }
    case 'kit': {
      const r = s.kitRuns.find((x) => x.id === a._kit);
      if (r) r.finishedAt = t;
      done = { route: '#/kit/done', ctx };
      break;
    }
    case 'card': {
      const c = s.cards[ctx.card];
      if (c) { c.finishedAt = t; c.rotation = (c.rotation ?? 0) + 1; c.doneOn = [...new Set([...(c.doneOn ?? []), dateOf(t)])]; }
      if (ctx.card === 'x24' && Number(a._focus) === s.focusNext) s.focusNext = (s.focusNext + 1) % 7;
      if (ctx.card === 'x24' && (a.route === 'letter' || a.route === 'check' || a._route)) s.lastRoute = (a.route || a._route) as Route;
      if (ctx.card === 'x24') s.shelf.lastCardType = cardType('x24', s, a);
      done = { route: ctx.card.startsWith('th') ? '#/ways' : '#/shelf', ctx };
      break;
    }
    case 'stepsFirst': {
      let line = 'first';
      if (a.c2n === 'close') { s.stepsBack.status = 'closed'; s.stepsBack.closedAt = t; line = 'closed'; }
      else if (a['c3.ticks'] === 'skip' || !a._stepN) line = 'skip';
      done = { route: `#/steps/done?line=${line}&n=${a._stepN ?? ''}`, ctx };
      break;
    }
    case 'stepsCheck': {
      let line = 'planned';
      if (ctx.n >= 3) { s.stepsBack.status = 'closed'; s.stepsBack.closedAt = t; line = 'last'; }
      else if (a.c7 === 'none') { s.stepsBack.status = 'closed'; s.stepsBack.closedAt = t; line = 'none'; }
      else if (a['c3.ticks'] === 'skip' || !a._stepN) line = 'skip';
      done = { route: `#/steps/done?line=${line}&n=${a._stepN ?? ''}`, ctx };
      break;
    }
    case 'stepsNext': {
      const line = a['c3.ticks'] === 'skip' || !a._stepN ? 'skip' : 'planned';
      done = { route: `#/steps/done?line=${line}&n=${a._stepN ?? ''}`, ctx };
      break;
    }
    case 'stepsEdit':
    case 'stepsDate':
      done = { route: '#/', ctx };
      break;
    case 'stepsWrite': {
      if (a['sbw.end'] === 'plan' && s.stepsBack.steps.length < 3) { done = { route: '#/', ctx, next: `steps:next:${ctx.n}` }; }
      else {
        s.stepsBack.status = 'closed'; s.stepsBack.closedAt = t;
        done = { route: `#/steps/done?line=${s.stepsBack.steps.length >= 3 ? 'last' : 'closed'}`, ctx };
      }
      break;
    }
  }
  delete s.drafts[key];
  return { store: s, done };
}

// ------------------------------------------------------------------ pause, leave open, stop (R9, R32, R33)
export function leaveOpen(s0: Store, key: string, env: Env): Store {
  const s = clone(s0);
  const d = s.drafts[key];
  const ctx = parseCtx(key);
  if (!d || !ctx) return s0;
  d.status = 'leftOpen';
  d.lastChangeAt = nowT(env);
  if (ctx.kind === 'part' && !s.parts[ctx.part].attempts.some((x) => x.finishedAt)) { s.parts[ctx.part].status = 'leftOpen'; s.parts[ctx.part].updatedAt = nowT(env); }
  cleanOnLeave(s, key);
  return s;
}

/** On Stop or Leave open: text promised to be deleted is deleted (X15, warm-up; review O8), and a half-done
 *  "Change the step" or "new date" is dropped, since it holds nothing worth keeping (review S1, U5, N7). */
function cleanOnLeave(s: Store, key: string) {
  const ctx = parseCtx(key);
  const d = s.drafts[key];
  if (!ctx || !d) return;
  if (ctx.kind === 'stepsEdit' || ctx.kind === 'stepsDate') { delete s.drafts[key]; return; }
  for (const st of buildSteps(ctx, s, d.answers)) if (st.kind === 'write' && st.drop) dropKeys(d, st.drop);
}

export function stopSitting(s0: Store, key: string, reason: Store['stops'][number]['reason'], env: Env): Store {
  let s = leaveOpen(s0, key, env);
  s = clone(s);
  s.stops.push({ at: nowT(env), reason, context: key });
  const d = s.drafts[key];
  if (d && !s.settings.keepWriting) dropKeys(d, Object.keys(d.answers).filter(isFreeText));
  if (reason === 'tooMuch' || reason === 'unwell') s.reminders.quietDay = today(env.now);
  return s;
}

/** The 20-second pause (R35): an absolute end time that survives reload, sleep and Pause. */
export function ensurePause(s0: Store, key: string, env: Env): Store {
  const d = s0.drafts[key];
  if (!d || d.pauseEndsAt) return s0;
  if (d.pauseHeldMs !== null) return resumePause(s0, key, env); // back after Pause, reload or Leave open (review U2, O5, N8)
  const s = clone(s0);
  s.drafts[key].pauseEndsAt = isoLocal(new Date(env.now.getTime() + durations(env.speed).pauseMs));
  return s;
}
export function holdPause(s0: Store, key: string, env: Env): Store {
  const d = s0.drafts[key];
  if (!d || !d.pauseEndsAt) return s0;
  const s = clone(s0);
  const left = Math.max(0, ms(d.pauseEndsAt) - env.now.getTime());
  s.drafts[key].pauseHeldMs = left;
  s.drafts[key].pauseEndsAt = null;
  return s;
}
export function resumePause(s0: Store, key: string, env: Env): Store {
  const d = s0.drafts[key];
  if (!d || d.pauseHeldMs === null) return s0;
  const s = clone(s0);
  s.drafts[key].pauseEndsAt = isoLocal(new Date(env.now.getTime() + d.pauseHeldMs));
  s.drafts[key].pauseHeldMs = null;
  return s;
}
export function clearPause(s0: Store, key: string): Store {
  const d = s0.drafts[key];
  if (!d) return s0;
  const s = clone(s0);
  s.drafts[key].pauseEndsAt = null;
  s.drafts[key].pauseHeldMs = null;
  return s;
}

// ------------------------------------------------------------------ parts: skip, dates (R12, R6)
export function skipPart(s0: Store, p: PartId, env: Env): Store {
  if (s0.parts[p].attempts.some((x) => x.finishedAt)) return s0;
  const s = clone(s0);
  const t = nowT(env);
  const r = s.parts[p];
  r.status = 'skipped';
  r.skippedAt = t;
  r.updatedAt = t;
  delete s.drafts[`part:${p}`];
  if (p === 'd1' && !s.goOn) s.goOn = { mode: 'checkins', chosenAt: t, dailyFrom: null, dailyTo: null, dailyTime: null, history: [{ mode: 'checkins', at: t }] };
  fillDefaults(s, today(env.now));
  return s;
}
export function discardDraft(s0: Store, key: string, env: Env): Store {
  const ctx = parseCtx(key);
  const s = clone(s0);
  if (!s.drafts[key]) return s0;
  const a = s.drafts[key].answers;
  delete s.drafts[key];
  if (ctx?.kind === 'part') {
    const r = s.parts[ctx.part];
    r.attempts = r.attempts.filter((x) => x.id !== a._attempt || x.finishedAt);
    s.ratings = s.ratings.filter((x) => !(x.context.kind === 'part' && x.context.attemptId === a._attempt));
    r.status = r.attempts.some((x) => x.finishedAt) ? 'finished' : r.skippedAt ? 'skipped' : 'notStarted';
    r.updatedAt = nowT(env);
  }
  if (ctx?.kind === 'daily') s.daily = s.daily.filter((x) => x.id !== a._daily);
  return s;
}

// ------------------------------------------------------------------ how you're going on (R18) and daily writing
export type SwitchNext = { plan: string | null };
export function switchMode(s0: Store, to: Mode, env: Env): { store: Store; next: SwitchNext } {
  const s = clone(s0);
  const td = today(env.now);
  const t = nowT(env);
  const from = modeOf(s);
  const g = s.goOn ?? { mode: from, chosenAt: t, dailyFrom: null, dailyTo: null, dailyTime: null, history: [] };
  let next: SwitchNext = { plan: null };
  if (from === to) return { store: s0, next };
  g.history.push({ mode: to, at: t });
  g.mode = to;
  g.chosenAt = t;
  const np = nextPart(s);
  if (to === 'checkins') {
    if (from === 'checkinsDaily') g.dailyTo = td;
    if (from === 'justThis' && np && np !== 'd1') next = { plan: `${np}?from=tomorrow` };
  }
  if (to === 'checkinsDaily') {
    g.dailyFrom = addDays(td, 1);
    g.dailyTo = addDays(td, 14);
    next = { plan: `daily${np && np !== 'd1' ? `?part=${np}` : ''}` };
  }
  if (to === 'justThis') {
    for (const p of PART_IDS) if (!isDone(s, p)) s.parts[p].plannedFor = null;
    g.dailyFrom = null; g.dailyTo = null;
  }
  s.goOn = g;
  if (to !== 'justThis' && from === 'justThis') {
    // later parts follow R6 once the next part has a date (the plan screen sets it).
  }
  return { store: s, next };
}

// ------------------------------------------------------------------ Steps back outcomes (C4, R23, R24)
export function logStep(s0: Store, n: number, outcome: Step['log'][number]['outcome'], env: Env): Store {
  const s = clone(s0);
  const st = s.stepsBack.steps[n - 1];
  if (!st) return s0;
  st.log.push({ at: nowT(env), outcome });
  st.updatedAt = nowT(env);
  return s;
}
/** R24: the stuck help stays until the person picks one of its answers (review U7, N17). */
export function markStepStuck(s0: Store, n: number): Store {
  const s = clone(s0);
  const st = s.stepsBack.steps[n - 1];
  if (st) st.stuckShown = true;
  return s;
}
export function notYetCount(st: Step): number { return st.log.filter((l) => l.outcome === 'notYet').length; }
export function lastOutcome(st: Step): Step['log'][number]['outcome'] | null { return st.log.length ? st.log[st.log.length - 1].outcome : null; }
export function closeStepsBack(s0: Store, env: Env): Store {
  const s = clone(s0);
  s.stepsBack.status = 'closed';
  s.stepsBack.closedAt = nowT(env);
  return s;
}
export function reopenStepsBack(s0: Store, env: Env): Store {
  const s = clone(s0);
  if (s.stepsBack.status === 'closed' || s.stepsBack.status === 'declined' || s.stepsBack.status === 'notStarted') {
    s.stepsBack.status = s.stepsBack.steps.length ? 'active' : 'added';
    s.stepsBack.addedAt = s.stepsBack.addedAt ?? nowT(env);
    s.stepsBack.closedAt = null;
  }
  return s;
}
export function setX22Outcome(s0: Store, outcome: 'yes' | 'partly' | 'notYet' | 'skip'): Store {
  const s = clone(s0);
  if (s.missions.x22) s.missions.x22.outcome = outcome;
  return s;
}

// ------------------------------------------------------------------ reminders
/** Export sets lastExportAt, and the file carries it (review N20). */
export function stampExport(s0: Store, env: Env): Store {
  const s = clone(s0);
  s.reminders.lastExportAt = nowT(env);
  return s;
}
/** A daily writing left open on an earlier day, or after the daily writing stopped, is dropped (review O6). */
/**
 * A daily writing draft goes only when daily writing itself has ended (another mode, or the course closed).
 * Never by the clock: R10 offers an older one back ("Pick up where you left off?"), and a writing
 * still open at midnight must not vanish (review round 3, Sonnet 1).
 */
export function dropStaleDaily(s0: Store, env: Env): Store {
  const d = s0.drafts.daily;
  if (!d) return s0;
  const e = s0.daily.find((x) => x.id === d.answers._daily);
  const stale = !e || modeOf(s0) !== 'checkinsDaily' || !!s0.course.closedAt;
  return stale ? discardDraft(s0, 'daily', env) : s0;
}
export function patchReminders(s0: Store, patch: Partial<Store['reminders']>): Store {
  const s = clone(s0);
  s.reminders = { ...s.reminders, ...patch };
  return s;
}
export function markSeen(s0: Store, flag: string): Store {
  if (s0.seen.includes(flag)) return s0;
  const s = clone(s0);
  s.seen.push(flag);
  return s;
}

// ------------------------------------------------------------------ for presets and tests: run a whole sitting
/** Walks a sitting step by step with the given answers (by step id or key), choosing defaults. */
export function simulate(s0: Store, key: string, answers: Record<string, string>, env: Env, o: StartOpts = {}): { store: Store; done: DoneInfo } {
  let s = startSitting(s0, parseCtx(key) as Ctx, o, env);
  s = setAnswers(s, key, answers, env);
  const ctx = parseCtx(key) as Ctx;
  for (let guard = 0; guard < 80; guard++) {
    const d = s.drafts[key];
    const steps = buildSteps(ctx, s, d.answers);
    const step = steps[d.stepIndex];
    if (!step) break;
    if (step.kind === 'plan') {
      const how = (answers[`${step.id}.how`] as 'calendar' | 'save' | 'skip') ?? 'skip';
      const def = planDefaults(s, key, step.target, env);
      s = savePlan(s, key, step.target, { date: def.date, date2: def.date2 ?? null, time: def.time, alert: true }, how, env).store;
    }
    if (step.kind === 'keep' && answers[`${step.id}.keep`] === '1') s = keepExercise(s, key, step.exerciseId, null, env);
    s = commitStep(s, key, step, env);
    s = setStepIndex(s, key, s.drafts[key].stepIndex + 1, env);
    const after = buildSteps(ctx, s, s.drafts[key].answers);
    if (s.drafts[key].stepIndex >= after.length) break;
  }
  return finishSitting(s, key, env);
}

export { PARTS };

/**
 * Undo puts back only what the undone action changed (review O16, N21), so a save from another copy,
 * a tidy-up or a draft made in the 10 seconds is not lost.
 */
export function restoreFrom(cur: Store, before: Store, after: Store): Store {
  return undo3(cur, before, after) as Store;
}
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** Three-way undo (review round 3, unknown 2): a field goes back only if the action changed it and nothing
 *  changed it since. A change made meanwhile (another tab, a tidy-up) is kept. */
function undo3(cur: unknown, before: unknown, after: unknown): unknown {
  if (same(before, after)) return cur;
  if (same(cur, after)) return clone(before);
  if (isObj(cur) && isObj(before) && isObj(after)) {
    const out: Record<string, unknown> = { ...cur };
    for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
      const v = undo3(cur[k], before[k], after[k]);
      if (v === undefined) delete out[k]; else out[k] = v;
    }
    return out;
  }
  return cur;
}
