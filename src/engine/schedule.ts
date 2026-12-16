// Date rules: R6 default dates, R7 ready, "the next part", modes. All dates are local calendar dates.
import { addDays, dateOf, localDate, maxDate, ms, type LocalDate } from './dates';
import { PART_IDS, type Mode, type PartId, type Store } from '../storage/schema';

export const today = (now: Date): LocalDate => localDate(now);
export const mode = (s: Store): Mode => s.goOn?.mode ?? 'checkins';

export function isDone(s: Store, p: PartId): boolean {
  const st = s.parts[p].status;
  return st === 'finished' || st === 'skipped';
}

/** After Close the course, unfinished check-ins (d2, d3) are left out of Home (R19). */
export function closedOut(s: Store, p: PartId): boolean {
  return !!s.course.closedAt && (p === 'd2' || p === 'd3') && !isDone(s, p);
}

/** The date a part counts as finished on: its last finish, or its skip date (R6). */
export function partBase(s: Store, p: PartId): LocalDate | null {
  const r = s.parts[p];
  if (r.status === 'finished') {
    const f = [...r.attempts].reverse().find((a) => a.finishedAt);
    return f?.finishedAt ? dateOf(f.finishedAt) : null;
  }
  if (r.status === 'skipped' && r.skippedAt) return dateOf(r.skippedAt);
  return null;
}

/** R6 default date for a part, with `t` as the finish date of anything not finished yet. */
export function defaultDate(s: Store, p: PartId, t: LocalDate): LocalDate {
  const b = (q: PartId) => partBase(s, q) ?? t;
  switch (p) {
    case 'd1': return t;
    case 'd2': return addDays(b('d1'), 3);
    case 'd3': return maxDate(addDays(b('d1'), 7), addDays(b('d2'), 3));
    case 'd4':
    case 'd5': {
      const closedFirst = s.course.closedAt && !isDone(s, 'd3');
      const base = closedFirst ? dateOf(s.course.closedAt as string) : b('d3');
      return addDays(base, p === 'd4' ? 14 : 35);
    }
  }
}

/** The first part, in order, that is not finished or skipped (after CL, d2 and d3 are left out). */
export function nextPart(s: Store): PartId | null {
  return PART_IDS.find((p) => !isDone(s, p) && !closedOut(s, p)) ?? null;
}

/** R7: a dated part is ready from 00:00 on its date; an undated part is ready at once. */
export function isReady(s: Store, p: PartId, t: LocalDate): boolean {
  const d = s.parts[p].plannedFor;
  return d === null || t >= d;
}

/** "Today" in R8 is the device's date now; a finish counts when its moment falls on that date here (spec §5 intro). */
const dayHere = (x: string) => localDate(new Date(ms(x)));
export function partFinishedOn(s: Store, t: LocalDate): boolean {
  return PART_IDS.some((p) => s.parts[p].attempts.some((a) => a.finishedAt && dayHere(a.finishedAt) === t));
}
export function closedOn(s: Store, t: LocalDate): boolean {
  return !!s.course.closedAt && dayHere(s.course.closedAt) === t;
}
/** R8: a part (d1 to d5) or Close the course finished today. */
export function partOrCloseFinishedToday(s: Store, t: LocalDate): boolean {
  return partFinishedOn(s, t) || closedOn(s, t);
}

/** After a finish or a skip: in modes 1 and 2, the next part gets its default date if it has none (R6). */
export function fillDefaults(s: Store, t: LocalDate): void {
  if (mode(s) === 'justThis') return;
  const n = nextPart(s);
  if (!n || n === 'd1') return;
  const fu = n === 'd4' || n === 'd5';
  if (s.course.closedAt && fu && s.course.followUps === 'no') return;
  if (s.parts[n].plannedFor === null) s.parts[n].plannedFor = defaultDate(s, n, t);
  if (n === 'd4' && s.parts.d5.plannedFor === null && !isDone(s, 'd5')) s.parts.d5.plannedFor = defaultDate(s, 'd5', t);
}

/** Daily writing (R16): is `t` inside the fortnight? */
export function inFortnight(s: Store, t: LocalDate): boolean {
  const g = s.goOn;
  return !!g && g.mode === 'checkinsDaily' && !!g.dailyFrom && !!g.dailyTo && t >= g.dailyFrom && t <= g.dailyTo && !s.course.closedAt;
}
export function dailyDoneOn(s: Store, t: LocalDate): boolean {
  return s.daily.some((d) => d.finishedAt && d.date === t);
}

export function plannedPartDates(s: Store): LocalDate[] {
  return PART_IDS.filter((p) => !isDone(s, p)).map((p) => s.parts[p].plannedFor).filter((d): d is LocalDate => !!d);
}
