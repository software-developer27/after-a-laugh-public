import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildIcs, fold, icsEvent } from '../src/engine/ics';
import { savePlan, startSitting } from '../src/engine/actions';
import { at, d1Done, runAt, D2 } from './helpers';

const now = new Date('2026-12-14T10:00:00Z');

test('R39 .ics content: fields, CRLF, folding, neutral titles', () => {
  const ics = buildIcs([icsEvent('part', '2026-12-17', '19:00', true, 'Kitchen table, at home; quietly')], now, () => 'abc');
  const lines = ics.split('\r\n');
  assert.ok(!ics.replace(/\r\n/g, '').includes('\n'), 'only CRLF line ends');
  for (const want of ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//after-the-laugh//EN', 'UID:abc@after-the-laugh', 'DTSTAMP:20261214T100000Z',
    'DTSTART:20261217T190000', 'DURATION:PT15M', 'SUMMARY:Quiet writing time (about 15 minutes)', 'DESCRIPTION:Open the workbook when it suits you.',
    'LOCATION:Kitchen table\\, at home\\; quietly', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', 'END:VCALENDAR']) {
    assert.ok(lines.includes(want), want);
  }
  assert.ok(lines.every((l) => new TextEncoder().encode(l).length <= 75), 'folded at 75 octets');
  const noAlert = buildIcs([icsEvent('daily', '2026-12-18', '07:05', false)], now, () => 'x');
  assert.ok(noAlert.includes('SUMMARY:Quiet writing time (about 5 minutes)') && noAlert.includes('DURATION:PT10M'));
  assert.ok(!noAlert.includes('VALARM') && !noAlert.includes('LOCATION'));
});

test('fold splits long lines and keeps multi-byte characters whole', () => {
  const long = 'DESCRIPTION:' + 'é'.repeat(60);
  const f = fold(long);
  const parts = f.split('\r\n');
  assert.ok(parts.length > 1);
  assert.ok(parts.slice(1).every((p) => p.startsWith(' ')));
  assert.equal(parts.map((p, i) => (i ? p.slice(1) : p)).join(''), long);
});

test('no topic words in any calendar file', () => {
  const e = at('2026-12-17 19:30');
  let s = runAt(d1Done('2026-12-14'), 'part:d2', D2, '2026-12-17 19:00');
  s = startSitting(s, { kind: 'part', part: 'd3' }, {}, e);
  const r = savePlan(s, 'part:d3', { type: 'followups' }, { date: '2027-01-04', date2: '2027-01-25', time: '18:00', alert: true }, 'calendar', e);
  assert.equal(r.ics?.content.split('BEGIN:VEVENT').length, 3, 'two events');
  assert.ok(!/laugh(?!-)|sting|mock|put-down|tease/i.test((r.ics?.content ?? '').replace(/after-the-laugh/g, '')));
});
