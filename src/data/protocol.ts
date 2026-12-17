// After the Laugh, version D: the content pack. All app copy lives here (spec PROTOCOL_SPEC_D).
// Text in this file is exact app copy. Tags live in src/data/register.ts and show only in the Inspector.
import type {
  CardDef, ChooseStep, FieldDef, KeepStep, MediaRecord, MythItem, ReadStep, SceneDef, SourceLink, ThPage, WriteStep,
} from './protocol.types';
import type { MainExercise, Mode, PartId, Region } from '../storage/schema';

export const APP = {
  name: 'After the Laugh',
  slug: 'after-the-laugh',
  accent: '#39807E',
  version: 'D',
} as const;

// ---------------------------------------------------------------- parts
export const PARTS: Record<PartId, { name: string; lower: string; line: string; length: string; minutes: number; shorterMinutes: number }> = {
  d1: { name: 'First aid', lower: 'first aid', line: 'A kind letter or a thought check, and a line for next time.', length: 'About 12 to 15 minutes', minutes: 12, shorterMinutes: 7 },
  d2: { name: 'Check-in 1', lower: 'check-in 1', line: 'Your pick: a letter from a fair witness, or three viewpoints.', length: 'About 10 to 13 minutes', minutes: 10, shorterMinutes: 5 },
  d3: { name: 'Check-in 2', lower: 'check-in 2', line: "Your pick: practise what to say, or what you've been doing since.", length: 'About 12 to 15 minutes', minutes: 12, shorterMinutes: 6 },
  d4: { name: 'Follow-up 1', lower: 'follow-up 1', line: "Your pick: picture a next time going okay, or a letter you won't send.", length: 'About 9 to 12 minutes', minutes: 9, shorterMinutes: 5 },
  d5: { name: 'Follow-up 2', lower: 'follow-up 2', line: "Your pick: advice from later you, or what the laugh can't touch.", length: 'About 9 to 12 minutes', minutes: 9, shorterMinutes: 5 },
};

// Main-exercise choice (CH), §9.11
export const CHOICES: Record<'d2' | 'd3' | 'd4' | 'd5', [MainExercise, MainExercise]> = {
  d2: ['x13', 'x21'], d3: ['x14', 'b6'], d4: ['x16', 'x17'], d5: ['x19', 'x22'],
};
export const CHOICE_TEXT: Record<MainExercise, { label: string; sub: string; logName: string }> = {
  x13: { label: 'A letter from a fair witness', sub: 'Write what a fair person would say to you. About 6 minutes.', logName: 'a letter from a fair witness' },
  x21: { label: 'Three viewpoints', sub: 'The moment as you saw it, as a neutral person might have, and as the person who laughed might have. One line each. About 4 minutes.', logName: 'three viewpoints' },
  x14: { label: 'Practise what to say', sub: 'Three made-up scenes. Pick what you might say, or not say. About 5 minutes.', logName: 'practise what to say' },
  b6: { label: "What you've been doing since", sub: "Notice the helpers you've leaned on, and pick one thing to try. About 5 minutes.", logName: "what you've been doing since" },
  x16: { label: 'Picture a next time going okay', sub: 'A short scene to read slowly. About 3 minutes.', logName: 'a next time going okay' },
  x17: { label: "A letter you won't send", sub: "Write what you'd want them to know. It can't be sent. About 6 minutes.", logName: "a letter you won't send" },
  x19: { label: 'Advice from later you', sub: 'Write as yourself a year from now. About 5 minutes.', logName: 'advice from later you' },
  x22: { label: "What the laugh can't touch", sub: "Three things the laugh didn't reach, and one to do this week. About 3 minutes.", logName: "what the laugh can't touch" },
};

export const MODES: Record<Mode, { label: string; sub: string; course: string }> = {
  checkins: {
    label: 'Check in a few times over the next weeks',
    sub: 'Short check-ins on day 3 and day 7, then two follow-ups a few weeks later. Not sure? Take this one.',
    course: 'A few check-ins',
  },
  checkinsDaily: {
    label: 'That, plus a few minutes of writing most days',
    sub: 'The same check-ins, and about 5 to 10 minutes of writing on most days for the next two weeks.',
    course: 'Check-ins, and writing most days until {date}',
  },
  justThis: {
    label: 'Just this for now',
    sub: 'No dates. The kit and the cards stay here, and check-in 1 is here whenever you want it.',
    course: 'Just the first part for now',
  },
};

// ---------------------------------------------------------------- general copy
export const T = {
  privacy: 'Private: nothing you enter leaves this device.',
  next: 'Next: {title}',
  skipThisOne: 'Skip this one',
  back: 'Back',
  pause: 'Pause',
  stop: 'Stop',
  stepOf: 'Step {n} of {total}',
  goHome: 'Go to Home',
  setRegion: 'Set region',
  quietPlace: "You'll need a few quiet minutes somewhere private.",
  numbersInLog: 'Your numbers are in your log.',
  notSure: 'Not sure? Take this one.',
  doneBefore: "You've done this before. Doing it again is fine.",
  otherOnShelf: 'The other one stays under Short cards.',
  calendarUnchanged: "Your calendar won't change by itself; you can delete entries there.",
  undoSkipped: 'Skipped. Undo',
  dailyStopped: 'The daily writing is stopped.',
  saveFailed: "This browser isn't saving your notes right now. Export a backup before you close it.",
  otherCopy: 'This workbook is open somewhere else. This copy was updated.',
  skipLink: 'Skip to content',
  counts: {
    on: 'Anonymous step counts: on. Nothing you enter leaves this device.',
    off: 'Anonymous step counts: off. Nothing you enter leaves this device.',
    turnOff: 'Turn off',
    turnOn: 'Turn on',
    setting: 'Anonymous step counts',
    note: 'The first time you reach a step, the app sends one word, such as "firstaid". No text, no numbers you gave, nothing that identifies you. The full list is in About.',
  },
  exportBackup: 'Export a backup',
  gotIt: 'Got it',
  error: { heading: 'Something went wrong on this screen', body: 'What was saved before this is still on this device.', home: 'Go to Home', reload: 'Reload' },
  undo: 'Undo',
  paused: { heading: 'Paused. Your place is saved.', carryOn: 'Carry on', leaveOpen: 'Leave open for now' },
  welcome: {
    heading: 'After the Laugh',
    line: 'For when being laughed at still stings.',
    body: 'A short, private workbook. The first part takes about 12 minutes and is complete on its own.',
    d2: 'Nothing you write leaves this device.',
    start: 'Start',
    about: 'About this workbook',
  },
  entry: {
    heading: 'Before you start',
    ticks: ['I am 18 or older.', 'I understand this is a self-help workbook, not therapy or medical advice.', 'I will pause or stop whenever I need to.'],
    checkFirst: 'Who should check first',
    start: 'Start first aid (about 12 minutes)',
    hint: 'Tick all three to start.',
    region: 'Region (optional)',
    notNow: 'Not now',
  },
  stopQ: {
    heading: 'How are you leaving?',
    sub: 'Your place is saved.',
    justStopping: 'Just stopping for now',
    tooMuch: 'It stirred up too much',
    unwell: 'I feel unwell',
    skip: 'Skip',
  },
  settle: {
    heading: 'Take your time',
    body: 'Put the phone down for a moment if you like. Take your time. Nothing here needs finishing.',
    last: 'Come back later, or not at all. Both are fine.',
    home: 'Go to Home',
  },
  pauseStep: { heading: 'Take a moment.', text: 'There is nothing to do for 20 seconds.', skip: 'Skip the wait' },
  keep: {
    keep: 'Keep it',
    del: 'Delete it',
    firstNote: 'What you keep stays on this device. Anyone who opens this app here can read it. You can delete it from your log any time.',
    offNote: 'This will be deleted when you go on.',
  },
  softLimit: { part: 'One part a day works well. Start anyway?', partYes: 'Start anyway', daily: 'Once a day works well. Write again anyway?', dailyYes: 'Write again anyway' },
  earlierOpen: { text: '{earlier} is still open. Start this one anyway?', yes: 'Start anyway', go: 'Go to {earlierLower}' },
};

