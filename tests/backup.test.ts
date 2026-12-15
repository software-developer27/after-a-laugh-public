import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exportBackup, mergeWith, parseBackup, replaceWith } from '../src/engine/backup';
import { emptyStore } from '../src/storage/schema';
import { isoLocal } from '../src/engine/dates';
import { startSitting } from '../src/engine/actions';
import { at, d1Done, runAt, D2 } from './helpers';

test('R40 export: the first four keys, and no drafts', () => {
  const s = startSitting(d1Done('2026-12-14'), { kind: 'kit' }, {}, at('2026-12-15 09:00'));
  const text = exportBackup(s, at('2026-12-15 10:00').now);
  const obj = JSON.parse(text);
  assert.deepEqual(Object.keys(obj).slice(0, 4), ['schemaVersion', 'app', 'createdAt', 'exportedAt']);
  assert.ok(!('drafts' in obj));
});

test('R40 round-trip: Replace into an empty app gives the same store (drafts excluded)', () => {
  const s = runAt(d1Done('2026-12-14', 'checkinsDaily'), 'part:d2', D2, '2026-12-17 19:00');
  const r = parseBackup(exportBackup(s, at('2026-12-18 10:00').now));
  assert.ok(r.ok);
  const empty = emptyStore(isoLocal(at('2026-12-20 09:00').now));
  const back = replaceWith(empty, (r as unknown as { data: never }).data);
  assert.deepEqual({ ...back, drafts: {} }, { ...s, drafts: {} });
});

test('R40 malformed, foreign and other-version files are refused and change nothing', () => {
  const s = d1Done('2026-12-14');
  const good = JSON.parse(exportBackup(s, at('2026-12-15 10:00').now));
  assert.equal(parseBackup('{not json').ok, false);
  assert.equal(parseBackup(JSON.stringify({ ...good, app: 'spider-workbook' })).ok, false);
  for (const v of ['A', 'A+', 'B', 'C']) assert.equal(parseBackup(JSON.stringify({ ...good, version: v })).ok, false, v);
  assert.equal(parseBackup(JSON.stringify({ ...good, surprise: 1 })).ok, false, 'unknown field');
  assert.equal(parseBackup(JSON.stringify({ ...good, focusNext: 'two' })).ok, false, 'wrong type');
  assert.equal(parseBackup(JSON.stringify({ ...good, schemaVersion: 2 })).ok, false, 'newer schema');
  assert.equal(parseBackup(JSON.stringify(good)).ok, true);
});

test('R40 merge follows §11.3 on a fixture with clashes', () => {
  const a = runAt(d1Done('2026-12-14'), 'card:x13', { m3: 'yes' }, '2026-12-15 19:00');
  let b = runAt(d1Done('2026-12-10'), 'part:d2', D2, '2026-12-16 19:00');
  b = { ...b, settings: { ...b.settings, region: 'us', theme: 'dark' } };
  b.ratings = [...b.ratings, { ...a.ratings[0], value: 9, at: '2027-01-01T00:00:00.000+01:00' }]; // clash by id, newer
  const inc = parseBackup(exportBackup(b, at('2026-12-16 10:00').now));
  assert.ok(inc.ok);
  const m = mergeWith(a, (inc as unknown as { data: never }).data);
  assert.equal(m.settings.region, a.settings.region, 'settings keep this device');
  assert.equal(m.consent?.at, a.consent?.at);
  assert.equal(m.ratings.find((r) => r.id === a.ratings[0].id)?.value, 9, 'newer at wins');
  assert.equal(m.parts.d2.status, 'finished', 'part with newer updatedAt wins');
  assert.ok(m.cards.x13, 'cards joined');
  const ids = m.ratings.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length, 'no duplicate ids');
});
