// Local calendar dates. "+N days" adds calendar days, never N x 24 hours [rule EP §3] (N8).
// A LocalDate is 'YYYY-MM-DD' in the device's time zone at the moment of the check.
// A Time is an ISO string with the local offset, e.g. 2026-12-14T19:05:00.000+01:00,
// so its first ten characters are the local date where it happened, even after a time-zone change.

export type LocalDate = string;
export type Time = string;

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

export function isoLocal(d: Date): Time {
  const off = -d.getTimezoneOffset();
  const a = Math.abs(off);
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}` +
    `${off >= 0 ? '+' : '-'}${pad(Math.floor(a / 60))}:${pad(a % 60)}`
  );
}

export function localDate(d: Date): LocalDate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The local date on which a stored Time happened (where the person was then). */
export function dateOf(t: Time): LocalDate {
  return t.slice(0, 10);
}

export function isLocalDate(s: unknown): s is LocalDate {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** A real moment: the calendar date exists (no 30 February) and the clock and offset are in range (review round 3, unknown 10). */
export function isTime(s: unknown): s is Time {
  if (typeof s !== 'string') return false;
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(\.\d{1,3})?(Z|[+-](\d{2}):(\d{2}))$/.exec(s);
  if (!m || !isLocalDate(m[1])) return false;
  if (+m[2] > 23 || +m[3] > 59 || +m[4] > 59) return false;
  if (m[6] !== 'Z' && (+m[7] > 14 || +m[8] > 59)) return false;
  return !Number.isNaN(Date.parse(s));
}

/** Pure calendar arithmetic (UTC date parts), so daylight-saving changes cannot shift a date. */
export function addDays(ld: LocalDate, n: number): LocalDate {
  const [y, m, d] = ld.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

export function daysBetween(from: LocalDate, to: LocalDate): number {
  const p = (s: LocalDate) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((p(to) - p(from)) / 86_400_000);
}

export function maxDate(a: LocalDate, b: LocalDate): LocalDate {
  return a >= b ? a : b;
}

export function ms(t: Time): number {
  return Date.parse(t);
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function parts(ld: LocalDate) {
  const [y, m, d] = ld.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return { y, m, d, wd };
}

/** "Saturday 12 December" */
export function fmtLong(ld: LocalDate): string {
  const { m, d, wd } = parts(ld);
  return `${WEEKDAYS[wd]} ${d} ${MONTHS[m - 1]}`;
}

/** "Sat 12 Dec" */
export function fmtShort(ld: LocalDate): string {
  const { m, d, wd } = parts(ld);
  return `${WEEKDAYS[wd].slice(0, 3)} ${d} ${MONTHS[m - 1].slice(0, 3)}`;
}

/** "12 December 2026" */
export function fmtDay(ld: LocalDate): string {
  const { y, m, d } = parts(ld);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function isHHMM(s: unknown): s is string {
  return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}
