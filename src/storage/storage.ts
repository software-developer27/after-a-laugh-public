// The only code that touches localStorage [rule EP §2]. Preview mode never writes to the real key.
import { STORAGE_KEY, validateStore, emptyStore, normalize, SCHEMA_VERSION, type Store } from './schema';
import { upgrade } from './upgrade';

export type Loaded = { status: 'ok'; store: Store; fresh: boolean } | { status: 'damaged'; raw: string; errors: string[] };

export interface KV { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

export function loadFrom(kv: KV, nowIso: string): Loaded {
  let raw: string | null;
  try { raw = kv.getItem(STORAGE_KEY); } catch { raw = null; }
  if (raw === null) return { status: 'ok', store: emptyStore(nowIso), fresh: true };
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return { status: 'damaged', raw, errors: ['not JSON'] }; }
  const o = v as Record<string, unknown>;
  if (typeof o !== 'object' || o === null || typeof o.schemaVersion !== 'number' || o.schemaVersion > SCHEMA_VERSION) {
    return { status: 'damaged', raw, errors: ['unknown version'] };
  }
  const up = upgrade(o, o.schemaVersion as number);
  if (!up) return { status: 'damaged', raw, errors: ['cannot upgrade'] };
  const errors = validateStore(up);
  if (errors.length) return { status: 'damaged', raw, errors };
  return { status: 'ok', store: normalize(up as unknown as Store), fresh: false };
}

export function saveTo(kv: KV, s: Store): boolean {
  try { kv.setItem(STORAGE_KEY, JSON.stringify(s)); return true; } catch { return false; }
}

export function clearFrom(kv: KV): void {
  try { kv.removeItem(STORAGE_KEY); } catch { /* nothing to do */ }
}

/** In-memory storage for preview mode and tests. */
export function memoryKV(init: Record<string, string> = {}): KV {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } };
}
