// The person's own words inside our sentences, and the calendar text of a real-life step (language review v5).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inline } from '../src/engine/text';
import { buildIcs, icsEvent } from '../src/engine/ics';

test('inline drops only the full stop at the end', () => {
  assert.equal(inline('Go to the club.'), 'Go to the club');
  assert.equal(inline(' Go to the club . '), 'Go to the club');
  assert.equal(inline('Say it. Then leave'), 'Say it. Then leave');
  assert.equal(inline('Will they laugh?'), 'Will they laugh?');
  assert.equal(inline(''), '');
});

test('a step in the calendar says what to do afterwards; writing time keeps its own line', () => {
  const at = new Date('2026-12-14T12:00:00Z');
  const step = buildIcs([icsEvent('step', '2026-12-17', '19:00', true)], at, () => 'u').replace(/\r\n /g, '');
  assert.ok(step.includes('DESCRIPTION:Afterwards\\, open the workbook and say how it went.'));
  assert.ok(!step.includes('when it suits you'));
  assert.ok(buildIcs([icsEvent('part', '2026-12-17', '19:00', true)], at, () => 'u').includes('DESCRIPTION:Open the workbook when it suits you.'));
});
