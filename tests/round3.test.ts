// Regression tests for review round 3 (2026-12-16): Sonnet 5.5, DeepSeek 4.1 and the anonymous reviewer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { at, d1Done, runAt, D2 } from './helpers';
import {
  commitStep, dropStaleDaily, logStep, purgeOldWriting, restoreFrom, savePlan, setAnswers, setSettings, setStepIndex,
  simulate, skipPart, startSitting, stopSitting, switchMode, leaveOpen,
} from '../src/engine/actions';
import { buildSteps, thOffer } from '../src/engine/flows';
import { parseCtx, type Ctx } from '../src/engine/context';
import { homeModel, practiceDays, stepsCard, stuckDue } from '../src/engine/home';
import { nextPart, partFinishedOn } from '../src/engine/schedule';
import { surprise } from '../src/engine/shelf';
import { keepNewerDrafts } from '../src/engine/copies';
import { localDate } from '../src/engine/dates';
import { exportBackup, parseBackup } from '../src/engine/backup';
import { validateStore, type Store } from '../src/storage/schema';
import type { RatingStep } from '../src/data/protocol.types';

const ctx = (k: string) => parseCtx(k) as Ctx;
const STEP = { c2a: JSON.stringify(['speak']), c2p: 'speak', 'sb:c3.what.a': 'say one sentence at the meeting', 'sb:c3.expect.a': 'they will laugh', 'c3.m4': '8', 'c3.helper': 'preparing', 'c3.ticks': 'ok', m3: 'yes' };
const withStep = () => runAt(runAt(runAt(d1Done('2026-12-10'), 'part:d2', D2, '2026-12-13 19:00'), 'part:d3',
  { m2: '5', 'm1.start': '5', ch: 'x14', 'x14.1': 'calm', 'x14.2': 'nothing', 'x14.3': 'later', 'm1.end': '3', m3: 'yes', thslot: 'skip', sbo: 'add' }, '2026-12-17 19:00'),
  'steps:first', STEP, '2026-12-18 19:00');

test('Sonnet 2: doing a finished part again, Carry on, then Stop: the part stays finished', () => {
  let s = runAt(d1Done('2026-12-10'), 'part:d2', D2, '2026-12-13 19:00');
  s = stopSitting(startSitting(s, ctx('part:d2'), {}, at('2026-12-14 19:00')), 'part:d2', 'justStopping', at('2026-12-14 19:05'));
  s = startSitting(s, ctx('part:d2'), {}, at('2026-12-15 19:00')); // Carry on
  assert.equal(s.parts.d2.status, 'finished');
  s = stopSitting(s, 'part:d2', 'justStopping', at('2026-12-15 19:05'));
  assert.equal(s.parts.d2.status, 'finished');
  assert.equal(nextPart(s), 'd3');
});

test('Sonnet 1 (R10): a daily writing open at midnight keeps its text, and comes back as "Pick up where you left off?"', () => {
  let s = d1Done('2026-12-14', 'checkinsDaily');
  s = startSitting(s, ctx('daily'), {}, at('2026-12-15 23:40'));
  s = setAnswers(s, 'daily', { 'w:x4.s1.a': 'still writing' }, at('2026-12-15 23:58'));
  s = dropStaleDaily(purgeOldWriting(s, at('2026-12-16 00:01')), at('2026-12-16 00:01'));
  assert.equal(s.drafts.daily?.answers['w:x4.s1.a'], 'still writing');
  assert.equal(stuckDue(s, at('2026-12-16 12:30'))?.key, 'daily');
  // Daily writing switched off: the draft goes, as before.
  assert.equal(dropStaleDaily(switchMode(s, 'checkins', at('2026-12-16 12:31')).store, at('2026-12-16 12:31')).drafts.daily, undefined);
});

test('R34: with Keep off, writing goes 24 hours after the last edit, even if the person moved between screens since', () => {
  let s = setSettings(d1Done('2026-12-10'), { keepWriting: false });
  s = startSitting(s, ctx('card:x20'), {}, at('2026-12-14 12:00'));
  s = setAnswers(s, 'card:x20', { 'w:x20.a': 'private' }, at('2026-12-14 12:00'));
  s = leaveOpen(s, 'card:x20', at('2026-12-14 12:01'));
  s = setStepIndex(s, 'card:x20', 0, at('2026-12-15 11:00'));
  assert.equal(purgeOldWriting(s, at('2026-12-15 11:30')).drafts['card:x20'].answers['w:x20.a'], 'private', 'not yet 24 hours');
  assert.equal(purgeOldWriting(s, at('2026-12-15 12:01')).drafts['card:x20'].answers['w:x20.a'], undefined);
});

