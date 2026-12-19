Project: after-the-laugh | Step: language review applied (v5) | Date: 2026-12-19 | Model: Opus 5.5

# What changed from v4 to v5 (version 1.5.0)

Only the language changed, plus the small code changes it needs. No new features. Saved data and backups from v1 to v4 load as before. 120 unit tests pass in two time zones, and 48 browser checks pass.

## Applied from the language review (`LANGUAGE_FIXES_v4.md`)

- **Part 1:** all 155 fixes.
- **Part 2:** all 96 fixes, groups F to L:
  - "First aid" is now "First part".
  - "The kit" is now "If it stings again" everywhere, and "the shelf" is gone.
  - "Your line" is now "What you can say".
  - "How you're going on" is now "Your plan".
  - "Close the course" is now "End the course".
  - "Anonymous step counts" is now "Anonymous usage statistics".
- **Code changes** from part 4, and the test texts from part 5.
- **`docs/WORDING.md`** (new): which words to use, and which not.

Keys, ids, saved values and the words the app sends (`firstaid`, `closed` and so on) are unchanged.

## Not applied

- **Part 3** (20 fixes: safety screens and research facts). The file says "Part 3 approved: no". These screens still have the v4 text: Check first, Stop, Settle, the crisis lines, and the answers in Myth or fact.

## Added while applying it

- **Your log:** if someone leaves "I expect" empty, the app no longer asks how sure they are. Your log would still have shown that rating as "skipped", so the line is now left out. New browser check in `e2e/fixes.spec.ts`.
- **Browser check 19** looked for the old heading "How would you like to go on?". With the new heading it would have passed without checking anything. It now uses the new heading and fails if the screen never appears.

## Checked

- Every "Now" text was found at its key, and no other text in `protocol.ts` changed.
- All parts, cards and tools were opened at 320 px: no sideways scroll, no empty quotes, no unfilled blanks.

## Seen, not changed

- **Summary at phone width:** the date column breaks words ("Novemb / er 2026"). v4 did the same.
- **Course after all five parts are done:** it still offers "End the course for now", while Home says "You've finished the course."
- **Your log** still says "Not logged yet" for a step without an answer. "Log it now" became "Say how it went", so this could become "No answer yet".
- **`PROTOCOL_SPEC_D.md`** is not in this project folder, so it still has the old texts.
- **Inspector** labels (only in test builds) still use the old names.
