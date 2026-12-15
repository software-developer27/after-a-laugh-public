// Preview presets (spec §11.4): `?mode=preview&preset=<name>&speed=<n>#/route`.
// Each preset builds a store by walking real sittings at earlier times, so presets also exercise the engine.
import { emptyStore, type Mode, type Store } from '../storage/schema';
import { isoLocal } from '../engine/dates';
import type { Env, Flags } from '../engine/env';
import {
  giveConsent, leaveOpen, logStep, patchReminders, setAnswers, setSettings, setStepIndex, simulate, startSitting, switchMode,
} from '../engine/actions';
import { buildSteps } from '../engine/flows';
import { parseCtx, type Ctx } from '../engine/context';

export type PresetResult = { store: Store; route?: string } | 'damaged';
type Builder = (now: Date, flags: Flags) => PresetResult;

function envAt(now: Date, flags: Flags, dayOffset: number, hour = 19, minute = 0): Env {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, hour, minute);
  let i = 0;
  return { now: d, flags, speed: 1, uuid: () => `p${dayOffset}-${hour}-${++i}-${Math.random().toString(36).slice(2, 8)}` };
}

const D1 = (mode: Mode) => ({
  'm1.start': '7', route: 'letter', 'w:x4.s1.a': 'The joke about my accent at dinner', 'w:x4.s3.a': 'It was in front of people I care about.',
  'x4.s7.keep': '1', x6: 'calm1', 'm1.end': '5', m3: 'yes', m2: '6', go: mode, 'plan.how': 'save',
});
const D2 = { 'm1.start': '6', ch: 'x13', 'w:x13.s1.a': 'It was not okay to laugh at you.', 'x13.s4.keep': '1', 'm1.end': '4', m3: 'yes', thslot: 'skip', 'plan.how': 'save' };
const D3 = (sbo: 'add' | 'no') => ({ m2: '5', 'm1.start': '5', ch: 'x14', 'x14.1': 'calm', 'x14.2': 'nothing', 'x14.3': 'later', 'm1.end': '3', m3: 'yes', thslot: 'skip', sbo, 'fu.how': 'save' });
const D4 = { m2: '4', 'm1.start': '4', ch: 'x16', 'm1.end': '2', m3: 'yes', thslot: 'skip', 'plan.how': 'save' };
const D5 = { m2: '3', 'm1.start': '3', ch: 'x19', 'm1.end': '2', m3: 'yes', thslot: 'skip' };

function base(now: Date, flags: Flags, consentDay = -60): Store {
  const e = envAt(now, flags, consentDay, 18);
  return giveConsent(emptyStore(isoLocal(e.now)), e);
}
function run(s: Store, key: string, answers: Record<string, string>, e: Env, shorter = false): Store {
  return simulate(s, key, answers, e, { shorter }).store;
}
function d1(now: Date, flags: Flags, day: number, mode: Mode = 'checkins'): Store {
  return run(base(now, flags, day), 'part:d1', D1(mode), envAt(now, flags, day));
}
function upTo(now: Date, flags: Flags, days: number[], sbo: 'add' | 'no' = 'no'): Store {
  let s = d1(now, flags, days[0]);
  const parts: [string, Record<string, string>][] = [['part:d2', D2], ['part:d3', D3(sbo)], ['part:d4', D4], ['part:d5', D5]];
  days.slice(1).forEach((day, i) => { s = run(s, parts[i][0], parts[i][1], envAt(now, flags, day)); });
  return s;
}
/** Starts a sitting and moves to the step with the given id. */
function openAt(s0: Store, key: string, answers: Record<string, string>, stepId: string, e: Env): Store {
  let s = startSitting(s0, parseCtx(key) as Ctx, {}, e);
  s = setAnswers(s, key, answers, e);
  const steps = buildSteps(parseCtx(key) as Ctx, s, s.drafts[key].answers);
  const i = Math.max(0, steps.findIndex((x) => x.id === stepId));
  return setStepIndex(s, key, i, e);
}
function withStep(now: Date, flags: Flags, plannedOffset: number): Store {
  let s = upTo(now, flags, [-10, -7, -3], 'add');
  s = run(s, 'steps:first', {
    c2a: JSON.stringify(['place']), c2p: 'place', 'sb:c3.what.a': 'go back to the climbing club once', 'sb:c3.expect.a': 'people will stare at me',
    'c3.m4': '7', 'c3.helper': 'preparing', 'c3.ticks': 'ok', m3: 'yes', 'c3.when.how': 'save',
  }, envAt(now, flags, plannedOffset - 2));
  return s;
}

