// One test (or more) per rule in spec §4. Test titles match src/data/register.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { at, atNoSteps, consented, d1Done, runAt, D1, D2, D3, D4 } from './helpers';
import { emptyStore, type Store } from '../src/storage/schema';
import { isoLocal, localDate } from '../src/engine/dates';
import {
  commitStep, ensurePause, finishSitting, giveConsent, holdPause, keepExercise, leaveOpen, logStep, markStepStuck, purgeOldWriting, resetAll,
  resumePause, savePlan, setAnswers, setStepIndex, simulate, skipPart, startSitting, stopSitting, switchMode, patchReminders,
} from '../src/engine/actions';
import { buildSteps } from '../src/engine/flows';
import { parseCtx, type Ctx } from '../src/engine/context';
import { homeModel, backupDue, gentleDue, stuckDue, tipDue, stepsCard } from '../src/engine/home';
import { defaultDate, isReady } from '../src/engine/schedule';
import { earlierOpen, softLimit, FOOTER } from '../src/engine/guards';
import { CRISIS, EMERGENCY, SETTLE_LINES } from '../src/data/protocol';
import { surprise } from '../src/engine/shelf';
import type { Env } from '../src/engine/env';

const ctx = (k: string) => parseCtx(k) as Ctx;
const stepsOf = (s: Store, k: string) => buildSteps(ctx(k), s, s.drafts[k]?.answers ?? {});
const ids = (s: Store, k: string) => stepsOf(s, k).map((x) => x.id);
const today = (e: Env) => localDate(e.now);

test('R1 entry gate: consent needs all three ticks; Reset clears consent', () => {
  const e = at('2026-12-14 10:00');
  const s0 = emptyStore(isoLocal(e.now));
  assert.equal(homeModel(s0, e).state, 'H1');
  const s1 = giveConsent(s0, e);
  assert.deepEqual([s1.consent?.adult, s1.consent?.selfHelp, s1.consent?.pauseStop], [true, true, true]);
  assert.equal(homeModel(s1, e).state, 'H3');
  assert.equal(resetAll(e).consent, null);
});

test('R2 region lines: three cases (Europe, US, not set)', () => {
  const text = (r: keyof typeof EMERGENCY) => EMERGENCY[r].map((x) => x.text).join('');
  for (const r of ['eu', 'us', 'unset'] as const) assert.ok(text(r).startsWith('Only in a medical emergency'), r);
  assert.ok(text('unset').includes('112') && text('unset').includes('911'));
  assert.ok(text('us').includes('988') && !text('us').includes('112'));
  const settle = (r: keyof typeof SETTLE_LINES) => SETTLE_LINES[r].flat().map((x) => x.text).join('');
  assert.equal(SETTLE_LINES.unset.length, 1, 'one compact block when no region is set');
  assert.equal((settle('unset').match(/Only in a medical emergency/g) ?? []).length, 1);
  assert.ok(settle('unset').includes('116 123') && settle('unset').includes('988') && settle('eu').includes('116 123'));
  const crisis = (r: keyof typeof CRISIS) => CRISIS[r].flat().map((x) => x.text).join(' ');
  assert.ok(!crisis('eu').includes('Only') && crisis('eu').includes('116 123') && crisis('us').includes('988'));
});

test('R3 default start: first run lands on d1 step 1', () => {
  const e = at('2026-12-14 10:00');
  const s = startSitting(consented(e), ctx('part:d1'), {}, e);
  assert.equal(s.drafts['part:d1'].stepIndex, 0);
  assert.equal(stepsOf(s, 'part:d1')[0].id, 'm1.start');
});

test('R4 part done: finishing with every step skipped', () => {
  const e = at('2026-12-14 10:00');
  const r = simulate(consented(e), 'part:d1', {}, e);
  assert.equal(r.store.parts.d1.status, 'finished');
  assert.equal(r.done.route, '#/part/d1/done');
  assert.equal(r.store.ratings.length, 0);
  assert.equal(r.store.goOn?.mode, 'checkins');
});

test('R5 GO: each option leads to its next screen; Skip saves mode 1', () => {
  const e = at('2026-12-14 10:00');
  const last = (go: string) => {
    let s = startSitting(consented(e), ctx('part:d1'), {}, e);
    s = setAnswers(s, 'part:d1', { go }, e);
    return stepsOf(s, 'part:d1').slice(-1)[0];
  };
  assert.equal(last('checkins').id, 'plan');
  assert.deepEqual((last('checkins') as { target: unknown }).target, { type: 'part', part: 'd2' });
  assert.deepEqual((last('checkinsDaily') as { target: unknown }).target, { type: 'daily', withPart: 'd2' });
  assert.equal(last('justThis').id, 'go');
  assert.equal(d1Done('2026-12-14', 'skip').goOn?.mode, 'checkins');
  assert.equal(d1Done('2026-12-14', 'justThis').parts.d2.plannedFor, null);
});

