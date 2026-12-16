Project: after-the-laugh | Step: 07 (review round 3, v3) | Date: 2026-12-16 | Model: Opus 5.5

# After the Laugh (app), version D

A short, private workbook for adults who still feel the sting after being laughed at. Offline PWA, no backend, no accounts, no analytics. Built from `PROTOCOL_SPEC_D.md` (version D, "A+ with choices"), full version including build stage 2 ("Getting back to things", called Steps back in the spec).

Stack: Vite 7, React 19, TypeScript (strict), Tailwind 3.4, vite-plugin-pwa (generateSW), HashRouter. Node 20 or newer.

## Run, check, deploy

```bash
npm install
npm run dev        # http://localhost:5173
npm run check      # typecheck + unit tests (twice: Europe/Ljubljana and America/New_York) + production build
npm run e2e        # Playwright browser checks against the build (run `npm run build` first)
```

Browser checks need a Chromium. Either run `npx playwright install chromium` once, or point to an installed Chrome: `CHROME_PATH=/path/to/chrome npm run e2e`. The checks start `npm run preview` on port 4173 by themselves.

`npm run icons` redraws the PNG icons from `public/icon.svg` (same Chromium rule).

**Deploy (Cloudflare Pages through GitHub, as in Project 0):** build command `npm run build`, output folder `dist`, Node 20+. HashRouter needs no redirect rules. Set the build flags below as Pages environment variables.

### Build flags (`.env`)

| Flag | Values | Default | Effect |
|---|---|---|---|
| `VITE_STEPS_BACK` | `on` / `off` | `on` | `off` = build stage 1: hides every "Getting back to things" screen, row, card, offer and About sentence |
| `VITE_DISTRIBUTION` | `web` / `play` | `web` | `play` removes "Support this work" |
| `VITE_SUPPORT_URL` | an `https://` address | empty | The checkout page for "Support this work". While empty, the link is hidden everywhere |
| `VITE_INSPECTOR` | `on` / `off` | `on` | `off` = public release: no `#/inspect` and no preview mode (`?mode=preview` is ignored). The Inspector code and presets are left out of the bundle. **Set `off` for the public build** |

## How the code is organised

```
src/data/protocol.ts        ALL app copy, exercises as step lists, cards, TH pages, help numbers, sources, media records
src/data/protocol.types.ts  step kinds: read, write, choose, rating, pause, keep, plan, tapArea, custom
src/data/register.ts        Inspector data only: rules with their tests, element register (§15), internal notices
src/engine/                 pure logic, clock injected (Env): dates, flows (which steps a sitting has), actions
                            (every store change), home (H1 to H12), schedule (R6, R7), shelf (R27), ics, backup, guards
src/storage/                the only code that touches localStorage: schema + strict validator, upgrade(), load/save
src/state/app.tsx           React store; saves 500 ms after the last change and when the page hides
src/preview/presets.ts      the 34 preview presets, built by walking real sittings at earlier dates
src/ui/                     screens, the practice-screen runner (ui/run), components (ui/kit.tsx), Inspector
tests/                      unit tests (Node test runner via scripts/run-tests.mjs)
e2e/                        Playwright: walkthrough.spec.ts (step 06 list), acceptance.spec.ts (spec §14 P lines),
                            fixes.spec.ts (step 07 review fixes), round3.spec.ts (review round 3)
```

**A new app changes `protocol.ts`, `register.ts`, the icon and the accent colour**, and adapts `engine/flows.ts` where its course differs. Everything else is meant to be reused (this app is the starter for the next project).

How a sitting works: `buildSteps(ctx, store, answers)` returns the step list for a part, card, the kit, the daily writing, Close the course or a Getting-back step. The draft (`store.drafts[ctx]`) holds the step index and answers; `commitStep` saves what a step decides when the person moves on; `finishSitting` closes it. Facts that would change mid-sitting (first time, offers) are frozen into `_` answers at the start, so steps never disappear under the person.

**Preview mode:** `?mode=preview&preset=<name>&speed=<n>#/route` opens any screen in a chosen state without touching real data (`speed` scales the 20-second pause and the 12- and 24-hour windows; it works only in preview mode). **Inspector:** `#/inspect` lists every screen with preview links, all presets, every rule with its test, the element register with the live design-choice count, every string with its element's tags and `[needs review]` marks, media licences and internal notices.

## Checks

- `npm run check`: 113 unit tests, run in two time zones, including a test for every rule R1 to R41 (DST, time-zone change, month and year ends, midnight), copy rules (banned words, no "!", emoji or "%"), backup round-trip and merge, damaged data, all 34 presets, and one regression test per review finding (`tests/fixes.test.ts`, `tests/round3.test.ts`).
- `npm run e2e`: 43 browser checks. The step 06 walk-through (first open, safety screen, a full first aid with ratings, Stop with "I feel unwell" and with "It stirred up too much", backup export and import, theme switch, reload during the pause, offline reload), the P lines of the acceptance checklist, and the review fixes: skip link, rating row from 320 to 720 px, radio groups by keyboard, blocked and full storage, two open copies, Pause then reload during the 20-second pause, a step that needs its words, light at 200% text, and axe (WCAG A and AA) on 36 routes in light and dark. Round 3 (`e2e/round3.spec.ts`): a blank `#/write`, the closed course, R29 by address, 44 px tap areas on links, the plan time hint, TH8 with its question, and unsaved typing when another copy saves.
- Results line by line: `docs/ACCEPTANCE.md`.

