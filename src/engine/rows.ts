// "Then and now" (X18) rows: the person's own numbers by date and part. Finished attempts only, so the
// sitting in progress never shows as "→ skipped" (review N9); skipped parts show as "skipped" (review S8).
import { PART_IDS, type PartId, type Rating, type Store } from '../storage/schema';
import { dateOf, ms, type LocalDate } from './dates';

export interface ThenRow { date: LocalDate; part: PartId; start: string | null; end: string | null; replay: string | null; skippedPart: boolean }

const val = (r: Rating | undefined) => (r === undefined ? null : r.value === 'skip' ? 'skipped' : String(r.value));

export function thenAndNowRows(s: Store): ThenRow[] {
  const rows: (ThenRow & { at: number })[] = [];
  for (const p of PART_IDS) {
    const rec = s.parts[p];
    for (const a of rec.attempts) {
      if (!a.finishedAt) continue;
      const rs = s.ratings.filter((r) => r.context.kind === 'part' && r.context.attemptId === a.id);
      const g = (m: string, mo: string) => val(rs.find((x) => x.measure === m && x.moment === mo));
      rows.push({ at: ms(a.finishedAt), date: dateOf(a.finishedAt), part: p, start: g('M1', 'start'), end: g('M1', 'end'), replay: g('M2', 'once'), skippedPart: false });
    }
    if (rec.status === 'skipped' && rec.skippedAt) rows.push({ at: ms(rec.skippedAt), date: dateOf(rec.skippedAt), part: p, start: null, end: null, replay: null, skippedPart: true });
  }
  return rows.sort((a, b) => a.at - b.at).map((r) => ({ date: r.date, part: r.part, start: r.start, end: r.end, replay: r.replay, skippedPart: r.skippedPart }));
}
