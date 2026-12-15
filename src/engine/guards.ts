// Gentle gates: soft limits (R8), an earlier part still open (R37), and the footer table (R36).
import { PART_IDS, type PartId, type Store } from '../storage/schema';
import { closedOut, dailyDoneOn, isDone, partOrCloseFinishedToday } from './schedule';
import type { LocalDate } from './dates';

/** R8: returns the message kind to show before starting, or null. Never blocks. */
export function softLimit(s: Store, what: 'part' | 'close' | 'daily', t: LocalDate): 'part' | 'daily' | null {
  if (what === 'daily') return dailyDoneOn(s, t) ? 'daily' : null;
  return partOrCloseFinishedToday(s, t) ? 'part' : null;
}

/** R37: the first earlier part that is not finished, skipped or closed. */
export function earlierOpen(s: Store, p: PartId): PartId | null {
  const idx = PART_IDS.indexOf(p);
  return PART_IDS.slice(0, idx).find((q) => !isDone(s, q) && !closedOut(s, q)) ?? null;
}

export type Footer = 'none' | 'privacy' | 'full';
/** R36: which screens show the emergency line in the footer ('full'), only the privacy line, or nothing. */
export const FOOTER: Record<string, Footer> = {
  welcome: 'full', entry: 'full', home: 'full', course: 'full', partIntro: 'full', done: 'full', stepLog: 'full', kitIntro: 'full', kitDone: 'full', about: 'full',
  checkFirst: 'privacy', // the crisis line is inline on Check first
  settle: 'privacy', // the lines are in the body of S5
  practice: 'privacy', rating: 'privacy', pause: 'none', card: 'privacy', shelf: 'privacy', ways: 'privacy', log: 'privacy', summary: 'privacy',
  settings: 'privacy', stop: 'privacy', goOn: 'privacy', plan: 'privacy', kitLine: 'privacy', gathering: 'privacy', recover: 'privacy', inspect: 'privacy',
};