test('R6 default dates', () => {
  let s = d1Done('2026-12-14');
  assert.equal(s.parts.d2.plannedFor, '2026-12-17');
  s = runAt(s, 'part:d2', D2, '2026-12-17 19:00');
  assert.equal(s.parts.d3.plannedFor, '2026-12-21'); // max(14+7, 17+3)
  s = runAt(s, 'part:d3', D3, '2026-12-22 19:00');
  assert.equal(s.parts.d4.plannedFor, '2027-01-05');
  assert.equal(s.parts.d5.plannedFor, '2027-01-26');
  // a skipped part uses its skip date
  let k = d1Done('2026-12-14');
  k = skipPart(k, 'd2', at('2026-12-20 09:00'));
  assert.equal(k.parts.d3.plannedFor, '2026-12-23');
  // Close the course first, follow-ups added
  let c = runAt(d1Done('2026-12-14'), 'part:d2', D2, '2026-12-17 19:00');
  c = runAt(c, 'close', { 'cl.fu': 'yes' }, '2026-12-18 19:00');
  assert.equal(c.parts.d4.plannedFor, '2027-01-01');
  assert.equal(c.parts.d5.plannedFor, '2027-01-22');
});

test('R7 ready from 00:00 local, midnight plus or minus one minute', () => {
  const s = d1Done('2026-12-14');
  assert.equal(isReady(s, 'd2', today(at('2026-12-16 23:59'))), false);
  assert.equal(isReady(s, 'd2', today(at('2026-12-17 00:00'))), true);
  assert.equal(homeModel(s, at('2026-12-16 23:59')).state, 'H9');
  assert.equal(homeModel(s, at('2026-12-17 00:01')).state, 'H7');
});

test('R8 soft limits suggest, never block', () => {
  const s = d1Done('2026-12-14');
  assert.equal(softLimit(s, 'part', '2026-12-14'), 'part');
  assert.equal(softLimit(s, 'part', '2026-12-15'), null);
  const started = startSitting(s, ctx('part:d2'), {}, at('2026-12-14 21:00'));
  assert.ok(started.drafts['part:d2'], 'starting anyway works');
  const dw = runAt(d1Done('2026-12-14', 'checkinsDaily'), 'daily', {}, '2026-12-15 19:00');
  assert.equal(softLimit(dw, 'daily', '2026-12-15'), 'daily');
  assert.equal(softLimit(dw, 'part', '2026-12-15'), null, 'cards, kit and daily writing are not parts');
});

test('R9 leave open keeps the draft and the step', () => {
  const e = at('2026-12-14 10:00');
  let s = startSitting(consented(e), ctx('part:d1'), {}, e);
  s = setAnswers(s, 'part:d1', { 'm1.start': '6', route: 'check', 'w:x5.s1.a': 'the group chat' }, e);
  s = setStepIndex(s, 'part:d1', 5, e);
  s = leaveOpen(s, 'part:d1', e);
  assert.equal(s.parts.d1.status, 'leftOpen');
  const back = startSitting(s, ctx('part:d1'), {}, at('2026-12-14 11:00'));
  assert.equal(back.drafts['part:d1'].stepIndex, 5);
  assert.equal(back.drafts['part:d1'].answers['w:x5.s1.a'], 'the group chat');
  assert.equal(homeModel(s, e).state, 'H4');
});

test('R10 stuck help: four statuses', () => {
  const e = at('2026-12-15 08:00');
  let s = startSitting(d1Done('2026-12-11'), ctx('part:d2'), {}, at('2026-12-14 19:00'));
  assert.ok(stuckDue(s, e), 'inProgress after 13 hours');
  assert.equal(stuckDue(s, at('2026-12-15 06:59')), null, 'not before 12 hours');
  assert.equal(homeModel(s, e).state, 'H6');
  assert.equal(stuckDue(patchReminders(s, { stuckHelpShownOn: '2026-12-15' }), e), null, 'once per local day');
  assert.equal(stuckDue(leaveOpen(s, 'part:d2', at('2026-12-14 19:00')), e), null, 'leftOpen');
  assert.equal(stuckDue(skipPart(s, 'd2', at('2026-12-14 19:00')), e), null, 'skipped');
  s = runAt(d1Done('2026-12-11'), 'part:d2', D2, '2026-12-14 19:00');
  assert.equal(stuckDue(s, e), null, 'finished');
});

