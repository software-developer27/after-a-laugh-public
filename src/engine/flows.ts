// Which steps a sitting has (spec §3). Pure: the list is rebuilt from the store and the draft's
// answers on every render. Facts that the sitting itself would change (first time, offers) are
// frozen into `_` answers when the sitting starts, so steps never vanish under the person.
import {
  B6, CH, CHOICES, CHOICE_TEXT, FOLLOW, FOCUS, FOCUS_LINE, GO, KIT, LINE_LAB, M, MYTH, PLAN, ROUTE, SB, SBO,
  T, TH, TH_SLOT, X1, X11, X12, X13, X15, X16, X17, X18, X19, X2, X21, X22, X3, X4, X4_INTRO, X4_WARMUP, X5, X6, X9,
  thQuestion, thRead, x20, x8, X11_READ_LINE,
} from '../data/protocol';
import type { ChooseStep, CustomStep, KeepStep, PauseStep, PlanStep, RatingStep, StepDef, WriteStep } from '../data/protocol.types';
import { PART_IDS, type MainExercise, type PartId, type Route, type Store } from '../storage/schema';
import { fmt, inline } from './text';
import type { Ctx } from './context';

type A = Record<string, string>;

// ---------- small builders
const m1 = (moment: 'start' | 'end' | 'once'): RatingStep => ({
  kind: 'rating', id: `m1.${moment}`, title: M.m1.title, heading: M.m1.question, measure: 'M1', moment, question: M.m1.question, lo: M.m1.lo, hi: M.m1.hi,
});
const m2 = (first: boolean): RatingStep => first
  ? { kind: 'rating', id: 'm2', title: M.m2first.title, heading: M.m2first.question, measure: 'M2', moment: 'once', question: M.m2first.question, sub: M.m2first.sub, lo: M.m2first.lo, hi: M.m2first.hi }
  : { kind: 'rating', id: 'm2', title: M.m2.title, heading: M.m2.question, measure: 'M2', moment: 'once', question: M.m2.question, lo: M.m2.lo, hi: M.m2.hi };
const m3 = (about: string, th8 = false): RatingStep => ({
  kind: 'rating', id: 'm3', title: M.m3.title, heading: M.m3.question, measure: 'M3', moment: 'once', question: M.m3.question, m3About: about, th8,
});
const pause: PauseStep = { kind: 'pause', id: 'pause', title: 'a moment to settle', heading: T.pauseStep.heading, text: T.pauseStep.text };
const custom = (component: CustomStep['component'], id: string, title: string, heading: string, params?: Record<string, unknown>): CustomStep =>
  ({ kind: 'custom', component, id, title, heading, params });
const plan = (id: string, title: string, heading: string, target: PlanStep['target']): PlanStep => ({ kind: 'plan', id, title, heading, target });
const withLead = (s: WriteStep, lead?: string, prefill?: string): WriteStep => ({ ...s, ...(lead ? { lead } : {}), ...(prefill ? { prefill } : {}) });

export function currentRoute(a: A, fallback: Route): Route {
  return a.route === 'letter' || a.route === 'check' ? a.route : fallback;
}

/** Writing route steps (X4 or X5). */
export function routeSteps(route: Route, o: { warmup?: boolean; intro?: boolean; shorter?: boolean; lead?: string; prefill?: string }): StepDef[] {
  if (route === 'letter') {
    const firstLead = o.lead ?? (o.intro && !o.warmup ? X4_INTRO : undefined);
    const s1 = withLead(X4.s1, firstLead, o.prefill);
    const list: StepDef[] = o.shorter ? [s1, X4.s3, X4.s7] : [s1, X4.s2, X4.s3, X4.s4, X4.s5, X4.s6, X4.s7];
    return o.warmup ? [withLead(X4_WARMUP, X4_INTRO), ...list] : list;
  }
  const s1 = withLead(X5.s1, o.lead, o.prefill);
  return o.shorter ? [s1, X5.s2, X5.s5, X5.s7] : [s1, X5.s2, X5.s3, X5.s4, X5.s5, X5.s6, X5.s7];
}

