import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, PRESET_NAMES } from '../src/preview/presets';
import { validateStore } from '../src/storage/schema';
import { homeModel } from '../src/engine/home';
import { testEnv } from '../src/engine/env';

const FLAGS = { stepsBack: true, web: true, supportUrl: '' };
const now = new Date(2026, 11, 14, 12, 0);

test('spec §11.4: all 34 presets exist (region-si removed, owner 2026-12-15)', () => {
  assert.equal(PRESET_NAMES.length, 34);
});

test('every preset builds a valid store', () => {
  for (const name of PRESET_NAMES) {
    const r = PRESETS[name](now, FLAGS);
    if (r === 'damaged') continue;
    assert.deepEqual(validateStore(r.store), [], name);
  }
});

test('presets reach the Home state they are named for', () => {
  const env = testEnv(now);
  const state = (n: string) => homeModel((PRESETS[n](now, FLAGS) as { store: never }).store, env).state;
  assert.equal(state('fresh'), 'H1');
  assert.equal(state('consented'), 'H3');
  assert.equal(state('d1-left-open'), 'H4');
  assert.equal(state('d2-ready'), 'H7');
  assert.equal(state('d2-stuck'), 'H6');
  assert.equal(state('d3-ready'), 'H7');
  assert.equal(state('dw-day1'), 'H8');
  assert.equal(state('dw-checkin-day'), 'H7');
  assert.equal(state('mode3-undated'), 'H10');
  assert.equal(state('closed-no-followups'), 'H11');
  assert.equal(state('d4-ready'), 'H7');
  assert.equal(state('d5-ready'), 'H7');
  assert.equal(state('course-done'), 'H12');
  assert.equal(state('return-after-break'), 'H5');
  assert.equal(state('step-not-yet-twice'), 'H6');
  const card = (n: string) => homeModel((PRESETS[n](now, FLAGS) as { store: never }).store, env).steps?.kind;
  assert.equal(card('steps-added'), 'first');
  assert.equal(card('step-planned'), 'planned');
  assert.equal(card('step-due'), 'due');
  assert.equal(card('step-compare-pending'), 'compare');
  assert.equal(homeModel((PRESETS['backup-due'](now, FLAGS) as { store: never }).store, env).notice, 'backup');
  assert.ok(homeModel((PRESETS['close-early'](now, FLAGS) as { store: never }).store, env).showClose);
});