test('R11 shorter version finishes the part', () => {
  const e = at('2026-12-14 10:00');
  const r = simulate(consented(e), 'part:d1', { route: 'letter' }, e, { shorter: true });
  assert.equal(r.store.parts.d1.status, 'finished');
  assert.equal(r.store.parts.d1.attempts[0].version, 'shorter');
  let s = startSitting(consented(e), ctx('part:d1'), { shorter: true }, e);
  s = setAnswers(s, 'part:d1', { route: 'letter' }, e);
  assert.deepEqual(ids(s, 'part:d1').filter((x) => x.startsWith('x4')), ['x4.s1', 'x4.s3', 'x4.s7']);
  s = setAnswers(s, 'part:d1', { route: 'check' }, e);
  assert.deepEqual(ids(s, 'part:d1').filter((x) => x.startsWith('x5')), ['x5.s1', 'x5.s2', 'x5.s5', 'x5.s7']);
  assert.ok(!ids(s, 'part:d1').includes('x9') && !ids(s, 'part:d1').includes('x6') && !ids(s, 'part:d1').includes('m3'));
});

test('R12 skip a part sets dates; undo restores', () => {
  const e = at('2026-12-14 10:00');
  const before = consented(e);
  const s = skipPart(before, 'd1', e);
  assert.equal(s.parts.d1.status, 'skipped');
  assert.equal(s.goOn?.mode, 'checkins');
  assert.equal(s.parts.d2.plannedFor, '2026-12-17');
  assert.equal(before.parts.d1.status, 'notStarted', 'the previous store is untouched, so Undo can restore it');
});

test('R13 gentle return at +3, not +2', () => {
  const s = d1Done('2026-12-14'); // d2 on the 17th
  assert.equal(gentleDue(s, '2026-12-19'), null);
  assert.deepEqual(gentleDue(s, '2026-12-20'), { part: 'd2', stepN: null });
  assert.equal(homeModel(s, at('2026-12-20 09:00')).state, 'H5');
  assert.equal(gentleDue(patchReminders(s, { gentleReturnShownOn: '2026-12-20' }), '2026-12-20'), null);
  assert.equal(gentleDue(d1Done('2026-12-14', 'justThis'), '2026-12-30'), null, 'undated parts never trigger it');
});

test('R14 CH default and passed-over option', () => {
  let s = d1Done('2026-12-14');
  let st = startSitting(s, ctx('part:d2'), {}, at('2026-12-17 19:00'));
  assert.equal(st.drafts['part:d2'].answers._chDefault, 'x13');
  s = runAt(s, 'card:x13', {}, '2026-12-15 19:00');
  st = startSitting(s, ctx('part:d2'), {}, at('2026-12-17 19:00'));
  assert.equal(st.drafts['part:d2'].answers._chDefault, 'x21', 'option 1 done before, option 2 not');
  const done = runAt(s, 'part:d2', { ch: 'x21' }, '2026-12-17 19:00');
  assert.deepEqual(done.shelf.passedOver.map((p) => p.cardId), ['x13']);
});

test('R15 TH slots: lists, no repeats, none in d1, CL, DW, SB', () => {
  let s = d1Done('2026-12-14');
  assert.ok(!stepsOf(startSitting(consented(at('2026-12-14 09:00')), ctx('part:d1'), {}, at('2026-12-14 09:00')), 'part:d1').some((x) => x.id === 'thslot'));
  s = runAt(s, 'part:d2', { ...D2, thslot: 'th3' }, '2026-12-17 19:00');
  assert.ok(s.thRead.some((r) => r.thId === 'th3'));
  assert.equal(s.parts.d2.attempts[0].thOffered, 'th3');
  const again = startSitting(s, ctx('part:d2'), {}, at('2026-12-18 19:00'));
  const slot = stepsOf(again, 'part:d2').find((x) => x.id === 'thslot') as unknown as { params: { offer: string[] } };
  assert.deepEqual(slot.params.offer, ['th7'], 'no page offered twice');
  const both = runAt(again, 'card:th7', {}, '2026-12-18 19:30');
  const none = startSitting(both, ctx('part:d2'), { fresh: true }, at('2026-12-18 20:00'));
  assert.ok(!stepsOf(none, 'part:d2').some((x) => x.id === 'thslot'), 'list used up');
  const d5 = startSitting(s, ctx('part:d5'), {}, at('2026-12-18 20:00'));
  assert.deepEqual((stepsOf(d5, 'part:d5').find((x) => x.id === 'thslot') as unknown as { params: { offer: string[] } }).params.offer, ['th2', 'th7']);
  for (const k of ['close', 'daily', 'steps:first']) {
    const x = startSitting(s, ctx(k), {}, at('2026-12-18 20:00'));
    assert.ok(!stepsOf(x, k).some((y) => y.id === 'thslot'), k);
  }
});