export const HOME = {
  heading: 'After the Laugh',
  startPart: 'Start {part} (about {n} minutes)',
  startPartPlain: 'Start {part}',
  carryOn: 'Carry on with {name}',
  write: 'Write for a few minutes',
  focus: "Today's focus: {focus}.",
  stopDaily: 'Stop the daily writing',
  nextOn: 'Next: {part} on {date}',
  nextReady: 'Next: {part}, ready now',
  openNow: 'Open now',
  changeDate: 'Change date',
  setDate: 'Set a date',
  undated: '{Part} is here whenever you want it.',
  closed: "You've closed the course for now. The kit, the shelf and the cards stay here. You can open any part from Course.",
  courseDone: "That's the course. The kit, the shelf and the cards stay here.",
  closeCourse: 'Close the course for now',
  suggestion: 'A short card for today, if you like: {title} ({length}).',
  minute: '1 minute',
  minutes: '{n} minutes',
  open: 'Open',
  gentle: 'Welcome back. {action}, or begin with the kit?',
  gentleStart: 'Start {part}',
  gentleStep: 'How did your step go?',
  beginKit: 'Begin with the kit',
  notToday: 'Not today',
  stuck: 'Pick up where you left off? You started {name} earlier.',
  carry: 'Carry on',
  shorter: 'Shorter version',
  skipOne: 'Skip this one',
  backup: 'A backup keeps your notes safe if this browser clears its storage. It takes a few seconds.',
  backupIphone: 'Adding this app to your Home Screen also helps keep your notes.',
  exportBackup: 'Export a backup',
  notNow: 'Not now',
  tip: 'To keep this workbook handy, and your notes safer on iPhone: tap Share, then Add to Home Screen.',
  gotIt: 'Got it',
  tools: {
    kit: 'If it stings again', gathering: 'Before a gathering', ways: 'Ways of looking at it', shelf: 'Short cards',
    steps: 'Getting back to things', log: 'Your log', course: 'Course', settings: 'Settings', about: 'About',
  },
  steps: {
    first: 'Getting back to things: a first step (about 7 minutes)',
    start: 'Start',
    planned: 'Your step: {what}, on {date}.',
    logNow: 'Log it now',
    change: 'Change the step',
    due: 'Your step: {what}. How did it go?',
    compare: 'Compare your step (about 5 minutes)',
    whenYouLike: 'Log it when you like',
    next: 'Plan another step (about 4 minutes)',
  },
};

export const DAILY_NAME = 'the daily writing';
export const CLOSE_NAME = 'Close the course';
export const STEPS_NAME = 'Getting back to things';

export const COURSE = {
  heading: 'Your course',
  goOn: "How you're going on: {mode}",
  change: 'Change',
  status: {
    done: 'Done {date}', doneWith: 'Done {date} ({option})', opens: 'Opens {date}', ready: 'Ready', whenever: 'Whenever you like',
    leftOpen: 'Left open', skipped: 'Skipped', notDone: 'Not done',
  },
  daily: 'Daily writing: most days until {date}',
  dailyStop: 'Stop',
  close: 'Close the course for now',
  closeLine: 'Stop here with a summary, your kit and, if you like, two follow-ups.',
  steps: 'Getting back to things (optional)',
  stepsLine: "For when you've stopped going somewhere or doing something since it happened.",
  stepsStatus: { notStarted: 'Not started', step: 'Step {n} on {date}', closed: 'Closed {date}', openAgain: 'Open again', declined: 'Not added' },
};

export const INTRO = {
  start: 'Start {part}',
  carryOn: 'Carry on with {part}',
  shorter: 'Shorter version (about {n} minutes)',
  skip: 'Skip this part',
  fresh: 'Start this part fresh',
  again: 'Do it again',
  anyway: 'Do it anyway',
  changeDate: 'Change date',
  setDate: 'Set a date',
  options: 'Today you can pick one of these:',
  opens: 'Opens {date}.',
  finishedOn: 'Done {date}.',
  optionPicked: 'You picked: {option}.',
  sting: 'Sting {a} → {b}',
  replay: 'Replay {n}',
  keptWriting: 'What you kept',
};

export const DONE: Record<string, string> = {
  d1_checkins: "That's the first aid. You know what you can do next, and doing nothing is one of the choices. Check-in 1 is on {date}. You can close this now.",
  d1_checkinsDaily: "That's the first aid. From tomorrow, a few minutes of writing on most days, if you'd like it. Check-in 1 is on {date}. You can close this now.",
  d1_justThis: "That's the first aid. You know what you can do next, and doing nothing is one of the choices. The kit and the cards are on Home whenever you want them. You can close this now.",
  d2: 'Check-in 1 is done. Check-in 2 is on {date}. Until then, nothing is needed.',
  d2_undated: 'Check-in 1 is done. Check-in 2 is here whenever you want it.',
  d3: 'Check-in 2 is done. Your follow-ups are on {date} and {date2}.',
  d3_undated: 'Check-in 2 is done. You can add follow-ups in Course whenever you like.',
  d4: 'Follow-up 1 is done. The last one is on {date}.',
  d4_undated: 'Follow-up 1 is done. The last one is here whenever you want it.',
  d5: "That's the course. The kit, the shelf and the cards stay here.",
  close: "You've closed the course for now.",
  close_followups: 'Your follow-ups are on {date} and {date2}.',
  close_rest: 'The kit, the shelf and the cards stay here. You can open any part again from Course.',
  daily: "That's today's writing.",
  kit: "That's the kit. Use it whenever you like.",
  summaryLink: 'See your summary',
  stepsFirst: "Step 1 is planned for {date}. Tell the app how it went on Home. That's all for now.",
  stepsPlanned: 'Step {n} is planned for {date}. Log how it went on Home.',
  stepsNone: "That's all for this part for now. You can plan another step from Course.",
  stepsLast: "That's the last step in this part. What you learned is in your log.",
  stepsClosed: "That's all for this part for now. You can plan another step from Course.",
  headingPart: '{part} is done',
  headingFirstAid: 'First aid is done',
  headingClose: 'Course closed for now',
  headingDaily: "Today's writing",
  headingKit: 'The kit',
  headingSteps: 'Getting back to things',
};

export const SUPPORT_LINE = { before: "If this was useful and you'd like to support the work: ", link: 'Support this work (opens your browser)' };

// ---------------------------------------------------------------- safety (exact words, §8)
export const CHECK_FIRST = {
  heading: 'Talk to a doctor or another professional first, or instead, if:',
  items: [
    'you have thoughts of ending your life or hurting yourself, a plan, or a recent attempt.',
    'your mood has been very low on most days.',
    'you live with a serious mental health condition, for example times of losing touch with what is real, or long spells of very high and very low mood.',
    'you are seeing a psychologist, counsellor or psychiatrist now, or your medication changed in the last month. Ask them first; this may still suit you.',
    'the moment still feels as if it is happening now, pictures of it keep forcing their way in, or you are getting help because of it.',
    'the put-downs keep happening, at home, at work or online. This workbook cannot change that. The About page lists people who can.',
    'you are pulling away from people more and more.',
    'you have strong urges to hit back or to hurt someone.',
    'you feel worse while using this. Stop, and talk to someone.',
  ],
  closing: 'This list marks where the research behind this workbook does not apply.',
  back: 'Back',
};