## Deviations from the spec

Owner decisions on 2026-12-14:
1. **Built without a starter app** (none was available). Engine, storage, Inspector and preview were written new; the Project 0 lessons that touch code are covered by tests instead of inherited.
2. **TH1 to TH8 texts were written in the build.** The spec takes them from an approved blueprint text that was not available (BLUEPRINTS_V1 has the older psychoanalytic pages, not used). Each follows TH0: "One way of looking at it.", one idea from the studied methods in plain words, no method names, the spec's question, and "If this doesn't fit you, leave it." Facts are limited to ones the spec already states.
3. **Stage 2 built now and on by default**, without waiting for the psychologist (owner). The review stays a release blocker (§13).
4. **Plainer names** (checkpoint 2): "Something for in between" → "Short cards" (Home's suggestion now shows the card's length and one line); "Three seats" → "Three viewpoints" (prompts say "Your view"); "Line lab" → "Practise what to say"; "Steps back" → "Getting back to things" (in everyday English "stepping back" means pulling away); its offer button reads "Yes, add it"; "close Steps back" → "close this part". Internal IDs and the spec's element names are unchanged.

Builder choices (safer option, RULES_CORE §7.8):
5. **Data model:** `drafts` (one per sitting) instead of one `draft`, so a card or the kit cannot overwrite a part left open; `seen` (first-time flags); `lastRoute`; drafts also hold `startedAt`, `status` and `pauseHeldMs`. Drafts are never in backups.
6. **RatingPad:** two rows (0–5, 6–10) below 600 px. The spec asks for one row from 360 px, but eleven 44 px buttons with their gaps and the page margins need 596 px (v1 switched at 520 px and scrolled sideways between 520 and 595 px).
7. **Home:** stuck help (H6) is checked before "Carry on" (H4), otherwise it could never show; H7 needs a date, so after Close the course without follow-ups Home shows H11; a part with a date in mode 3 behaves as in modes 1 and 2; "Start check-in 1" opens the part's step card first (it holds "a few quiet minutes somewhere private", the options and the shorter version). Gentle return also offers the shorter version (N1).
8. **Surprise me:** unopened cards first (passed-over options first), then opened cards from the least recent. The type rules apply to the whole list, so a type repeats only when nothing else is left (checklist 34 says "never repeats"; R27 allows it when nothing else remains).
9. **Copy added where the spec has none** (all in `protocol.ts`): the "Next: …" labels of every step; last-step buttons ("Finish first aid", "Finish this card", "Save the step"); headings "Your letter", "Your fairer view", "A moment to notice", "One more question", "Safe by design", "Compare", "Your next step"; read-back intros for X19 ("Here is what later you wrote.") and X22 ("Your three things."); "Plan another step (about 4 minutes)"; "The daily writing is stopped." (undo bar); "Kept on this device." / "Deleted." (X17); X17 "Pick one sentence." / "Make it a calm line, in your words."; the character counter past 4,500.
10. **Emergency lines:** in "call or text 988", "text" is an `sms:` link and "988" a `tel:` link, so the words stay exact.
11. **"Support this work"** stays hidden until `VITE_SUPPORT_URL` is set (no dead link).
12. **Steps:** ~~"Skip this step" on the five ticks ends the sitting ("That's all for this part for now…")~~ reversed in v2: it now follows C4, "Skipped. Plan another step, or close this part?", and the part stays open. "Close this part" after "Nothing has changed" closes Getting back to things; X22's calendar entry uses the neutral title "Small step"; file names are `writing-time-YYYY-MM-DD.ics` and `small-step-YYYY-MM-DD.ics`.
13. **Writing:** X22 and the kit's "Your words" (when nothing was kept) end with Keep or Delete, as "where there is writing" asks; X17's "Keep it on this device" is hidden with Keep off.
14. **Do it again:** d1 again skips GO and its plan step (GO is asked once, R5); a part done again does not re-plan a part that is already done.
15. **The 20-second pause** holds its remaining time while paused and continues after "Carry on".
16. **Merge:** lists without ids (line lab, body map, stops, …) are joined without duplicates. "Newer wins" compares instants, so two devices in different time zones merge correctly.

