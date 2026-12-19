Project: after-the-laugh | Step: language review applied (v5) | Date: 2026-12-19 | Model: Opus 5.5

# Acceptance checklist (spec §14) with results

Build: full version (stages 1 and 2), `VITE_STEPS_BACK=on`. U = unit test (`npm run check`), P = Playwright (`npm run e2e`), M = manual phone check.
Result: **36 pass, 0 fail, 4 partly done** (line 40: the phone checks are for the owner; lines 9, 13 and 36 pass what was tested, but v1 marked them fuller than the checks were, see the notes).

v5 (version 1.5.0) changes screen texts only (language review, `docs/CHANGES_v5.md`) and reruns every line: 120 unit tests in two time zones and 48 browser checks pass. Line 19 now fails if its screen is never reached; before, a changed heading would have skipped its checks.

v4 (version 1.4.0) reran every line after adding anonymous step counts: `npm run check` (120 unit tests, two time zones) and `npm run e2e` (47 browser checks) both pass. Acceptance line 1 (no request outside the origin, no cookies) still passes: the step word goes to the app's own address.

| # | Kind | Result | Where it is checked / note |
|---|---|---|---|
| 1 | P | Pass | acceptance "1.": first aid, daily writing, d2, a card, the kit, Getting back to things: no request outside the origin, no cookies, Notification never called |
| 2 | P | Pass | walkthrough "offline": reload offline opens the app; first aid finished offline |
| 3 | U | Pass | backup.test.ts: first four keys; Replace into an empty app is deep-equal (drafts excluded) |
| 4 | U | Pass | backup.test.ts: malformed, foreign, A/A+/B/C, unknown field, wrong type, newer schema all refused; Merge on a fixture with clashes. Also in the browser (walkthrough "backup") |
| 5 | P | Pass | acceptance "5.": damaged data opens #/recover; raw copy downloads before any reset |
| 6 | U | Pass | copy.test.ts: banned words (therapy only in the second tick), no "!", emoji or "%" |
| 7 | P | Pass | acceptance "7.": Home, Course, shelf, log, summary; B6a/C2a save no total (rules.test.ts R21, flows) |
| 8 | P | Pass | acceptance "8 and 15." and walkthrough "first open" |
| 9 | P | Partly | acceptance "9.": every step of d1 to d5, Close the course, the daily writing, all 23 cards, the kit, a first step and a step check, light at 100% and dark at 200% text size. Light at 200%: seven screens only (fixes "light theme at 200 per cent"). 320 px: acceptance "11. at 320 px". Not checked on a real phone |
| 10 | P | Pass | walkthrough "theme switch": survives reload; forced-Dark screenshot equals device-Dark |
| 11 | P | Pass | acceptance "11. footer": privacy line on every route but the pause; emergency line exactly as R36; unset shows 112, 911 and "Set region" (which opens Settings at the region, also before consent); US line; Europe adds 116 123 on settle and Check first; unset settle is one block |
| 12 | P | Pass | walkthrough "Stop, then …" for both choices: #/settle, never Done |
| 13 | P | Partly | acceptance "13.": eleven buttons, end words, Skip, no slider, skip stored as "skip". One row only from 600 px, not from 360 px (README deviation 6); fixes "N18" checks every width from 320 to 720 px: no sideways scroll, every button at least 44 px |
| 14 | P | Pass | walkthrough "reload during the 20-second pause": same end time after reload; end rating after the pause. Also Pause, reload, and the pause still ends (fixes "U2, O5, N8"; v1 got stuck here) |
| 15 | P | Pass | acceptance "8 and 15." and "15 and 18.": d1 step 1 first; Course opens the tapped part; earlier open part only adds the "Start anyway" message |
| 16 | U | Pass | rules.test.ts R8 |
| 17 | U | Pass | rules.test.ts R10 |
| 18 | P | Pass | acceptance "15 and 18.": Stop → "Just stopping for now" → Home; intro offers Carry on, Shorter version, Skip. Stop is one component on every step, so one step per part type was tested |
| 19 | P | Pass | acceptance "19." (three options, first marked) and rules.test.ts R5 (Skip = mode 1; next screen per mode) |
| 20 | U | Pass | rules.test.ts R18 (all six switches, and back) |
| 21 | U | Pass | rules.test.ts R16 |
| 22 | U | Pass | rules.test.ts R17 (13 events; none on check-in 1 or d1 + 7; later start skips planned dates) |
| 23 | P | Pass | acceptance "23." and shelf.test.ts (passed-over option first) |
| 24 | U | Pass | rules.test.ts R15 |
| 25 | P | Pass | acceptance "25 and 26." and rules.test.ts R19 |
| 26 | P | Pass | acceptance "25 and 26." and rules.test.ts R20 |
| 27 | P | Pass | acceptance "27.": forward inactive until five ticks; Change the step and Skip this step on the screen (rules.test.ts R21). Also: no step without its words (fixes "S6") |
| 28 | U | Pass | rules.test.ts R23, R24, R25 |
| 29 | U | Pass | dates.test.ts and rules.test.ts R6, R7, R16, R17, R18, R22; the whole suite runs in Ljubljana and New York time |
| 30 | U | Pass | ics.test.ts: fields, CRLF, folding at 75 octets, three neutral titles, no topic words |
| 31 | U | Pass | rules.test.ts R30 |
| 32 | U | Pass | rules.test.ts R34 (read-back left, Stop, 24 hours; a step's "If I" and "I expect" stay) |
| 33 | P | Pass | acceptance "33.": no send, share or copy on X17; X15's first sentence not in storage |
| 34 | U | Pass | shelf.test.ts: deterministic, no type twice in a row over 25 picks, "Not for me" types skipped for 14 days. A type can repeat only when nothing else is left (README deviation 8) |
| 35 | P | Pass | acceptance "35.": shown on About, d5 Done and CL Done in a web build with `VITE_SUPPORT_URL` set; hidden in a Play build and when no address is set |
| 36 | P | Partly | acceptance "36." and fixes: keyboard focus ring, focus to h1, a working skip link, one-choice groups as radio groups with arrow keys, body map through its list; axe: no WCAG A/AA violations on 36 routes in light and dark. axe covers part of WCAG only; no screen-reader pass yet (VoiceOver, TalkBack) |
| 37 | U | Pass | rules.test.ts "No rule reads a rating …" |
| 38 | P | Pass | acceptance "38.": no `<img>` anywhere; only the body outline and the icon |
| 39 | U | Pass | `npm run check` passes; tests also run from a folder whose path has spaces; #/inspect lists screens, strings, rules and tags; internal notices only there (copy.test.ts); all 34 presets build valid stores (presets.test.ts) and open in Chrome without errors. With `VITE_INSPECTOR=off` the Inspector and preview mode are left out of the build |
| 40 | M | Partly | Zip checked: no SITE files, no logs, no `node_modules`, no `dist`. **For the owner:** on an iPhone and an Android phone, finish d1 in under 15 minutes, open the .ics files in the calendar, see the Home Screen tip once on the iPhone |

## Review fixes in v2 (step 07)

Four reviews (two ran the code, two read it) were checked one by one; 41 findings held and are fixed, each with a test (`tests/fixes.test.ts`, `e2e/fixes.spec.ts`). Kept as they are, with reasons: the gentle and stuck cards are not shown twice on the same day (R10, R13 say once a day); `focusNext` and `routeOrder` stay separate; a step's place stays with Keep off (it is part of the plan, not free writing); the rating pad's two rows below 600 px (deviation 6).

## Review round 3 (v3)

Three more reviews. Sonnet 5.5 ran the unit tests but not the browser checks. DeepSeek rebuilt the app on Tailwind 4, so its contrast, version and tooling findings were about its own port. One of its findings held: the Course overflow at 200% text, which the anonymous reviewer found too. The anonymous reviewer's findings were each checked against PROTOCOL_SPEC_D and the code. Fixed findings are listed in `docs/CHANGES_v3.md`, each with a test (`tests/round3.test.ts`, `e2e/round3.spec.ts`).
