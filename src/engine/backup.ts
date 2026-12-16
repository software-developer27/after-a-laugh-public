// Backup export, strict import and merge (spec §11.2, §11.3, R40).
import { isoLocal, ms } from './dates';
import { parseCtx } from './context';
import type { Draft } from '../storage/schema';
import { storeShape, validateBackup, normalize, SCHEMA_VERSION, type Store } from '../storage/schema';
import { upgrade } from '../storage/upgrade';

const BODY_KEYS = Object.keys(storeShape).filter((k) => !['schemaVersion', 'app', 'createdAt'].includes(k)) as (keyof Store)[];

/** JSON text with `schemaVersion`, `app`, `createdAt`, `exportedAt` first, then every field except drafts. */
export function exportBackup(s: Store, now: Date): string {
  const out: Record<string, unknown> = { schemaVersion: s.schemaVersion, app: s.app, createdAt: s.createdAt, exportedAt: isoLocal(now) };
  for (const k of BODY_KEYS) out[k] = s[k];
  return JSON.stringify(out, null, 2);
}

export function backupFileName(now: Date): string {
  return `after-the-laugh-backup-${isoLocal(now).slice(0, 10)}.json`;
}

export type ParseResult = { ok: true; data: Omit<Store, 'drafts'> } | { ok: false; errors: string[] };

export function parseBackup(text: string): ParseResult {
  let v: unknown;
  try { v = JSON.parse(text); } catch { return { ok: false, errors: ['not JSON'] }; }
  if (typeof v !== 'object' || v === null) return { ok: false, errors: ['not an object'] };
  const o = v as Record<string, unknown>;
  if (o.app !== 'after-the-laugh') return { ok: false, errors: ['another app'] };
  if (o.version !== 'D') return { ok: false, errors: ['another version of this workbook'] };
  if (typeof o.schemaVersion !== 'number' || o.schemaVersion > SCHEMA_VERSION) return { ok: false, errors: ['newer schema'] };
  const up = upgrade(o as Record<string, unknown>, o.schemaVersion);
  if (!up) return { ok: false, errors: ['cannot upgrade'] };
  const errors = validateBackup(up);
  if (errors.length) return { ok: false, errors };
  const data = { ...(up as Record<string, unknown>) };
  delete data.exportedAt;
  return { ok: true, data: normalize(data as unknown as Store) as Omit<Store, 'drafts'> };
}

/** A draft can stay only if what it points to exists in the store (review N12). */
function draftFits(s: Omit<Store, 'drafts'>, d: Draft): boolean {
  const c = parseCtx(d.context);
  const a = d.answers;
  if (!c) return false;
  switch (c.kind) {
    case 'part': return s.parts[c.part].attempts.some((x) => x.id === a._attempt && !x.finishedAt);
    case 'daily': return s.daily.some((x) => x.id === a._daily && !x.finishedAt);
    case 'kit': return s.kitRuns.some((x) => x.id === a._kit && !x.finishedAt);
    case 'stepsCheck': case 'stepsNext': case 'stepsEdit': case 'stepsDate': case 'stepsWrite': return s.stepsBack.steps.length >= c.n;
    default: return true;
  }
}

/** Replace swaps the store and keeps the current drafts that still fit it. */
export function replaceWith(current: Store, data: Omit<Store, 'drafts'>): Store {
  const drafts = Object.fromEntries(Object.entries(current.drafts).filter(([, d]) => draftFits(data, d)));
  return { ...structuredClone(data), drafts: structuredClone(drafts) } as Store;
}

// "Newer" compares instants, not text: times carry their own offsets (review U10, O13).
const t0 = (x: string | null | undefined) => (x ? ms(x) : -Infinity);
const newer = (a: string | null | undefined, b: string | null | undefined) => t0(a) >= t0(b);
const stamp = (x: Record<string, unknown>): number => t0((x.at ?? x.finishedAt ?? x.startedAt ?? null) as string | null);