test('R16 daily writing suggested on exactly the right dates', () => {
  const s = d1Done('2026-12-14', 'checkinsDaily');
  assert.equal(s.goOn?.dailyFrom, '2026-12-15');
  assert.equal(s.goOn?.dailyTo, '2026-12-28');
  assert.equal(homeModel(s, at('2026-12-14 21:00')).state, 'H9', 'not on the d1 day');
  assert.equal(homeModel(s, at('2026-12-15 09:00')).state, 'H8');
  assert.equal(homeModel(s, at('2026-12-17 09:00')).state, 'H7', 'a ready part comes first');
  const afterPart = runAt(s, 'part:d2', D2, '2026-12-17 09:00');
  assert.notEqual(homeModel(afterPart, at('2026-12-17 20:00')).state, 'H8', 'a part counts as today\'s writing');
  const dw = runAt(s, 'daily', {}, '2026-12-15 09:00');
  assert.notEqual(homeModel(dw, at('2026-12-15 20:00')).state, 'H8', 'once a day');
  assert.notEqual(homeModel(patchReminders(s, { quietDay: '2026-12-15' }), at('2026-12-15 20:00')).state, 'H8', 'quiet day');
  const late = runAt(s, 'part:d2', D2, '2026-12-17 09:00');
  assert.notEqual(homeModel(late, at('2026-12-29 09:00')).state, 'H8', 'the fortnight ends without a message');
  const stopped = switchMode(s, 'checkins', at('2026-12-16 09:00')).store;
  assert.equal(stopped.goOn?.mode, 'checkins');
  assert.notEqual(homeModel(stopped, at('2026-12-16 10:00')).state, 'H8');
});

test('R17 daily .ics: 13 events, skips planned dates', () => {
  const e = at('2026-12-14 19:00');
  let s = startSitting(consented(e), ctx('part:d1'), {}, e);
  s = setAnswers(s, 'part:d1', D1('checkinsDaily'), e);
  // walk to the plan step
  const steps = stepsOf(s, 'part:d1');
  for (const st of steps.slice(0, -1)) s = commitStep(s, 'part:d1', st, e);
  const r = savePlan(s, 'part:d1', { type: 'daily', withPart: 'd2' }, { date: '2026-12-17', time: '19:30', alert: true }, 'calendar', e);
  const ev = (r.ics?.content ?? '').split('BEGIN:VEVENT').length - 1;
  assert.equal(ev, 13);
  assert.ok(!r.ics?.content.includes('DTSTART:20261217T193000\r\nDURATION:PT10M'), 'no daily event on check-in day');
  assert.ok(!r.ics?.content.includes('DTSTART:20261221T193000\r\nDURATION:PT10M'), 'none on d1 + 7');
  // later start of mode 2 skips planned part dates
  const m1 = d1Done('2026-12-14');
  const sw = switchMode(m1, 'checkinsDaily', at('2026-12-15 09:00')).store;
  const r2 = savePlan(sw, 'daily', { type: 'daily', withPart: 'd2' }, { date: '2026-12-17', time: '19:00', alert: false }, 'calendar', at('2026-12-15 09:00'));
  assert.ok(!/DTSTART:20261217T190000\r\nDURATION:PT10M/.test(r2.ics?.content ?? ''));
  assert.equal((r2.ics?.content ?? '').split('BEGIN:VEVENT').length - 1, 13);
});

test('R18 all six switches', () => {
  const e = at('2026-12-16 09:00');
  const m1 = d1Done('2026-12-14');
  const m2 = d1Done('2026-12-14', 'checkinsDaily');
  const m3 = d1Done('2026-12-14', 'justThis');
  let r = switchMode(m2, 'checkins', e); // 2 -> 1
  assert.equal(r.store.goOn?.dailyTo, '2026-12-16'); assert.equal(r.store.parts.d2.plannedFor, '2026-12-17');
  r = switchMode(m3, 'checkins', e); // 3 -> 1
  assert.equal(r.next.plan, 'd2?from=tomorrow');
  r = switchMode(m1, 'checkinsDaily', e); // 1 -> 2
  assert.deepEqual([r.store.goOn?.dailyFrom, r.store.goOn?.dailyTo], ['2026-12-17', '2026-12-30']); assert.equal(r.next.plan, 'daily?part=d2');
  r = switchMode(m3, 'checkinsDaily', e); // 3 -> 2
  assert.equal(r.next.plan, 'daily?part=d2');
  r = switchMode(m1, 'justThis', e); // 1 -> 3
  assert.equal(r.store.parts.d2.plannedFor, null);
  r = switchMode(m2, 'justThis', e); // 2 -> 3
  assert.equal(r.store.goOn?.dailyFrom, null);
  const back = switchMode(r.store, 'checkinsDaily', e);
  assert.equal(back.store.goOn?.mode, 'checkinsDaily', 'can be switched back');
});

test('R19 close the course: check-ins openable, not skipped', () => {
  let s = runAt(d1Done('2026-12-10'), 'part:d2', D2, '2026-12-13 19:00');
  assert.ok(homeModel(s, at('2026-12-14 09:00')).showClose);
  s = runAt(s, 'close', { 'cl.fu': 'no' }, '2026-12-14 19:00');
  assert.ok(s.course.closedAt);
  assert.equal(s.parts.d3.status, 'notStarted');
  assert.equal(s.parts.d3.plannedFor, null);
  assert.equal(s.parts.d4.plannedFor, null);
  assert.equal(homeModel(s, at('2026-12-15 09:00')).state, 'H11');
  assert.equal(homeModel(s, at('2026-12-15 09:00')).showClose, false);
  assert.ok(startSitting(s, ctx('part:d3'), {}, at('2026-12-15 09:00')).drafts['part:d3'], 'd3 still openable');
});