export const PRESETS: Record<string, Builder> = {
  fresh: (now, f) => ({ store: emptyStore(isoLocal(envAt(now, f, 0).now)), route: '#/welcome' }),
  consented: (now, f) => ({ store: base(now, f, 0), route: '#/' }),
  'd1-left-open': (now, f) => {
    const e = envAt(now, f, 0, 9);
    let s = openAt(base(now, f, 0), 'part:d1', { 'm1.start': '7', route: 'letter', 'w:x4.s1.a': 'The joke about my accent at dinner' }, 'x4.s2', e);
    s = leaveOpen(s, 'part:d1', e);
    return { store: s, route: '#/' };
  },
  'd1-done-mode1': (now, f) => ({ store: d1(now, f, 0, 'checkins'), route: '#/part/d1/done' }),
  'd1-done-mode2': (now, f) => ({ store: d1(now, f, 0, 'checkinsDaily'), route: '#/part/d1/done' }),
  'd1-done-mode3': (now, f) => ({ store: d1(now, f, 0, 'justThis'), route: '#/part/d1/done' }),
  'd2-ready': (now, f) => ({ store: d1(now, f, -3), route: '#/' }),
  'd2-option1-done-before': (now, f) => {
    let s = d1(now, f, -3);
    s = run(s, 'card:x13', { m3: 'yes' }, envAt(now, f, -1));
    return { store: s, route: '#/part/d2' };
  },
  'd2-stuck': (now, f) => {
    const e = envAt(now, f, -1, 6);
    const s = openAt(d1(now, f, -4), 'part:d2', { 'm1.start': '6' }, 'x12', e);
    return { store: s, route: '#/' };
  },
  'd3-ready': (now, f) => ({ store: upTo(now, f, [-7, -4]), route: '#/' }),
  'd3-steps-offer': (now, f) => {
    const e = envAt(now, f, 0, 10);
    const s = openAt(upTo(now, f, [-7, -4]), 'part:d3', { m2: '5', 'm1.start': '5', ch: 'x14', 'm1.end': '3', m3: 'yes', thslot: 'skip', _th: 'th6' }, 'sbo', e);
    return { store: s, route: '#/part/d3/run' };
  },
  'dw-day1': (now, f) => ({ store: d1(now, f, -1, 'checkinsDaily'), route: '#/' }),
  'dw-checkin-day': (now, f) => ({ store: d1(now, f, -3, 'checkinsDaily'), route: '#/' }),
  'dw-stopped': (now, f) => {
    const s = d1(now, f, -2, 'checkinsDaily');
    return { store: switchMode(s, 'checkins', envAt(now, f, -1)).store, route: '#/course' };
  },
  'mode3-undated': (now, f) => ({ store: d1(now, f, -2, 'justThis'), route: '#/' }),
  'switch-3-to-2': (now, f) => {
    const s = d1(now, f, -2, 'justThis');
    return { store: switchMode(s, 'checkinsDaily', envAt(now, f, 0, 9)).store, route: '#/plan/daily?part=d2' };
  },
  'close-early': (now, f) => ({ store: upTo(now, f, [-5, -2]), route: '#/' }),
  'closed-no-followups': (now, f) => {
    const s = run(upTo(now, f, [-5, -2]), 'close', { m2: '4', 'm1.once': '3', 'cl.fu': 'no' }, envAt(now, f, -1));
    return { store: s, route: '#/' };
  },
  'd4-ready': (now, f) => ({ store: upTo(now, f, [-21, -18, -14]), route: '#/' }),
  'd5-ready': (now, f) => ({ store: upTo(now, f, [-42, -39, -35, -21]), route: '#/' }),
  'course-done': (now, f) => ({ store: upTo(now, f, [-43, -40, -36, -22, -1]), route: '#/' }),
  'return-after-break': (now, f) => ({ store: d1(now, f, -7), route: '#/' }),
  'steps-added': (now, f) => ({ store: upTo(now, f, [-10, -7, -3], 'add'), route: '#/' }),
  'step-planned': (now, f) => ({ store: withStep(now, f, 2), route: '#/' }),
  'step-due': (now, f) => ({ store: withStep(now, f, 0), route: '#/' }),
  'step-not-yet-twice': (now, f) => {
    let s = withStep(now, f, -1);
    s = logStep(s, 1, 'notYet', envAt(now, f, -1, 21));
    s = logStep(s, 1, 'notYet', envAt(now, f, 0, 8));
    return { store: s, route: '#/' };
  },
  'step-compare-pending': (now, f) => {
    const s = logStep(withStep(now, f, -1), 1, 'did', envAt(now, f, -1, 21));
    return { store: s, route: '#/' };
  },
  'steps-three-done': (now, f) => {
    let s = withStep(now, f, -12);
    const chk = (n: number, day: number, c7: string) => {
      s = logStep(s, n, 'did', envAt(now, f, day, 20));
      s = run(s, `steps:check:${n}`, { 'c5.cmp': 'better', 'c5.m4': '3', c7, 'sb:c3.what.a': `step ${n + 1}`, 'sb:c3.expect.a': 'it will be awkward', 'c3.m4': '6', 'c3.helper': 'none', 'c3.ticks': 'ok', m3: 'yes', 'c3.when.how': 'save' }, envAt(now, f, day, 21));
    };
    chk(1, -10, 'bigger'); chk(2, -6, 'sameNewPlace'); chk(3, -2, 'none');
    return { store: s, route: '#/course' };
  },
  'backup-due': (now, f) => {
    let s = d1(now, f, -9);
    s = run(s, 'card:x7-1', { m3: 'yes' }, envAt(now, f, -8));
    s = run(s, 'kit', { 'm1.start': '5', 'm1.end': '3' }, envAt(now, f, -6));
    return { store: s, route: '#/' };
  },
  'quiet-day': (now, f) => ({ store: patchReminders(d1(now, f, -3), { quietDay: isoLocal(envAt(now, f, 0).now).slice(0, 10) }), route: '#/' }),
  'keep-off': (now, f) => {
    const e = envAt(now, f, -60, 18);
    const s = setSettings(giveConsent(emptyStore(isoLocal(e.now)), e), { keepWriting: false });
    return { store: run(s, 'part:d1', D1('checkins'), envAt(now, f, -1)), route: '#/' };
  },
  'region-eu': (now, f) => ({ store: setSettings(d1(now, f, -1), { region: 'eu' }), route: '#/' }),
  'region-us': (now, f) => ({ store: setSettings(d1(now, f, -1), { region: 'us' }), route: '#/' }),
  damaged: () => 'damaged',
};

export const PRESET_NAMES = Object.keys(PRESETS);
export const STEPS_PRESETS = ['d3-steps-offer', 'steps-added', 'step-planned', 'step-due', 'step-not-yet-twice', 'step-compare-pending', 'steps-three-done'];