function byId<T extends { id: string }>(a: T[], b: T[]): T[] {
  const m = new Map<string, T>();
  for (const x of a) m.set(x.id, x);
  for (const x of b) {
    const cur = m.get(x.id);
    if (!cur || stamp(x as unknown as Record<string, unknown>) > stamp(cur as unknown as Record<string, unknown>)) m.set(x.id, x);
  }
  return [...m.values()].sort((x, y) => stamp(x as never) - stamp(y as never));
}
function union<T>(a: T[], b: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const x of [...a, ...b]) { const k = JSON.stringify(x); if (!seen.has(k)) { seen.add(k); out.push(x); } }
  return out.sort((x, y) => stamp(x as never) - stamp(y as never));
}

/** Merge: ids join (newer wins), parts and steps by newer updatedAt, records by the newer one; settings and consent stay. */
export function mergeWith(cur: Store, inc: Omit<Store, 'drafts'>): Store {
  const s = structuredClone(cur);
  const i = structuredClone(inc);
  s.ratings = byId(s.ratings, i.ratings);
  s.writings = byId(s.writings, i.writings);
  s.daily = byId(s.daily, i.daily);
  s.kitRuns = byId(s.kitRuns, i.kitRuns);
  for (const p of Object.keys(s.parts) as (keyof Store['parts'])[]) if (!newer(s.parts[p].updatedAt, i.parts[p].updatedAt)) s.parts[p] = i.parts[p];
  const steps = new Map(s.stepsBack.steps.map((x) => [x.n, x]));
  for (const x of i.stepsBack.steps) { const c = steps.get(x.n); if (!c || t0(x.updatedAt) > t0(c.updatedAt)) steps.set(x.n, x); }
  const sbStamp = (b: Store['stepsBack']) => Math.max(t0(b.offeredAt), t0(b.addedAt), t0(b.closedAt));
  const sb = sbStamp(i.stepsBack) > sbStamp(s.stepsBack) ? i.stepsBack : s.stepsBack;
  s.stepsBack = { ...sb, whatChanged: [s.stepsBack.whatChanged, i.stepsBack.whatChanged].filter(Boolean).sort((a, b) => t0(a!.at) - t0(b!.at)).pop() ?? null,
    steps: [...steps.values()].sort((a, b) => a.n - b.n) };
  if (i.goOn && (!s.goOn || t0(i.goOn.chosenAt) > t0(s.goOn.chosenAt))) s.goOn = i.goOn;
  if (t0(i.course.closedAt) > t0(s.course.closedAt)) s.course = i.course;
  if (i.chosenLine && (!s.chosenLine || t0(i.chosenLine.at) > t0(s.chosenLine.at))) s.chosenLine = i.chosenLine;
  for (const [id, c] of Object.entries(i.cards)) {
    const m = s.cards[id];
    const days = [...new Set([...(m?.doneOn ?? []), ...(c.doneOn ?? [])])].sort();
    if (!m || t0(c.lastOpenedAt) > t0(m.lastOpenedAt)) s.cards[id] = c;
    if (days.length) s.cards[id] = { ...s.cards[id], doneOn: days };
  }
  s.lineLab = union(s.lineLab, i.lineLab);
  s.bodyMap = union(s.bodyMap, i.bodyMap);
  s.helpers = union(s.helpers, i.helpers);
  s.thRead = union(s.thRead, i.thRead).filter((x, k, arr) => arr.findIndex((y) => y.thId === x.thId) === k);
  s.stops = union(s.stops, i.stops);
  s.shelf.notForMe = union(s.shelf.notForMe, i.shelf.notForMe);
  s.shelf.passedOver = union(s.shelf.passedOver, i.shelf.passedOver);
  s.seen = [...new Set([...s.seen, ...i.seen])];
  if (!s.missions.x22 && i.missions.x22) s.missions.x22 = i.missions.x22;
  if (s.gathering.wayOut === null) s.gathering = i.gathering;
  if (!s.lastRoute) s.lastRoute = i.lastRoute;
  const maxT = (a: string | null, b: string | null) => (t0(a) >= t0(b) ? a : b);
  s.reminders.lastExportAt = maxT(s.reminders.lastExportAt, i.reminders.lastExportAt);
  s.reminders.backupSnoozedAt = maxT(s.reminders.backupSnoozedAt, i.reminders.backupSnoozedAt);
  s.reminders.homeScreenTipShown = s.reminders.homeScreenTipShown || i.reminders.homeScreenTipShown;
  return s;
}