test('R20 Steps back offered once, never blocks', () => {
  const base = runAt(d1Done('2026-12-10'), 'part:d2', D2, '2026-12-13 19:00');
  const st = startSitting(base, ctx('part:d3'), {}, at('2026-12-17 19:00'));
  assert.equal(st.drafts['part:d3'].answers._sbo, '1');
  assert.ok(stepsOf(st, 'part:d3').some((x) => x.id === 'sbo'));
  const declined = runAt(base, 'part:d3', D3, '2026-12-17 19:00');
  assert.equal(declined.stepsBack.status, 'declined');
  const again = startSitting(declined, ctx('part:d3'), {}, at('2026-12-18 19:00'));
  assert.equal(again.drafts['part:d3'].answers._sbo, '0');
  const added = runAt(base, 'part:d3', { ...D3, sbo: 'add' }, '2026-12-17 19:00');
  assert.equal(added.stepsBack.status, 'added');
  assert.deepEqual(stepsCard(added, at('2026-12-18 09:00')), { kind: 'first' });
  assert.equal(added.parts.d4.plannedFor, '2026-12-31', 'never changes check-in dates');
  const off = startSitting(base, ctx('part:d3'), {}, atNoSteps('2026-12-17 19:00'));
  assert.equal(off.drafts['part:d3'].answers._sbo, '0', 'flag off: no offer');
});

const STEP = { c2a: JSON.stringify(['speak']), c2p: 'speak', 'sb:c3.what.a': 'say one sentence at the meeting', 'sb:c3.expect.a': 'they will laugh', 'c3.m4': '8', 'c3.helper': 'preparing', 'c3.ticks': 'ok', m3: 'yes' };
const withAdded = () => runAt(runAt(d1Done('2026-12-10'), 'part:d2', D2, '2026-12-13 19:00'), 'part:d3', { ...D3, sbo: 'add' }, '2026-12-17 19:00');

test('R21 a step needs all five ticks', () => {
  const e = at('2026-12-18 19:00');
  let s = startSitting(withAdded(), ctx('steps:first'), {}, e);
  s = setAnswers(s, 'steps:first', { ...STEP, 'c3.ticks': '' }, e);
  const list = ids(s, 'steps:first');
  assert.ok(list.indexOf('c3.ticks') === list.indexOf('c3.when') - 1, 'ticks come right before when and where');
  s = setAnswers(s, 'steps:first', { 'c3.ticks': 'skip' }, e);
  assert.equal(ids(s, 'steps:first').slice(-1)[0], 'c3.ticks', 'Skip this step ends the planning');
});

test('R22 step dates and neutral calendar title', () => {
  const e = at('2026-12-18 19:00');
  const s = runAt(withAdded(), 'steps:first', { ...STEP, 'c3.when.how': 'calendar' }, '2026-12-18 19:00');
  assert.equal(s.stepsBack.steps[0].plannedFor, '2026-12-20');
  assert.equal(s.stepsBack.status, 'active');
  let k = startSitting(withAdded(), ctx('steps:first'), {}, e);
  k = setAnswers(k, 'steps:first', STEP, e);
  const r = savePlan(k, 'steps:first', { type: 'step' }, { date: '2026-12-21', time: '18:00', alert: true, place: 'the club' }, 'calendar', e);
  assert.ok(r.ics?.content.includes('SUMMARY:Small step'));
  assert.ok(r.ics?.content.includes('DURATION:PT30M'));
  assert.ok(!/sentence|meeting|laugh/i.test((r.ics?.content ?? '').replace(/after-the-laugh/g, '')));
  assert.equal(r.ics?.name, 'small-step-2026-12-21.ics');
});

test('R23 step outcomes follow C4', () => {
  let s = runAt(withAdded(), 'steps:first', STEP, '2026-12-18 19:00');
  assert.equal(stepsCard(s, at('2026-12-19 09:00'))?.kind, 'planned');
  assert.equal(stepsCard(s, at('2026-12-20 09:00'))?.kind, 'due');
  s = logStep(s, 1, 'did', at('2026-12-20 20:00'));
  assert.equal(stepsCard(s, at('2026-12-20 21:00'))?.kind, 'compare');
  s = runAt(s, 'steps:check:1', { 'c5.cmp': 'worse', 'c5.m4': '4', c7: 'easier', 'sb:c3.what.a': 'say hello', 'sb:c3.expect.a': 'awkward', 'c3.ticks': 'ok' }, '2026-12-20 21:00');
  assert.equal(s.stepsBack.steps.length, 2);
  assert.equal(s.stepsBack.steps[1].size, 'easier');
  assert.equal(s.stepsBack.steps[0].compare?.comparedWith, 'worse');
  const part = logStep(s, 2, 'part', at('2026-12-23 09:00'));
  assert.equal(stepsCard(part, at('2026-12-23 10:00'))?.kind, 'compare', '"Did part" counts like "Did it"');
});

