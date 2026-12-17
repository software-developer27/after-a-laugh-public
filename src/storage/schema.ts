// The stored data (spec §11.1) and its strict validator. Used for loading, importing and presets.
// Deviations from §11.1, all listed in the README:
//  - `drafts` (one per sitting) replaces the single `draft`, so a card or the kit cannot
//    overwrite a part that was left open.
//  - `seen` holds first-time flags (kind-letter intro, keep note, X2 and X11 read).
//  - `lastRoute` remembers the last writing route for Write again and the daily writing.
import { isHHMM, isLocalDate, isTime, type LocalDate, type Time } from '../engine/dates';

export type PartId = 'd1' | 'd2' | 'd3' | 'd4' | 'd5';
export const PART_IDS: PartId[] = ['d1', 'd2', 'd3', 'd4', 'd5'];
export type Mode = 'checkins' | 'checkinsDaily' | 'justThis';
export type MainExercise = 'x13' | 'x21' | 'x14' | 'b6' | 'x16' | 'x17' | 'x19' | 'x22';
export type Region = 'unset' | 'eu' | 'us';
export const REGIONS: Region[] = ['unset', 'eu', 'us'];
export type CardType =
  | 'mythFact' | 'bodyNoticing' | 'skillDrill' | 'oneQuestion' | 'perspective'
  | 'values' | 'letter' | 'rehearsal' | 'imagery' | 'readingPage';
export type Route = 'letter' | 'check';
export type PartStatus = 'notStarted' | 'inProgress' | 'leftOpen' | 'finished' | 'skipped';
export type RatingValue = number | 'skip' | 'yes' | 'notSure' | 'notForMe';
export type Sure = number | 'skip';

export interface Attempt {
  id: string; startedAt: Time; finishedAt: Time | null; version: 'full' | 'shorter';
  route?: Route; choice?: MainExercise; thOffered?: string | null;
}
export interface PartRec {
  status: PartStatus; plannedFor: LocalDate | null; plannedTime: string | null; place: string | null;
  attempts: Attempt[]; skippedAt: Time | null; updatedAt: Time;
}
export interface Step {
  n: 1 | 2 | 3; size: 'first' | 'bigger' | 'sameNewPlace' | 'easier';
  what: string; expectation: string; sureBefore: Sure;
  helperLeftOut: 'preparing' | 'rehearsing' | 'avoidingEyes' | 'keepingQuiet' | 'leavingEarly' | 'other' | 'none';
  helperOther?: string;
  ticks: { small: true; chosen: true; notThem: true; noPower: true; safe: true; at: Time };
  plannedFor: LocalDate; plannedTime: string | null; place: string | null;
  log: { at: Time; outcome: 'did' | 'part' | 'notYet' | 'skipped' }[];
  compare: { at: Time; happened: string | null; comparedWith: 'better' | 'same' | 'worse' | 'notSure' | null; sureAfter: Sure | null; learned: string | null } | null;
  stuckShown: boolean; updatedAt: Time;
}
export type RatingContext =
  | { kind: 'part'; partId: PartId; attemptId: string }
  | { kind: 'card'; cardId: string }
  | { kind: 'kit'; runId: string }
  | { kind: 'daily'; dailyId: string }
  | { kind: 'close' }
  | { kind: 'steps'; sitting: 'first' | 'check'; n: number };
export interface Rating {
  id: string; measure: 'M1' | 'M2' | 'M3'; value: RatingValue; moment: 'start' | 'end' | 'once';
  context: RatingContext; at: Time;
}
export interface Writing { id: string; exerciseId: string; answers: { promptId: string; text: string }[]; context: string; at: Time }
export interface Draft {
  context: string; stepIndex: number; answers: Record<string, string>;
  pauseEndsAt: Time | null; pauseHeldMs: number | null; lastChangeAt: Time; startedAt: Time;
  status: 'inProgress' | 'leftOpen';
  /** Last change to free writing (R34 counts 24 hours from here). Missing in drafts from before v3. */
  editedAt?: Time;
}
export type LineKind = 'calm1' | 'calm2' | 'calm3' | 'nothing' | 'later' | 'own';
export type StepsBackStatus = 'notStarted' | 'added' | 'declined' | 'active' | 'closed';

