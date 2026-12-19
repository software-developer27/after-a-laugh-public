Project: after-the-laugh | Step: language review (v5) | Date: 2026-12-19 | Model: Opus 5.5

# Language review: After the Laugh 1.5.0

Texts read: about 920. Left as they are: about 820. Findings: 13 wrong, 28 unclear, 16 odd.

**Spelling: no errors.** Every text was checked against a British English dictionary. It stopped only at the authors' names in the source list. "Practise" (the verb) is right in British English.

**Nothing was changed in the app.** To apply, approve findings by number. 41 are "ready" and 16 need a decision.

**Left out, as you asked:** no new safety or medical text is suggested. The safety screens were checked for spelling only: Check first, Stop, Settle, the emergency and crisis lines, the three boxes at the start, and the five boxes before a step. Their older fixes (part 3 of the v4 review) are still open and are not repeated here. The facts in Myth or fact are also as they were; number 55 only removes a repeated phrase.

## Decide first

1. **No. 1:** after someone has typed an answer, the button "Just read" deletes it.
2. **No. 2:** someone who wants to end the course is asked "Start anyway?".
3. **No. 3:** after "Do it again", the app announces a check-in that is already done, on a date in the past.
4. **No. 4 and 5:** the step and the expectation break the sentence when people type a capital letter or a full stop, as phones do by themselves.
5. **No. 16, 17 and 20:** three names that do not say what they are. These are your choice.

## Names

| Thing | Names on screen now | Use this | Where to change |
|---|---|---|---|
| One screen of an exercise, and a task in real life | "Step 1 of 9", "Step 1 is planned" | "Step" only for the task in real life | No. 14 |
| The exercise about coping | "What you've been doing since" | How you've been coping | No. 16 |
| The exercise about three things | "What the laugh can't touch" | What the laugh didn't change | No. 17 |
| The eight short pages | "Ways of looking at it" | Something to read | No. 20 |
| Stopping after the first part | "Just this for now", "Just the first part for now" | Just the first part for now | No. 21 |
| Saved writing | "Writing you kept", "What you kept", "what I kept" | Writing you kept | No. 53 |
| Writing on most days | "Daily writing", "Writing" | Daily writing | No. 52 |
| The 0 to 10 question before and after | "How much it stung", "Sting", "Sting at the start" | How much it stung | No. 39 |
| The button that keeps writing | "Keep it", "Save my answer" | Keep it | No. 1 |

The other names follow WORDING.md.

## Findings

A slash separates two texts, such as a sentence and its button. Words in brackets are notes, not screen text.