test('R24 step stuck after the second Not yet', () => {
  let s = runAt(withAdded(), 'steps:first', STEP, '2026-12-18 19:00');
  s = logStep(s, 1, 'notYet', at('2026-12-20 20:00'));
  assert.notEqual(homeModel(s, at('2026-12-20 21:00')).state, 'H6', 'not after the first');
  s = logStep(s, 1, 'notYet', at('2026-12-21 20:00'));
  assert.equal(homeModel(s, at('2026-12-21 21:00')).state, 'H6', 'Home keeps offering it until a choice');
  assert.equal(homeModel(markStepStuck(s, 1), at('2026-12-21 21:00')).state === 'H6', false, 'gone once answered');
  const w = startSitting(s, ctx('steps:write:1'), {}, at('2026-12-21 20:01'));
  assert.equal(w.drafts['steps:write:1'].answers._prefill, 'My step: say one sentence at the meeting. What got in the way?');
  assert.deepEqual(ids(w, 'steps:write:1'), ['x5.s1', 'x5.s2', 'x5.s5', 'x5.s7', 'm3', 'sbw.end']);
});

test('R25 no step 4', () => {
  let s = runAt(withAdded(), 'steps:first', STEP, '2026-12-18 19:00');
  const chk = (n: number, day: string) => {
    s = logStep(s, n, 'did', at(`${day} 20:00`));
    s = runAt(s, `steps:check:${n}`, { 'c5.cmp': 'better', c7: 'bigger', 'sb:c3.what.a': `step ${n + 1}`, 'sb:c3.expect.a': 'x', 'c3.ticks': 'ok' }, `${day} 21:00`);
  };
  chk(1, '2026-12-20'); chk(2, '2026-12-23');
  assert.equal(s.stepsBack.steps.length, 3);
  const third = startSitting(logStep(s, 3, 'did', at('2026-12-26 20:00')), ctx('steps:check:3'), {}, at('2026-12-26 21:00'));
  assert.ok(!ids(third, 'steps:check:3').includes('c7'));
  s = runAt(logStep(s, 3, 'did', at('2026-12-26 20:00')), 'steps:check:3', { 'c5.cmp': 'same' }, '2026-12-26 21:00');
  assert.equal(s.stepsBack.steps.length, 3);
  assert.equal(s.stepsBack.status, 'closed');
});

test('R26 one suggestion line in H9 and H10 only', () => {
  const s = d1Done('2026-12-14');
  const h9 = homeModel(s, at('2026-12-15 09:00'));
  assert.equal(h9.state, 'H9'); assert.ok(h9.suggestion);
  const h7 = homeModel(s, at('2026-12-17 09:00'));
  assert.equal(h7.state, 'H7'); assert.equal(h7.suggestion, null);
  const h10 = homeModel(d1Done('2026-12-14', 'justThis'), at('2026-12-15 09:00'));
  assert.equal(h10.state, 'H10'); assert.ok(h10.suggestion);
  assert.equal(homeModel(patchReminders(s, { quietDay: '2026-12-15' }), at('2026-12-15 09:00')).suggestion, null);
});

test('R28 Not for me: route order and 14-day window', () => {
  const s = d1Done('2026-12-14', 'checkinsDaily', { m3: 'notForMe' });
  assert.equal(s.routeOrder, 'checkFirst');
  const dw = startSitting(s, ctx('daily'), {}, at('2026-12-15 19:00'));
  assert.equal(dw.drafts.daily.answers._askRoute, '1');
  assert.equal(stepsOf(dw, 'daily')[0].id, 'route');
  const card = runAt(s, 'card:x21', { m3: 'notForMe' }, '2026-12-15 19:00');
  assert.ok(surprise(card, '2026-12-16')?.type !== 'perspective');
  assert.equal(card.shelf.notForMe[0].type, 'perspective');
});

test('R29 shelf hidden before d1, visible after', () => {
  const e = at('2026-12-14 09:00');
  assert.equal(homeModel(consented(e), e).tools, false);
  assert.equal(homeModel(d1Done('2026-12-14'), at('2026-12-14 21:00')).tools, true);
  const open = leaveOpen(startSitting(consented(e), ctx('part:d1'), {}, e), 'part:d1', e);
  assert.equal(homeModel(open, e).tools, true);
});

