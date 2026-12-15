// Developer data for the Inspector (#/inspect): rules with their tests, the element register of
// spec §15 with tags, which strings belong to which element, and internal notices.
// Nothing in this file is shown on public screens [L0 6].

export const INTERNAL_NOTICES = [
  'Content not yet reviewed by a psychologist.',
  'This workbook has not been tested as a stand-alone tool.',
  'Getting back to things (spec: Steps back) was built without waiting for the psychologist review (owner decision, 2026-12-14). It stays a release blocker (spec §13).',
  'TH1 to TH8 texts were written during the build (step 06); the approved blueprint texts were not available. Review before release.',
  'Help routes on About are generic and [unverified]; recheck every emergency and crisis number before each release.',
];

/** R-id, short name, test title in tests/rules.test.ts (or the file named). */
export const RULES: [string, string, string][] = [
  ['R1', 'Entry gate', 'R1 entry gate: consent needs all three ticks; Reset clears consent'],
  ['R2', 'Region', 'R2 region lines: four cases'],
  ['R3', 'Default start', 'R3 default start: first run lands on d1 step 1'],
  ['R4', 'Part done', 'R4 part done: finishing with every step skipped'],
  ['R5', 'How to go on (GO)', 'R5 GO: each option leads to its next screen; Skip saves mode 1'],
  ['R6', 'Default dates', 'R6 default dates (+ dates.test.ts for DST, time zones, month and year ends)'],
  ['R7', 'Ready', 'R7 ready from 00:00 local, midnight plus or minus one minute'],
  ['R8', 'Soft limits', 'R8 soft limits suggest, never block'],
  ['R9', 'Pause and leave open', 'R9 leave open keeps the draft and the step'],
  ['R10', 'Stuck help', 'R10 stuck help: four statuses'],
  ['R11', 'Easier version', 'R11 shorter version finishes the part'],
  ['R12', 'Skip a part', 'R12 skip a part sets dates; undo restores'],
  ['R13', 'Gentle return', 'R13 gentle return at +3, not +2'],
  ['R14', 'Main-exercise choice', 'R14 CH default and passed-over option'],
  ['R15', 'TH slots', 'R15 TH slots: lists, no repeats, none in d1, CL, DW, SB'],
  ['R16', 'Daily writing', 'R16 daily writing suggested on exactly the right dates'],
  ['R17', 'Daily plan and calendar', 'R17 daily .ics: 13 events, skips planned dates'],
  ['R18', 'Switching how you go on', 'R18 all six switches'],
  ['R19', 'Close the course', 'R19 close the course: check-ins openable, not skipped'],
  ['R20', 'Steps back availability', 'R20 Steps back offered once, never blocks'],
  ['R21', 'Safe-step ticks', 'R21 a step needs all five ticks'],
  ['R22', 'Step dates', 'R22 step dates and neutral calendar title'],
  ['R23', 'Step outcomes', 'R23 step outcomes follow C4'],
  ['R24', 'Step stuck', 'R24 step stuck after the second Not yet'],
  ['R25', 'Steps maximum', 'R25 no step 4'],
  ['R26', 'Home suggestion', 'R26 one suggestion line in H9 and H10 only'],
  ['R27', 'Surprise me', 'shelf.test.ts: R27 sequences of 25 picks'],
  ['R28', 'Not for me', 'R28 Not for me: route order and 14-day window'],
  ['R29', 'Shelf and Ways', 'R29 shelf hidden before d1, visible after'],
  ['R30', 'Backup reminder', 'R30 backup reminder timing and suppression'],
  ['R31', 'Home Screen tip', 'R31 Home Screen tip shown once'],
  ['R32', 'Stop', 'R32 Stop: unwell never reaches Done'],
  ['R33', 'Quiet day', 'R33 quiet day suppression on the same day only'],
  ['R34', 'Keep what I write', 'R34 keep off: no free writing after each trigger'],
  ['R35', '20-second pause', 'R35 pause end time survives reload and Pause'],
  ['R36', 'Footer and emergency line', 'R36 footer per route'],
  ['R37', 'Choosing a part', 'R37 choosing a part opens that part'],
  ['R38', 'Do it again', 'R38 do it again: two attempts'],
  ['R39', 'Plan step', 'ics.test.ts: R39 .ics content'],
  ['R40', 'Import', 'backup.test.ts: R40 round-trip and merge'],
  ['R41', 'Damaged data', 'storage.test.ts: R41 corrupt JSON, wrong version'],
];

