import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSteps } from '../src/engine/flows';
import { parseCtx, type Ctx } from '../src/engine/context';
import { commitStep, deleteExercise, keepExercise, setAnswers, startSitting } from '../src/engine/actions';
import { CARDS } from '../src/data/protocol';
import { at, consented, d1Done, runAt, D2 } from './helpers';
import type { Store } from '../src/storage/schema';

const ctx = (k: string) => parseCtx(k) as Ctx;
const ids = (s: Store, k: string) => buildSteps(ctx(k), s, s.drafts[k].answers).map((x) => x.id);

test('every sitting has unique step ids', () => {
  const e = at('2026-12-20 10:00');
  const s = runAt(runAt(d1Done('2026-12-10'), 'part:d2', D2, '2026-12-13 19:00'), 'part:d3', { sbo: 'add' }, '2026-12-17 19:00');
  const keys = ['part:d1', 'part:d2', 'part:d3', 'part:d4', 'part:d5', 'daily', 'close', 'kit', 'steps:first', ...CARDS.map((c) => `card:${c.id}`)];
  for (const k of keys) for (const shorter of [false, true]) {
    const st = startSitting(s, ctx(k), { shorter, fresh: true }, e);
    const list = ids(st, k);
    assert.ok(list.length > 0, k);
    assert.equal(new Set(list).size, list.length, `${k} ${shorter}`);
  }
});

test('d1 full order follows spec §3.1', () => {
  const e = at('2026-12-14 10:00');
  const s = setAnswers(startSitting(consented(e), ctx('part:d1'), {}, e), 'part:d1', { route: 'letter', go: 'checkins' }, e);
  assert.deepEqual(ids(s, 'part:d1'), ['m1.start', 'x9', 'x1', 'route', 'x4w', 'x4.s1', 'x4.s2', 'x4.s3', 'x4.s4', 'x4.s5', 'x4.s6', 'x4.s7', 'x6', 'pause', 'm1.end', 'm3', 'm2', 'go', 'plan']);
});

test('second time, no warm-up; check-ins follow spec §3.1', () => {
  const s = d1Done('2026-12-10');
  const e = at('2026-12-13 19:00');
  const d1 = setAnswers(startSitting(s, ctx('part:d1'), {}, e), 'part:d1', { route: 'letter' }, e);
  assert.ok(!ids(d1, 'part:d1').includes('x4w'));
  assert.ok(!ids(d1, 'part:d1').includes('go'), 'GO is asked once');
  const d2 = startSitting(s, ctx('part:d2'), {}, e);
  assert.deepEqual(ids(d2, 'part:d2'), ['m1.start', 'x12', 'x12n', 'x3', 'ch', 'x13.s1', 'x13.s2', 'x13.s3', 'x13.s4', 'pause', 'm1.end', 'm3', 'thslot', 'plan']);
  const d2r = setAnswers(d2, 'part:d2', { ch: 'x21', thslot: 'th3' }, e);
  assert.deepEqual(ids(d2r, 'part:d2'), ['m1.start', 'x12', 'x12n', 'x3', 'ch', 'x21.s1', 'x21.s2', 'x21.s3', 'x21.k', 'pause', 'm1.end', 'm3', 'thslot', 'th3.r', 'th3.q', 'plan']);
  const d4 = setAnswers(startSitting(s, ctx('part:d4'), { shorter: true }, e), 'part:d4', { ch: 'x17' }, e);
  assert.deepEqual(ids(d4, 'part:d4'), ['m2', 'm1.start', 'ch', 'x17.s1', 'x17.end', 'pause', 'm1.end', 'plan']);
});

test('switching route carries the moment and starts at screen 2', () => {
  const e = at('2026-12-14 10:00');
  let s = setAnswers(startSitting(consented(e), ctx('part:d1'), {}, e), 'part:d1', { route: 'letter', 'w:x4.s1.a': 'dinner' }, e);
  s = setAnswers(s, 'part:d1', { route: 'check', 'w:x5.s1.a': 'dinner' }, e);
  const list = ids(s, 'part:d1');
  assert.equal(list[list.indexOf('x5.s1') + 1], 'x5.s2');
});

test('X15: the first sentence is gone after screen 2; Keep keeps only the rewrite', () => {
  const e = at('2026-12-14 10:00');
  let s = startSitting(d1Done('2026-12-13'), ctx('card:x15'), {}, e);
  s = setAnswers(s, 'card:x15', { 'w:x15.s1.a': 'I am a fool', 'w:x15.s2.a': 'I had a hard moment' }, e);
  s = keepExercise(s, 'card:x15', 'x15', ['w:x15.s2.a'], e);
  const s2 = buildSteps(ctx('card:x15'), s, s.drafts['card:x15'].answers).find((x) => x.id === 'x15.s2')!;
  s = commitStep(s, 'card:x15', s2, e);
  assert.equal(s.drafts['card:x15'].answers['w:x15.s1.a'], undefined);
  assert.ok(!JSON.stringify(s).includes('I am a fool'));
  assert.ok(JSON.stringify(s.writings).includes('I had a hard moment'));
});

test('Keep and Delete', () => {
  const e = at('2026-12-14 10:00');
  let s = setAnswers(startSitting(consented(e), ctx('part:d1'), {}, e), 'part:d1', { route: 'check', 'w:x5.s5.a': 'fairer', 'w:x5.s6.a': 'them' }, e);
  s = keepExercise(s, 'part:d1', 'x5', null, e);
  assert.equal(s.writings.length, 1);
  s = keepExercise(s, 'part:d1', 'x5', null, e);
  assert.equal(s.writings.length, 1, 'keeping twice does not duplicate');
  s = deleteExercise(s, 'part:d1', 'x5', e);
  assert.equal(s.writings.length, 0);
  assert.equal(s.drafts['part:d1'].answers['w:x5.s5.a'], undefined);
});

test('the kit and the daily writing have no TH page and no sting on the daily writing', () => {
  const e = at('2026-12-15 10:00');
  const s = d1Done('2026-12-14', 'checkinsDaily');
  const dw = startSitting(s, ctx('daily'), {}, e);
  assert.ok(!ids(dw, 'daily').some((x) => x.startsWith('m1') || x.startsWith('th')));
  const kit = startSitting(s, ctx('kit'), {}, e);
  assert.deepEqual(ids(kit, 'kit'), ['m1.start', 'x9', 'kit.line', 'kit.words', 'pause', 'm1.end']);
});
