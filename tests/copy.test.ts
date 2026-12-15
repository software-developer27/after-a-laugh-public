// Acceptance 6: plain, non-clinical words; no exclamation marks, emoji or percent signs in the content pack.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/data/protocol';
import { INTERNAL_NOTICES } from '../src/data/register';

function strings(v: unknown, path: string, out: [string, string][]) {
  if (typeof v === 'string') out.push([path, v]);
  else if (typeof v === 'function') {
    for (const arg of [0, 1, 2, 3, 4, 5, ...P.TH]) {
      try { strings((v as (a: unknown) => unknown)(arg), `${path}()`, out); } catch { /* not this argument */ }
    }
  } else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${path}[${i}]`, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'url' && k !== 'id') strings(x, `${path}.${k}`, out);
}
const all: [string, string][] = [];
for (const [k, v] of Object.entries(P)) strings(v, k, all);

const BANNED = ['treatment', 'therapy', 'therapeutic', 'patient', 'session', 'phobia', 'disorder', 'symptom', 'diagnosis', 'severity', 'clinical',
  'victim', 'trauma', 'exposure', 'score', 'test', 'cure', 'proven', 'unlock', 'collect', 'streak', 'badge', 'points', 'level', 'complete the set',
  'CBT', 'comeback', 'ladder'];

test('the content pack has plenty of strings to check', () => {
  assert.ok(all.length > 600, String(all.length));
});

test('acceptance 6: no banned words (therapy only in the second entry tick)', () => {
  const hits: string[] = [];
  for (const [path, text] of all) {
    for (const w of BANNED) {
      const re = new RegExp(`\\b${w.replace(/ /g, '\\s+')}\\b`, 'i');
      if (!re.test(text)) continue;
      if (w === 'therapy' && text === 'I understand this is a self-help workbook, not therapy or medical advice.') continue;
      hits.push(`${path}: "${w}" in "${text.slice(0, 80)}"`);
    }
  }
  assert.deepEqual(hits, []);
});

test('acceptance 6: no exclamation mark, emoji or percent sign', () => {
  const bad = all.filter(([, t]) => /[!%]|\p{Extended_Pictographic}/u.test(t)).map(([p, t]) => `${p}: ${t.slice(0, 60)}`);
  assert.deepEqual(bad, []);
});

test('every emergency line starts with "Only in a medical emergency"', () => {
  for (const segs of Object.values(P.EMERGENCY)) assert.ok(segs.map((x) => x.text).join('').startsWith('Only in a medical emergency'));
});

test('internal notices live only in the Inspector register', () => {
  for (const n of INTERNAL_NOTICES) assert.ok(!all.some(([, t]) => t.includes(n)), n);
  assert.ok(!all.some(([, t]) => /not yet reviewed|needs review|\[design choice\]|\[S\d+\]/i.test(t)));
});

test('every TH page ends with the same line and never names a method', () => {
  assert.equal(P.TH_TAIL, "If this doesn't fit you, leave it.");
  for (const p of P.TH) assert.ok(!/self-compassion|restructuring|behaviou?ral|psychoanaly|cognitive/i.test(p.paras.join(' ')), p.id);
});
