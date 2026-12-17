// Anonymous step counts (owner decision B; deployment standards "Counting, privacy first").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { at, consented, d1Done, runAt, D1, D2 } from './helpers';
import { giveConsent, setSettings, simulate } from '../src/engine/actions';
import { COUNT_WORDS, countsOn, milestones } from '../src/engine/counts';
import { emptyStore, validateStore } from '../src/storage/schema';
import { ABOUT } from '../src/data/protocol';
import worker, { count } from '../worker/index.js';
import { isWord, WORDS } from '../worker/words.js';

test('each step sends its word once, the first time', () => {
  const s0 = emptyStore('2026-12-14T10:00:00.000+01:00');
  const s1 = giveConsent(s0, at('2026-12-14 10:00'));
  assert.deepEqual(milestones(s0, s1), ['started']);
  const s2 = simulate(s1, 'part:d1', D1(), at('2026-12-14 10:00')).store;
  assert.deepEqual(milestones(s1, s2), ['firstaid']);
  const s3 = runAt(s2, 'part:d1', D1(), '2026-12-15 10:00'); // first aid again
  assert.deepEqual(milestones(s2, s3), []);
  const s4 = runAt(s3, 'part:d2', D2, '2026-12-17 19:00');
  assert.deepEqual(milestones(s3, s4), ['checkin1']);
  const s5 = runAt(s4, 'card:x12', { m3: 'yes' }, '2026-12-18 10:00');
  assert.deepEqual(milestones(s4, s5), ['card']);
  assert.deepEqual(milestones(s5, runAt(s5, 'card:x13', { m3: 'yes' }, '2026-12-19 10:00')), [], 'only the first card');
});

test('nothing is sent while counting is off, or for an import that brings in more than one finished part', () => {
  const off = setSettings(consented(at('2026-12-14 10:00')), { counts: false });
  assert.equal(countsOn(off), false);
  assert.deepEqual(milestones(off, simulate(off, 'part:d1', D1(), at('2026-12-14 10:00')).store), []);
  const fresh = consented(at('2026-12-14 10:00'));
  const imported = runAt(d1Done('2026-12-10'), 'part:d2', D2, '2026-12-13 19:00');
  assert.deepEqual(milestones(fresh, imported), []);
});

test('data from before v4 has no counts field: it loads, and counting is on', () => {
  const s = consented(at('2026-12-14 10:00'));
  delete (s.settings as { counts?: boolean }).counts;
  assert.deepEqual(validateStore(s), []);
  assert.equal(countsOn(s), true);
});

test('the app and the server share one word list, and About explains every word', () => {
  assert.deepEqual([...COUNT_WORDS], [...WORDS]);
  for (const w of WORDS) { assert.ok(isWord(w), w); assert.ok(ABOUT.words[w]?.length > 5, w); }
  for (const bad of ['', 'Started', 'started ', 'x'.repeat(17), 'email', '../x', 'started&ip=1']) assert.equal(isWord(bad), false, bad);
});

function fakeKV() {
  const puts: { key: string; value: string; opts: { expirationTtl: number } }[] = [];
  return { puts, put: async (key: string, value: string, opts: { expirationTtl: number }) => { puts.push({ key, value, opts }); } };
}

test('worker: stores only app:<word>:<time>:<4 characters>, empty, for 400 days', async () => {
  const kv = fakeKV();
  const r = await count(new Request('https://x.test/api/count?e=firstaid', { method: 'POST' }), { COUNTS: kv });
  assert.equal(r.status, 204);
  assert.equal(kv.puts.length, 1);
  assert.match(kv.puts[0].key, /^app:firstaid:\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z:[a-z0-9]{4}$/);
  assert.equal(kv.puts[0].value, '');
  assert.equal(kv.puts[0].opts.expirationTtl, 400 * 86400);
});

test('worker: refuses other methods, unknown words and a missing KV binding; never stores anything else', async () => {
  const kv = fakeKV();
  assert.equal((await count(new Request('https://x.test/api/count?e=firstaid'), { COUNTS: kv })).status, 405);
  assert.equal((await count(new Request('https://x.test/api/count?e=hello', { method: 'POST' }), { COUNTS: kv })).status, 400);
  assert.equal((await count(new Request('https://x.test/api/count', { method: 'POST', body: 'secret' }), { COUNTS: kv })).status, 400);
  assert.equal(kv.puts.length, 0);
  assert.equal((await count(new Request('https://x.test/api/count?e=started', { method: 'POST' }), {})).status, 503);
});

test('worker: other addresses go to the built files; unknown /api/ addresses are 404', async () => {
  const seen: string[] = [];
  const env = { COUNTS: fakeKV(), ASSETS: { fetch: async (q: Request) => { seen.push(new URL(q.url).pathname); return new Response('page'); } } };
  assert.equal(await (await worker.fetch(new Request('https://x.test/'), env)).text(), 'page');
  assert.equal((await worker.fetch(new Request('https://x.test/api/stats'), env)).status, 404);
  assert.deepEqual(seen, ['/']);
});