export interface Store {
  schemaVersion: 1; app: 'after-the-laugh'; version: 'D'; createdAt: Time;
  /** counts: anonymous step counts (decision B). Missing in data from before v4, which means on. */
  settings: { theme: 'system' | 'light' | 'dark'; region: Region; keepWriting: boolean; counts?: boolean };
  consent: { adult: true; selfHelp: true; pauseStop: true; at: Time } | null;
  goOn: { mode: Mode; chosenAt: Time; dailyFrom: LocalDate | null; dailyTo: LocalDate | null; dailyTime: string | null; history: { mode: Mode; at: Time }[] } | null;
  course: { closedAt: Time | null; followUps: 'yes' | 'no' | null };
  parts: Record<PartId, PartRec>;
  daily: { id: string; date: LocalDate; focus: number; route: Route; startedAt: Time; finishedAt: Time | null }[];
  focusNext: number;
  routeOrder: 'letterFirst' | 'checkFirst';
  lastRoute: Route | null;
  ratings: Rating[];
  writings: Writing[];
  chosenLine: { kind: LineKind; text: string; source: 'x6' | 'x14' | 'x17'; at: Time } | null;
  lineLab: { at: Time; scene: 1 | 2 | 3; choice: 'calm' | 'nothing' | 'later' | 'own'; ownText?: string }[];
  bodyMap: { at: Time; areas: ('face' | 'throat' | 'chest' | 'stomach' | 'hands' | 'elsewhere' | 'nowhere')[]; context: string }[];
  helpers: { at: Time; ticked: ('goingOver' | 'quiet' | 'stayingAway' | 'blaming' | 'hitBack' | 'preparing' | 'none')[]; picked: string | null }[];
  /** doneOn: every local date the card was finished (R30 practice days); missing in data from before v3. */
  cards: Record<string, { firstOpenedAt: Time; lastOpenedAt: Time; finishedAt: Time | null; rotation?: number; doneOn?: LocalDate[] }>;
  shelf: { lastCardType: CardType | null; notForMe: { type: CardType; at: Time }[]; passedOver: { cardId: string; at: Time }[] };
  stepsBack: {
    status: StepsBackStatus; offeredAt: Time | null; addedAt: Time | null; closedAt: Time | null;
    whatChanged: { at: Time; ticked: string[]; other?: string; picked: string | null } | null; steps: Step[];
  };
  missions: { x22?: { plannedFor: LocalDate | null; outcome: 'yes' | 'partly' | 'notYet' | 'skip' | null } };
  thRead: { thId: string; at: Time }[];
  kitRuns: { id: string; startedAt: Time; finishedAt: Time | null }[];
  gathering: { wayOut: string | null };
  stops: { at: Time; reason: 'justStopping' | 'tooMuch' | 'unwell' | 'skip'; context: string }[];
  drafts: Record<string, Draft>;
  seen: string[];
  reminders: {
    lastExportAt: Time | null; backupSnoozedAt: Time | null; homeScreenTipShown: boolean;
    gentleReturnShownOn: LocalDate | null; stuckHelpShownOn: LocalDate | null; quietDay: LocalDate | null;
  };
}

export const SCHEMA_VERSION = 1 as const;
export const STORAGE_KEY = 'after-the-laugh/v1';

function emptyPart(now: Time): PartRec {
  return { status: 'notStarted', plannedFor: null, plannedTime: null, place: null, attempts: [], skippedAt: null, updatedAt: now };
}

export function emptyStore(now: Time): Store {
  return {
    schemaVersion: 1, app: 'after-the-laugh', version: 'D', createdAt: now,
    settings: { theme: 'system', region: 'unset', keepWriting: true, counts: true },
    consent: null, goOn: null, course: { closedAt: null, followUps: null },
    parts: { d1: emptyPart(now), d2: emptyPart(now), d3: emptyPart(now), d4: emptyPart(now), d5: emptyPart(now) },
    daily: [], focusNext: 0, routeOrder: 'letterFirst', lastRoute: null,
    ratings: [], writings: [], chosenLine: null, lineLab: [], bodyMap: [], helpers: [], cards: {},
    shelf: { lastCardType: null, notForMe: [], passedOver: [] },
    stepsBack: { status: 'notStarted', offeredAt: null, addedAt: null, closedAt: null, whatChanged: null, steps: [] },
    missions: {}, thRead: [], kitRuns: [], gathering: { wayOut: null }, stops: [], drafts: {}, seen: [],
    reminders: { lastExportAt: null, backupSnoozedAt: null, homeScreenTipShown: false, gentleReturnShownOn: null, stuckHelpShownOn: null, quietDay: null },
  };
}

