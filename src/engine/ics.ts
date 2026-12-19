// Calendar files (spec §6.2, N5). Neutral titles so a lock screen never shows the topic.
import { ICS } from '../data/protocol';
import type { LocalDate } from './dates';

export interface IcsEvent { date: LocalDate; time: string; summary: string; durationMin: number; description: string; location?: string | null; alert: boolean }
export type IcsKind = 'part' | 'daily' | 'step';

export function icsEvent(kind: IcsKind, date: LocalDate, time: string, alert: boolean, location?: string | null): IcsEvent {
  if (kind === 'step') return { date, time, summary: ICS.stepSummary, description: ICS.stepDescription, durationMin: 30, alert, location };
  if (kind === 'daily') return { date, time, summary: ICS.dailySummary, description: ICS.description, durationMin: 10, alert, location };
  return { date, time, summary: ICS.partSummary, description: ICS.description, durationMin: 15, alert, location };
}

function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Fold a content line at 75 octets (UTF-8), continuation lines start with one space. */
export function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = '';
  let curBytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    const limit = out.length === 0 ? 75 : 74; // continuation lines carry a leading space
    if (curBytes + b > limit) { out.push(cur); cur = ''; curBytes = 0; }
    cur += ch;
    curBytes += b;
  }
  out.push(cur);
  return out.map((l, i) => (i === 0 ? l : ' ' + l)).join('\r\n');
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const floating = (date: LocalDate, time: string) => `${date.replace(/-/g, '')}T${time.replace(':', '')}00`;
const dur = (min: number) => (min % 60 === 0 ? `PT${min / 60}H` : `PT${min}M`);

export function buildIcs(events: IcsEvent[], now: Date, uuid: () => string): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//after-the-laugh//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${uuid()}@after-the-laugh`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART:${floating(e.date, e.time)}`,
      `DURATION:${dur(e.durationMin).replace('PT0.5H', 'PT30M')}`,
      `SUMMARY:${esc(e.summary)}`,
      `DESCRIPTION:${esc(e.description)}`,
    );
    if (e.location && e.location.trim()) lines.push(`LOCATION:${esc(e.location.trim())}`);
    if (e.alert) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${esc(e.description)}`, 'END:VALARM');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function icsFileName(kind: IcsKind, date: LocalDate): string {
  return `${kind === 'step' ? 'small-step' : 'writing-time'}-${date}.ics`;
}