function routeChoice(order: Store['routeOrder'], heading = ROUTE.heading): CustomStep {
  return custom('route', 'route', 'how you\'d like to write', heading, { first: order === 'checkFirst' ? 'check' : 'letter' });
}

// ---------- main-exercise choice (CH, R14)
export function doneBefore(store: Store, ex: MainExercise): boolean {
  if (store.cards[ex]?.finishedAt) return true;
  return Object.values(store.parts).some((p) => p.attempts.some((a) => a.finishedAt && a.choice === ex));
}
export function chDefault(store: Store, part: 'd2' | 'd3' | 'd4' | 'd5', lastPicked?: MainExercise): MainExercise {
  const [o1, o2] = CHOICES[part];
  if (lastPicked) return lastPicked === o1 ? o2 : o1; // R38: do it again offers the other one
  return doneBefore(store, o1) && !doneBefore(store, o2) ? o2 : o1;
}

function chStep(part: 'd2' | 'd3' | 'd4' | 'd5', def: MainExercise): CustomStep {
  return custom('ch', 'ch', CH.title, CH.heading, { part, options: CHOICES[part], defaultId: def });
}

function exerciseSteps(ex: MainExercise, shorter: boolean, a: A, store: Store): StepDef[] {
  switch (ex) {
    case 'x13': return shorter ? [withLead(X13.s1, X13.intro), X13.s3, X13.s4] : [withLead(X13.s1, X13.intro), X13.s2, X13.s3, X13.s4];
    case 'x21': return shorter ? [withLead(X21.s1, X21.intro), X21.last] : [withLead(X21.s1, X21.intro), X21.s2, X21.s3, X21.last];
    case 'x14': return (shorter ? [1] : [1, 2, 3]).map((n) => custom('linelab', `x14.${n}`, `scene ${n}`, LINE_LAB.heading, { scene: n, intro: n === 1 }));
    case 'b6': return [B6.a, b6b(a)];
    case 'x16': return [X16.intro, X16.scene, X16.q];
    case 'x17': return shorter ? [X17.s1, x17end()] : [X17.s1, X17.s2, x17end()];
    case 'x19': return shorter ? [X19.s1, X19.keep] : [X19.s1, X19.s2, X19.keep];
    case 'x22': {
      // Nothing written: nothing to pick. Nothing picked: no date to set for it (language review v5, no. 7 and 19).
      const pick = x22pick(a);
      const picked = pick.options.some((o) => o.id === a['x22.pick']);
      return [X22.s1, ...(pick.options.length ? [pick] : []), ...(picked ? [plan('x22.plan', PLAN.x22.title, PLAN.x22.heading, { type: 'x22' })] : []), X22.keep];
    }
  }
  void store;
  return [];
}
const b6b = (a: A): CustomStep => custom('b6b', 'b6b', B6.b.title, B6.b.heading, { ticked: parseList(a.b6a).filter((x) => x !== 'none') });
const x17end = (): CustomStep => custom('x17end', 'x17.end', X17.end.title, X17.end.heading);
function x22pick(a: A): ChooseStep {
  const opts = ['a', 'b', 'c'].map((k) => ({ id: k, label: (a[`w:x22.s1.${k}`] ?? '').trim() })).filter((o) => o.label);
  return { kind: 'choose', id: 'x22.pick', title: 'one to make time for this week', heading: X22.s1.heading, prompt: X22.pick, options: opts, optional: true };
}

export function parseList(s: string | undefined): string[] {
  if (!s) return [];
  try { const v = JSON.parse(s); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; }
}

// ---------- TH slots (R15)
export const TH_SLOTS: Record<string, string[]> = {
  d2: ['th3', 'th7'], 'd3:x14': ['th6', 'th5'], 'd3:b6': ['th5', 'th6'], 'd4:x16': ['th5', 'th6', 'th7'], 'd4:x17': ['th4', 'th7'], d5: ['th2', 'th7'],
};
export function thOffer(store: Store, part: PartId, choice: MainExercise): string {
  const key = part === 'd3' || part === 'd4' ? `${part}:${choice}` : part;
  const list = TH_SLOTS[key] ?? [];
  // R15 "no page offered twice": a page offered in an earlier sitting and skipped is not offered again (review round 3, unknown 13).
  const offered = new Set(PART_IDS.flatMap((p) => store.parts[p].attempts.flatMap((x) => (x.thOffered ?? '').split('|'))));
  const unread = list.filter((id) => !store.thRead.some((r) => r.thId === id) && !offered.has(id));
  if (part === 'd5' && unread.length === 2) return unread.join('|');
  return unread[0] ?? 'none';
}
function thSteps(a: A): StepDef[] {
  const id = a.thslot;
  const p = TH.find((x) => x.id === id);
  return p ? [thRead(p), thQuestion(p)] : [];
}

