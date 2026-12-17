// Anonymous step counts (owner decision B, 2026-12-15; deployment standards "Counting, privacy first").
// Pure: compares saved data before and after one change and names the steps reached for the first time.
import type { PartId, Store } from '../storage/schema';
import { PART_IDS } from '../storage/schema';
import { WORDS, isWord } from '../../worker/words.js';

export type Word = (typeof WORDS)[number];
export const COUNT_WORDS = WORDS as readonly string[];

const PART_WORD: Record<PartId, Word> = { d1: 'firstaid', d2: 'checkin1', d3: 'checkin2', d4: 'followup1', d5: 'followup2' };
const done = (s: Store, p: PartId) => s.parts[p].attempts.some((a) => a.finishedAt);
const finishedAttempts = (s: Store) => PART_IDS.reduce((n, p) => n + s.parts[p].attempts.filter((a) => a.finishedAt).length, 0);
const anyCardDone = (s: Store) => Object.values(s.cards).some((c) => c.finishedAt);
const anyDailyDone = (s: Store) => s.daily.some((d) => d.finishedAt);

/** Counting is on unless the person turned it off (on by default; missing in data from before v4). */
export const countsOn = (s: Store) => s.settings.counts !== false;

export function milestones(before: Store, after: Store): Word[] {
  if (!countsOn(after)) return [];
  // An import or a restore that brings in more than one finished part sends nothing.
  if (finishedAttempts(after) - finishedAttempts(before) > 1) return [];
  const out: Word[] = [];
  if (!before.consent && after.consent) out.push('started');
  for (const p of PART_IDS) if (!done(before, p) && done(after, p)) out.push(PART_WORD[p]);
  if (!before.course.closedAt && after.course.closedAt) out.push('closed');
  if (!anyDailyDone(before) && anyDailyDone(after)) out.push('daily');
  if (!anyCardDone(before) && anyCardDone(after)) out.push('card');
  if (before.stepsBack.steps.length === 0 && after.stepsBack.steps.length > 0) out.push('steps');
  return out.filter(isWord) as Word[];
}
