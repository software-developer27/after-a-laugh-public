// Regression tests for the step 07 review findings (2026-12-15). Letters: S Spark, U anonymous, O Opus, N Sonnet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { at, consented, d1Done, runAt, D1, D2, D3 } from './helpers';
import {
  commitStep, discardDraft, dropStaleDaily, ensurePause, holdPause, leaveOpen, logStep, markStepStuck, planDefaults, savePlan,
  setAnswers, setSettings, setStepIndex, simulate, skipPart, stampExport, startSitting, stopSitting, switchMode,
} from '../src/engine/actions';
import { buildSteps } from '../src/engine/flows';
import { parseCtx, type Ctx } from '../src/engine/context';
import { homeModel, stepsCard } from '../src/engine/home';
import { exportBackup, mergeWith, parseBackup, replaceWith } from '../src/engine/backup';
import { thenAndNowRows } from '../src/engine/rows';
import { loadFrom, memoryKV } from '../src/storage/storage';
import { STORAGE_KEY, validateStore, type Store } from '../src/storage/schema';

const ctx = (k: string) => parseCtx(k) as Ctx;
const ids = (s: Store, k: string) => buildSteps(ctx(k), s, s.drafts[k]?.answers ?? {}).map((x) => x.id);
const STEP = { c2a: JSON.stringify(['speak']), c2p: 'speak', 'sb:c3.what.a': 'say one sentence at the meeting', 'sb:c3.expect.a': 'they will laugh', 'c3.m4': '8', 'c3.helper': 'preparing', 'c3.ticks': 'ok', m3: 'yes' };
const withAdded = () => runAt(runAt(d1Done('2026-12-10'), 'part:d2', D2, '2026-12-13 19:00'), 'part:d3', { ...D3, sbo: 'add' }, '2026-12-17 19:00');

test('N1: doing a finished part again, then Stop, keeps it finished; a finished part cannot be skipped', () => {
  let s = runAt(d1Done('2026-12-14'), 'part:d2', D2, '2026-12-17 19:00');
  s = startSitting(s, ctx('part:d2'), {}, at('2026-12-18 19:00'));
  assert.equal(s.parts.d2.status, 'finished');
  s = stopSitting(s, 'part:d2', 'justStopping', at('2026-12-18 19:05'));
  assert.equal(s.parts.d2.status, 'finished');
  assert.equal(homeModel(s, at('2026-12-19 09:00')).main.kind === 'carry', false, 'Home does not turn it into "Carry on"');
  assert.equal(skipPart(s, 'd2', at('2026-12-19 09:00')).parts.d2.status, 'finished');
});

test('S4, N16: with Keep off, own words and "something else" go on Stop, and are never stored', () => {
  const e = at('2026-12-18 19:00');
  let s = setSettings(withAdded(), { keepWriting: false });
  s = startSitting(s, ctx('steps:first'), {}, e);
  s = setAnswers(s, 'steps:first', { ...STEP, c2a: JSON.stringify(['other']), 'c2a:other': 'the choir', 'c3.helper': 'other', 'c3.helper:other': 'checking my phone' }, e);
  for (const st of buildSteps(ctx('steps:first'), s, s.drafts['steps:first'].answers).slice(0, 5)) s = commitStep(s, 'steps:first', st, e);
  assert.equal(s.stepsBack.whatChanged?.other, undefined);
  s = stopSitting(s, 'steps:first', 'justStopping', e);
  const a = s.drafts['steps:first'].answers;
  assert.equal(a['c2a:other'], undefined);
  assert.equal(a['c3.helper:other'], undefined);
  assert.equal(a['sb:c3.what.a'], STEP['sb:c3.what.a'], '"If I" stays (R34)');
  let k = setSettings(d1Done('2026-12-14'), { keepWriting: false });
  k = setAnswers(startSitting(k, ctx('part:d2'), {}, e), 'part:d2', { 'x6:own': 'my words' }, e);
  assert.equal(stopSitting(k, 'part:d2', 'justStopping', e).drafts['part:d2'].answers['x6:own'], undefined);
});