| No. | Level | Where | On screen now | Problem | Write instead | Status |
|---|---|---|---|---|---|---|
| 1 | wrong | `x20()`, `thQuestion()`: `inlineKeep`; "One question" and every reading page | (after you have typed an answer) Save my answer / Just read | "Just read" deletes the answer the person has just typed | Keep it / Delete it | ready |
| 2 | wrong | `T.softLimit.part`, `partYes`; shown after tapping "End the course for now" | One part a day works well. Start anyway? / Start anyway | They want to end the course, not start something | You've already done a part today. Do you still want to end the course now? / End the course | ready |
| 3 | wrong | `DONE.d1_checkins`, `d1_checkinsDaily`, `d2`, `d3`, `d4`; after "Do it again" | Check-in 2 is on Saturday 5 December. You don't need to do anything until then. (today is 19 December, and check-in 2 is done) | Announces a part that is already done, on a past date | You're done for today. You can close the app now. | ready |
| 4 | wrong | `SB.c5.compare.prompt`, `M.m4after`, `HOME.steps.planned`, `HOME.steps.due`, `SB.gotInTheWay`, summary | Your step: Go to the club., on Monday 21 December. / Before, you expected: 'People will stare at me.'. How did it compare? | Double punctuation when the person ends with a full stop | Your step: Go to the club, on Monday 21 December. / Before, you expected: 'People will stare at me'. How did it compare? | ready |
| 5 | wrong | `src/engine/flows.ts`, line above "How sure are you that this will happen?" | I expect People will stare at me. | Phones start with a capital letter, so the sentence breaks | You expect: 'People will stare at me' | ready |
| 6 | wrong | `SB.c4.skipped`, when step 3 was skipped (`tools.tsx`, `done.tsx`) | Skipped. Plan another step, or finish this part? / Finish this part | There is no fourth step, so one choice is missing | Skipped. That was the last step in this part. / Finish this part | ready |
| 7 | wrong | `X4.s7`, `X5.s7`, `X13.s4`, `X19.keep`, `X21.last`, `X22.keep`, `X17.end`, when nothing was written | Here is your fairer view. (nothing follows) / Delete it, Keep it on this device (there is no letter) | Points to text that is not there | You didn't write anything here, and that's fine. (or skip the screen) | ask owner |
| 8 | wrong | `KIT.words.from`, when only "what happened" was kept | From what you wrote earlier: (an empty box follows) | Points to text that is not there | Write two or three kind lines to yourself. (the text already used when nothing was kept) | ready |
| 9 | wrong | `GATHERING.c1.change`, when nothing is picked yet | You haven't picked anything yet. / Change what I say | There is nothing to change yet | You haven't picked anything yet. / Pick something to say | ready |
| 10 | wrong | `PLAN.daily.heading`; also `l1`, `l2` | Your check-in and your writing time (the date below is for Follow-up 1, or there is no date) | Names a check-in that is not on the screen | When will you write? (with no check-in left, hide the two lines about check-ins) | ready |
| 11 | wrong | `PLAN.follow.body`, on the "Keep these dates" screen | About 10 minutes each, 2 and 5 weeks from now. Follow-up 1: Saturday 19 December. (that is today) | The dates were set earlier, so "from now" is false | About 10 minutes each. Follow-up 1: Saturday 19 December. | ready |
| 12 | wrong | `COURSE.close`, Course screen, after all five parts | End the course for now (while Home says: You've finished the course.) | Offers to end a course that is already finished | (no text: hide this card after the last part) | ask owner |
| 13 | wrong | `MYTH.sets[2][0].statement` | When you're teased, most people say nothing. | Reads as: the people around you say nothing | Most people say nothing when they are teased. | ask owner |
| 14 | unclear | `T.stepOf`, header of every exercise | Step 1 of 9 (while the person plans "Step 1") | "Step" is a screen and also a real-life task | 1 of 9 | ask owner |
| 15 | unclear | `x20()`, `thQuestion()`: `emptyLabel`; `CARDS` x20 line | Just read / One question to answer, skip or just read. | "Read" can be past tense; other screens say "Skip this one" | Skip this one / One question to answer or skip. | ready |
| 16 | unclear | `CHOICE_TEXT.b6`, `B6.a.title`, `PARTS.d3.line`, `CARDS` b6 | What you've been doing since / See how you've been coping, and pick one thing to try. | Since when? As a card title it stops halfway | How you've been coping / See what you've been doing since it happened, and pick one thing to try. | ask owner |
| 17 | unclear | `CHOICE_TEXT.x22`, `X22`, `PARTS.d5.line`, `CARDS` x22 | What the laugh can't touch / Three things the laugh didn't change, and one to do this week. | An image as a label; "touch" is taken literally | What the laugh didn't change / Three things you value or do well, and one to make time for this week. | ask owner |
| 18 | unclear | `X22.pick`, title "one to do this week" in `flows.ts` | Pick one to do this week. | You cannot "do" something you value, such as honesty | Pick one to make time for this week. | ask owner |
| 19 | unclear | `X22.logLine`, Your log | One thing to do this week, planned for Monday 21 December. Did you do it? | Does not say which thing | What you picked to make time for, planned for Monday 21 December. Did you do it? (better: show the thing itself; the app does not save it now) | ask owner |
| 20 | unclear | `HOME.tools.ways`, `WAYS.heading`, `ABOUT.evidenceWithSteps`, `evidenceNoSteps` | Ways of looking at it | In the Home menu: looking at what? | Something to read | ask owner |
| 21 | unclear | `MODES.justThis.label` | Just this for now | Just what? Course already says it better | Just the first part for now | ready |
| 22 | unclear | `X2`, `B6` hitBack, `MYTH.sets[0][2].statement` | or hitting back / Wanting to hit back / Most people hit back. | First meaning is hitting someone with your hand | or saying something hurtful back / Wanting to say something hurtful back / Most people say something hurtful back. | ask owner |
| 23 | unclear | `X21.s3`, `X21.last.lead` | The person who laughed: what might they have got out of it? / Whatever they got out of it, it still wasn't fair to you. | "Get out of it" also means to escape something | The person who laughed: what might they have gained from it? / Whatever they gained from it, it still wasn't fair to you. | ready |
| 24 | unclear | `CHOICE_TEXT.x21.sub`, `CARDS` x21 line | The moment as you saw it, as a neutral person might have, and as the person who laughed might have. | Has to be read twice | The same moment, seen by you, by a neutral person and by the person who laughed. | ready |
| 25 | unclear | `CHOICE_TEXT.x19.sub`, `CARDS` x19 line | Write as yourself a year from now. | Sounds like: write this in a year | Imagine it's a year from now. What would you tell yourself? | ready |
| 26 | unclear | `LAPSE_NOTE` (`X11` and "What is this for?") | These steps are for those moments: a few minutes, the same each time. You can open them from Home. | No steps on this screen; "steps" has another meaning | 'If it stings again' is for those moments: a few minutes, the same each time. You can open it from Home. | ready |
| 27 | unclear | `X11.title`, forward button | Next: if it stings again | Reads as: tap here only if it stings again | Next: 'If it stings again' | ready |
| 28 | unclear | `GATHERING.c3.title`, `GATHERING.c2.next` | When you can step out / Next: when you can step out | Promises a time; the text says you always can | Taking a break / Next: taking a break | ready |
| 29 | unclear | `FOCUS[4]`, Home and daily writing | Today's focus: what they laughed at that matters to you. | Has to be read twice | Today's focus: what they laughed at, and why it matters to you. | ask owner |
| 30 | unclear | `FOCUS[5]`, Home and daily writing | Today's focus: how you have spoken to yourself about it since. | Sounds like talking out loud when alone | Today's focus: what you've been telling yourself about it since. | ready |
| 31 | unclear | `X20_QUESTIONS[4]` | How much will this moment matter in a year? | "This moment" means now | How much will that moment matter in a year? | ready |
| 32 | unclear | `SB.c4.stuck`, top of Home | You haven't done this step yet, and that's okay. | Which step? It is named only further down | You haven't done your step yet, and that's okay. | ready |
| 33 | unclear | `SB.c3.helper`, preparing | Preparing what to say in detail | Say in detail, or prepare in detail? | Planning exactly what to say | ready |
| 34 | unclear | `B6.b.examples.preparing` | For example: Go once with a little less preparation. | Go where? | For example: Prepare a little less, just once. | ready |
| 35 | unclear | `PLAN.daily.l2` | If you move a check-in later, your calendar won't change by itself. | "Later": afterwards, or to a later date? | If you change the date of a check-in, your calendar won't change by itself. | ready |
| 36 | unclear | `ICS.description`, calendar entry "Small step" | Small step. Open the workbook when it suits you. | The step is in real life, not in the workbook | Small step. Afterwards, open the workbook and say how it went. | ask owner |
| 37 | unclear | `COURSE.stepsStatus.openAgain` | Getting back to things (optional): Open again | Looks like it is open; it means finished | Getting back to things (optional): Finished for now | ready |
| 38 | unclear | `LOG.notLogged`; "not yet" in `log.tsx` | Not logged yet / Before: 7. After: not yet. | "Logged" is our word; "not yet" what? | No answer yet / Before: 7. After: no answer yet. | ready |
| 39 | unclear | `X18.cols.sting`, `SUMMARY.start`, `SUMMARY.end`, `SUMMARY.numbers` | Sting, before → after / Sting at the start / Sting at the end / Your ratings | WORDING.md says "How much it stung"; no scale shown | How much it stung, before → after / How much it stung before / How much it stung after / Your ratings, 0 to 10 | ready |
| 40 | unclear | `TH[2].paras[0]` | and you were on the receiving end. | An idiom; hard for people who learned English later | and it was aimed at you. | ask owner |
| 41 | unclear | `TH[3].paras[0]` | it can turn into a wish to get even. | An idiom; "even" means equal | it can turn into a wish for revenge. | ask owner |
| 42 | odd | `CLOSE_NAME` in `HOME.carryOn` and `HOME.stuck` | Carry on with ending the course / Pick up where you left off? You started ending the course earlier. | Put together word by word | Carry on where you left off / Pick up where you left off? | ready |
| 43 | odd | `CHOICE_TEXT.x14.sub`, `CARDS` x14 line | Pick what you might say, or not say. | Nobody says it | Pick what you might say, if anything. | ready |
| 44 | odd | `LINE_LAB.scenes[0].later` | 'The jokes about my job at dinner get to me. Could you leave them out?' | An idiom, and nobody "leaves out" a joke | 'The jokes about my job at dinner bother me. Could you stop?' | ready |
| 45 | odd | `LINE_LAB.scenes[1].later` | 'I didn't like the voice you did earlier.' | "Did a voice" is hard for many readers | 'I didn't like the way you repeated my idea earlier.' | ready |
| 46 | odd | `SB.c3.examples[1]` | I could say one sentence in a group at work or at a class | Wrong small word: "in a class" | I could say one sentence in a group at work or in a class | ready |
| 47 | odd | `B6.b.examples.goingOver` | Write it down once, then close the page. | Nobody closes a page | Write it down once, then put it away. | ready |
| 48 | odd | `X13.intro` | Two lines for each is plenty. | Each what? | Two lines per question is plenty. | ready |
| 49 | odd | `X15.s1.prompt` | Write the harshest sentence you've told yourself about it. | Nobody "tells" a sentence | Write the harshest thing you've told yourself about it, in one sentence. | ready |
| 50 | odd | `SBO.heading` | One more thing, if it fits | Nobody says it | One more thing, if you like | ready |
| 51 | odd | `SETTINGS.colours` | Colours: System, Light, Dark | Phones do not call it this | Appearance: System, Light, Dark | ready |
| 52 | odd | `LOG.writing` | Writing (an entry in Your log) | The header calls it "Daily writing" | Daily writing | ready |
| 53 | odd | `INTRO.keptWriting`, `SUMMARY.kept`, `SUMMARY.include` | What you kept / Include what I kept | Your log calls it "Writing you kept" | Writing you kept / Include writing I kept | ready |
| 54 | odd | `ABOUT.words` | First part finished. / Your first daily writing finished. / Your first short card finished. / Your first step planned in Getting back to things. | Other lines say "You ended the course." | You finished the first part. / You finished your first daily writing. / You finished your first short card. / You planned your first step in Getting back to things. (check-ins and follow-ups the same way) | ask owner |
| 55 | odd | `MYTH.sets[0][0].known`, with the label `MYTH.known` | What is known: No one has studied this. What is known: a put-down felt worse to people when others laughed. | The same words twice | What is known: No one has studied this. But a put-down felt worse to people when others laughed. | ask owner |
| 56 | odd | `ABOUT.version` | Version 1.5.0, built 2026-12-19. | Not the date format of the app | Version 1.5.0, built 19 December 2026. | ready |
| 57 | odd | `SUPPORT_LINE.link` (hidden until the address is set) | Support this work (opens your browser) | In the web app the browser is already open | Support this work (opens in a new tab) | ready |

**Need a small code change, not only new text:** 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 36, 42, 56. The others change text only.

**Check after applying:** number 39 makes table headings longer. Look at them at 320 px, because the date column of the summary already breaks words there.

**Not sure:** "Appearance" (no. 51) is the iPhone word; Android phones often say "Theme". Both are better than "Colours".

## Ask a person

Show these to someone who has never seen the app and ask: "What do you think this is?"

1. If it stings again
2. Short cards
3. Check-in 1
4. Follow-up 1
5. A thought check
6. Three viewpoints
7. Getting back to things
8. Teasing or a put-down?
9. How you've been coping (now: What you've been doing since)
10. Something to read (now: Ways of looking at it)