test('R30 backup reminder timing and suppression', () => {
  let s = d1Done('2026-12-01');
  assert.equal(backupDue(s, at('2026-12-02 09:00')), false, 'fewer than 3 practice days');
  s = runAt(s, 'card:x7-1', {}, '2026-12-02 19:00');
  s = runAt(s, 'kit', {}, '2026-12-03 19:00');
  assert.equal(backupDue(s, at('2026-12-04 09:00')), true);
  assert.equal(backupDue(patchReminders(s, { quietDay: '2026-12-04' }), at('2026-12-04 09:00')), false, 'quiet day');
  const snoozed = patchReminders(s, { backupSnoozedAt: '2026-12-04T09:00:00.000+01:00' });
  assert.equal(backupDue(snoozed, at('2027-01-02 09:00')), false);
  assert.equal(backupDue(snoozed, at('2027-01-03 09:00')), true);
  const exported = patchReminders(s, { lastExportAt: '2026-12-04T09:00:00.000+01:00' });
  assert.equal(backupDue(exported, at('2026-12-20 09:00')), false);
  const notD1 = skipPart(consented(at('2026-12-01 09:00')), 'd1', at('2026-12-01 09:00'));
  assert.equal(backupDue(notD1, at('2026-12-20 09:00')), false, 'never before d1 is finished');
});

test('R31 Home Screen tip shown once', () => {
  const s = d1Done('2026-12-14');
  assert.equal(tipDue(s, { iosSafari: true, standalone: false }, '2026-12-15'), true);
  assert.equal(tipDue(s, { iosSafari: true, standalone: true }, '2026-12-15'), false);
  assert.equal(tipDue(s, { iosSafari: false, standalone: false }, '2026-12-15'), false);
  assert.equal(tipDue(patchReminders(s, { homeScreenTipShown: true }), { iosSafari: true, standalone: false }, '2026-12-15'), false);
});

test('R32 Stop: unwell never reaches Done', () => {
  const e = at('2026-12-14 10:00');
  let s = startSitting(consented(e), ctx('part:d1'), {}, e);
  s = stopSitting(s, 'part:d1', 'unwell', e);
  assert.equal(s.parts.d1.status, 'leftOpen');
  assert.ok(s.drafts['part:d1']);
  assert.equal(s.stops[0].reason, 'unwell');
  assert.equal(s.parts.d1.attempts[0].finishedAt, null);
  assert.equal(s.reminders.quietDay, '2026-12-14');
  const j = stopSitting(startSitting(consented(e), ctx('kit'), {}, e), 'kit', 'justStopping', e);
  assert.equal(j.drafts.kit.status, 'leftOpen');
  assert.equal(j.reminders.quietDay, null);
});

test('R33 quiet day suppression on the same day only', () => {
  let s = runAt(runAt(d1Done('2026-12-01'), 'card:x7-1', {}, '2026-12-02 19:00'), 'kit', {}, '2026-12-03 19:00');
  s = patchReminders(s, { quietDay: '2026-12-04' });
  const h = homeModel(s, at('2026-12-04 20:00'), { iosSafari: true, standalone: false });
  assert.equal(h.notice, null);
  assert.equal(h.suggestion, null);
  const next = homeModel(s, at('2026-12-05 09:00'), { iosSafari: true, standalone: false });
  assert.equal(next.notice, 'backup', 'back the next day');
});

test('R34 keep off: no free writing after each trigger', () => {
  const e = at('2026-12-14 10:00');
  const off = (st: Store) => ({ ...st, settings: { ...st.settings, keepWriting: false } });
  let s = startSitting(off(consented(e)), ctx('part:d1'), {}, e);
  s = setAnswers(s, 'part:d1', { route: 'check', 'w:x5.s1.a': 'chat', 'w:x5.s5.a': 'fair', 'w:x5.s6.a': 'them' }, e);
  const steps = stepsOf(s, 'part:d1');
  const keep = steps.find((x) => x.id === 'x5.s7')!;
  s = keepExercise(s, 'part:d1', 'x5', null, e);
  assert.equal(s.writings.length, 0, 'Keep is not offered with Keep off');
  s = commitStep(s, 'part:d1', keep, e);
  assert.ok(!Object.keys(s.drafts['part:d1'].answers).some((k) => k.startsWith('w:')), 'read-back left');
  let st = setAnswers(startSitting(off(consented(e)), ctx('card:x20'), {}, e), 'card:x20', { 'w:x20.a': 'text' }, e);
  st = stopSitting(st, 'card:x20', 'justStopping', e);
  assert.equal(st.drafts['card:x20'].answers['w:x20.a'], undefined, 'on Stop');
  let old = setAnswers(startSitting(off(consented(e)), ctx('card:x20'), {}, e), 'card:x20', { 'w:x20.a': 'text' }, e);
  old = purgeOldWriting(old, at('2026-12-15 09:59'));
  assert.equal(old.drafts['card:x20'].answers['w:x20.a'], 'text');
  old = purgeOldWriting(old, at('2026-12-15 10:00'));
  assert.equal(old.drafts['card:x20'].answers['w:x20.a'], undefined, '24 hours after the last edit');
  // Steps back keeps "If I" and "I expect"
  let sb = startSitting(off(withAdded()), ctx('steps:first'), {}, e);
  sb = stopSitting(setAnswers(sb, 'steps:first', STEP, e), 'steps:first', 'justStopping', e);
  assert.equal(sb.drafts['steps:first'].answers['sb:c3.what.a'], STEP['sb:c3.what.a']);
});