Owner decisions on 2026-12-15 (step 07 fix round, v2):
17. **Regions: Not set, Europe, US.** Slovenia is removed (one European line covers it); data saved with Slovenia loads as Europe, on open and on import. Check first's crisis lines no longer start with "Only": Europe "If you might act on these thoughts, call 112 now. To talk to someone: 116 123 works in many European countries, or call your doctor."; US "…call 911 now, or call or text 988."; Not set shows both. Stop and settle: Europe adds 116 123 and "your doctor"; Not set is one compact block with 112, 911, 116 123 and 988. 116 123 is the EU emotional-support number: available in most EU countries, not all, hence "many". Entry has an optional region choice.
18. **`VITE_INSPECTOR` build flag** (default `on`, set `off` for the public build).
19. **TH8**, third paragraph: "Or take the thought check instead. Either way is a good one."

Builder choices in v2:
20. **One-choice groups are radio groups** (`role="radio"`, `aria-checked`, one tab stop). Arrow keys move focus but do not choose, because some choices open the next screen; Space or Enter chooses.
21. **Settings opens before consent**, showing only colours and region, so "Set region" in the footer of Welcome and Entry works. The rest of Settings needs the workbook started.
22. **Undo puts back only what it undid** (the daily writing's mode, or a skipped part), not a copy of all data, so a save from another tab in those 10 seconds is kept.
23. **Two open copies** (two tabs, or a tab and the installed app): when one saves, the other takes over the saved data and says "This workbook is open somewhere else. This copy was updated." A copy whose last save failed never takes over, so its unsaved notes are not lost.
24. **A step needs its words**: "Save the step" stays inactive while "If I…" is empty; a quiet "Skip this step" ends the sitting the same way as on the five ticks.
25. **Opening Getting back to things from Course changes nothing**; the part opens again only when a new step is saved. A closed part with three steps is shown, not offered.

Builder choices in v3 (review round 3):
26. **A daily writing is never deleted by the clock.** One left open on an earlier day is not offered as "Carry on"; one still in progress comes back through R10 "Pick up where you left off?". It goes only when daily writing ends (another mode, or the course closed). v2 deleted it at midnight, even while someone was typing.
27. **Two open copies, refined:** if the other copy saves while this one has typing not yet saved, this copy keeps its newer drafts on top of the other copy's data and saves the result, so neither loses writing.
28. **Undo is three-way:** a field goes back only if the skip or the mode change changed it and nothing changed it since.
29. **Plain links** (emergency numbers, "Set region", "Change", "Who should check first") have 12 px above and below, a tap area of about 44 px. Inside a sentence this does not move the lines.
30. **Dark theme:** focus rings and the selected border use a lighter teal (`--ring`, #5FB0AC), at least 3:1 against every neighbouring colour. Buttons keep the old teal so white text stays at 4.6:1.
31. **R8 "today"** compares where the device is now: a part counts as finished today when its moment falls on today's date here (spec §5 intro). Other dates stay the date where the person was.
32. **Two optional fields**, so v2 data and backups still load: `drafts[*].editedAt` (R34 counts 24 hours from the last edit, not from moving between screens) and `cards[*].doneOn` (every day a card was finished, for R30 practice days).
33. **R15:** a TH page offered and skipped is not offered again in a later part ("no page offered twice"). **R28:** the TH8 link after "Not for me" on the letter also appears in the daily writing and X24, and shows the page's question.

## Known limitations

- Phone checks (checklist line 40: iPhone and Android, .ics in the calendar, the Home Screen tip) cannot be done in this build environment.
- The Home Screen tip detects iPhone and iPad Safari from the user agent.
- The 200% text check runs on every step in dark, and on seven screens in light (layout does not depend on the theme).
- axe finds about half of WCAG problems. No screen-reader pass (VoiceOver, TalkBack) has been done yet.
- With `VITE_INSPECTOR=on` the bundle includes the Inspector and presets (about 145 KB gzipped in total). The public build should use `off`.
- Anonymous step counts (owner decision B) are not built yet: they wait for the counting standard ("Free web apps: deployment lessons", appendix "Counting, privacy first") so they match the earlier app.

## Open items (before release, spec §13)

- Psychologist review of all content and safety screens, especially TH1 to TH8 (new text), Getting back to things (scope note, examples, helper list, five ticks, compare) and B6.
- Region-specific help routes on About are generic and `[unverified]`; recheck every emergency and crisis number before each release (checked 2026-12-08 per spec; 116 123 checked on europa.eu 2026-12-15).
- Build the public release with `VITE_INSPECTOR=off`.
- The backup reminder can show on Home while a sitting is left open. R30 says "never during any sitting"; this build reads that as the sitting screens, where it never shows. Hiding it whenever a draft exists could hold it back for weeks.
- The emergency line follows R36 (owner decision 2026-12-09), not "every screen except practice". The Stop question has none; its "I feel unwell" leads to the settle screen with the numbers.
- PROTOCOL_SPEC_D.md still describes Slovenia, the one-row rating pad from 360 px and the old crisis lines. The owner decisions are in this README; the spec should be brought in line before the next build.
- EU and US lawyer review of the claims; "based on" wording against the final copy.
- Set `VITE_SUPPORT_URL` when the checkout exists; check Play's rule before a Play build with the link.
- LANGUAGE_AND_SAFETY §4.5 should be updated to the owner's emergency-line placement (spec conflict 2).
