import { test } from 'node:test';
import assert from 'node:assert/strict';
import { surprise } from '../src/engine/shelf';
import { cardType, startSitting } from '../src/engine/actions';
import { CARDS } from '../src/data/protocol';
import { at, d1Done, runAt } from './helpers';
import type { Store } from '../src/storage/schema';

test('R27 sequences of 25 picks: deterministic, never the same type twice in a row, unopened first', () => {
  const walk = () => {
    let s: Store = d1Done('2026-12-01');
    const picks: string[] = [];
    for (let i = 0; i < 25; i++) {
      const c = surprise(s, '2026-12-02');
      assert.ok(c);
      picks.push(c!.id);
      const minute = String(i).padStart(2, '0');
      s = startSitting(s, { kind: 'card', card: c!.id }, {}, at(`2026-12-02 10:${minute}`));
      delete s.drafts[`card:${c!.id}`];
    }
    return picks;
  };
  const a = walk();
  assert.deepEqual(a, walk(), 'deterministic');
  const s0 = d1Done('2026-12-01');
  for (let i = 1; i < a.length; i++) assert.notEqual(cardType(a[i], s0), cardType(a[i - 1], s0), `pick ${i}`);
  assert.equal(new Set(a.slice(0, 15)).size, 15, 'unopened cards come before opened ones');
  assert.ok(CARDS.length > 15);
});

test('R27 passed-over options come first, most recent first', () => {
  let s = runAt(d1Done('2026-12-01'), 'part:d2', { ch: 'x21' }, '2026-12-04 19:00');
  assert.equal(surprise(s, '2026-12-05')?.id, 'x13');
  s = runAt(s, 'part:d3', { ch: 'b6', sbo: 'no' }, '2026-12-08 19:00');
  assert.equal(surprise(s, '2026-12-09')?.id, 'x14');
});

test('R28 "Not for me" types are skipped for 14 days, then return', () => {
  let s = d1Done('2026-12-01');
  s = runAt(s, 'card:x7-1', { m3: 'notForMe' }, '2026-12-02 19:00');
  s = runAt(s, 'card:x12', {}, '2026-12-02 19:10'); // last type is body noticing
  const pickTypes = (day: string) => {
    let k = s;
    const types: string[] = [];
    for (let i = 0; i < 20; i++) {
      const c = surprise(k, day)!;
      types.push(cardType(c.id, k));
      k = startSitting(k, { kind: 'card', card: c.id }, {}, at(`${day} 10:${String(i).padStart(2, '0')}`));
      delete k.drafts[`card:${c.id}`];
    }
    return types;
  };
  assert.ok(!pickTypes('2026-12-10').includes('mythFact'));
  assert.ok(pickTypes('2026-12-16').includes('mythFact'));
});