test('O8: the harshest sentence and the warm-up are gone after Stop, even with Keep on', () => {
  const e = at('2026-12-15 10:00');
  let s = startSitting(d1Done('2026-12-14'), ctx('card:x15'), {}, e);
  s = setStepIndex(setAnswers(s, 'card:x15', { 'w:x15.s1.a': 'I am pathetic' }, e), 'card:x15', 1, e);
  s = stopSitting(s, 'card:x15', 'justStopping', e);
  assert.ok(!JSON.stringify(s).includes('pathetic'));
  let w = setAnswers(startSitting(consented(e), ctx('part:d1'), {}, e), 'part:d1', { 'w:x4w.a': 'warm words' }, e);
  w = leaveOpen(w, 'part:d1', e);
  assert.ok(!JSON.stringify(w).includes('warm words'));
});

test('N12: Replace keeps only drafts that still fit the imported data', () => {
  const e = at('2026-12-15 10:00');
  const open = startSitting(d1Done('2026-12-14'), ctx('part:d2'), {}, e);
  const other = parseBackup(exportBackup(d1Done('2026-12-01'), e.now));
  assert.ok(other.ok);
  const r = replaceWith(open, (other as unknown as { data: never }).data);
  assert.equal(r.drafts['part:d2'], undefined);
  assert.deepEqual(validateStore(r), []);
});

test('U2, O5, N8: Pause during the 20-second pause, then reload or Leave open: the pause still ends', () => {
  let s = startSitting(consented(at('2026-12-15 10:00:00')), ctx('part:d1'), {}, at('2026-12-15 10:00:00'));
  s = ensurePause(s, 'part:d1', at('2026-12-15 10:00:00'));
  s = holdPause(s, 'part:d1', at('2026-12-15 10:00:05'));
  s = leaveOpen(s, 'part:d1', at('2026-12-15 10:00:05'));
  s = ensurePause(s, 'part:d1', at('2026-12-15 11:00:00'));
  assert.equal(new Date(s.drafts['part:d1'].pauseEndsAt!).getTime(), at('2026-12-15 11:00:15').now.getTime());
});

test('S1, U5, N7: a half-done "Change the step" never hides the step card', () => {
  const e = at('2026-12-19 09:00');
  let s = runAt(withAdded(), 'steps:first', STEP, '2026-12-18 19:00');
  s = startSitting(s, ctx('steps:edit:1'), {}, e);
  assert.equal(stepsCard(s, e)?.kind, 'planned', 'visible while the edit is open');
  s = stopSitting(s, 'steps:edit:1', 'justStopping', e);
  assert.equal(s.drafts['steps:edit:1'], undefined);
  assert.equal(stepsCard(s, e)?.kind, 'planned');
});

test('O7: "Change the step" does not pre-tick the five ticks; a new date does not ask for them', () => {
  const s = runAt(withAdded(), 'steps:first', STEP, '2026-12-18 19:00');
  assert.equal(startSitting(s, ctx('steps:edit:1'), {}, at('2026-12-19 09:00')).drafts['steps:edit:1'].answers['c3.ticks'], undefined);
  assert.deepEqual(ids(startSitting(s, ctx('steps:date:1'), {}, at('2026-12-19 09:00')), 'steps:date:1'), ['c3.when']);
});

test('S6: a step needs its text', () => {
  const s = runAt(withAdded(), 'steps:first', { ...STEP, 'sb:c3.what.a': '  ' }, '2026-12-18 19:00');
  assert.equal(s.stepsBack.steps.length, 0);
  assert.equal(s.stepsBack.status, 'added');
});

test('O17, N14: "Skip this step" on the five ticks ends the sitting and leaves the part as it is', () => {
  let s = runAt(withAdded(), 'steps:first', STEP, '2026-12-18 19:00');
  s = logStep(s, 1, 'did', at('2026-12-20 20:00'));
  const r = simulate(s, 'steps:check:1', { 'c5.cmp': 'better', c7: 'bigger', 'sb:c3.what.a': 'two sentences', 'c3.ticks': 'skip' }, at('2026-12-20 21:00'));
  assert.equal(r.store.stepsBack.status, 'active');
  assert.match(r.done.route, /line=skip/);
  assert.equal(stepsCard(r.store, at('2026-12-21 09:00'))?.kind, 'next');
});