// ---------- the sittings
export function buildSteps(ctx: Ctx, store: Store, a: A): StepDef[] {
  const shorter = a._v === 'shorter';
  const order = (a._order as Store['routeOrder']) || store.routeOrder;
  const firstRoute: Route = order === 'checkFirst' ? 'check' : 'letter';

  switch (ctx.kind) {
    case 'part': return partSteps(ctx.part, store, a, shorter, firstRoute, order);
    case 'daily': {
      const r = currentRoute(a, (a._route as Route) || firstRoute);
      const lead = fmt(FOCUS_LINE, { focus: FOCUS[Number(a._focus) || 0] });
      const s: StepDef[] = [];
      if (a._askRoute === '1') s.push(routeChoice(order, ROUTE.dailyAsk));
      s.push(...routeSteps(r, { lead, prefill: a._prefill || undefined }), m3('route', r === 'letter'));
      return s;
    }
    case 'close': return [m2(false), m1('once'), { ...X11, ...(a._x11read === '1' ? { paras: [X11_READ_LINE] } : {}) }, FOLLOW.ask,
      ...(a['cl.fu'] === 'no' ? [] : [plan('fu', PLAN.follow.title, PLAN.follow.heading, { type: 'followups' })])];
    case 'kit': return [m1('start'), X9, custom('kitline', 'kit.line', KIT.line.title, KIT.line.heading), custom('kitwords', 'kit.words', KIT.words.title, KIT.words.heading), pause, m1('end')];
    case 'card': return cardSteps(ctx.card, store, a, firstRoute, order);
    case 'stepsFirst': {
      const s: StepDef[] = [custom('c0b', 'c0b', SB.scope.title, SB.scope.heading)];
      if (a._x2read !== '1') s.push(X2);
      s.push(SB.c2a);
      const ticked = parseList(a.c2a);
      if (ticked.includes('nothing')) {
        s.push(SB.none);
        if (a.c2n === 'close') return s;
        s.push(...c3Steps(a, true));
      } else {
        s.push(c2pick(ticked, a), ...c3Steps(a, true));
      }
      if (a['c3.ticks'] === 'skip') return s.slice(0, s.findIndex((x) => x.id === 'c3.ticks') + 1);
      s.push(m3('steps'));
      return s;
    }
    case 'stepsCheck': {
      const st = store.stepsBack.steps[ctx.n - 1];
      const exp = inline(st?.expectation ?? '');
      const s: StepDef[] = [
        { kind: 'write', id: 'c5.h', title: 'what happened', heading: SB.c5.heading, prompt: SB.c5.happened, fields: [{ id: 'a' }] },
        { ...SB.c5.compare, prompt: exp ? fmt(SB.c5.compare.prompt ?? '', { expectation: exp }) : SB.c5.comparePlain },
        ...(exp ? [{ kind: 'rating', id: 'c5.m4', title: M.m4after.title, heading: SB.c5.heading, measure: 'M4', moment: 'after', question: fmt(M.m4after.question, { expectation: exp }), lo: M.m4after.lo, hi: M.m4after.hi } as RatingStep] : []),
        { kind: 'write', id: 'c5.l', title: 'what you learned', heading: SB.c5.heading, prompt: SB.c5.learned, fields: [{ id: 'a' }] },
      ];
      if (ctx.n < 3) {
        s.push(SB.c7);
        if (a.c7 && a.c7 !== 'none') {
          s.push(...c3Steps(a, false));
          if (a['c3.ticks'] === 'skip') return s.slice(0, s.findIndex((x) => x.id === 'c3.ticks') + 1);
        }
      }
      s.push(m3('steps'));
      return s;
    }
    case 'stepsNext': {
      const s: StepDef[] = [{ ...SB.c7, options: SB.c7.options.filter((o) => o.id !== 'none') }, ...c3Steps(a, false)];
      if (a['c3.ticks'] === 'skip') return s.slice(0, s.findIndex((x) => x.id === 'c3.ticks') + 1);
      s.push(m3('steps'));
      return s;
    }
    case 'stepsEdit': return c3Steps(a, false);
    case 'stepsDate': return [c3When()];
    case 'stepsWrite': return [withLead(X5.s1, undefined, a._prefill), X5.s2, X5.s5, X5.s7, m3('steps'), ...(store.stepsBack.steps.length < 3 ? [SB.writeEnd] : [])];
  }
}

