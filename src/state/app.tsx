// The React store: one Store object, saved 500 ms after the last change (and at once when the page hides).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Store } from '../storage/schema';
import { clearFrom, loadFrom, memoryKV, saveTo, type KV } from '../storage/storage';
import { isoLocal, localDate } from '../engine/dates';
import { defaultUuid, type Env } from '../engine/env';
import { COUNTS, FLAGS, INSPECTOR } from '../config';
import { milestones } from '../engine/counts';
import { PRESETS } from '../preview/presets';
import { dropStaleDaily, purgeOldWriting } from '../engine/actions';
import { STORAGE_KEY, normalize, validateStore } from '../storage/schema';
import { keepNewerDrafts } from '../engine/copies';
import type { Device } from '../engine/home';

export interface Boot {
  preview: boolean; preset: string | null; speed: number;
  kv: KV; status: 'ok' | 'damaged'; store: Store; raw: string | null; route: string | null;
  /** True when the browser's storage could not be opened and the app runs from memory (review U1, O2, N3). */
  memoryOnly: boolean;
}

export function boot(): Boot {
  const q = new URLSearchParams(location.search);
  const preview = INSPECTOR && q.get('mode') === 'preview';
  const speed = preview ? Math.max(0.01, Number(q.get('speed')) || 1) : 1;
  const preset = preview ? q.get('preset') : null;
  const now = new Date();
  if (preview) {
    const kv = memoryKV();
    const b = preset && PRESETS[preset] ? PRESETS[preset](now, FLAGS) : PRESETS.fresh(now, FLAGS);
    if (b === 'damaged') {
      kv.setItem('after-the-laugh/v1', '{"schemaVersion":1,"app":"after-the-laugh","broken":');
      const l = loadFrom(kv, isoLocal(now));
      return { preview, preset, speed, kv, status: 'damaged', store: (PRESETS.fresh(now, FLAGS) as { store: Store }).store, raw: l.status === 'damaged' ? l.raw : null, route: '#/recover', memoryOnly: false };
    }
    return { preview, preset, speed, kv, status: 'ok', store: b.store, raw: null, route: b.route ?? null, memoryOnly: false };
  }
  let memoryOnly = false;
  const kv: KV = (() => { try { localStorage.getItem('x'); return localStorage; } catch { memoryOnly = true; return memoryKV(); } })();
  const l = loadFrom(kv, isoLocal(now));
  if (l.status === 'damaged') return { preview, preset, speed, kv, status: 'damaged', store: (PRESETS.fresh(now, FLAGS) as { store: Store }).store, raw: l.raw, route: null, memoryOnly };
  return { preview, preset, speed, kv, status: 'ok', store: l.store, raw: null, route: null, memoryOnly };
}

interface Ctx {
  store: Store;
  update: (f: (s: Store, e: Env) => Store) => Store;
  env: () => Env;
  damaged: boolean; raw: string | null; boot: Boot; device: Device;
  resetDamaged: () => void;
  flush: () => void;
  /** Saving failed (or storage is memory only): show the notice until a save succeeds. */
  saveFailed: boolean;
  /** Another open copy wrote newer data and this copy took it over. */
  updatedElsewhere: boolean;
  dismissElsewhere: () => void;
  /** Changes when the day changes or the app is shown again. */
  clock: number;
}
const AppCtx = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error('AppProvider missing');
  return c;
}