/** A run of text with phone links. `tel` numbers are dialled; `sms` adds a text link (988). */
export interface Seg { text: string; tel?: string; sms?: string }
export const EMERGENCY: Record<Region, Seg[]> = {
  eu: [{ text: 'Only in a medical emergency: call ' }, { text: '112', tel: '112' }, { text: ' or your local emergency number.' }],
  us: [{ text: 'Only in a medical emergency: call ' }, { text: '911', tel: '911' }, { text: '. To talk to someone now: call or ' }, { text: 'text', sms: '988' }, { text: ' ' }, { text: '988', tel: '988' }, { text: '.' }],
  unset: [{ text: 'Only in a medical emergency: call ' }, { text: '112', tel: '112' }, { text: ' (Europe) or ' }, { text: '911', tel: '911' }, { text: ' (US).' }],
};
/** Crisis line inline on Check first, under the first item. No "Only" here (owner decision A, 2026-12-15) [needs review]. */
const CRISIS_EU: Seg[] = [{ text: 'If you might act on these thoughts, call ' }, { text: '112', tel: '112' }, { text: ' now. To talk to someone: ' }, { text: '116 123', tel: '116123' }, { text: ' works in many European countries, or call your doctor.' }];
const CRISIS_US: Seg[] = [{ text: 'If you might act on these thoughts, call ' }, { text: '911', tel: '911' }, { text: ' now, or call or ' }, { text: 'text', sms: '988' }, { text: ' ' }, { text: '988', tel: '988' }, { text: '.' }];
export const CRISIS: Record<Region, Seg[][]> = { eu: [CRISIS_EU], us: [CRISIS_US], unset: [CRISIS_EU, CRISIS_US] };
/** Stop and settle (S5), in the body. */
export const SETTLE_LINES: Record<Region, Seg[][]> = {
  us: [[{ text: 'Only in a medical emergency: call ' }, { text: '911', tel: '911' }, { text: '. To talk to someone now: call or ' }, { text: 'text', sms: '988' }, { text: ' ' }, { text: '988', tel: '988' }, { text: ', any time.' }]],
  eu: [[{ text: 'Only in a medical emergency: call ' }, { text: '112', tel: '112' }, { text: ' or your local emergency number. To talk to someone now: ' }, { text: '116 123', tel: '116123' }, { text: ' works in many European countries. Your doctor can also point you to support near you.' }]],
  unset: [[{ text: 'Only in a medical emergency: call ' }, { text: '112', tel: '112' }, { text: ' (Europe) or ' }, { text: '911', tel: '911' }, { text: ' (US). To talk to someone now: ' }, { text: '116 123', tel: '116123' }, { text: ' in many European countries, or call or ' }, { text: 'text', sms: '988' }, { text: ' ' }, { text: '988', tel: '988' }, { text: ' in the US. Your doctor can also point you to support near you.' }]],
};

// ---------------------------------------------------------------- About (§8.6)
export const ABOUT = {
  heading: 'About this workbook',
  whatH: 'What this is',
  what: 'After the Laugh is a short self-help workbook for adults who still feel the sting after being laughed at or made fun of: a remark, a joke at your expense, a laugh in the room. It helps you steady yourself and decide what, if anything, you want to do next.',
  howH: 'How it works',
  how: 'A first part of about 12 minutes, complete on its own. Then you choose how to go on: a few short check-ins over the next weeks, the same with a few minutes of writing on most days for two weeks, or just the first part for now. Each check-in lets you pick between two exercises.',
  howSteps: "If you've stopped going somewhere or doing something since it happened, an optional part called Getting back to things helps you take small steps back.",
  howEnd: 'Between parts, there are short cards you can open any day, or not at all.',
  forH: 'Who this is for',
  for: 'Adults who were laughed at or put down once, or now and then, by friends, family or people around them, and who still feel the sting.',
  notForH: 'Who this is not for',
  notFor: 'This workbook is not for you, or not yet, if you are under 18, if the put-downs keep happening, or if any line under Check first fits you.',
  checkFirst: 'Check first',
  routes: 'If the put-downs keep happening, this workbook cannot change that, but other people can. At work: HR, a trade union, or the labour inspectorate where you live. Online: the platform\'s reporting tools. At home, or whenever you feel unsafe: the police or a local support service.',
  talk: "If you'd like to talk to someone: your doctor can point you to a psychologist or counsellor.",
  evidenceH: 'What the evidence says',
  evidenceWithSteps: "The writing exercises and the small real-life steps in Getting back to things are based on methods studied in research with adults who felt strong shame or strong nerves around other people. None of those studies was about being laughed at, and this workbook has not been tested on its own. The 'Ways of looking at it' pages put ideas from those methods into plain words. Some cards are our own ideas, offered to try on, not as research findings.",
  evidenceNoSteps: "The writing exercises are based on methods studied in research with adults who felt strong shame or strong nerves around other people. None of those studies was about being laughed at, and this workbook has not been tested on its own. The 'Ways of looking at it' pages put ideas from those methods into plain words. Some cards are our own ideas, offered to try on, not as research findings.",
  sourcesH: 'Where the ideas come from',
  privacyH: 'Privacy',
  privacyCounts: 'Private: nothing you enter leaves this device. There is no account and no cookies. Anonymous step counts: the first time you reach a step, the app sends one word from the list below. The server keeps only the word and the time, for 400 days. It does not keep your internet address or anything about your device. You can turn this off on the first screen or in Settings. You can export, import and delete everything in Settings. On a shared device, anyone who opens this app can read what you keep.',
  wordsH: 'Words the app can send',
  words: {
    started: 'You ticked the three boxes and started.',
    firstaid: 'First aid finished.',
    checkin1: 'Check-in 1 finished.',
    checkin2: 'Check-in 2 finished.',
    followup1: 'Follow-up 1 finished.',
    followup2: 'Follow-up 2 finished.',
    closed: 'You closed the course.',
    daily: 'Your first daily writing finished.',
    card: 'Your first short card finished.',
    steps: 'Your first step planned in Getting back to things.',
  } as Record<string, string>,
  wordsNote: 'Each word is sent once, the first time. Nothing is sent while counting is off.',
  privacy: 'Private: nothing you enter leaves this device. There is no account, no tracking, no cookies and no analytics. The app asks for nothing but its own files. You can export, import and delete everything in Settings. On a shared device, anyone who opens this app can read what you keep.',
  supportH: 'Support this work',
  creditsH: 'Pictures',
  credits: 'The body outline and the app icon were drawn for this workbook and are free to reuse (CC0).',
  version: 'Version {version}, built {date}.',
};

