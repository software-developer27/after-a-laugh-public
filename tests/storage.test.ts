import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clearFrom, loadFrom, memoryKV, saveTo } from '../src/storage/storage';
import { STORAGE_KEY } from '../src/storage/schema';
import { upgrade } from '../src/storage/upgrade';
import { d1Done } from './helpers';

const NOW = '2026-12-14T10:00:00.000+01:00';

test('R41 corrupt JSON, wrong version and bad fields are reported as damaged, with the raw copy', () => {
  for (const raw of ['{oops', JSON.stringify({ schemaVersion: 7 }), JSON.stringify({ schemaVersion: 1, app: 'after-the-laugh' })]) {
    const r = loadFrom(memoryKV({ [STORAGE_KEY]: raw }), NOW);
    assert.equal(r.status, 'damaged');
    assert.equal((r as { raw: string }).raw, raw, 'raw copy kept for download');
  }
});

test('storage round-trip, empty start and clear', () => {
  const kv = memoryKV();
  const first = loadFrom(kv, NOW);
  assert.equal(first.status, 'ok');
  assert.equal((first as { fresh: boolean }).fresh, true);
  const s = d1Done('2026-12-14');
  saveTo(kv, s);
  const back = loadFrom(kv, NOW);
  assert.equal(back.status, 'ok');
  assert.deepEqual((back as { store: unknown }).store, s);
  clearFrom(kv);
  assert.equal((loadFrom(kv, NOW) as { fresh: boolean }).fresh, true);
});

test('upgrade(from) exists and is tested with a v1 fixture', () => {
  const s = d1Done('2026-12-14') as unknown as Record<string, unknown>;
  assert.deepEqual(upgrade(s, 1), s);
  assert.equal(upgrade(s, 0), null);
  assert.equal(upgrade(s, 2), null);
});