function detectDevice(): Device {
  const ua = navigator.userAgent;
  const ios = /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  const standalone = (navigator as unknown as { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches;
  return { iosSafari: ios && safari, standalone };
}

export function AppProvider({ b, children }: { b: Boot; children: ReactNode }) {
  const [store, setStore] = useState<Store>(b.store);
  const [damaged, setDamaged] = useState(b.status === 'damaged');
  const [saveFailed, setSaveFailed] = useState(b.memoryOnly && !b.preview);
  const failedRef = useRef(false); // this copy holds data storage does not have: never overwrite it from storage
  const [updatedElsewhere, setUpdatedElsewhere] = useState(false);
  const ref = useRef(store);
  const timer = useRef<number | null>(null);
  const lastSaved = useRef(0);
  // Bumped when the date changes or the app comes back into view, so Home and Course redraw for the new day (review round 3, Sonnet 5).
  const [clock, setClock] = useState(0);
  const day = useRef(localDate(new Date()));
  const env = useCallback((): Env => ({ now: new Date(), flags: FLAGS, speed: b.speed, uuid: defaultUuid }), [b.speed]);
  const device = useMemo(detectDevice, []);

  const flush = useCallback(() => {
    if (timer.current !== null) { clearTimeout(timer.current); timer.current = null; }
    if (damaged) return;
    const ok = saveTo(b.kv, ref.current);
    if (ok) lastSaved.current = Date.now();
    failedRef.current = !ok;
    setSaveFailed((b.memoryOnly && !b.preview) || !ok);
  }, [b.kv, b.memoryOnly, b.preview, damaged]);

  const update = useCallback((f: (s: Store, e: Env) => Store) => {
    const next = f(ref.current, env());
    if (next !== ref.current) {
      // Anonymous step counts: one word per step reached for the first time. No body, no cookie, no ID.
      if (COUNTS && !b.preview && !import.meta.env.DEV) {
        for (const w of milestones(ref.current, next)) { try { navigator.sendBeacon?.(`./api/count?e=${w}`); } catch { /* never block the app */ } }
      }
      ref.current = next;
      setStore(next);
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = window.setTimeout(flush, 500);
    }
    return next;
  }, [env, flush, b.preview]);

  useEffect(() => {
    const onHide = () => flush();
    // Hidden: save now. Visible again: read storage, in case another copy saved while this one was asleep (review N15).
    const onVis = () => {
      if (document.visibilityState === 'hidden') { flush(); return; }
      setClock((c) => c + 1);
      try { adopt(b.kv.getItem(STORAGE_KEY)); } catch { /* storage blocked: the notice already shows */ }
    };
    addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onVis);
    // R34: with Keep off, writing older than 24 hours leaves the drafts. A daily writing from an earlier day goes too.
    const tidy = () => {
      update((s, e) => dropStaleDaily(purgeOldWriting(s, e), e));
      const d = localDate(new Date());
      if (d !== day.current) { day.current = d; setClock((c) => c + 1); }
    };
    tidy();
    const iv = window.setInterval(tidy, 60_000);
    // Two open copies (two tabs, or a tab and the installed app) share storage: take over what the other wrote (review O1, N15).
    function adopt(raw: string | null) {
      if (!raw || b.preview || failedRef.current) return;
      try {
        const v = JSON.parse(raw);
        if (validateStore(v).length || JSON.stringify(v) === JSON.stringify(ref.current)) return;
        const theirs = normalize(v as Store);
        // Edits here still waiting to be saved are kept on top of the other copy's data, then saved (review round 3, unknown 1).
        const pending = timer.current !== null;
        const r = pending ? keepNewerDrafts(theirs, ref.current, lastSaved.current) : { store: theirs, kept: false };
        ref.current = r.store;
        setStore(r.store);
        setUpdatedElsewhere(true);
        if (pending) { if (timer.current !== null) clearTimeout(timer.current); timer.current = window.setTimeout(flush, 500); }
      } catch { /* not ours to fix here */ }
    }
    const onStorage = (ev: StorageEvent) => { if (ev.key === STORAGE_KEY) adopt(ev.newValue); };
    addEventListener('storage', onStorage);
    return () => { removeEventListener('pagehide', onHide); document.removeEventListener('visibilitychange', onVis); removeEventListener('storage', onStorage); clearInterval(iv); };
  }, [flush, update]);

  const resetDamaged = useCallback(() => {
    clearFrom(b.kv);
    const fresh = loadFrom(b.kv, isoLocal(new Date()));
    if (fresh.status === 'ok') { ref.current = fresh.store; setStore(fresh.store); }
    setDamaged(false);
  }, [b.kv]);

  const dismissElsewhere = useCallback(() => setUpdatedElsewhere(false), []);
  const value = useMemo(() => ({ store, update, env, damaged, raw: b.raw, boot: b, device, resetDamaged, flush, saveFailed, updatedElsewhere, dismissElsewhere, clock }),
    [store, update, env, damaged, b, device, resetDamaged, flush, saveFailed, updatedElsewhere, dismissElsewhere, clock]);
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

/** Keep `?mode=preview...` when moving around in preview mode (HashRouter keeps the search part anyway). */
export function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