export const SOURCES: SourceLink[] = [
  { id: 'S01', label: 'Swee and colleagues 2023', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9992917/' },
  { id: 'S02', label: 'Stevenson, Mattiske and Nixon 2019', url: 'https://self-compassion.org/wp-content/uploads/2020/10/Stevenson2019.pdf' },
  { id: 'S03', label: 'Kählke and colleagues 2019', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6877166' },
  { id: 'S04', label: 'Ghosh and colleagues 2023', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10704327/' },
  { id: 'S06', label: 'Mechler and colleagues 2024', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11087569/' },
  { id: 'S08', label: 'Borghouts and colleagues 2021', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8074985' },
  { id: 'S11', label: 'Keltner and colleagues 2001', url: 'https://esilab.berkeley.edu/wp-content/uploads/2017/12/Teasing-Review.pdf' },
  { id: 'S35', label: 'Leask 2013', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4560131' },
  { id: 'S36', label: 'Hartling and Lindner 2016', url: 'https://www.humiliationstudies.org/documents/hartling/HealingHumiliation2016.pdf' },
  { id: 'S37', label: 'Elshout, Nelissen and van Beest 2017', url: 'https://core.ac.uk/download/420832685.pdf' },
  { id: 'S38', label: 'Mann and colleagues 2017', url: 'https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2017.00495/pdf' },
  { id: 'S39', label: 'Borrego-Ruiz and Fernández 2024', url: 'https://journals.uco.es/psye/article/view/17067' },
  { id: 'S40', label: 'Wild and Clark 2011', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3267018' },
];

export const MEDIA: MediaRecord[] = [
  { item: 'Body map outline', file: 'src/ui/kit.tsx (BodyMap, inline SVG)', source: 'Drawn by the project', licence: 'CC0', credit: 'After the Laugh project' },
  { item: 'App icon and maskable icons', file: 'public/icon.svg, public/icon-*.png, public/apple-touch-icon.png', source: 'Drawn by the project', licence: 'CC0', credit: 'After the Laugh project' },
];

// ---------------------------------------------------------------- reading cards (§3.3)
export const X1: ReadStep = {
  kind: 'read', id: 'x1', title: 'why it stings', heading: 'Why it stings',
  paras: [
    'Being laughed at hurts. That is an ordinary human reaction, not a sign that you are too sensitive.',
    'Researchers have asked people to imagine scenes in which someone puts them down. The put-down felt worse when others laughed along, and worse again when it touched something the person cared about.',
    'People who study this describe it as something done to a person by others. It tends to sting most when it feels unfair. So the strength of the sting says something about the moment and the people in it, not about what is wrong with you.',
    'The steps here are short. They help you steady yourself and decide what, if anything, you want to do next. Doing nothing is one of the choices.',
  ],
};
export const X2: ReadStep = {
  kind: 'read', id: 'x2', title: 'what keeps it going', heading: 'What keeps it going', marks: 'x2',
  paras: [
    'After being laughed at, most people do things that make sense in the moment: going over it again and again, hiding (keeping quiet, avoiding eyes, staying away), blaming themselves, or hitting back.',
    'Each of these can feel like protection or control. Each can also keep the sting alive for longer.',
    'What you can try instead, a little at a time: write it down in a set shape instead of going round in circles. Take one small step back toward people or things you enjoy. Keep the blame where it belongs, with the people who laughed. If you want to answer, pick a calm line, or choose silence on purpose.',
    'None of this has to happen today.',
  ],
};
export const X3: ReadStep = {
  kind: 'read', id: 'x3', title: 'teasing or a put-down', heading: 'Teasing or a put-down?',
  paras: [
    'Some teasing is playful. Playful teasing usually comes with signs that it is not serious, such as a smile or an exaggerated tone, and often from someone who likes you.',
    'A put-down tends to come without those signs, often in front of others, aimed at something that matters to you.',
    'Often you cannot tell for sure. A friend\'s remark can land harder than it was meant, and a smile can cover a dig.',
    'You do not have to decide which one it was in order to move on. What you do next can be the same either way.',
  ],
};
export const X9: ReadStep = {
  kind: 'read', id: 'x9', title: 'a moment to notice', heading: 'A moment to notice', sub: 'Continue when ready',
  paras: ["Notice where you feel it in your body, if anywhere. You don't need to change it. Feelings like this usually ease on their own."],
};
export const LAPSE_NOTE = 'The sting can come back, after a new put-down or in a place like the one where it happened. That is common, and it does not mean the work was wasted. This kit is for those moments: a few minutes, the same steps each time.';
export const X11: ReadStep = { kind: 'read', id: 'x11', title: 'if it stings again', heading: 'If it stings again', paras: [LAPSE_NOTE], marks: 'x11' };
export const X11_READ_LINE = "Your kit is on Home, under 'If it stings again'.";
export const KIT_WHY = 'Why this kit';

// ---------------------------------------------------------------- writing routes (§3.2)
const f = (id = 'a', extra: Partial<FieldDef> = {}): FieldDef => ({ id, ...extra });
const w = (id: string, title: string, heading: string, prompt: string, fields: FieldDef[] = [f()], extra: Partial<WriteStep> = {}): WriteStep =>
  ({ kind: 'write', id, title, heading, prompt, fields, ...extra });

export const ROUTE = {
  heading: "Pick how you'd like to write",
  letter: { label: 'A kind letter to yourself', sub: 'Write to yourself the way a good friend would.' },
  check: { label: 'A thought check', sub: 'Look at what went through your mind, and find a fairer view.' },
  line: 'Both are based on methods studied in research. You can switch any time.',
  switchToCheck: 'Switch to a thought check',
  switchToLetter: 'Switch to a kind letter',
  dailyAsk: 'The same way as last time, or the other way?',
};

export const X4_INTRO = 'A kind letter to yourself. One short prompt per screen. Write as much or as little as you like.';
export const X4_WARMUP = w('x4w', 'a warm-up', 'A kind letter to yourself', 'Warm-up, if you like: picture a friend in your place. What would you say to them? A few lines.', [f()], {
  forwardLabel: 'Next: your own letter', quietSkip: 'Skip the warm-up', drop: ['w:x4w.a'],
});
const X4H = 'A kind letter to yourself';
export const X4 = {
  s1: w('x4.s1', 'name the moment', X4H, 'In one line, name the moment. Just enough for you to know which one.', [f('a', { single: true, placeholder: 'For example: the joke about my accent at dinner' })], { switchTo: 'check' }),
  s2: w('x4.s2', 'what you tell yourself', X4H, 'What are you telling yourself about it? And where do you feel it, if anywhere?', [f('a', { label: 'What I tell myself' }), f('b', { label: 'Where I feel it' })], { switchTo: 'check' }),
  s3: w('x4.s3', 'why it makes sense', X4H, 'It makes sense that this hurts. Write two or three lines about why it makes sense.', [f()], { switchTo: 'check' }),
  s4: w('x4.s4', 'how it will pass', X4H, 'It will pass. Write two or three lines about how feelings like this change over time.', [f()], { switchTo: 'check' }),
  s5: w('x4.s5', 'what you wish for yourself', X4H, 'What do you wish for yourself now?', [f()], { switchTo: 'check' }),
  s6: w('x4.s6', 'one of many', X4H, 'Others have been laughed at too. Write to yourself as one of many people who have felt this.', [f()], { switchTo: 'check' }),
  s7: { kind: 'keep', id: 'x4.s7', title: 'read it back', heading: 'Your letter', exerciseId: 'x4',
    intro: 'Read your letter slowly, the way you would read a letter from someone on your side. Aloud, if you are somewhere private.',
    show: [{ key: 'w:x4.s3.a' }, { key: 'w:x4.s4.a' }, { key: 'w:x4.s5.a' }, { key: 'w:x4.s6.a' }] } as KeepStep,
};
const X5H = 'A thought check';
export const X5 = {
  s1: w('x5.s1', 'name the moment', X5H, 'In one line, name the moment.', [f('a', { single: true, placeholder: 'For example: the laughing replies in the group chat' })], { switchTo: 'letter' }),
  s2: w('x5.s2', 'what went through your mind', X5H, 'What went through your mind about yourself?', [f('a', { placeholder: "For example: Everyone thinks I'm a fool." })], { switchTo: 'letter' }),
  s3: w('x5.s3', 'what supports it', X5H, 'What supports that thought?', [f()], { switchTo: 'letter' }),
  s4: w('x5.s4', 'what does not support it', X5H, 'What does not support it? Anything that suggests otherwise counts.', [f()], { switchTo: 'letter' }),
  s5: w('x5.s5', 'a fairer view', X5H, 'A fairer view: how would you put it now, taking both sides into account?', [f()], { switchTo: 'letter' }),
  s6: w('x5.s6', 'what it says about them', X5H, 'What does the laugh say about them?', [f()], { switchTo: 'letter' }),
  s7: { kind: 'keep', id: 'x5.s7', title: 'read it back', heading: 'Your fairer view', exerciseId: 'x5',
    intro: 'Here is your fairer view.', show: [{ key: 'w:x5.s5.a' }, { key: 'w:x5.s6.a' }] } as KeepStep,
};

export const FOCUS = [
  'the moment itself',
  'what the laugh says about the people who laughed',
  'any anger about it, if there is some',
  'what you would tell a friend in your place',
  'what you care about that the laugh touched',
  'how you have spoken to yourself about it since',
  "what you'd like to remember the next time you're somewhere like that",
];
export const FOCUS_LINE = "Today's focus: {focus}. Keep it in mind as you write.";

export const X8_QUESTIONS = ['What did the laugh touch that you care about?', 'What would you like to do next, if anything? Doing nothing counts too.'];
export const x8 = (i: number): WriteStep => w('x8', 'one more question', 'One more question', X8_QUESTIONS[i % 2], [f()], {
  inlineKeep: { exerciseId: 'x8', keep: 'Keep it', skip: 'Delete it' }, emptyLabel: 'Go on without answering',
});

// ---------------------------------------------------------------- body map, kit, line
export const X12_AREAS = [
  { id: 'face', label: 'Face' }, { id: 'throat', label: 'Throat' }, { id: 'chest', label: 'Chest' }, { id: 'stomach', label: 'Stomach' },
  { id: 'hands', label: 'Hands' }, { id: 'elsewhere', label: 'Somewhere else' }, { id: 'nowhere', label: 'Nowhere right now' },
];
export const X12 = {
  tap: { kind: 'tapArea', id: 'x12', title: 'where it sits', heading: 'Where does it sit?', sub: 'Tap where you feel the sting, or pick from the list.', areas: X12_AREAS } as const,
  notice: { kind: 'read', id: 'x12n', title: 'notice it there', heading: 'Where does it sit?', paras: ["Notice it there. You don't need to change it."] } as ReadStep,
};

export const X6 = {
  heading: 'If it happens again',
  copy: 'There is no right answer. Pick what fits you. Saying nothing on purpose is a full choice, not a lesser one.',
  options: [
    { id: 'calm1', label: "I'd rather you didn't joke about that." },
    { id: 'calm2', label: "That wasn't funny to me." },
    { id: 'calm3', label: "Okay. Let's move on." },
    { id: 'nothing', label: 'Say nothing', sub: 'Choosing silence is a choice too.' },
    { id: 'later', label: 'A word later', sub: "That comment the other day bothered me. I'd rather it didn't happen again." },
    { id: 'own', label: 'My own words', field: 'Your words' },
  ],
  saved: 'Saved to your kit. You can change it any time.',
  save: 'Save this line',
  title: 'a line for next time',
};
export const LINE_TEXT = { nothing: 'Say nothing', laterPrefix: 'A word later: ' };

export const KIT = {
  heading: 'If it stings again',
  start: 'Start (about 3 minutes)',
  line: { heading: 'Your line', none: "You haven't picked a line yet.", pick: 'Pick a line', go: 'Go on', title: 'your line' },
  words: { heading: 'Your words', write: 'Write two or three lines to yourself, kindly.', title: 'your words', from: 'From your kept writing:' },
};

export const GATHERING = {
  heading: 'Before a gathering',
  c1: { title: 'Before', pick: 'Pick a line, or decide to say nothing.', change: 'Change my line', noLine: "You haven't picked a line yet.", wayOut: 'Plan a way out: how would you leave if you wanted to?', next: 'Next: what I can say' },
  c2: { title: 'What I can say', nothing: 'Nothing is also an answer.', yours: 'Your line:', next: 'Next: when I can step out' },
  c3: { title: 'When I can step out', text: 'You can step out for air, take a break, or leave early. Leaving early is allowed.' },
};

// ---------------------------------------------------------------- myth or fact (§3.4 X7)
export const MYTH = {
  heading: 'Myth or fact', ask: 'What do you think?', t: 'True', f: 'Not true', ns: 'Not sure', known: 'What is known:',
  sets: [
    [
      { statement: "If I'd laughed along, it would have stung less.", known: 'No one has studied this. What is known: a put-down felt worse to people when others laughed.' },
      { statement: 'Support straight away takes the sting out.', known: 'Not quite. In one experiment, support after a put-down eased anger more than the sting. Feeling that someone was on your side still went with a little less sting.' },
      { statement: 'Most people hit back.', known: 'Not usually. Pulling back, going quiet or staying away is the more typical reaction.' },
    ],
    [
      { statement: 'It should be gone in a day or two.', known: "Not necessarily. In one writing study, people's gains kept growing over the following five weeks." },
      { statement: 'Going over it means something is wrong with me.', known: 'No. Going back over it is one of the most common reactions to being put down.' },
      { statement: 'If it hurt this much, I must be too sensitive.', known: 'No. In experiments, a laughing audience made a put-down sting more for people in general.' },
    ],
    [
      { statement: "When you're teased, most people say nothing.", known: 'Not quite. Answering back is the most common reply. Saying nothing is a real choice too.' },
      { statement: 'You can always tell teasing from a put-down.', known: 'Not always. Tone, smiles and who says it all play a part, and people read the same remark differently.' },
      { statement: 'Telling someone afterwards fixes it.', known: 'Not on its own. In one experiment, support afterwards eased anger more than the sting.' },
    ],
  ] as MythItem[][],
};

// ---------------------------------------------------------------- exercises (§3.4)
export const X13 = {
  intro: "Imagine a fair person heard about what happened. Not on anyone's side, just fair. Write what they would say to you. Two lines for each is plenty.",
  s1: w('x13.s1', 'what was not okay', 'A letter from a fair witness', 'What would they say was not okay about it?'),
  s2: w('x13.s2', 'what they want you to know', 'A letter from a fair witness', 'What would they want you to know?'),
  s3: w('x13.s3', 'what they noticed', 'A letter from a fair witness', 'What did they notice about you that the laugh missed?'),
  s4: { kind: 'keep', id: 'x13.s4', title: 'read it back', heading: 'A letter from a fair witness', exerciseId: 'x13',
    intro: 'Read it slowly, as if they had written it to you.', show: [{ key: 'w:x13.s1.a' }, { key: 'w:x13.s2.a' }, { key: 'w:x13.s3.a' }] } as KeepStep,
};

export const LINE_LAB = {
  heading: 'Practise what to say',
  intro: 'Three made-up scenes. For each, pick what you might do. There is no right answer and nothing is scored.',
  calm: 'A calm line', nothing: 'Say nothing', later: 'A word later', own: 'My own words', ownField: 'Your words',
  saveLine: 'Save this line to my kit', saved: 'Saved to your kit.', nextScene: 'Next scene',
  scenes: [
    { text: 'A family dinner. A relative makes a joke about your job, and the table laughs.',
      calm: 'I like my job, actually. Could you pass the salad?', calmNote: 'A calm line keeps your view on the table without starting a fight.',
      nothingNote: 'Saying nothing kept the evening yours.',
      later: "Later, just the two of you: 'The jokes about my job at dinner get to me. Could you leave them out?'", laterNote: 'A word later lets you choose the time and the place.',
      ownNote: 'Your words, your choice.' },
    { text: 'A work meeting. A colleague repeats your idea in a mocking voice.',
      calm: "That was my idea. I'm happy to say more about it.", calmNote: 'It brings the meeting back to the idea, without a scene.',
      nothingNote: 'Saying nothing let you choose your moment.',
      later: "After the meeting: 'The voice you did earlier didn't sit well with me. Please don't do that again.'", laterNote: 'A private word takes the audience out of it.',
      ownNote: 'Your words, your choice.' },
    { text: 'A group chat. Someone posts a photo of you, and laughing replies pile up.',
      calm: "I'd rather this photo wasn't shared. Could you take it down?", calmNote: "Asking plainly is enough. You don't need to explain.",
      nothingNote: 'Muting the chat for a while gives you room.',
      later: "A private message to the person who posted it: 'I didn't like that photo going round. Please take it down.'", laterNote: 'One clear message, in private.',
      ownNote: 'Your words, your choice.' },
  ] as SceneDef[],
};

export const X15 = {
  s1: w('x15.s1', 'the harshest sentence', 'Word swap', "Write the harshest sentence you've told yourself about it.", [f()], { sub: 'This sentence will be deleted when you go on.' }),
  s2: w('x15.s2', 'a fairer sentence', 'Word swap', 'Rewrite it the way a fair friend would say it.', [f()], {
    greyed: 'w:x15.s1.a', drop: ['w:x15.s1.a'], inlineKeep: { exerciseId: 'x15', keep: 'Keep it', skip: 'Delete it' },
  }),
};

export const X16 = {
  intro: { kind: 'read', id: 'x16.i', title: 'about this scene', heading: 'Next time, going okay',
    paras: ['This is a short scene to read slowly. It is about a next time, not about what happened. If the old moment pushes in, stop. That is allowed.'] } as ReadStep,
  scene: { kind: 'read', id: 'x16.s', title: 'the scene', heading: 'Next time, going okay', quote: true,
    paras: [
      'Picture a next time you are with these people, or in a place like that one.',
      "You arrive. You notice your body: maybe some tension, maybe not. You don't need to change it.",
      'Your line is ready, or you have decided to say nothing. Either is fine.',
      "The conversation moves on. At some point someone laughs at something else. You notice it, and you notice it isn't about you.",
      'You stay as long as you want to. If you planned to step out, you step out, as planned.',
      'On the way home, you notice one thing that went okay.',
    ] } as ReadStep,
  q: w('x16.q', 'one thing that went okay', 'Next time, going okay', 'What was one thing that went okay in the scene?', [f()], {
    inlineKeep: { exerciseId: 'x16', keep: 'Keep it', skip: 'Delete it' },
  }),
};

export const X17 = {
  s1: w('x17.s1', 'your letter', "A letter you won't send", "This letter is for you. It cannot be sent from this app. Write what you would want the people who laughed to know, in any words you like.", [f('a', { label: 'Your letter' })]),
  s2: w('x17.s2', 'what you need', "A letter you won't send", 'Underneath this, what do you need?'),
  end: {
    heading: "A letter you won't send", title: 'what to do with it',
    del: 'Delete it', keep: 'Keep it on this device', turn: 'Turn one sentence into a calm line',
    pick: 'Pick one sentence.', edit: 'Make it a calm line, in your words.', save: 'Save this line to my kit', saved: 'Saved to your kit.',
    keptNote: 'Kept on this device.', deletedNote: 'Deleted.',
  },
  shelfLabel: 'Best after check-in 1',
};

export const X18 = {
  heading: 'Then and now', title: 'then and now',
  cols: { date: 'Date', part: 'Part', sting: 'Sting', replay: 'Replay' },
  skipped: 'skipped', none: 'No numbers yet.',
  q: 'What helped between then and now, even a little?',
};

export const X19 = {
  s1: w('x19.s1', 'what later you would say', 'Advice from later you', 'Write as yourself one year from now. What would that person tell you about this week?'),
  s2: w('x19.s2', 'the next few weeks', 'Advice from later you', 'What would later you suggest for the next few weeks?'),
  keep: { kind: 'keep', id: 'x19.k', title: 'read it back', heading: 'Advice from later you', exerciseId: 'x19',
    intro: 'Here is what later you wrote.', show: [{ key: 'w:x19.s1.a' }, { key: 'w:x19.s2.a' }] } as KeepStep,
};

export const X20_QUESTIONS = [
  "What do you know about yourself that the people who laughed don't?",
  'Who laughs with you, not at you?',
  'If a friend told you this happened to them, what would you think of them?',
  'What would you have wanted someone in the room to do?',
  'How much will this moment matter in a year?',
  "What would 'steady' look like tomorrow?",
];
export const x20 = (i: number): WriteStep => w('x20', 'one question', 'One question', X20_QUESTIONS[i % 6], [f()], {
  inlineKeep: { exerciseId: 'x20', keep: 'Save my answer', skip: 'Just read' }, emptyLabel: 'Just read',
});

export const X21 = {
  intro: 'The same moment, seen from three viewpoints. One line from each. Skip any of them.',
  s1: w('x21.s1', 'your view', 'Three viewpoints', 'Your view: what was it like for you?'),
  s2: w('x21.s2', 'a neutral view', 'Three viewpoints', 'A neutral person across the room: what might they have noticed?'),
  s3: w('x21.s3', 'their view', 'Three viewpoints', 'The person who laughed: what might the laugh have done for them?'),
  last: { kind: 'keep', id: 'x21.k', title: 'one more line', heading: 'Three viewpoints', exerciseId: 'x21',
    lead: "Whatever it did for them, it still wasn't fair to you.", intro: 'Your three viewpoints:',
    show: [{ key: 'w:x21.s1.a' }, { key: 'w:x21.s2.a' }, { key: 'w:x21.s3.a' }] } as KeepStep,
};

export const X22 = {
  s1: w('x22.s1', 'three things', "What the laugh can't touch", "Name three things you value or do well that the laugh didn't reach.",
    [f('a', { label: 'One', single: true }), f('b', { label: 'Two', single: true }), f('c', { label: 'Three', single: true })]),
  pick: 'Pick one to do this week.',
  keep: { kind: 'keep', id: 'x22.k', title: 'read it back', heading: "What the laugh can't touch", exerciseId: 'x22',
    intro: 'Your three things.', show: [{ key: 'w:x22.s1.a' }, { key: 'w:x22.s1.b' }, { key: 'w:x22.s1.c' }] } as KeepStep,
  logAsk: 'Did you do it?', yes: 'Yes', partly: 'Partly', notYet: 'Not yet', skip: 'Skip', logLine: 'One thing to do this week, planned for {date}.',
};

export const B6 = {
  a: { kind: 'choose', id: 'b6a', title: "what you've been doing since", heading: 'Since it happened, have you done any of these?', sub: 'Tick any that fit. Nothing is added up.',
    multi: true, exclusive: 'none', optional: true, commit: 'helpers',
    options: [
      { id: 'goingOver', label: 'Going over it again and again' }, { id: 'quiet', label: 'Keeping quiet or avoiding eyes' },
      { id: 'stayingAway', label: 'Staying away from people or places' }, { id: 'blaming', label: 'Blaming myself' },
      { id: 'hitBack', label: 'Wanting to hit back' }, { id: 'preparing', label: 'Preparing a lot before seeing people' },
      { id: 'none', label: 'None of these' },
    ] } as ChooseStep,
  b: {
    heading: 'One thing to try', title: 'one thing to try',
    prompt: 'Pick one of these. What could you try instead, just once, this week?',
    none: "What would 'steady' look like tomorrow?",
    examples: {
      goingOver: 'Write it down once, then close the page.', quiet: 'Say one sentence in a group where you have gone quiet.',
      stayingAway: 'Go back to one place you enjoy.', blaming: 'Write one line that keeps the blame with the people who laughed.',
      hitBack: 'Pick a calm line, or choose silence on purpose.', preparing: 'Go once with a little less preparation.',
    } as Record<string, string>,
    example: 'For example: {text}',
  },
};

// ---------------------------------------------------------------- TH pages (§3.8). Written in the build; see README.
export const TH_LEAD = 'One way of looking at it.';
export const TH_TAIL = "If this doesn't fit you, leave it.";
export const TH: ThPage[] = [
  { id: 'th1', title: 'Alarm and comfort', question: 'What helps you feel even a little safer: a person, a place, a few words?', paras: [
    'When something stings, part of you goes on alert. It watches for the next blow, replays the moment and gets ready to defend you. That alarm is trying to protect you, even when it keeps you awake.',
    'Another part of you responds to comfort: a kind voice, a familiar place, a person who is on your side. Comfort does not argue with the alarm. It turns it down a little.',
    'The kind letter is one way of giving yourself some of that comfort in writing. You do not have to switch the alarm off. A little comfort beside it is enough.',
  ] },
  { id: 'th2', title: 'A thought is a guess', question: 'Which thought about the moment could you treat as a guess rather than a fact?', paras: [
    "After being laughed at, thoughts come fast: 'They think I'm a fool.' 'Everyone saw.' 'I always get this wrong.' They feel like facts because they arrive with a strong feeling.",
    'A thought is the mind\'s quick guess, made under pressure. Some guesses turn out right. Many turn out too harsh. You can hold a thought more loosely by asking what supports it, what does not, and what a fairer guess would be.',
    "This does not mean pretending it was fine. It means not letting the harshest guess have the last word.",
  ] },
  { id: 'th3', title: 'Done to you', question: 'If you see it as something done to you, what changes?', paras: [
    'Being laughed at happens between people. Someone said or did something, others laughed, and you were on the receiving end.',
    'People who study being put down describe it as something done to a person by others, often something that takes away a little of their standing in a group. Seen like this, the sting is a response to what happened, not proof that something is wrong with you.',
    "The question 'What is wrong with me?' can give way to 'What happened, and what do I want to do now?' The second question is easier to work with, and it keeps the blame where it belongs.",
  ] },
  { id: 'th4', title: 'Anger that builds', question: 'If there is anger, what is it asking for?', paras: [
    'Being laughed at can leave anger behind, sometimes at once, sometimes days later. It can grow each time the moment replays, and it can turn into a wish to get even.',
    'Anger often tells you about something you need: respect, fairness, a place in the group that feels secure. The anger is a signal. Acting on it is a separate step, and one you can choose not to take.',
    'Asking what the anger is asking for can turn a hot feeling into something useful: a calm line, a limit, or a choice about who you spend time with.',
  ] },
  { id: 'th5', title: 'Hiding keeps it alive', question: "Is there one small thing you've stopped doing since, that you'd like back?", paras: [
    'After being laughed at, it is natural to pull back: to keep quiet, avoid eyes, skip the group, or stop doing the thing you were laughed at for. Pulling back is the more typical reaction, and in the moment it feels safer.',
    'Hiding protects you from the next sting, but it can also keep the first one alive. When you stay away, you never get to find out that a next time might go okay.',
    'Small steps back, chosen by you and taken at your own pace, give you that chance. One small thing back is a start.',
  ] },
  { id: 'th6', title: 'A little control back', question: 'What is one thing about this that is still yours to choose?', paras: [
    'Part of what stings about being laughed at is that you did not choose it. In that moment you may have felt you had no say at all.',
    'Getting back a little control can ease the sting. Not control over the people who laughed, but over your own next move: what you say, or that you say nothing; where you go; what you write; when you stop.',
    'Choosing to do nothing, on purpose, is also a choice that belongs to you.',
  ] },
  { id: 'th7', title: 'Not the only one', question: 'Who else might have felt this, in a room like that?', paras: [
    'After being laughed at, it can feel as if this happened only to you, and as if everyone else in the room is sure of themselves.',
    'Many people have felt this sting. In experiments, a laughing audience made a put-down sting more for people in general, not just for a few. Others in that room have probably felt the same thing, at another time, in another room.',
    'Knowing you are one of many does not take the hurt away at once. It can make it feel less like a verdict on you.',
  ] },
  { id: 'th8', title: 'When kindness feels hard', question: 'Does writing kindly to yourself feel odd? What would make it a little easier?', paras: [
    'For some people, writing kindly to themselves feels odd, false or even uncomfortable. If that is you, you are not doing it wrong. It often feels that way at first.',
    'Kindness toward yourself can feel clumsy before it feels natural. It can help to start smaller: write what a good friend would say, or what a fair person would notice.',
    'Or take the thought check instead. Either way is a good one.',
  ] },
];
export const WAYS = { heading: 'Ways of looking at it', sub: 'About a minute each' };
export const TH_SLOT = {
  heading: 'One more page, if you like', title: 'one more page',
  offer: 'One more page, if you like: {title}. About a minute.', read: 'Read it', skip: 'Skip',
  pick: 'Which page, if any?', th8Link: 'Read: When kindness feels hard',
};
export const thQuestion = (p: ThPage): WriteStep => w(`${p.id}.q`, 'a question', p.title, p.question, [f()], {
  inlineKeep: { exerciseId: p.id, keep: 'Save my answer', skip: 'Just read' }, emptyLabel: 'Just read',
});
export const thRead = (p: ThPage): ReadStep => ({ kind: 'read', id: `${p.id}.r`, title: p.title.toLowerCase(), heading: p.title, lead: TH_LEAD, paras: p.paras, tail: TH_TAIL, thId: p.id });

// ---------------------------------------------------------------- choices inside sittings
export const GO = { heading: 'How would you like to go on?', title: 'how to go on', line: 'You can change this later in Course.', skip: 'Skip', yourChoice: 'Your choice now' };
export const CH = { heading: 'Which would you like today?', title: 'your pick for today' };
export const SBO = {
  heading: 'One more thing, if it fits', title: 'one more thing',
  body: "Since it happened, have you stopped going somewhere or doing something you used to enjoy? If so, there's an optional part called Getting back to things: one small step at a time, chosen by you, at your own pace.",
  add: 'Yes, add it', no: 'No, thanks', either: 'Either way, you can find it in Course.',
  added: 'Getting back to things is on Home now. Start it today or another day.',
};
export const FOLLOW = {
  ask: { kind: 'choose', id: 'cl.fu', title: 'follow-ups', heading: 'Two short follow-ups, in 2 and 5 weeks?', commit: 'followUps',
    options: [{ id: 'yes', label: 'Yes, add them' }, { id: 'no', label: 'No follow-ups' }], defaultId: 'yes', defaultLine: 'Not sure? Take this one.' } as ChooseStep,
};

// ---------------------------------------------------------------- ratings (§7)
export const M = {
  m1: { question: 'How strong is the sting right now?', lo: 'no sting', hi: 'the most sting', title: 'the sting now' },
  m2first: { question: 'Since it happened, how often has your mind gone back to it?', sub: 'One more number, for later.', lo: 'not at all', hi: 'almost all the time', title: 'one more number' },
  m2: { question: 'Over the past week, how often did your mind go back to it?', lo: 'not at all', hi: 'almost all the time', title: 'how often it came back' },
  m3: { question: 'Was this worth your time?', yes: 'Yes', notSure: 'Not sure', notForMe: 'Not for me', title: 'was it worth your time' },
  m4before: { question: 'How sure are you that this will happen?', lo: 'not at all sure', hi: 'completely sure', title: 'how sure you are' },
  m4after: { question: "If you did the same step again, how sure would you be that '{expectation}' would happen?", lo: 'not at all sure', hi: 'completely sure', title: 'how sure you are now' },
  skip: 'Skip',
};

// ---------------------------------------------------------------- plan steps (§9.7)
export const PLAN = {
  x10: { heading: 'When will you do {part}?', title: 'when you will do it' },
  date: 'Date', time: 'Time', where: 'Where will you be? (optional)', alert: 'Add an alert at the start time',
  add: 'Add to my calendar', save: 'Save without calendar', skip: 'Skip',
  note: "The calendar entries are called 'Quiet writing time', so they don't say what they're about.",
  daily: { heading: 'Your check-in and your writing time', title: 'your writing time', checkin: 'Check-in 1', checkinNext: '{part}', writing: 'Writing time',
    l1: 'On check-in days, the check-in is your writing for the day.', l2: "If you move a check-in later, your calendar won't change by itself." },
  follow: { heading: 'Two short follow-ups', title: 'two short follow-ups', body: 'About 10 minutes each, 2 and 5 weeks from now.', f1: 'Follow-up 1', f2: 'Follow-up 2', keep: 'Keep these dates', change: 'Change' },
  step: { heading: 'When and where', title: 'when and where', where: 'Where? (optional)', note: "The calendar entry is called 'Small step', so it doesn't say what it's about." },
  x22: { heading: 'When will you do it?', title: 'when you will do it' },
  pickerRange: 'Pick a date between {from} and {to}.',
  fromToday: 'Pick today or a later date.',
  timeHint: 'Pick a time.',
  saved: 'Saved.',
};
export const ICS = {
  partSummary: 'Quiet writing time (about 15 minutes)',
  dailySummary: 'Quiet writing time (about 5 minutes)',
  stepSummary: 'Small step',
  description: 'Open the workbook when it suits you.',
};

// ---------------------------------------------------------------- Steps back (§3.6)
export const SB = {
  scope: {
    heading: 'Getting back to things', title: 'getting back to things',
    text: "This part is for small, recent pulling back: a place you've stopped going, a thing you've stopped saying. It asks you to do one small thing in your own life, later, when you choose. If you've been pulling away from people more and more, look at the Check first list before going on.",
    checkFirst: 'Check first', next: 'Next: what changed', notNow: 'Not now',
  },
  c2a: { kind: 'choose', id: 'c2a', title: 'what changed', heading: 'Since it happened, have you stopped or avoided anything?', sub: 'Tick any that fit. Nothing is added up.',
    multi: true, exclusive: 'nothing', commit: 'whatChanged',
    options: [
      { id: 'place', label: 'Going to a place or group I used to enjoy' }, { id: 'speak', label: 'Speaking up in a group' },
      { id: 'eyes', label: 'Making eye contact' }, { id: 'wear', label: 'Wearing or doing something I was laughed at for' },
      { id: 'friend', label: 'Getting in touch with a friend' }, { id: 'chat', label: 'Posting or replying in a group chat' },
      { id: 'other', label: 'Something else', field: 'What else' }, { id: 'nothing', label: 'Nothing has changed' },
    ] } as ChooseStep,
  none: { kind: 'choose', id: 'c2n', title: 'what next', heading: 'Then you may not need this part.', body: ['You can close it here, or plan a small step anyway.'],
    options: [{ id: 'close', label: 'Close this part' }, { id: 'plan', label: 'Plan a step anyway' }] } as ChooseStep,
  pickHeading: 'Pick one to work with first.',
  c3: {
    heading: 'Plan a step',
    what: 'What\'s one small step back toward it?', whatField: 'If I ...',
    examples: ['go back to the class or club once', 'say one sentence in a group at work or at a class', 'wear the thing I stopped wearing, for one evening', "message a friend I've been avoiding", 'post one photo or reply in a group where I feel safe'],
    examplesNote: 'Small is good. You can always make it bigger later.',
    expect: 'What do you expect will happen?', expectField: 'I expect ...', expectPlaceholder: "For example: people will look at me and think I'm odd.",
    helper: { kind: 'choose', id: 'c3.helper', title: 'a helper to leave out', heading: 'Is there one helper you could leave out this time?',
      sub: "Helpers are things that make it feel safer. Leaving early is still allowed; this is about trying once with a little less of one helper.",
      options: [
        { id: 'preparing', label: 'Preparing a lot of what to say' }, { id: 'rehearsing', label: 'Rehearsing it again and again beforehand' },
        { id: 'avoidingEyes', label: 'Avoiding eyes' }, { id: 'keepingQuiet', label: 'Keeping quiet the whole time' },
        { id: 'leavingEarly', label: 'Leaving at the first awkward moment' }, { id: 'other', label: 'Something else', field: 'What else' },
        { id: 'none', label: 'None for now' },
      ] } as ChooseStep,
    ticksHeading: 'Safe by design',
    ticks: ["It's small enough to try in the next week.", 'I chose it myself.', "It doesn't mean seeking out the people who laughed.", "It doesn't depend on someone who has power over me.", "It's physically safe."],
    ticksNext: 'Next: when and where', ticksHint: "If a tick doesn't fit, change the step.", change: 'Change the step', skip: 'Skip this step',
  },
  c4: {
    heading: 'Your step', how: 'How did it go?', did: 'Did it', part: 'Did part', notYet: 'Not yet', skip: 'Skip this step',
    planned: 'Planned for {date}.',
    saved: 'Saved. Compare it now? About 5 minutes.', compareNow: 'Compare now', later: 'Later',
    notYetQ: "That's fine. Keep it, change it, or skip it?", keepNewDate: 'Keep it, new date', change: 'Change the step',
    stuck: "This step keeps not happening. That's useful to know. Make it smaller, write about it instead, or skip it?",
    smaller: 'Make it smaller', writeInstead: 'Write about it instead',
    skipped: 'Skipped. Plan another step, or close this part?', another: 'Plan another step', close: 'Close this part',
    save: 'Save the step',
  },
  c5: {
    heading: 'Compare',
    happened: 'What happened?',
    compare: { kind: 'choose', id: 'c5.cmp', title: 'how it compared', heading: 'Compare', prompt: "Before, you expected: '{expectation}'. How did it compare?",
      options: [{ id: 'better', label: 'Better than I expected' }, { id: 'same', label: 'About as I expected' }, { id: 'worse', label: 'Worse than I expected' }, { id: 'notSure', label: 'Not sure' }],
      notes: { worse: "That happens, and it's useful to know. Next time you can pick a step the same size or a bit easier." } } as ChooseStep,
    learned: 'What did you learn, if anything?',
  },
  c7: { kind: 'choose', id: 'c7', title: 'your next step', heading: 'Your next step', prompt: 'Your next step: a little bigger, the same size somewhere new, or a bit easier?',
    options: [{ id: 'bigger', label: 'A little bigger' }, { id: 'sameNewPlace', label: 'The same size, somewhere new' }, { id: 'easier', label: 'A bit easier' }, { id: 'none', label: 'No new step for now' }] } as ChooseStep,
  writeEnd: { kind: 'choose', id: 'sbw.end', title: 'what next', heading: 'Plan another step, or close this part?',
    options: [{ id: 'plan', label: 'Plan another step' }, { id: 'close', label: 'Close this part' }] } as ChooseStep,
  gotInTheWay: 'What got in the way of: {what}',
  outcomes: { did: 'Did it', part: 'Did part', notYet: 'Not yet', skipped: 'Skipped' } as Record<string, string>,
  compared: { better: 'Better than I expected', same: 'About as I expected', worse: 'Worse than I expected', notSure: 'Not sure' } as Record<string, string>,
};

// ---------------------------------------------------------------- shelf (§3.7)
export const SHELF = { heading: 'Short cards', sub: 'For the days between check-ins. Open any day, or not at all.', surprise: 'Surprise me', minutes: '{n} min' };
export const CARDS: CardDef[] = [
  { id: 'x7-1', title: 'Myth or fact', line: 'Three quick statements about being laughed at.', minutes: 2, type: 'mythFact' },
  { id: 'x12', title: 'Where it sits', line: 'Find where the sting sits in your body, and notice it.', minutes: 1, type: 'bodyNoticing' },
  { id: 'x15', title: 'Word swap', line: 'Rewrite your harshest sentence the way a fair friend would.', minutes: 2, type: 'skillDrill' },
  { id: 'x20', title: 'One question', line: 'One question to answer, skip or just read.', minutes: 2, type: 'oneQuestion' },
  { id: 'x21', title: 'Three viewpoints', line: 'The moment as you saw it, as a neutral person might have, and as the person who laughed might have.', minutes: 4, type: 'perspective', exercise: 'x21' },
  { id: 'x13', title: 'A letter from a fair witness', line: 'Write what a fair person would say to you.', minutes: 6, type: 'letter', exercise: 'x13' },
  { id: 'x14', title: 'Practise what to say', line: 'Three made-up scenes. Pick what you might say, or not say.', minutes: 5, type: 'rehearsal', exercise: 'x14' },
  { id: 'b6', title: "What you've been doing since", line: "Notice the helpers you've leaned on, and pick one thing to try.", minutes: 5, type: 'skillDrill', exercise: 'b6' },
  { id: 'x22', title: "What the laugh can't touch", line: "Three things the laugh didn't reach, and one to do.", minutes: 3, type: 'values', exercise: 'x22' },
  { id: 'x24', title: 'Write again', line: 'Your letter or thought check, with a new focus.', minutes: 6, type: 'route' },
  { id: 'x19', title: 'Advice from later you', line: 'Write as yourself a year from now.', minutes: 5, type: 'letter', exercise: 'x19' },
  { id: 'x16', title: 'Next time, going okay', line: 'A short scene about a next time.', minutes: 3, type: 'imagery', exercise: 'x16' },
  { id: 'x17', title: "A letter you won't send", line: "Write what you'd want them to know. Best after check-in 1.", minutes: 6, type: 'letter', exercise: 'x17' },
  { id: 'x7-2', title: 'Myth or fact, more', line: 'Three more statements.', minutes: 2, type: 'mythFact' },
  { id: 'x7-3', title: 'Myth or fact, teasing', line: 'Three statements about teasing.', minutes: 2, type: 'mythFact' },
  ...TH.map((p): CardDef => ({ id: p.id, title: p.title, line: 'About a minute.', minutes: 1, type: 'readingPage' })),
];

// ---------------------------------------------------------------- log, summary, settings, recover
export const LOG = {
  heading: 'Your log', print: 'Print a summary', empty: 'Nothing here yet.',
  sting: 'Sting {a} → {b}', stingSkipped: 'Sting skipped', replay: 'Replay {n}', worth: 'Worth your time: {v}',
  worthV: { yes: 'yes', notSure: 'not sure', notForMe: 'not for me', skip: 'skipped' } as Record<string, string>,
  writing: 'Writing', kit: 'If it stings again', card: '{title}', del: 'Delete', show: 'Show', hide: 'Hide',
  step: 'Step {n}: {what}', planned: 'Planned for {date}', outcome: 'How it went: {v}', expected: 'Expected: {v}', compared: 'How it compared: {v}',
  sure: 'Sure {a} → {b}', learned: 'What you learned: {v}', notLogged: 'Not logged yet', skippedPart: 'skipped', leftOpen: 'left open',
  close: 'Closed the course for now', deleteConfirm: 'Delete this writing?', yesDelete: 'Delete it', cancel: 'Cancel',
  x22: "One thing to do: {date}", keptWriting: 'Kept writing',
};
export const SUMMARY = {
  heading: 'After the Laugh: my summary', range: '{from} to {to}', print: 'Print', include: 'Include what I kept',
  numbers: 'Your numbers', date: 'Date', part: 'Part', start: 'Sting at the start', end: 'Sting at the end', replay: 'Replay',
  steps: 'Your steps', line: 'Your line', noLine: 'No line picked yet.', kept: 'What you kept', back: 'Back to your log',
};
export const SETTINGS = {
  heading: 'Settings',
  colours: 'Colours', system: 'System', light: 'Light', dark: 'Dark',
  region: 'Region', regionNote: 'Used only to show the right emergency and support numbers. Nothing is sent.',
  regions: { unset: 'Not set', eu: 'Europe', us: 'US' } as Record<Region, string>,
  keep: 'Keep what I write', keepNote: 'Off: what you write stays on screen while you work, then is deleted. Your numbers and dates stay. On a shared device, anyone who opens this app can read what you keep.',
  goOn: "How you're going on", dates: 'Course dates', noDate: 'No date', change: 'Change',
  backup: 'Backup', export: 'Export a backup', import: 'Import a backup', last: 'Last backup: {date}', none: 'No backup yet',
  importQ: "Replace what's here, or merge?", replace: 'Replace', merge: 'Merge', cancel: 'Cancel', imported: 'Backup imported.',
  importBad: "This file can't be read as an After the Laugh backup. Nothing was changed.",
  del: 'Delete everything', delText: "This deletes everything in this app on this device: your numbers, your writing, your dates. It can't be undone. Export a backup first if you want one.",
  exportFirst: 'Export first', delYes: 'Delete everything', delCancel: 'Cancel',
  checkFirst: 'Check first', about: 'About',
};
export const RECOVER = {
  heading: "Some saved data couldn't be read",
  body: 'Your data may be damaged. You can download a raw copy first, then start fresh. Nothing has been deleted yet.',
  download: 'Download the raw copy', fresh: 'Start fresh', retry: 'Try again',
  confirm: 'This deletes the saved data on this device. Download the raw copy first?', cancel: 'Cancel',
};
export const NOT_FOUND = { heading: 'This page is not here', home: 'Go to Home' };