test('R35 pause end time survives reload and Pause', () => {
  const e = at('2026-12-14 10:00:00');
  let s = startSitting(consented(e), ctx('part:d1'), {}, e);
  s = ensurePause(s, 'part:d1', e);
  const end = s.drafts['part:d1'].pauseEndsAt;
  assert.equal(new Date(end!).getTime() - e.now.getTime(), 20_000);
  assert.equal(ensurePause(s, 'part:d1', at('2026-12-14 10:00:05')).drafts['part:d1'].pauseEndsAt, end, 'reload keeps the same end');
  s = holdPause(s, 'part:d1', at('2026-12-14 10:00:08'));
  assert.equal(s.drafts['part:d1'].pauseHeldMs, 12_000);
  s = resumePause(s, 'part:d1', at('2026-12-14 10:05:00'));
  assert.equal(new Date(s.drafts['part:d1'].pauseEndsAt!).getTime(), at('2026-12-14 10:05:12').now.getTime());
});

test('R36 footer per route', () => {
  for (const k of ['welcome', 'entry', 'home', 'course', 'partIntro', 'done', 'stepLog', 'kitIntro', 'kitDone', 'about']) assert.equal(FOOTER[k], 'full', k);
  for (const k of ['practice', 'rating', 'card', 'shelf', 'ways', 'log', 'summary', 'settings']) assert.equal(FOOTER[k], 'privacy', k);
  assert.equal(FOOTER.pause, 'none');
});

test('R37 choosing a part opens that part', () => {
  const s = d1Done('2026-12-14');
  assert.equal(earlierOpen(s, 'd3'), 'd2');
  assert.equal(earlierOpen(s, 'd2'), null);
  const opened = startSitting(s, ctx('part:d4'), {}, at('2026-12-15 09:00'));
  assert.ok(opened.drafts['part:d4'], 'opening opens that part, not the next unfinished one');
  const closed = runAt(runAt(s, 'part:d2', D2, '2026-12-17 19:00'), 'close', { 'cl.fu': 'yes' }, '2026-12-18 19:00');
  assert.equal(earlierOpen(closed, 'd4'), null, 'closed check-ins do not count as open');
});

test('R38 do it again: two attempts', () => {
  let s = runAt(d1Done('2026-12-14'), 'part:d2', { ...D2, ch: 'x13' }, '2026-12-17 19:00');
  const again = startSitting(s, ctx('part:d2'), {}, at('2026-12-18 19:00'));
  assert.equal(again.drafts['part:d2'].answers._chDefault, 'x21', 'the option not picked last time');
  s = runAt(s, 'part:d2', { ...D2, ch: 'x21' }, '2026-12-18 19:00');
  assert.equal(s.parts.d2.attempts.filter((a) => a.finishedAt).length, 2);
});

test('No rule reads a rating to decide what opens (except R28 route order)', () => {
  const lo = runAt(d1Done('2026-12-14', 'checkins', { 'm1.start': '0', 'm1.end': '0', m2: '0' }), 'part:d2', { ...D2, 'm1.start': '0', 'm1.end': '10' }, '2026-12-17 19:00');
  const hi = runAt(d1Done('2026-12-14', 'checkins', { 'm1.start': '10', 'm1.end': '10', m2: '10' }), 'part:d2', { ...D2, 'm1.start': '10', 'm1.end': '0' }, '2026-12-17 19:00');
  const strip = (s: Store) => ({ parts: Object.fromEntries(Object.entries(s.parts).map(([k, v]) => [k, [v.status, v.plannedFor]])), state: homeModel(s, at('2026-12-19 09:00')).state });
  assert.deepEqual(strip(lo), strip(hi));
  assert.equal(defaultDate(lo, 'd4', '2026-12-30'), defaultDate(hi, 'd4', '2026-12-30'));
  void D4;
});

test('Steps back: write instead leads to planning another step', () => {
  let s = runAt(withAdded(), 'steps:first', STEP, '2026-12-18 19:00');
  s = logStep(logStep(s, 1, 'notYet', at('2026-12-20 20:00')), 1, 'notYet', at('2026-12-21 20:00'));
  const r = simulate(s, 'steps:write:1', { 'sbw.end': 'plan' }, at('2026-12-21 20:05'));
  assert.equal(r.done.next, 'steps:next:1');
  const c = simulate(s, 'steps:write:1', { 'sbw.end': 'close' }, at('2026-12-21 20:05'));
  assert.equal(c.store.stepsBack.status, 'closed');
  void finishSitting;
});