test('U3, O4, N11: switching to daily writing after check-in 1 plans the next part, never a finished one', () => {
  const e = at('2026-12-18 09:00');
  const s = runAt(d1Done('2026-12-14'), 'part:d2', D2, '2026-12-17 19:00');
  const r = switchMode(s, 'checkinsDaily', e);
  assert.equal(r.next.plan, 'daily?part=d3');
  const before = s.parts.d2.plannedFor;
  const p = savePlan(r.store, 'plan', { type: 'daily', withPart: 'd2' }, { date: '2026-12-22', time: '19:00', alert: false }, 'calendar', e);
  assert.equal(p.store.parts.d2.plannedFor, before, 'a finished part keeps its date');
  assert.ok(!(p.ics?.content ?? '').includes('about 15 minutes'), 'no check-in event for a finished part');
  assert.equal(planDefaults(r.store, 'plan', { type: 'daily', withPart: 'd2' }, e).noDate, true);
  const d3 = planDefaults(r.store, 'plan', { type: 'daily', withPart: 'd3' }, e);
  assert.ok((d3.date ?? '') >= '2026-12-18');
});

test('U4, O10: after skipping first aid, Course and Your log stay on Home', () => {
  const e = at('2026-12-14 10:00');
  const s = skipPart(leaveOpen(startSitting(consented(e), ctx('part:d1'), {}, e), 'part:d1', e), 'd1', e);
  const h = homeModel(s, at('2026-12-15 09:00'));
  assert.equal(h.courseAndLog, true);
});

test('O6: a daily writing left open on an earlier day is not "Carry on" the next day', () => {
  let s = d1Done('2026-12-14', 'checkinsDaily');
  s = stopSitting(startSitting(s, ctx('daily'), {}, at('2026-12-15 19:00')), 'daily', 'justStopping', at('2026-12-15 19:05'));
  assert.equal(homeModel(s, at('2026-12-15 20:00')).state, 'H4');
  assert.notEqual(homeModel(s, at('2026-12-17 09:00')).state, 'H4');
  // Round 3 (Sonnet 1, R10): it is no longer offered as Carry on, but it is never deleted by the clock.
  assert.ok(dropStaleDaily(s, at('2026-12-16 09:00')).drafts.daily, 'kept the next day');
  assert.ok(dropStaleDaily(s, at('2026-12-15 21:00')).drafts.daily, 'kept on the same day');
});

test('S2: after "No follow-ups", check-in 2 does not ask for follow-up dates', () => {
  let s = runAt(d1Done('2026-12-10'), 'part:d2', D2, '2026-12-13 19:00');
  s = runAt(s, 'close', { 'cl.fu': 'no' }, '2026-12-14 19:00');
  const d3 = startSitting(s, ctx('part:d3'), {}, at('2026-12-15 19:00'));
  assert.ok(!ids(d3, 'part:d3').includes('fu'));
  const done = runAt(s, 'part:d3', D3, '2026-12-15 19:00');
  assert.equal(done.parts.d4.plannedFor, null);
});

test('N10: follow-up dates from Close the course are never in the past', () => {
  let s = runAt(runAt(d1Done('2026-09-20'), 'part:d2', D2, '2026-09-23 19:00'), 'part:d3', D3, '2026-09-28 19:00');
  s = startSitting(s, ctx('close'), {}, at('2026-12-14 19:00'));
  const d = planDefaults(s, 'close', { type: 'followups' }, at('2026-12-14 19:00'));
  assert.deepEqual([d.date, d.date2], ['2026-12-28', '2027-01-18']);
});

test('N23: first aid skipped, then done: "How would you like to go on?" is asked', () => {
  const e = at('2026-12-14 10:00');
  const s = skipPart(consented(e), 'd1', e);
  const again = startSitting(s, ctx('part:d1'), { fresh: true }, at('2026-12-15 10:00'));
  assert.ok(ids(again, 'part:d1').includes('go'));
  const done = d1Done('2026-12-14');
  assert.ok(!ids(startSitting(done, ctx('part:d1'), {}, at('2026-12-15 10:00')), 'part:d1').includes('go'), 'asked once');
});

test('O12, N22: answering M3 again after Back replaces the earlier answer', () => {
  const e = at('2026-12-15 10:00');
  let s = startSitting(d1Done('2026-12-14'), ctx('card:x21'), {}, e);
  const m3 = buildSteps(ctx('card:x21'), s, s.drafts['card:x21'].answers).find((x) => x.id === 'm3')!;
  s = commitStep(setAnswers(s, 'card:x21', { m3: 'notForMe' }, e), 'card:x21', m3, e);
  s = commitStep(setAnswers(s, 'card:x21', { m3: 'notForMe' }, at('2026-12-15 10:01')), 'card:x21', m3, at('2026-12-15 10:01'));
  assert.equal(s.shelf.notForMe.length, 1);
  s = commitStep(setAnswers(s, 'card:x21', { m3: 'yes' }, e), 'card:x21', m3, e);
  assert.equal(s.shelf.notForMe.length, 0);
  const g = d1Done('2026-12-14', 'checkins', { m3: 'notForMe' });
  assert.equal(g.goOn?.history.length, 1, 'GO saved once');
});