// ---------- A small strict validator: unknown fields are rejected, every field is type-checked ----------
type V = (v: unknown, path: string, errs: string[]) => void;
const OPT = Symbol('optional');
type OptV = V & { [OPT]?: true };

const fail = (errs: string[], path: string, what: string) => { errs.push(`${path}: ${what}`); };
const str: V = (v, p, e) => { if (typeof v !== 'string') fail(e, p, 'text expected'); };
const num: V = (v, p, e) => { if (typeof v !== 'number' || !Number.isFinite(v)) fail(e, p, 'number expected'); };
const int = (min: number, max: number): V => (v, p, e) => {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) fail(e, p, `whole number ${min} to ${max} expected`);
};
const bool: V = (v, p, e) => { if (typeof v !== 'boolean') fail(e, p, 'true or false expected'); };
const time: V = (v, p, e) => { if (!isTime(v)) fail(e, p, 'time expected'); };
const date: V = (v, p, e) => { if (!isLocalDate(v)) fail(e, p, 'date expected'); };
const hhmm: V = (v, p, e) => { if (!isHHMM(v)) fail(e, p, 'HH:MM expected'); };
const lit = (...vals: unknown[]): V => (v, p, e) => { if (!vals.includes(v)) fail(e, p, `one of ${vals.join(', ')} expected`); };
const nul = (inner: V): V => (v, p, e) => { if (v !== null) inner(v, p, e); };
const opt = (inner: V): OptV => { const f: OptV = (v, p, e) => inner(v, p, e); f[OPT] = true; return f; };
const arr = (inner: V): V => (v, p, e) => {
  if (!Array.isArray(v)) return fail(e, p, 'list expected');
  v.forEach((x, i) => inner(x, `${p}[${i}]`, e));
};
const rec = (inner: V, keyOk: (k: string) => boolean = () => true): V => (v, p, e) => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return fail(e, p, 'object expected');
  for (const [k, x] of Object.entries(v)) { if (!keyOk(k)) fail(e, `${p}.${k}`, 'unknown key'); inner(x, `${p}.${k}`, e); }
};
const obj = (shape: Record<string, OptV>): V => (v, p, e) => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return fail(e, p, 'object expected');
  const o = v as Record<string, unknown>;
  // Own properties only: names like constructor or __proto__ are unknown fields here (review round 3, unknown 10).
  for (const k of Object.keys(o)) if (!Object.hasOwn(shape, k)) fail(e, `${p}.${k}`, 'unknown field');
  for (const [k, f] of Object.entries(shape)) {
    if (!Object.hasOwn(o, k)) { if (!f[OPT]) fail(e, `${p}.${k}`, 'missing'); continue; }
    f(o[k], `${p}.${k}`, e);
  }
};
const oneOf = (...vs: V[]): V => (v, p, e) => {
  for (const f of vs) { const t: string[] = []; f(v, p, t); if (t.length === 0) return; }
  fail(e, p, 'does not match any allowed shape');
};

const route = lit('letter', 'check');
const mode = lit('checkins', 'checkinsDaily', 'justThis');
const mainEx = lit('x13', 'x21', 'x14', 'b6', 'x16', 'x17', 'x19', 'x22');
const cardType = lit('mythFact', 'bodyNoticing', 'skillDrill', 'oneQuestion', 'perspective', 'values', 'letter', 'rehearsal', 'imagery', 'readingPage');
const sure = oneOf(int(0, 10), lit('skip'));
const partId = lit('d1', 'd2', 'd3', 'd4', 'd5');

