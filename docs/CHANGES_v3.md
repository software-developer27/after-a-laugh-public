Project: after-the-laugh | Step: 07 (review round 3, v3) | Date: 2026-12-16 | Model: Opus 5.5

# What changed from v2 to v3

There were three reviews in this round:

- Sonnet 5.5 ran the unit tests but not the browser checks.
- DeepSeek 4.1 rebuilt the app on another toolchain.
- An anonymous reviewer, treated sceptically.

I checked each finding against PROTOCOL_SPEC_D and the code before changing anything. The version number is now **1.3.0** (About shows "Version 1.3.0"). v1, v2 and v3 all showed 1.0.0 before.

Every fix has a test:

- unit tests in `tests/round3.test.ts`;
- browser checks in `e2e/round3.spec.ts`.

**Results:**

- 113 unit tests pass in two time zones (97 before).
- 43 browser checks pass (36 before).

## Fixed

### Data and privacy

- **A daily writing open at midnight was deleted, text and all** (Sonnet 1, High). My v2 fix went too far.
  - It is now never deleted by the clock.
  - One left open on an earlier day is still not offered as "Carry on".
  - One still in progress comes back as R10's "Pick up where you left off?".
- **Two open copies** (anonymous 1). Another copy could save while this one had typing not yet saved; the typing was dropped. Now this copy keeps its newer drafts and saves them together with the other copy's data.
  - The reviewer rated it Critical. In practice it needs two copies and a save in the same half second.
- **Undo after a skip or "Stop daily writing" could undo a change made meanwhile in another tab** (anonymous 2). Undo now puts a field back only if nothing changed it since.
- **R34 with Keep off: 24 hours from the last edit,** not from the last move between screens (anonymous 3, first half).
- **Before a gathering** (anonymous 6). With Keep on, the "way out" line is saved as it is typed, so a reload or "Change" loses nothing. With Keep off it stays on screen only, as the Settings note says.

### Rules

- **Doing a finished part again, then Carry on, then Stop, made it unfinished again** (Sonnet 2, High). It now stays finished.
- **R15:** a TH page offered and skipped is no longer offered again later (anonymous 13).
- **R28:** the TH8 link after "Not for me" on the letter now also appears in the daily writing and X24. It shows the page's question too (anonymous 14).
- **R27:** X24's "Not for me" now excludes the route used in that sitting, not the previous one (anonymous 15).
- **R33:** on a quiet day the steps card says only "Log it when you like", also when a compare is waiting (anonymous 9).
- **R24, R25:** at three steps, "Write about it instead" no longer offers "Plan another step"; it ends the part (anonymous 12).
- **R19:** after Close the course, Course says the course is closed instead of "writing most days until …" (anonymous 19).
- **R29:** the shelf, Ways and cards cannot be opened before first aid, also by typing the address (anonymous 23).
- **R30:** a card done on two days counts as two practice days (anonymous 18, first half).
- **R8:** "finished today" means today where the device is now (anonymous 7). This only matters after travelling across time zones, and the limit never blocks anyway.
- **Mode 3 to 1:** "Skip" on the plan now keeps the date the screen showed (tomorrow), not today (anonymous 8).
- **Order by time:** the log and "Surprise me" sort by moment in time, not by text (anonymous 16, Sonnet 6).
- **Stop** always records the quiet day after "I feel unwell", even if the sitting's draft was already gone (Sonnet 12).

### Screens

- **`#/write` while daily writing is off** showed a blank page. It now opens Course. A sitting whose draft disappears goes back instead of going blank (anonymous 11).
- **Course at 200% text** was 7 px too wide. Title and status now wrap onto two lines when needed (anonymous 17, DeepSeek).
- **Tap areas.** Emergency numbers and plain links now have a tap area about 44 px tall, without moving the text (Sonnet 4, anonymous 21).
- **Home and Course redraw** when the date changes or the app comes back into view (Sonnet 5).
- **Dark theme.** Focus rings and the selected border are lighter (`--ring`), at least 3:1 against every neighbour (Sonnet 10).
- **The plan** says "Pick a time." when its buttons are inactive (Sonnet 15).
- **"Back" on Check first** no longer leaves the app when there is no history (Sonnet 13).
- **The sentence picker (X17)** now also ends a sentence at "!" (anonymous 20).
- **Inspector** (anonymous 22):
  - "Steps done" opens the Done screen;
  - M2, M3 and TH pages show their own owners;
  - the skip link works there.

### Import

- **Stricter checks** (anonymous 10):
  - only the file's own field names are accepted;
  - impossible dates (30 February, hour 25) are refused;
  - each rating must fit its measure;
  - a step needs its text.

## Not changed, with reasons

- **Emergency line on every non-practice screen** (Sonnet 3). The app follows R36, your decision of 2026-12-09. Change it only if you now want the broader rule.
- **Backup reminder on Home while a sitting is left open** (Sonnet 7, anonymous 18 second half). R30 says "never during any sitting", and Home is not a sitting. Hiding it whenever a draft exists could hold the reminder back for weeks.
- **localStorage read outside `src/storage/`** (Sonnet 8). The spec says *written* only there. The small script in `index.html` reads the theme before the first paint, so the screen does not flash.
- **Inspector on by default** (Sonnet 9). This was your decision C: set `VITE_INSPECTOR=off` for the public build.
- **Restoring a backup needs the three ticks first** (Sonnet 11). The ticks are the safety gate. After them, Settings has Import.
- **Spec drift** (Sonnet 14). This is real: PROTOCOL_SPEC_D still has Slovenia, the old crisis lines and the 360 px rating row. It should be updated in the pipeline, not in the app.
- **Delete the writing when Back is pressed on the read-back** (anonymous 3, second half). I didn't change this. Back goes to the writing screen so the person can edit, and deleting there would empty the field they came back to. Stop, Leave open plus 24 hours, and going forward all delete it, as R34 says.
- **Turning Keep off deletes what was kept before** (anonymous 4, rated Critical). I didn't change this. R34 and the Settings note are about writing done while the switch is off. The reviewer itself says it does not claim earlier kept writing must be deleted.
- **The harsh sentence (X15) stays after Back** (anonymous 5, rated Critical). I didn't change this. Back returns to the screen where the person writes that sentence, so it has to be there. Stop and Leave open delete it, which is tested. Closing the tab there is the same as closing it before ever going forward.
- **DeepSeek's contrast, "Version dev" and tooling findings.** These came from its own rebuild on Tailwind 4. They do not apply to this app.