// Element register (spec §15): ID | element | tags | counted | design choice | stage
const RAW = `R1|Short and complete|S|y|n|1
R2|Done to you|S, UV|y|n|1
R3|Make sense first|S|y|n|1
R4|Two writing routes|S|y|n|1
R5|Calm control|S, UV|y|n|1
R6|No reliving alone|S, UV|y|n|1
M1|Sting now|UV, rule|y|n|1
M2|Replay|S, rule|y|n|1
M3|Worth it|S, DC|y|y|1
L1|Say/avoid: what happened|S, rule|y|n|1
L2|Say/avoid: the sting|UV|y|n|1
L3|Say/avoid: done to you|S|y|n|1
L4|Say/avoid: calm line|UV, S|y|n|1
L5|Say/avoid: kind letter|S, DC|y|y|1
L6|Say/avoid: offered feelings|S|y|n|1
L7|Say/avoid: plain terms|rule|n|n|1
L8|Say/avoid: no method names|rule|n|n|1
S1|Entry screen|rule, DC|y|y|1
S2|Check first|S, UV, rule|y|n|1
S3|Pause and Stop|rule|n|n|1
S4|Stop question|rule, S, DC|y|y|1
S5|Stop and settle|rule|n|n|1
S7|Emergency footer|rule|n|n|1
S8|About page|rule, S|y|n|1
D1|Storage layer|rule|n|n|1
D2|Privacy line on welcome|UV, S|y|n|1
D3|Export, Import, Reset|rule, UV|y|n|1
D4|Keep what I write|UV, S, DC|y|y|1
D5|Backup reminder|rule|n|n|1
D6|Support link|UV, DC|y|y|1
P1|Using the line|UV, S|y|n|1
P2|Before a gathering|UV, S|y|n|1
X1|Why it stings|S, UV|y|n|1
X2|What keeps it going|S|y|n|1
X3|Teasing or a put-down|S, DC|y|y|1
X4|Kind letter|S, UV|y|n|1
X5|Thought check|S|y|n|1
X6|Pick your line|UV, S|y|n|1
X7|Myth or fact|S, UV|y|n|1
X8|Reflection|S, DC|y|y|1
X9|Settle step|S, UV, DC|y|y|1
X10|Plan card|rule, S|y|n|1
X11|Lapse plan and kit|rule, S, UV|y|n|1
X12|Body map|S, DC|y|y|1
X13|Fair-witness letter|S, DC|y|y|1
X14|Practise what to say (was Line lab)|UV, S, DC|y|y|1
X15|Word swap|S|y|n|1
X16|Next time, going okay|S, DC|y|y|1
X17|Unsent letter|S, DC|y|y|1
X18|Then and now|S, rule|y|n|1
X19|Advice from later you|S, DC|y|y|1
X20|One question|S, DC|y|y|1
X21|Three viewpoints (was Three seats)|S, DC|y|y|1
X22|What the laugh can't touch|S, DC|y|y|1
X23|Card shelf|rule, DC|y|y|1
X24|Write again|S, DC|y|y|1
TH0|Ways shelf and rules|DC|y|y|1
TH1|Alarm and comfort|S, DC|y|y|1
TH2|A thought is a guess|S|y|n|1
TH3|Done to you|S|y|n|1
TH4|Anger that builds|S|y|n|1
TH5|Hiding keeps it alive|S|y|n|1
TH6|A little control back|S|y|n|1
TH7|Not the only one|S, UV|y|n|1
TH8|When kindness feels hard|S|y|n|1
DP0|Calendar progress rule; no dates in mode 3|S, rule|y|n|1
DP1|First aid, with the GO choice at the end|S, UV|y|n|1
DP2|Check-in 1: fair-witness letter or three seats|S, DC|y|y|1
DP3|Check-in 2: line lab or helper check|S, UV, DC|y|y|1
DP4|Follow-up 1: next time going okay or unsent letter|S, rule, DC|y|y|1
DP5|Follow-up 2: advice from later you or what the laugh can't touch|S, rule, DC|y|y|1
DP7|Rhythm, and a new main exercise in every part|rule, DC|y|y|1
DP8|TH slots|DC|y|y|1
DP9|Part lengths|rule, S|y|n|1
DP10|Plan at every end|rule, S|y|n|1
DP11|One suggestion; no sting rating on cards or daily writing|S, DC|y|y|1
DP12|Free|UV|y|n|1
DP13|Stopping and closing without guilt|S, rule|y|n|1
GO|How to go on: three options, switchable|S, DC|y|y|1
DW|Daily writing fortnight|S, rule|y|n|1
DWC|Daily calendar file|S, rule|y|n|1
CH|Main-exercise choice of two, with a default|DC|y|y|1
CL|Close the course for now|S, rule, DC|y|y|1
B6|Helper check (from B)|S|y|n|1
SBO|Steps back offer|S, DC|y|y|2
C0b|Scope note|UV|y|n|2
C2|Steps back: a first step (C2a)|S, UV, rule|y|n|2
C3|Plan a step with a prediction|S, rule|y|n|2
C4|Step log|S|y|n|2
C5|Compare|S|y|n|2
C7|Next step: bigger, same somewhere new, easier|S, DC|y|y|2
C9|Example steps and five safe-step ticks|rule, DC|y|y|2
C11|Calendar file for every step|rule, S|y|n|2
C14|Person-sized steps, "Did part" counts|S, rule|y|n|2
SB3|At most three steps|S, DC|y|y|2
M4|How sure, before and after|S, DC|y|y|2
N1|Shorter version per part|rule, DC|y|y|1
N2|Soft limits: one part and one daily writing a day|rule, DC|y|y|1
N3|Stuck help after 12 hours (R10)|rule, DC|y|y|1
N4|Skip a part with Undo (R12)|rule|n|n|1
N5|Neutral calendar titles and alert tick|UV, DC|y|y|1
N6|Quiet day after settle (R33)|DC|y|y|1
N7|Keep-off draft lifetime (R34)|rule, UV, DC|y|y|1
N8|Local calendar dates|rule|n|n|1
N9|Choosing a part opens it (R37)|rule|n|n|1
N10|Do it again (R38)|DC|y|y|1
N11|Switching how you go on (R18)|rule, DC|y|y|1
NC1|Step stuck after two "Not yet" (R24)|rule, DC|y|y|2`;