const attempt = obj({
  id: str, startedAt: time, finishedAt: nul(time), version: lit('full', 'shorter'),
  route: opt(route), choice: opt(mainEx), thOffered: opt(nul(str)),
});
const part = obj({
  status: lit('notStarted', 'inProgress', 'leftOpen', 'finished', 'skipped'), plannedFor: nul(date), plannedTime: nul(hhmm),
  place: nul(str), attempts: arr(attempt), skippedAt: nul(time), updatedAt: time,
});
const step = obj({
  n: lit(1, 2, 3), size: lit('first', 'bigger', 'sameNewPlace', 'easier'), what: str, expectation: str, sureBefore: sure,
  helperLeftOut: lit('preparing', 'rehearsing', 'avoidingEyes', 'keepingQuiet', 'leavingEarly', 'other', 'none'), helperOther: opt(str),
  ticks: obj({ small: lit(true), chosen: lit(true), notThem: lit(true), noPower: lit(true), safe: lit(true), at: time }),
  plannedFor: date, plannedTime: nul(hhmm), place: nul(str),
  log: arr(obj({ at: time, outcome: lit('did', 'part', 'notYet', 'skipped') })),
  compare: nul(obj({ at: time, happened: nul(str), comparedWith: nul(lit('better', 'same', 'worse', 'notSure')), sureAfter: nul(sure), learned: nul(str) })),
  stuckShown: bool, updatedAt: time,
});
const ratingContext = oneOf(
  obj({ kind: lit('part'), partId, attemptId: str }),
  obj({ kind: lit('card'), cardId: str }),
  obj({ kind: lit('kit'), runId: str }),
  obj({ kind: lit('daily'), dailyId: str }),
  obj({ kind: lit('close') }),
  obj({ kind: lit('steps'), sitting: lit('first', 'check'), n: int(0, 3) }),
);
const draft = obj({
  context: str, stepIndex: int(0, 999), answers: rec(str), pauseEndsAt: nul(time), pauseHeldMs: nul(num),
  lastChangeAt: time, startedAt: time, status: lit('inProgress', 'leftOpen'), editedAt: opt(time),
});

/** Every field except `drafts`, as written to a backup (in this order after the four header keys). */
export const storeShape = {
  schemaVersion: lit(1), app: lit('after-the-laugh'), version: lit('D'), createdAt: time,
  // 'si' (Slovenia) was a region until 2026-12-15; old stores and backups still load and become 'eu' (normalize).
  settings: obj({ theme: lit('system', 'light', 'dark'), region: lit('unset', 'eu', 'si', 'us'), keepWriting: bool, counts: opt(bool) }),
  consent: nul(obj({ adult: lit(true), selfHelp: lit(true), pauseStop: lit(true), at: time })),
  goOn: nul(obj({ mode, chosenAt: time, dailyFrom: nul(date), dailyTo: nul(date), dailyTime: nul(hhmm), history: arr(obj({ mode, at: time })) })),
  course: obj({ closedAt: nul(time), followUps: nul(lit('yes', 'no')) }),
  parts: obj({ d1: part, d2: part, d3: part, d4: part, d5: part }),
  daily: arr(obj({ id: str, date, focus: int(0, 6), route, startedAt: time, finishedAt: nul(time) })),
  focusNext: int(0, 6),
  routeOrder: lit('letterFirst', 'checkFirst'),
  lastRoute: nul(route),
  ratings: arr(obj({
    id: str, measure: lit('M1', 'M2', 'M3'), value: oneOf(int(0, 10), lit('skip', 'yes', 'notSure', 'notForMe')),
    moment: lit('start', 'end', 'once'), context: ratingContext, at: time,
  })),
  writings: arr(obj({ id: str, exerciseId: str, answers: arr(obj({ promptId: str, text: str })), context: str, at: time })),
  chosenLine: nul(obj({ kind: lit('calm1', 'calm2', 'calm3', 'nothing', 'later', 'own'), text: str, source: lit('x6', 'x14', 'x17'), at: time })),
  lineLab: arr(obj({ at: time, scene: lit(1, 2, 3), choice: lit('calm', 'nothing', 'later', 'own'), ownText: opt(str) })),
  bodyMap: arr(obj({ at: time, areas: arr(lit('face', 'throat', 'chest', 'stomach', 'hands', 'elsewhere', 'nowhere')), context: str })),
  helpers: arr(obj({ at: time, ticked: arr(lit('goingOver', 'quiet', 'stayingAway', 'blaming', 'hitBack', 'preparing', 'none')), picked: nul(str) })),
  cards: rec(obj({ firstOpenedAt: time, lastOpenedAt: time, finishedAt: nul(time), rotation: opt(int(0, 1_000_000)), doneOn: opt(arr(date)) })),
  shelf: obj({ lastCardType: nul(cardType), notForMe: arr(obj({ type: cardType, at: time })), passedOver: arr(obj({ cardId: str, at: time })) }),
  stepsBack: obj({
    status: lit('notStarted', 'added', 'declined', 'active', 'closed'), offeredAt: nul(time), addedAt: nul(time), closedAt: nul(time),
    whatChanged: nul(obj({ at: time, ticked: arr(str), other: opt(str), picked: nul(str) })), steps: arr(step),
  }),
  missions: obj({ x22: opt(obj({ plannedFor: nul(date), outcome: nul(lit('yes', 'partly', 'notYet', 'skip')) })) }),
  thRead: arr(obj({ thId: str, at: time })),
  kitRuns: arr(obj({ id: str, startedAt: time, finishedAt: nul(time) })),
  gathering: obj({ wayOut: nul(str) }),
  stops: arr(obj({ at: time, reason: lit('justStopping', 'tooMuch', 'unwell', 'skip'), context: str })),
  seen: arr(str),
  reminders: obj({
    lastExportAt: nul(time), backupSnoozedAt: nul(time), homeScreenTipShown: bool,
    gentleReturnShownOn: nul(date), stuckHelpShownOn: nul(date), quietDay: nul(date),
  }),
};

