import { emptyStore, type Mode, type Store } from '../src/storage/schema';
import { isoLocal } from '../src/engine/dates';
import { testEnv, type Env } from '../src/engine/env';
import { giveConsent, simulate } from '../src/engine/actions';

/** Local time, e.g. at('2026-12-14 19:00'). */
export const at = (s: string): Env => testEnv(new Date(s.replace(' ', 'T')));
export const atNoSteps = (s: string): Env => testEnv(new Date(s.replace(' ', 'T')), { stepsBack: false });

export function consented(e: Env): Store {
  return giveConsent(emptyStore(isoLocal(e.now)), e);
}

export const D1 = (mode: Mode | 'skip' = 'checkins', extra: Record<string, string> = {}) => ({
  'm1.start': '7', route: 'letter', 'w:x4.s1.a': 'the joke at dinner', x6: 'calm2', 'm1.end': '5', m3: 'yes', m2: '6', go: mode, ...extra,
});
export const D2 = { 'm1.start': '6', ch: 'x13', 'm1.end': '4', m3: 'yes', thslot: 'skip' };
export const D3 = { m2: '5', 'm1.start': '5', ch: 'x14', 'x14.1': 'calm', 'x14.2': 'nothing', 'x14.3': 'later', 'm1.end': '3', m3: 'yes', thslot: 'skip', sbo: 'no' };
export const D4 = { m2: '4', 'm1.start': '4', ch: 'x16', 'm1.end': '2', m3: 'yes', thslot: 'skip' };

export function d1Done(day: string, mode: Mode | 'skip' = 'checkins', extra: Record<string, string> = {}): Store {
  const e = at(`${day} 19:00`);
  return simulate(consented(e), 'part:d1', D1(mode, extra), e).store;
}
export function runAt(s: Store, key: string, answers: Record<string, string>, when: string, shorter = false): Store {
  return simulate(s, key, answers, at(when), { shorter }).store;
}
