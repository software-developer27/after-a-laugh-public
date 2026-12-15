import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, dateOf, daysBetween, fmtLong, fmtShort, isLocalDate, isoLocal, localDate } from '../src/engine/dates';
import { defaultDate, isReady } from '../src/engine/schedule';
import { at, d1Done, runAt, D2 } from './helpers';

test('addDays is calendar arithmetic across month and year ends', () => {
  assert.equal(addDays('2026-01-31', 1), '2026-02-01');
  assert.equal(addDays('2026-02-28', 1), '2026-03-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-12-29', 3), '2027-01-01');
  assert.equal(addDays('2027-01-02', -3), '2026-12-30');
  assert.equal(daysBetween('2026-12-29', '2027-01-05'), 7);
});

test('addDays is unaffected by EU and US daylight-saving changes', () => {
  // EU: last Sunday of March and October; US: second Sunday of March, first Sunday of November.
  assert.equal(addDays('2026-03-27', 3), '2026-03-30');
  assert.equal(addDays('2026-10-23', 3), '2026-10-26');
  assert.equal(addDays('2026-03-06', 3), '2026-03-09');
  assert.equal(addDays('2026-10-30', 3), '2026-11-02');
  assert.equal(addDays('2026-03-28', 7), '2026-04-04');
});

test('isoLocal keeps the local date, and dateOf reads it back', () => {
  const d = new Date(2026, 2, 29, 1, 30); // EU change night
  const t = isoLocal(d);
  assert.equal(dateOf(t), localDate(d));
  assert.ok(/[+-]\d{2}:\d{2}$/.test(t));
  assert.equal(new Date(t).getTime(), d.getTime());
});

test('a stored finish keeps its local date after a time-zone change', () => {
  // finished 23:30 at +01:00 on the 14th; read later anywhere, it is still the 14th
  assert.equal(dateOf('2026-12-14T23:30:00.000+01:00'), '2026-12-14');
  assert.equal(dateOf('2026-12-14T23:30:00.000-05:00'), '2026-12-14');
});

test('R6 default dates hold across DST and year ends', () => {
  let s = d1Done('2026-03-27'); // Friday before the EU change
  assert.equal(s.parts.d2.plannedFor, '2026-03-30');
  s = d1Done('2026-10-30'); // US change on 1 November
  assert.equal(s.parts.d2.plannedFor, '2026-11-02');
  s = d1Done('2026-12-29');
  assert.equal(s.parts.d2.plannedFor, '2027-01-01');
  s = runAt(s, 'part:d2', D2, '2027-01-01 20:00');
  assert.equal(s.parts.d3.plannedFor, '2027-01-05'); // max(d1+7 = Jan 5, d2+3 = Jan 4)
  assert.equal(defaultDate(s, 'd4', '2027-01-05'), '2027-01-19');
});

test('R7 ready from 00:00 local on the date, around DST', () => {
  const s = d1Done('2026-03-26'); // d2 on Sunday 29 March, the EU change day
  assert.equal(s.parts.d2.plannedFor, '2026-03-29');
  assert.equal(isReady(s, 'd2', localDate(at('2026-03-28 23:59').now)), false);
  assert.equal(isReady(s, 'd2', localDate(at('2026-03-29 00:00').now)), true);
});

test('dates are validated and formatted in plain words', () => {
  assert.ok(isLocalDate('2026-02-28'));
  assert.ok(!isLocalDate('2026-02-30'));
  assert.equal(fmtLong('2026-12-12'), 'Saturday 12 December');
  assert.equal(fmtShort('2026-12-12'), 'Sat 12 Dec');
});
