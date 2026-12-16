// Home (spec §2.1): the one next thing, first match wins. Plus the Steps back card, the quiet
// "Close the course" link, the tools and at most one notice.
import type { CardDef } from '../data/protocol.types';
import { FOCUS } from '../data/protocol';
import { PART_IDS, type PartId, type Step, type Store } from '../storage/schema';
import { addDays, dateOf, ms, type LocalDate } from './dates';
import { ctxName, isMainSitting, parseCtx, type Ctx } from './context';
import { durations, type Env } from './env';
import { dailyDoneOn, inFortnight, isDone, isReady, mode, nextPart, partOrCloseFinishedToday, today } from './schedule';
import { lastOutcome, notYetCount } from './actions';
import { surprise } from './shelf';

export type Main =
  | { kind: 'redirect'; to: string }
  | { kind: 'start'; part: PartId }
  | { kind: 'carry'; ctx: Ctx; key: string; name: string }
  | { kind: 'gentle'; part: PartId | null; stepN: number | null }
  | { kind: 'stuck'; key: string; name: string; part: PartId | null }
  | { kind: 'stepStuck'; n: number }
  | { kind: 'daily'; focus: string }
  | { kind: 'next'; part: PartId; date: LocalDate | null; ready: boolean }
  | { kind: 'undated'; part: PartId }
  | { kind: 'closed' }
  | { kind: 'done' };

export type StepsCard =
  | { kind: 'first' } | { kind: 'planned'; n: number; step: Step } | { kind: 'due'; n: number; step: Step }
  | { kind: 'compare'; n: number } | { kind: 'next'; n: number } | { kind: 'quiet'; n: number };

export interface HomeModel {
  state: string; main: Main; steps: StepsCard | null; showClose: boolean; tools: boolean;
  /** Course and Your log: always there after consent, also when first aid was skipped (review U4, O10). */
  courseAndLog: boolean;
  notice: 'backup' | 'tip' | null; suggestion: CardDef | null;
}

export interface Device { iosSafari: boolean; standalone: boolean }

export function d1Opened(s: Store): boolean {
  const st = s.parts.d1.status;
  return st === 'finished' || st === 'leftOpen';
}

function inProgressItems(s: Store, t: LocalDate): { key: string; ctx: Ctx; last: string; status: 'inProgress' | 'leftOpen' }[] {
  return Object.values(s.drafts)
    .map((d) => ({ key: d.context, ctx: parseCtx(d.context) as Ctx, last: d.lastChangeAt, status: d.status, d }))
    .filter((x) => x.ctx && isMainSitting(x.ctx))
    .filter((x) => x.ctx.kind !== 'part' || !isDone(s, x.ctx.part))
    // A daily writing left open on an earlier day is not offered as "Carry on" (review O6); one still in progress
    // is, through R10 "Pick up where you left off?" (review round 3, Sonnet 1). It is never deleted by the clock.
    .filter((x) => x.ctx.kind !== 'daily' || x.status === 'inProgress' || s.daily.some((e) => e.id === x.d.answers._daily && e.date >= t))
    .sort((a, b) => ms(b.last) - ms(a.last))
    .map(({ key, ctx, last, status }) => ({ key, ctx, last, status }));
}

/** R10: something inProgress (not left open) whose last change was 12 hours ago or more. */
export function stuckDue(s: Store, env: Env): { key: string; ctx: Ctx } | null {
  const t = today(env.now);
  if (s.reminders.stuckHelpShownOn === t) return null;
  const lim = durations(env.speed).stuckMs;
  const it = inProgressItems(s, t).find((x) => x.status === 'inProgress' && (x.ctx.kind !== 'part' || s.parts[x.ctx.part].status === 'inProgress')
    && env.now.getTime() - ms(x.last) >= lim);
  return it ? { key: it.key, ctx: it.ctx } : null;
}

/** The step that Home talks about (the last one), if Steps back is running. */
export function currentStep(s: Store): Step | null {
  const st = s.stepsBack.steps;
  return st.length ? st[st.length - 1] : null;
}
const hasDidOutcome = (st: Step) => st.log.some((l) => l.outcome === 'did' || l.outcome === 'part');

/** R13 (a) and (b). */
export function gentleDue(s: Store, t: LocalDate): { part: PartId | null; stepN: number | null } | null {
  if (s.reminders.gentleReturnShownOn === t || s.reminders.quietDay === t) return null;
  const np = nextPart(s);
  if (np && np !== 'd1' && mode(s) !== 'justThis') {
    const r = s.parts[np];
    if (r.status === 'notStarted' && r.plannedFor && t >= addDays(r.plannedFor, 3)) return { part: np, stepN: null };
  }
  const st = currentStep(s);
  if (st && (s.stepsBack.status === 'active') && !st.log.some((l) => l.outcome !== 'notYet') && t >= addDays(st.plannedFor, 3)) return { part: null, stepN: st.n };
  return null;
}

export function practiceDays(s: Store): Set<LocalDate> {
  const days = new Set<LocalDate>();
  const add = (x: string | null | undefined) => { if (x) days.add(dateOf(x)); };
  for (const p of PART_IDS) for (const a of s.parts[p].attempts) add(a.finishedAt);
  add(s.course.closedAt);
  for (const d of s.daily) add(d.finishedAt);
  for (const c of Object.values(s.cards)) add(c.finishedAt);
  // A card done again keeps one finishedAt; doneOn keeps every day it was done (review round 3, unknown 18).
  for (const c of Object.values(s.cards)) for (const d of c.doneOn ?? []) days.add(d);
  for (const k of s.kitRuns) add(k.finishedAt);
  for (const st of s.stepsBack.steps) { add(st.ticks.at); add(st.compare?.at); for (const l of st.log) add(l.at); }
  return days;
}

