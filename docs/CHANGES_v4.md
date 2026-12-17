Project: after-the-laugh | Step: 07 (step counts and Cloudflare, v4) | Date: 2026-12-17 | Model: Opus 5.5

# What changed from v3 to v4 (version 1.4.0)

This version follows "Free web apps: deployment lessons", appendix "Deployment standards". 120 unit tests pass in two time zones, and 47 browser checks pass.

## Anonymous step counts (owner decision B)

- **The words.** The first time someone reaches a step, the app sends one word:
  - `started`, `firstaid`, `checkin1`, `checkin2`, `followup1`, `followup2`
  - `closed`, `daily`, `card`, `steps`
- **How it is sent.** A POST to the app's own `/api/count`, with no body, no cookie and no ID.
- **What the server keeps.** Only the word and the time, for 400 days. No IP address.
- **The first screen** says "Anonymous step counts: on. Nothing you enter leaves this device. Turn off".
- **Settings** has a switch, also before the workbook is started.
- **About** lists every word in plain words, and its privacy paragraph now says what is sent and what is kept.
- **Nothing is sent:**
  - when counting is off;
  - in preview mode;
  - in `npm run dev`;
  - for an import that brings in more than one finished part.
- **New files:**
  - `src/engine/counts.ts`: works out which steps were reached; pure and tested.
  - `worker/words.js`: the one word list, shared by the app and the server.
  - `worker/index.js`: the server side.
- **New build flag:** `VITE_COUNTS` (on by default).
- **Saved data:** `settings.counts` is optional, so data and backups from v1 to v3 load, with counting on.

## Cloudflare Workers

- **`wrangler.jsonc`** (new):
  - name `afterlaugh`;
  - the built files as `ASSETS`;
  - the KV list as `COUNTS`, with a placeholder ID for you to replace.
- **`public/_headers`** (new): basic security headers.
- **`npm run deploy:check`**: a dry run that shows what Cloudflare will publish. It lists 2 bindings, `ASSETS` and `COUNTS`.
- **`.env` now holds the public settings**, with `VITE_INSPECTOR=off`, because every commit to `main` is published. For a test build, run `VITE_INSPECTOR=on npm run build`.
- **The README's Deploy section** gives every step and the checks that prove it worked.
