// Runs every tests/*.test.ts with Node's own test runner, once per time zone.
// Works on Windows, macOS and Linux, and in folders whose path has spaces:
// no shell, no quoted globs, paths from fileURLToPath [L0 18, 19].
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'tests');
const only = process.argv.slice(2);
const files = readdirSync(dir)
  .filter((f) => f.endsWith('.test.ts'))
  .filter((f) => only.length === 0 || only.some((o) => f.includes(o)))
  .sort()
  .map((f) => join(dir, f));

const zones = ['Europe/Ljubljana', 'America/New_York'];
for (const tz of zones) {
  console.log(`\n== Tests in time zone ${tz} ==`);
  const r = spawnSync(process.execPath, ['--import', 'tsx', '--test', '--test-reporter=dot', ...files], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, TZ: tz },
  });
  if (r.status !== 0) {
    console.error(`\nTests failed in time zone ${tz}.`);
    process.exit(r.status ?? 1);
  }
}
console.log('\nAll tests passed in ' + zones.join(' and ') + '.');