test('S5: the focus moves on only when a daily writing is finished', () => {
  let s = d1Done('2026-12-14', 'checkinsDaily');
  const f0 = s.focusNext;
  s = discardDraft(startSitting(s, ctx('daily'), {}, at('2026-12-15 19:00')), 'daily', at('2026-12-15 19:01'));
  assert.equal(s.focusNext, f0);
  s = runAt(s, 'daily', {}, '2026-12-15 19:05');
  assert.equal(s.focusNext, (f0 + 1) % 7);
});

test('U10, O13: "newer wins" compares instants, not text', () => {
  const a = d1Done('2026-12-10');
  const b = structuredClone(a);
  a.parts.d2.updatedAt = '2026-12-10T12:30:00.000+00:00'; // 12:30 UTC, later
  a.parts.d2.plannedFor = '2026-12-13';
  b.parts.d2.updatedAt = '2026-12-10T13:00:00.000+01:00'; // 12:00 UTC, earlier but the larger string
  b.parts.d2.plannedFor = '2026-12-20';
  assert.equal(mergeWith(a, b).parts.d2.plannedFor, '2026-12-13');
});

test('O14, S10: import refuses impossible step data; old Slovenia data loads as Europe', () => {
  const s = runAt(withAdded(), 'steps:first', STEP, '2026-12-18 19:00');
  const bad = structuredClone(s); bad.stepsBack.steps[0].n = 2;
  assert.ok(validateStore(bad).length > 0);
  const closed = structuredClone(s); closed.stepsBack.status = 'closed'; closed.stepsBack.closedAt = null;
  assert.ok(validateStore(closed).length > 0);
  const four = structuredClone(s); four.stepsBack.steps = [0, 1, 2, 3].map((i) => ({ ...s.stepsBack.steps[0], n: (i + 1) as 1 }));
  assert.ok(validateStore(four).length > 0);
  const si = structuredClone(s) as unknown as { settings: { region: string } };
  si.settings.region = 'si';
  const l = loadFrom(memoryKV({ [STORAGE_KEY]: JSON.stringify(si) }), '2026-12-18T19:00:00.000+01:00');
  assert.equal(l.status === 'ok' && l.store.settings.region, 'eu');
  const imp = parseBackup(exportBackup(si as unknown as Store, new Date()));
  assert.equal(imp.ok && imp.data.settings.region, 'eu');
});

test('N9, S8: "then and now" shows finished parts and skipped parts, never the part in progress', () => {
  let s = d1Done('2026-12-01');
  s = skipPart(s, 'd2', at('2026-12-04 09:00'));
  s = runAt(s, 'part:d3', D3, '2026-12-08 19:00');
  s = startSitting(s, ctx('part:d5'), {}, at('2026-12-30 19:00'));
  s = setAnswers(s, 'part:d5', { m2: '3', 'm1.start': '4' }, at('2026-12-30 19:00'));
  for (const st of buildSteps(ctx('part:d5'), s, s.drafts['part:d5'].answers).slice(0, 2)) s = commitStep(s, 'part:d5', st, at('2026-12-30 19:00'));
  const rows = thenAndNowRows(s);
  assert.deepEqual(rows.map((r) => r.part), ['d1', 'd2', 'd3']);
  assert.equal(rows[1].skippedPart, true);
});

test('N20: the backup file carries its own export time', () => {
  const e = at('2026-12-20 10:00');
  const file = JSON.parse(exportBackup(stampExport(d1Done('2026-12-14'), e), e.now));
  assert.equal(file.reminders.lastExportAt.slice(0, 16), '2026-12-20T10:00');
});

test('D1 checks still pass with all of the above (smoke)', () => {
  const s = simulate(consented(at('2026-12-14 10:00')), 'part:d1', D1(), at('2026-12-14 10:00')).store;
  assert.deepEqual(validateStore(s), []);
  void markStepStuck;
});
