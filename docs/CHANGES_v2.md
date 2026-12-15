Project: after-the-laugh | Step: 07 (fix round, v2) | Date: 2026-12-15 | Model: Opus 5.5

# What changed from v1 to v2

Four reviews were checked one by one. Codes: S = Spark, U = anonymous reviewer, O = Opus, N = Sonnet, with each reviewer's own finding number. Where several reviewers found the same thing, all codes are given. Every fix has a test: unit tests in `tests/fixes.test.ts`, browser checks in `e2e/fixes.spec.ts`.

## Owner decisions

- **Regions (decision A).** Not set / Europe / US; Slovenia removed, and saved Slovenia data is read as Europe (on open and on import). New crisis lines on Check first, without "Only". A compact settle block for Not set. 116 123 for Europe ("works in many European countries"). Optional region choice on Entry. See README deviation 17.
- **Inspector flag (decision C).** `VITE_INSPECTOR`, on by default. Set it off for the public build: no `#/inspect`, no preview mode, and the Inspector code is left out.
- **TH8** third paragraph reworded.
- **Not built yet:** anonymous step counts (decision B). This waits for the counting standard.

## Data safety

- If saving fails, or storage is blocked, a notice shows on every screen with "Export a backup". Before v2 this failed silently. (U1, O2, N3)
- **Two open copies** (two tabs, or a tab and the installed app). The other copy takes over what one saves, and says so. Storage is also read again when the app comes back into view. A copy whose last save failed never takes over. (O1, N15)
- **Error page.** A screen that breaks shows a calm page (Home, Export a backup, Reload) instead of a blank one. (O3, N2)
- **Recover.** "Start fresh" now asks once before deleting. (N19)
- **Import.**
  - Impossible step data is refused: more than three steps, wrong numbers, closed with no date, active with no steps. (O14, S10)
  - Replace keeps only the drafts that fit the imported data. (N12)
- **Merge.** "Newer wins" now compares moments in time, not the text of the time, so two time zones merge correctly. (U10, O13)
- **Undo** puts back only what it undid. (O16, N21)
- **Backups** carry their own export time. (N20)

## Writing and privacy (R34)

- With Keep off, "something else" and own-words fields are no longer stored, and they go on Stop. (S4, N16)
- The harshest sentence (X15) and the warm-up writing go on Stop, also with Keep on. (O8)

## Sittings

- **The 20-second pause** ends after Pause, a reload or Leave open. In v1 it could get stuck. (U2, O5, N8)
- **Doing a finished part again, then Stop**, keeps the part finished. A finished part cannot be skipped. (N1)
- **"How would you like to go on?"** is asked after first aid was skipped and then done. (N23)
- **Answering M3 or GO again after Back** replaces the earlier answer instead of adding a second. (O12, N22)
- **The daily writing's focus** moves on only when a writing is finished. (S5)
- **A daily writing left open on an earlier day** is no longer offered as "Carry on". (O6)
- **Practise what to say.** "Next scene" shows only when a scene follows (the shorter version has one). A saved calm line keeps its scene. (O18)
- **The sentence picker (X17)** no longer uses a pattern that older iPhone Safari cannot read. On those phones, v1 would not load at all. (U6)
- **Then and now (X18)** shows finished and skipped parts in time order, never the part in progress. (N9, S8)
- **The part screen** shows a skipped rating as "skipped". (O19)

## Plans and dates

- **Switching to daily writing** plans the next part, and never re-dates or adds a calendar event for a finished part. (U3, O4, N11)
- **The plan screen**
  - checks its address;
  - returns to where it was opened from, or to Course;
  - hides the date when nothing is left to date. (U3, O4)
- **Follow-up dates** from Close the course are never in the past. "Keep these dates" shows only when both are still ahead. (N10)
- **After "No follow-ups"**, check-in 2 no longer asks for follow-up dates. (S2)

## Getting back to things (Steps back)

- **A step needs its words.** Forward waits for "If I…", and a quiet "Skip this step" is there instead. (S6)
- **"Skip this step" on the five ticks** shows "Skipped. Plan another step, or close this part?", as in C4. The part stays open. (O17, N14)
- **"Change the step"**
  - no longer pre-ticks the five ticks; (O7)
  - left half-done, no longer hides the step card on Home. (S1, U5, N7)
- **"This step keeps not happening"** stays on offer until one of its three choices is taken. (U8, O15)
- **Course**
  - Opening Getting back to things from Course changes nothing. (O9)
  - A closed part with three steps is shown, not offered.
- **"Not now"** on the scope screen leaves nothing behind and goes Home. (N13)

## Home and navigation

- Course and Your log stay on Home after first aid was skipped. (U4, O10)
- "Set region" opens Settings at the region choice, also before consent. Home's "Getting back to things" link opens Course at that row. (U14)

## Accessibility and layout

- **The skip link** works. With the hash router, v1's link went to "Page not found". (U12)
- **One-choice groups** are radio groups with one tab stop and arrow keys. This covers choices, ratings, How you're going on, colours and region, and the X22 outcome. (U13, N17)
- **The rating row** never scrolls sideways. It is one row only from 600 px. (N18)
- **More checks:**
  - light theme at 200% text;
  - axe on 36 routes, up from 18;
  - the rating row at every width from 320 to 720 px.

## Inspector

- Shows every string, not the first 400.
- The body map's media record points to the right file.

## Left as they are

- The gentle and stuck cards are not shown twice on the same day (R10, R13).
- `focusNext` and `routeOrder` stay separate.
- A step's place stays with Keep off, because it is part of the plan, not free writing.
- The rating pad keeps two rows below 600 px.