export interface Element { id: string; name: string; tags: string; counted: boolean; designChoice: boolean; stage: 1 | 2 }
export const ELEMENTS: Element[] = RAW.split('\n').map((l) => {
  const [id, name, tags, c, d, s] = l.split('|');
  return { id, name, tags, counted: c === 'y', designChoice: d === 'y', stage: (s === '2' ? 2 : 1) as 1 | 2 };
});

export function designChoiceCount(stage2: boolean) {
  const els = ELEMENTS.filter((e) => e.counted && (stage2 || e.stage === 1));
  const dc = els.filter((e) => e.designChoice).length;
  return { dc, total: els.length, pct: Math.round((dc / els.length) * 100) };
}

export const NEEDS_REVIEW = ['S2', 'S4', 'S5', 'S8', 'D6', 'X6', 'X7', 'X14', 'X16', 'X17', 'X21', 'TH0', 'TH1', 'TH2', 'TH3', 'TH4', 'TH5', 'TH6', 'TH7', 'TH8',
  'B6', 'SBO', 'C0b', 'C2', 'C3', 'C5', 'C7', 'C9', 'DP8', 'N6', 'S7'];

/** Which element each top-level content export (and key prefix) belongs to, for string tags. */
export const STRING_OWNERS: Record<string, string> = {
  PARTS: 'DP9', CHOICES: 'CH', CHOICE_TEXT: 'CH', MODES: 'GO', T: 'R1', HOME: 'DP11', COURSE: 'DP0', INTRO: 'N1', DONE: 'DP13',
  SUPPORT_LINE: 'D6', CHECK_FIRST: 'S2', EMERGENCY: 'S7', CRISIS: 'S2', SETTLE_LINES: 'S5', ABOUT: 'S8', SOURCES: 'S8', MEDIA: 'X12',
  X1: 'X1', X2: 'X2', X3: 'X3', X9: 'X9', LAPSE_NOTE: 'X11', X11: 'X11', X11_READ_LINE: 'CL', KIT_WHY: 'X11', ROUTE: 'R4',
  X4_INTRO: 'X4', X4_WARMUP: 'X4', X4: 'X4', X5: 'X5', FOCUS: 'X24', FOCUS_LINE: 'X24', X8_QUESTIONS: 'X8', X12_AREAS: 'X12', X12: 'X12',
  X6: 'X6', LINE_TEXT: 'X6', KIT: 'X11', GATHERING: 'P2', MYTH: 'X7', X13: 'X13', LINE_LAB: 'X14', X15: 'X15', X16: 'X16', X17: 'X17',
  X18: 'X18', X19: 'X19', X20_QUESTIONS: 'X20', X21: 'X21', X22: 'X22', B6: 'B6', TH_LEAD: 'TH0', TH_TAIL: 'TH0', TH: 'TH0', WAYS: 'TH0',
  TH_SLOT: 'DP8', GO: 'GO', CH: 'CH', SBO: 'SBO', FOLLOW: 'CL', M: 'M1', PLAN: 'X10', ICS: 'N5', SB: 'C3', SHELF: 'X23', CARDS: 'X23',
  LOG: 'DP13', SUMMARY: 'X18', SETTINGS: 'D3', RECOVER: 'D1', NOT_FOUND: 'D1', APP: 'DP12', DAILY_NAME: 'DW', CLOSE_NAME: 'CL', STEPS_NAME: 'C2',
};