/** R30 */
export function backupDue(s: Store, env: Env): boolean {
  const t = today(env.now);
  if (s.parts.d1.status !== 'finished' || s.reminders.quietDay === t) return false;
  if (practiceDays(s).size < 3) return false;
  const last = [s.reminders.lastExportAt, s.reminders.backupSnoozedAt].filter((x): x is string => !!x).sort((a, b) => ms(a) - ms(b)).pop();
  if (!last) return true;
  return t >= addDays(dateOf(last), 30);
}

/** R31 */
export function tipDue(s: Store, dev: Device, t: LocalDate): boolean {
  return dev.iosSafari && !dev.standalone && s.parts.d1.status === 'finished' && !s.reminders.homeScreenTipShown && s.reminders.quietDay !== t;
}

export function stepsCard(s: Store, env: Env): StepsCard | null {
  if (!env.flags.stepsBack || !d1Opened(s)) return null;
  if (s.stepsBack.status !== 'added' && s.stepsBack.status !== 'active') return null;
  // Only a real sitting hides the card (it shows as Carry on); a half-done edit never does (review S1, U5, N7).
  if (Object.keys(s.drafts).some((k) => /^steps:(first|check|next|write)/.test(k))) return null;
  const t = today(env.now);
  const st = currentStep(s);
  if (!st) return { kind: 'first' };
  const lo = lastOutcome(st);
  const card = ((): StepsCard | null => {
  if (lo === 'skipped') return st.n < 3 ? { kind: 'next', n: st.n } : null;
  if (hasDidOutcome(st)) return st.compare ? (st.n < 3 ? { kind: 'next', n: st.n } : null) : { kind: 'compare', n: st.n };
  return t < st.plannedFor ? { kind: 'planned', n: st.n, step: st } : { kind: 'due', n: st.n, step: st };
  })();
  // R33: on a quiet day the card shows only "Log it when you like", also when a compare is waiting (review round 3, unknown 9).
  if (card && s.reminders.quietDay === t) return { kind: 'quiet', n: st.n };
  return card;
}

export function homeModel(s: Store, env: Env, dev: Device = { iosSafari: false, standalone: false }): HomeModel {
  const t = today(env.now);
  const quiet = s.reminders.quietDay === t;
  const tools = d1Opened(s);
  const base = (state: string, main: Main): HomeModel => {
    const showClose = !s.course.closedAt && isDone(s, 'd2') && !isDone(s, 'd3');
    const notice = !tools ? null : backupDue(s, env) ? 'backup' : tipDue(s, dev, t) ? 'tip' : null;
    const sug = (state === 'H9' || state === 'H10') && !quiet && tools ? surprise(s, t) : null;
    return { state, main, steps: stepsCard(s, env), showClose, tools, courseAndLog: !!s.consent, notice, suggestion: sug };
  };
  if (!s.consent) return base('H1', { kind: 'redirect', to: '#/welcome' });
  if (s.parts.d1.status === 'notStarted' && !s.drafts['part:d1']) return base('H3', { kind: 'start', part: 'd1' });

  const items = inProgressItems(s, t);
  if (items.length) {
    const stuck = stuckDue(s, env);
    if (stuck) return base('H6', { kind: 'stuck', key: stuck.key, name: ctxName(stuck.ctx), part: stuck.ctx.kind === 'part' ? stuck.ctx.part : null });
    const it = items[0];
    return base('H4', { kind: 'carry', ctx: it.ctx, key: it.key, name: ctxName(it.ctx) });
  }
  const g = gentleDue(s, t);
  if (g) return base('H5', { kind: 'gentle', part: g.part, stepN: g.stepN });
  const cs = currentStep(s);
  if (env.flags.stepsBack && cs && s.stepsBack.status === 'active' && notYetCount(cs) >= 2 && !cs.stuckShown) return base('H6', { kind: 'stepStuck', n: cs.n });

  const np = nextPart(s);
  const finishedToday = partOrCloseFinishedToday(s, t);
  const dated = np ? s.parts[np].plannedFor !== null : false;
  const ready = np ? isReady(s, np, t) : false;
  if (np && dated && ready && !finishedToday) return base('H7', { kind: 'start', part: np });
  if (inFortnight(s, t) && !(np && dated && ready) && !finishedToday && !dailyDoneOn(s, t) && !quiet) {
    return base('H8', { kind: 'daily', focus: FOCUS[s.focusNext] });
  }
  if (np && dated && (!ready || finishedToday)) return base('H9', { kind: 'next', part: np, date: s.parts[np].plannedFor, ready });
  if (np && mode(s) === 'justThis' && !dated) return base('H10', { kind: 'undated', part: np });
  if (s.course.closedAt && np) return base('H11', { kind: 'closed' });
  if (!np) return base(s.course.closedAt && !isDone(s, 'd5') ? 'H11' : 'H12', s.course.closedAt && !isDone(s, 'd5') ? { kind: 'closed' } : { kind: 'done' });
  return base('H10', { kind: 'undated', part: np });
}