const storeValidator = obj({ ...storeShape, drafts: rec(draft) });
const backupValidator = obj({ ...storeShape, exportedAt: time });

/** Checks across fields that the per-field validator cannot see (review O14, S10). */
function crossCheck(v: unknown, errs: string[]) {
  if (errs.length || typeof v !== 'object' || v === null) return;
  const sb = (v as Store).stepsBack;
  if (sb.steps.length > 3) errs.push('stepsBack.steps: at most 3');
  sb.steps.forEach((st, i) => { if (st.n !== i + 1) errs.push(`stepsBack.steps[${i}].n: must be ${i + 1}`); });
  if (sb.status === 'closed' && !sb.closedAt) errs.push('stepsBack.closedAt: needed when closed');
  if ((sb.status === 'active') && sb.steps.length === 0) errs.push('stepsBack.status: active needs a step');
  sb.steps.forEach((st, i) => { if (!st.what.trim()) errs.push(`stepsBack.steps[${i}].what: empty`); });
  // Each measure has its own values and moments (review round 3, unknown 10).
  (v as Store).ratings.forEach((r, i) => {
    const num = typeof r.value === 'number' || r.value === 'skip';
    const ok = r.measure === 'M1' ? num && (r.moment === 'start' || r.moment === 'end' || r.moment === 'once') // once: Close the course
      : r.measure === 'M2' ? num && r.moment === 'once'
      : (r.value === 'yes' || r.value === 'notSure' || r.value === 'notForMe' || r.value === 'skip') && r.moment === 'once';
    if (!ok) errs.push(`ratings[${i}]: value or moment does not fit ${r.measure}`);
  });
}

export function validateStore(v: unknown): string[] {
  const errs: string[] = [];
  storeValidator(v, 'store', errs);
  crossCheck(v, errs);
  return errs;
}

export function validateBackup(v: unknown): string[] {
  const errs: string[] = [];
  backupValidator(v, 'backup', errs);
  crossCheck(v, errs);
  return errs;
}

/** Old values that still load: region 'si' becomes 'eu'. */
export function normalize<T extends { settings: { region: string } }>(s: T): T {
  if (s.settings.region === 'si') return { ...s, settings: { ...s.settings, region: 'eu' } };
  return s;
}
