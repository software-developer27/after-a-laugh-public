Project: after-the-laugh | Step: language review applied (v6) | Date: 2026-12-19 | Model: Opus 5.5

# What changed from v5 to v6 (version 1.6.0)

All 57 findings of `LANGUAGE_REVIEW_v5.md` are applied, approved by the owner on 2026-12-19. No new features. Saved data and backups from v1 to v5 load as before. 122 unit tests pass in two time zones, and 58 browser checks pass.

## New names

- "What you've been doing since" is now "How you've been coping".
- "What the laugh can't touch" is now "What the laugh didn't change".
- "Ways of looking at it" is now "Something to read".
- "Step 3 of 19" is now "3 of 19".

## Code changes the texts needed

- **Typed answers (1, 15):** the button that deletes an answer says "Delete it".
- **Ending the course (2, 12, 42):** it has its own question on a day with a finished part, it is no longer offered when all five parts are done, and "Carry on where you left off" replaces "Carry on with ending the course".
- **Do it again (3):** the app no longer announces a part that is done, or a date that is past. If follow-up 1 is done and follow-up 2 is not, it gives only the date of follow-up 2.
- **The person's own words (4, 5):** a full stop at the end is left out inside our sentences. What is saved does not change.
- **Last step (6):** after step 3 is skipped, no further step is offered.
- **Nothing written (7, 8):** the app says so, and Keep and Delete are not shown.
- **Dates (10, 11):** the lines about check-ins show only while a check-in is left, and "2 and 5 weeks from now" only while the dates say that.
- **Calendar (36):** the entry "Small step" has its own description.

## Added while applying it

- **Letter or thought check with only the first lines filled in (7):** there is something to keep, so "You didn't write anything here" would be untrue. The screen says "Here is what you wrote." and shows it.
- **What the laugh didn't change (7, 19):** if nothing is written, the pick screen is left out. If nothing is picked, the date screen is left out, because Your log would then say "What you picked".

## Not changed

- The safety screens: Check first, Stop, Settle, the emergency and crisis lines, the three boxes at the start and the five boxes before a step. Part 3 of the v4 review (20 fixes) is still open.
- Keys, ids, saved values and the words the app sends.
- **Inspector** labels (only in test builds) still use the old names.

## Seen, not changed (the same in v5)

- **Summary at phone width:** the date column breaks words ("Novem / ber 2026").
- **Exercise header at 320 px with 200% text:** the Stop button is 14 px too wide for the screen.
- **`PROTOCOL_SPEC_D.md`** is not in this project folder, so it still has the old texts.
