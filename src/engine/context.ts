// Sitting contexts. One draft per context (store.drafts[ctx]).
import type { PartId } from '../storage/schema';
import { CARDS, CLOSE_NAME, DAILY_NAME, PARTS, STEPS_NAME } from '../data/protocol';

export type Ctx =
  | { kind: 'part'; part: PartId }
  | { kind: 'daily' }
  | { kind: 'close' }
  | { kind: 'kit' }
  | { kind: 'card'; card: string }
  | { kind: 'stepsFirst' }
  | { kind: 'stepsCheck'; n: number }
  | { kind: 'stepsNext'; n: number }
  | { kind: 'stepsEdit'; n: number }
  | { kind: 'stepsDate'; n: number }
  | { kind: 'stepsWrite'; n: number };

export function parseCtx(s: string): Ctx | null {
  const [a, b, c] = s.split(':');
  if (a === 'part' && ['d1', 'd2', 'd3', 'd4', 'd5'].includes(b)) return { kind: 'part', part: b as PartId };
  if (s === 'daily') return { kind: 'daily' };
  if (s === 'close') return { kind: 'close' };
  if (s === 'kit') return { kind: 'kit' };
  if (a === 'card' && CARDS.some((x) => x.id === b)) return { kind: 'card', card: b };
  if (s === 'steps:first') return { kind: 'stepsFirst' };
  const n = Number(c);
  if (a === 'steps' && n >= 1 && n <= 3) {
    if (b === 'check') return { kind: 'stepsCheck', n };
    if (b === 'next') return { kind: 'stepsNext', n };
    if (b === 'edit') return { kind: 'stepsEdit', n };
    if (b === 'date') return { kind: 'stepsDate', n };
    if (b === 'write') return { kind: 'stepsWrite', n };
  }
  return null;
}

export function ctxKey(c: Ctx): string {
  switch (c.kind) {
    case 'part': return `part:${c.part}`;
    case 'card': return `card:${c.card}`;
    case 'stepsFirst': return 'steps:first';
    case 'stepsCheck': return `steps:check:${c.n}`;
    case 'stepsNext': return `steps:next:${c.n}`;
    case 'stepsEdit': return `steps:edit:${c.n}`;
    case 'stepsDate': return `steps:date:${c.n}`;
    case 'stepsWrite': return `steps:write:${c.n}`;
    default: return c.kind;
  }
}

/** Name for "Carry on with <name>" and the header. */
export function ctxName(c: Ctx): string {
  switch (c.kind) {
    case 'part': return PARTS[c.part].lower;
    case 'daily': return DAILY_NAME;
    case 'close': return CLOSE_NAME;
    case 'kit': return 'the kit';
    case 'card': return CARDS.find((x) => x.id === c.card)?.title ?? 'a card';
    default: return STEPS_NAME;
  }
}

export function ctxHeader(c: Ctx): string {
  switch (c.kind) {
    case 'part': return PARTS[c.part].name;
    case 'daily': return 'Daily writing';
    case 'close': return 'Close the course';
    case 'kit': return 'If it stings again';
    case 'card': return CARDS.find((x) => x.id === c.card)?.title ?? '';
    default: return STEPS_NAME;
  }
}

/** Contexts that count for "Something in progress" on Home (H4) and stuck help (R10). */
export function isMainSitting(c: Ctx): boolean {
  return c.kind === 'part' || c.kind === 'daily' || c.kind === 'close' || c.kind === 'stepsFirst' || c.kind === 'stepsCheck' || c.kind === 'stepsNext' || c.kind === 'stepsWrite';
}