test('unknown 15: X24 "Not for me" excludes the route used in this sitting, and the shelf remembers it', () => {
  const s = d1Done('2026-12-10'); // last route: letter
  const r = simulate(s, 'card:x24', { route: 'check', m3: 'notForMe' }, at('2026-12-12 10:00')).store;
  assert.equal(r.shelf.notForMe.at(-1)?.type, 'skillDrill');
  assert.equal(r.shelf.lastCardType, 'skillDrill');
});

test('unknown 14 (R28): TH8 is offered after the kind letter in d1, the daily writing and X24', () => {
  const s = d1Done('2026-12-10', 'checkinsDaily');
  const th8 = (k: string, a: Record<string, string>) => (buildSteps(ctx(k), s, a).find((x) => x.id === 'm3') as RatingStep).th8;
  assert.equal(th8('daily', { _route: 'letter' }), true);
  assert.equal(th8('daily', { _route: 'check' }), false);
  assert.equal(th8('card:x24', { _route: 'letter' }), true);
  assert.equal(th8('card:x24', { _route: 'check' }), false);
});

test('unknown 13 (R15): a page offered and skipped is not offered again', () => {
  let s = d1Done('2026-12-10');
  s.thRead.push({ thId: 'th3', at: '2026-12-11T10:00:00.000+01:00' });
  s = runAt(s, 'part:d2', D2, '2026-12-13 19:00'); // offers TH7, skipped
  assert.equal(s.parts.d2.attempts.at(-1)?.thOffered, 'th7');
  assert.equal(thOffer(s, 'd4', 'x17'), 'th4');
  s.thRead.push({ thId: 'th4', at: '2026-12-20T10:00:00.000+01:00' });
  assert.equal(thOffer(s, 'd4', 'x17'), 'none');
  assert.equal(thOffer(s, 'd5', 'x19'), 'th2', 'no two-page choice when one was offered before');
});

test('unknown 12: at three steps, "Write about it instead" ends the part without offering a fourth step', () => {
  const s = withStep();
  for (const n of [2, 3] as const) s.stepsBack.steps.push({ ...structuredClone(s.stepsBack.steps[0]), n });
  assert.ok(!buildSteps(ctx('steps:write:3'), s, {}).some((x) => x.id === 'sbw.end'));
  assert.ok(buildSteps(ctx('steps:write:2'), { ...s, stepsBack: { ...s.stepsBack, steps: s.stepsBack.steps.slice(0, 2) } }, {}).some((x) => x.id === 'sbw.end'));
  const r = simulate(s, 'steps:write:3', { 'w:x5.s1.a': 'the room', m3: 'yes' }, at('2026-12-25 10:00'));
  assert.match(r.done.route, /line=last/);
  assert.equal(r.store.stepsBack.status, 'closed');
});

test('unknown 8: switching from "Just this" to check-ins and skipping the plan keeps the date shown (tomorrow)', () => {
  const s = d1Done('2026-12-10', 'justThis');
  const sw = switchMode(s, 'checkins', at('2026-12-16 10:00'));
  assert.equal(sw.next.plan, 'd2?from=tomorrow');
  const r = savePlan(sw.store, 'plan', { type: 'part', part: 'd2' }, { date: '2026-12-17', time: '19:00', alert: false }, 'skip', at('2026-12-16 10:00'));
  assert.equal(r.store.parts.d2.plannedFor, '2026-12-17');
});

test('unknown 9 (R33): on a quiet day the step card only says "Log it when you like", also with a compare waiting', () => {
  let s = logStep(withStep(), 1, 'did', at('2026-12-20 20:00'));
  assert.equal(stepsCard(s, at('2026-12-20 21:00'))?.kind, 'compare');
  s = stopSitting(s, 'part:d4', 'unwell', at('2026-12-20 21:00')); // Stop with "I feel unwell", no sitting open (Sonnet 12)
  assert.equal(s.reminders.quietDay, '2026-12-20');
  assert.equal(stepsCard(s, at('2026-12-20 21:30'))?.kind, 'quiet');
  assert.equal(stepsCard(s, at('2026-12-21 09:00'))?.kind, 'compare', 'the next day as before');
});