function partSteps(part: PartId, store: Store, a: A, S: boolean, firstRoute: Route, order: Store['routeOrder']): StepDef[] {
  const s: StepDef[] = [];
  const planNext = a._planNext !== '0';
  if (part === 'd1') {
    s.push(m1('start'));
    if (!S) s.push(X9);
    s.push(X1, routeChoice(order));
    const r = currentRoute(a, firstRoute);
    const first = a._x4first === '1';
    s.push(...routeSteps(r, { warmup: !S && first, intro: first, shorter: S }));
    if (!S) s.push(custom('x6', 'x6', X6.title, X6.heading));
    s.push(pause, m1('end'));
    if (!S) s.push(m3('route', r === 'letter'));
    s.push(m2(true));
    if (a._goAsked !== '1') {
      s.push(custom('go', 'go', GO.title, GO.heading));
      const mode = a.go === 'checkinsDaily' || a.go === 'justThis' ? a.go : 'checkins';
      if (mode === 'checkins') s.push(plan('plan', PLAN.x10.title, fmt(PLAN.x10.heading, { part: 'check-in 1' }), { type: 'part', part: 'd2' }));
      if (mode === 'checkinsDaily') s.push(plan('plan', PLAN.daily.title, PLAN.daily.heading, { type: 'daily', withPart: 'd2' }));
    }
    return s;
  }
  const p = part as 'd2' | 'd3' | 'd4' | 'd5';
  const def = (a._chDefault as MainExercise) || chDefault(store, p);
  const choice = (a.ch as MainExercise) || def;
  const slot = (): StepDef[] => {
    const offer = a._th || thOffer(store, part, choice);
    if (S || offer === 'none') return [];
    return [custom('thslot', 'thslot', TH_SLOT.title, TH_SLOT.heading, { offer: offer.split('|') }), ...thSteps(a)];
  };
  if (p === 'd2') {
    s.push(m1('start'));
    if (!S) s.push(X12.tap, X12.notice, X3);
    s.push(chStep(p, def), ...exerciseSteps(choice, S, a, store), pause, m1('end'));
    if (!S) s.push(m3(choice), ...slot());
    if (planNext) s.push(plan('plan', PLAN.x10.title, fmt(PLAN.x10.heading, { part: 'check-in 2' }), { type: 'part', part: 'd3' }));
  } else if (p === 'd3') {
    s.push(m2(false), m1('start'));
    if (!S) s.push(X2);
    s.push(chStep(p, def), ...exerciseSteps(choice, S, a, store), pause, m1('end'));
    if (!S) s.push(m3(choice), ...slot());
    if (a._sbo === '1') s.push(custom('sbo', 'sbo', SBO.title, SBO.heading));
    s.push(X11);
    if (planNext) s.push(plan('fu', PLAN.follow.title, PLAN.follow.heading, { type: 'followups' }));
  } else if (p === 'd4') {
    s.push(m2(false), m1('start'));
    if (!S) s.push(...[0, 1, 2].map((i) => custom('myth', `x7.${i}`, 'myth or fact', MYTH.heading, { set: 1, i })));
    s.push(chStep(p, def), ...exerciseSteps(choice, S, a, store), pause, m1('end'));
    if (!S) s.push(m3(choice), ...slot());
    if (planNext) s.push(plan('plan', PLAN.x10.title, fmt(PLAN.x10.heading, { part: 'follow-up 2' }), { type: 'part', part: 'd5' }));
  } else {
    s.push(m2(false), m1('start'), custom('x18table', 'x18', X18.title, X18.heading));
    s.push(chStep(p, def), ...exerciseSteps(choice, S, a, store), pause, m1('end'));
    if (!S) s.push(m3(choice), ...slot());
  }
  return s;
}

