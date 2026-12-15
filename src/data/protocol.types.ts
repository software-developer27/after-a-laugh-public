// Types for the content pack. Steps are plain data: the engine decides which steps a sitting has,
// the UI renders them by kind. Answer keys: write fields are `w:<stepId>.<fieldId>` (free writing,
// follows "Keep what I write"), Steps back's own lines are `sb:<name>` (kept, R34), choices and
// ratings use the step id, and keys starting with `_` are frozen facts about the sitting.
import type { CardType, MainExercise, PartId } from '../storage/schema';

export interface Opt { id: string; label: string; sub?: string; field?: string }
export interface FieldDef { id: string; label?: string; placeholder?: string; single?: boolean }

interface Base { id: string; title: string; heading: string }

export interface ReadStep extends Base {
  kind: 'read'; paras: string[]; lead?: string; sub?: string; quote?: boolean; tail?: string;
  /** Marks a first-time flag (store.seen) when the step is left. */
  marks?: string; thId?: string; link?: { label: string; to: string };
}
export interface WriteStep extends Base {
  kind: 'write'; prompt: string; sub?: string; lead?: string; fields: FieldDef[];
  /** Inline Keep or Delete for one-question writing. */
  inlineKeep?: { exerciseId: string; keep: string; skip: string };
  emptyLabel?: string; forwardLabel?: string; quietSkip?: string;
  greyed?: string; switchTo?: 'letter' | 'check'; examples?: string[]; examplesNote?: string;
  /** Answer keys removed from the draft when this step is left (never saved). */
  drop?: string[];
  /** Prefill for the first field when it is still empty. */
  prefill?: string;
  /** Steps back lines that stay even with Keep off (R34): keys `sb:` instead of `w:`. */
  keepAlways?: boolean;
  /** The forward button waits for text; a quiet "Skip this step" ends the planning instead (review S6). */
  required?: boolean;
}
export interface ChooseStep extends Base {
  kind: 'choose'; prompt?: string; sub?: string; body?: string[]; options: Opt[]; multi?: boolean; exclusive?: string;
  commit?: string; defaultId?: string; defaultLine?: string; notes?: Record<string, string>; skipLabel?: string;
  /** Multi-choice: forward stays available with nothing ticked. */
  optional?: boolean;
}
export interface RatingStep extends Base {
  kind: 'rating'; measure: 'M1' | 'M2' | 'M3' | 'M4'; moment: 'start' | 'end' | 'once' | 'before' | 'after';
  question: string; sub?: string; lo?: string; hi?: string; lead?: string;
  /** M3 on the kind letter: offer the TH8 link after "Not for me" (R28). */
  th8?: boolean; m3About?: string;
}
export interface PauseStep extends Base { kind: 'pause'; text: string }
export interface KeepStep extends Base {
  kind: 'keep'; exerciseId: string; intro: string; lead?: string; show: { key: string; label?: string }[];
}
export type PlanTarget =
  | { type: 'part'; part: PartId }
  | { type: 'daily'; withPart?: PartId | null }
  | { type: 'followups' }
  | { type: 'step' }
  | { type: 'x22' };
export interface PlanStep extends Base { kind: 'plan'; target: PlanTarget }
export interface TapStep extends Base { kind: 'tapArea'; sub: string; areas: Opt[] }
export type CustomName =
  | 'route' | 'go' | 'ch' | 'thslot' | 'myth' | 'linelab' | 'x6' | 'x17end' | 'x18table'
  | 'kitline' | 'kitwords' | 'sbo' | 'b6b' | 'c0b' | 'c3ticks';
export interface CustomStep extends Base { kind: 'custom'; component: CustomName; params?: Record<string, unknown> }

export type StepDef = ReadStep | WriteStep | ChooseStep | RatingStep | PauseStep | KeepStep | PlanStep | TapStep | CustomStep;

export interface CardDef {
  id: string; title: string; line: string; minutes: number; type: CardType | 'route';
  /** For CH options: the main exercise this card runs. */
  exercise?: MainExercise;
}

export interface ThPage { id: string; title: string; paras: string[]; question: string }

export interface MythItem { statement: string; known: string }

export interface SceneDef {
  text: string; calm: string; calmNote: string; nothingNote: string; later: string; laterNote: string; ownNote: string;
}

export interface SourceLink { label: string; url: string; id: string }

export interface MediaRecord { item: string; file: string; source: string; licence: string; credit: string }