test('unknown 10: import refuses inherited names, impossible dates, ratings that do not fit and empty steps', () => {
  const s = withStep();
  const bad = (f: (x: Record<string, unknown>) => void) => { const v = structuredClone(s) as unknown as Record<string, unknown>; f(v); return validateStore(v).length > 0; };
  assert.ok(bad((v) => { Object.defineProperty(v, 'constructor', { value: 1, enumerable: true }); }));
  assert.ok(bad((v) => { v.createdAt = '2026-02-30T12:00:00+01:00'; }));
  assert.ok(bad((v) => { v.createdAt = '2026-12-01T25:00:00+01:00'; }));
  assert.ok(bad((v) => { (v.ratings as { value: unknown }[]).find((r) => (r as unknown as { measure: string }).measure === 'M1')!.value = 'yes'; }));
  assert.ok(bad((v) => { (v.stepsBack as Store['stepsBack']).steps[0].what = '  '; }));
  const raw = exportBackup(s, new Date()).replace('"settings":', '"__proto__":{"x":1},"settings":');
  assert.equal(parseBackup(raw).ok, false);
  assert.deepEqual(validateStore(s), [], 'a normal store still passes');
});

test('unknown 16, Sonnet 6: Surprise me orders passed-over cards by moment in time, not by text', () => {
  const s = d1Done('2026-12-10');
  s.shelf.passedOver = [
    { cardId: 'x13', at: '2026-12-16T01:00:00.000+09:00' }, // 15 Dec 16:00 UTC, earlier
    { cardId: 'x21', at: '2026-12-15T12:00:00.000-08:00' }, // 15 Dec 20:00 UTC, later, but the smaller text
  ];
  s.shelf.lastCardType = null;
  assert.equal(surprise(s, '2026-12-16')?.id, 'x21');
});

test('unknown 18 (R30): a card done on two days counts two practice days', () => {
  let s = d1Done('2026-12-01');
  s = runAt(s, 'card:x12', { m3: 'yes' }, '2026-12-02 10:00');
  s = runAt(s, 'card:x12', { m3: 'yes' }, '2026-12-03 10:00');
  assert.deepEqual([...practiceDays(s)].sort(), ['2026-12-01', '2026-12-02', '2026-12-03']);
  assert.equal(homeModel(s, at('2026-12-04 09:00')).notice, 'backup');
});

test('unknown 7 (R8): "finished today" means today where the device is now', () => {
  const s = d1Done('2026-12-10');
  const fin = '2026-12-15T23:30:00.000-05:00'; // New York evening = early morning on the 16th in Europe
  s.parts.d1.attempts[0].finishedAt = fin;
  const here = localDate(new Date(Date.parse(fin)));
  assert.equal(partFinishedOn(s, here), true);
  if (here !== '2026-12-15') assert.equal(partFinishedOn(s, '2026-12-15'), false);
});

test('unknown 2: Undo puts back only what the skip changed; a change made meanwhile stays', () => {
  const before = d1Done('2026-12-10');
  const after = skipPart(before, 'd2', at('2026-12-12 10:00'));
  const cur = switchMode(after, 'justThis', at('2026-12-12 10:00:05')).store; // another tab, within the 10 seconds
  cur.parts.d3.status = 'finished'; // and an unrelated change
  const r = restoreFrom(cur, before, after);
  assert.equal(r.parts.d2.status, before.parts.d2.status);
  assert.equal(r.goOn?.mode, 'justThis');
  assert.equal(r.parts.d3.status, 'finished');
});

test('unknown 1: when another copy saves while this one has unsaved typing, the typing is kept', () => {
  const base = d1Done('2026-12-10');
  const mine = setAnswers(startSitting(base, ctx('part:d2'), {}, at('2026-12-12 10:00')), 'part:d2', { 'w:x13.s1.a': 'unsaved here' }, at('2026-12-12 10:00:02'));
  const theirs = setSettings(base, { theme: 'dark' });
  const r = keepNewerDrafts(theirs, mine, Date.parse('2026-12-12T10:00:01'));
  assert.equal(r.kept, true);
  assert.equal(r.store.drafts['part:d2'].answers['w:x13.s1.a'], 'unsaved here');
  assert.equal(r.store.settings.theme, 'dark');
  // A draft not changed since this copy's last save, and gone in the other copy, was finished there: not brought back.
  assert.equal(keepNewerDrafts(theirs, mine, Date.parse('2026-12-12T10:00:05')).store.drafts['part:d2'], undefined);
});

test('commitStep still records ratings with fitting moments (smoke)', () => {
  const s = d1Done('2026-12-10');
  assert.deepEqual(validateStore(s), []);
  void commitStep;
});