function cardSteps(card: string, store: Store, a: A, firstRoute: Route, order: Store['routeOrder']): StepDef[] {
  const rot = Number(a._rot) || 0;
  const end = m3('card');
  if (card.startsWith('x7-')) {
    const set = Number(card.slice(3)) - 1;
    return [...[0, 1, 2].map((i) => custom('myth', `x7.${i}`, 'myth or fact', MYTH.heading, { set, i })), end];
  }
  const th = TH.find((p) => p.id === card);
  if (th) return [thRead(th), thQuestion(th), end];
  switch (card) {
    case 'x12': return [X12.tap, X12.notice, end];
    case 'x15': return [X15.s1, X15.s2, end];
    case 'x20': return [x20(rot), end];
    case 'x24': {
      const r = currentRoute(a, (a._route as Route) || firstRoute);
      const lead = fmt(FOCUS_LINE, { focus: FOCUS[Number(a._focus) || 0] });
      const s: StepDef[] = [];
      if (!a._route) s.push(routeChoice(order));
      s.push(...routeSteps(r, { lead, prefill: a._prefill || undefined }), x8(rot), m3('card', r === 'letter'));
      return s;
    }
    default: return [...exerciseSteps(card as MainExercise, false, a, store), end];
  }
}

// ---------- Steps back pieces (stage 2)
function c2pick(ticked: string[], a: A): ChooseStep {
  const opts = SB.c2a.options.filter((o) => ticked.includes(o.id) && o.id !== 'nothing')
    .map((o) => (o.id === 'other' && a['c2a:other'] ? { id: o.id, label: a['c2a:other'] } : { id: o.id, label: o.label }));
  return { kind: 'choose', id: 'c2p', title: 'one to start with', heading: SB.pickHeading, options: opts, defaultId: opts.length === 1 ? opts[0].id : undefined };
}
function c3When(): PlanStep { return plan('c3.when', PLAN.step.title, PLAN.step.heading, { type: 'step' }); }
function c3Steps(a: A, first: boolean): StepDef[] {
  const what: WriteStep = {
    kind: 'write', id: 'c3.what', title: 'one small step', heading: SB.c3.heading, prompt: SB.c3.what,
    fields: [{ id: 'a', label: SB.c3.whatField, single: true }], keepAlways: true, required: true,
    ...(first && a._examples === '1' ? { examples: SB.c3.examples, examplesNote: SB.c3.examplesNote } : {}),
  };
  const expect: WriteStep = { kind: 'write', id: 'c3.expect', title: 'what you expect', heading: SB.c3.heading, prompt: SB.c3.expect,
    fields: [{ id: 'a', label: SB.c3.expectField, placeholder: SB.c3.expectPlaceholder }], keepAlways: true };
  const sure: RatingStep = { kind: 'rating', id: 'c3.m4', title: M.m4before.title, heading: SB.c3.heading, measure: 'M4', moment: 'before',
    question: M.m4before.question, lo: M.m4before.lo, hi: M.m4before.hi, lead: (a['sb:c3.expect.a'] ?? '').trim() ? fmt(SB.c3.expectLead, { expectation: inline(a['sb:c3.expect.a']) }) : undefined };
  // No expectation written: nothing to be sure about, so the 0 to 10 question is left out.
  return [what, expect, ...((a['sb:c3.expect.a'] ?? '').trim() ? [sure] : []), SB.c3.helper, custom('c3ticks', 'c3.ticks', 'a quick safety check', SB.c3.ticksHeading), c3When()];
}

/** Answer keys of free writing for one exercise (used by Keep or Delete). */
export function writingKeys(a: A, exerciseId: string): string[] {
  return Object.keys(a).filter((k) => k.startsWith(`w:${exerciseId}.`) || k === `w:${exerciseId}`);
}

export function isKeepStep(s: StepDef): s is KeepStep { return s.kind === 'keep'; }
export { CHOICE_TEXT };
