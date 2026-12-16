// Two open copies of the workbook (two tabs, or a tab and the installed app) share one storage key.
import type { Store } from '../storage/schema';
import { ms } from './dates';

/**
 * Another copy saved while this one still had edits waiting to be saved (someone typing here).
 * Take the other copy's data, but keep this copy's drafts where they are newer, so neither copy's
 * writing is lost (review round 3, unknown 1). A draft the other copy no longer has stays only if it
 * changed here after this copy's last save; otherwise the other copy finished or removed it.
 */
export function keepNewerDrafts(theirs: Store, mine: Store, lastSavedAt: number): { store: Store; kept: boolean } {
  const s = structuredClone(theirs);
  let kept = false;
  for (const [k, d] of Object.entries(mine.drafts)) {
    const o = theirs.drafts[k];
    const newer = o ? ms(d.lastChangeAt) > ms(o.lastChangeAt) : ms(d.lastChangeAt) > lastSavedAt;
    if (newer) { s.drafts[k] = structuredClone(d); kept = true; }
  }
  return { store: s, kept };
}
