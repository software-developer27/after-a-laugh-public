// Settings (§9.8): colours, region, keep what I write, how you're going on, dates, backup, delete everything.
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { COUNTS } from '../../config';
import { countsOn } from '../../engine/counts';
import { MODES, PARTS, SETTINGS, T } from '../../data/protocol';
import type { Store } from '../../storage/schema';
import { PART_IDS, REGIONS } from '../../storage/schema';
import { resetAll, setSettings } from '../../engine/actions';
import { mergeWith, parseBackup, replaceWith } from '../../engine/backup';
import { dateOf, fmtLong } from '../../engine/dates';
import { fmt } from '../../engine/text';
import { isDone, mode as modeOf } from '../../engine/schedule';
import { useApp } from '../../state/app';
import { Btn, Screen, Segmented, Tick } from '../kit';
import { useExport } from './home';


export function Settings() {
  const { store, update } = useApp();
  const exp = useExport();
  const file = useRef<HTMLInputElement>(null);
  const [incoming, setIncoming] = useState<Omit<Store, 'drafts'> | null>(null);
  const [msg, setMsg] = useState('');
  const [del, setDel] = useState(false);
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const r = parseBackup(await f.text());
    if (!r.ok) { setMsg(SETTINGS.importBad); setIncoming(null); return; }
    setMsg(''); setIncoming(r.data);
  };
  const applyTheme = (t: 'system' | 'light' | 'dark') => update((s) => setSettings(s, { theme: t }));
  // ?focus=region from the "Set your region" link: scroll to the choice and focus it (review U14).
  const [q] = useSearchParams();
  useEffect(() => {
    if (q.get('focus') !== 'region') return;
    const el = document.querySelector<HTMLElement>('#region [aria-checked="true"]');
    if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); }
  }, [q]);
  return (
    <Screen title={SETTINGS.heading} kind="settings">
      <Segmented label={SETTINGS.colours} value={store.settings.theme} onPick={applyTheme}
        opts={[['system', SETTINGS.system], ['light', SETTINGS.light], ['dark', SETTINGS.dark]]} />
      <div className="flex flex-col gap-2">
        <Segmented id="region" label={SETTINGS.region} value={store.settings.region} onPick={(r) => update((s) => setSettings(s, { region: r }))}
          opts={REGIONS.map((r) => [r, SETTINGS.regions[r]])} />
        <p className="muted">{SETTINGS.regionNote}</p>
      </div>
      {COUNTS ? (
        <section className="flex flex-col gap-2">
          <h2>{T.counts.setting}</h2>
          <Tick checked={countsOn(store)} onChange={(v) => update((s) => setSettings(s, { counts: v }))} testid="counts-switch">{T.counts.setting}</Tick>
          <p className="muted">{T.counts.note}</p>
        </section>
      ) : null}
      {/* Before consent Settings opens only for the region (from Check first); the rest needs the workbook started. */}
      {store.consent ? <>
      <section className="flex flex-col gap-2">
        <h2>{SETTINGS.keep}</h2>
        <Tick checked={store.settings.keepWriting} onChange={(k) => update((s) => setSettings(s, { keepWriting: k }))} testid="keep-switch">{SETTINGS.keep}</Tick>
        <p className="muted">{SETTINGS.keepNote}</p>
      </section>
      {store.goOn ? (
        <section className="flex flex-col gap-2">
          <h2>{SETTINGS.goOn}</h2>
          <p>{fmt(MODES[modeOf(store)].course, { date: store.goOn.dailyTo ? fmtLong(store.goOn.dailyTo) : '' })}</p>
          <Btn kind="quiet" to="/go-on">{SETTINGS.change}</Btn>
        </section>
      ) : null}
      <section className="flex flex-col gap-2">
        <h2>{SETTINGS.dates}</h2>
        <ul className="flex flex-col gap-1">
          {PART_IDS.slice(1).filter((p) => !isDone(store, p)).map((p) => (
            <li key={p} className="flex flex-wrap gap-x-3 items-center">
              <span>{PARTS[p].name}: {store.parts[p].plannedFor ? fmtLong(store.parts[p].plannedFor as string) : SETTINGS.noDate}</span>
              <Link to={`/plan/${p}`}>{SETTINGS.change}</Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-2">
        <h2>{SETTINGS.backup}</h2>
        <p className="muted">{store.reminders.lastExportAt ? fmt(SETTINGS.last, { date: fmtLong(dateOf(store.reminders.lastExportAt)) }) : SETTINGS.none}</p>
        <Btn kind="secondary" onClick={exp} testid="export">{SETTINGS.export}</Btn>
        <Btn kind="secondary" onClick={() => file.current?.click()} testid="import">{SETTINGS.import}</Btn>
        <input ref={file} type="file" accept="application/json,.json" className="sr-only" aria-label={SETTINGS.import} data-testid="import-file"
          onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
        {incoming ? (
          <div className="card-soft" role="status">
            <p>{SETTINGS.importQ}</p>
            <Btn kind="secondary" testid="import-replace" onClick={() => { update((s) => replaceWith(s, incoming)); setIncoming(null); setMsg(SETTINGS.imported); }}>{SETTINGS.replace}</Btn>
            <Btn kind="secondary" testid="import-merge" onClick={() => { update((s) => mergeWith(s, incoming)); setIncoming(null); setMsg(SETTINGS.imported); }}>{SETTINGS.merge}</Btn>
            <Btn kind="quiet" onClick={() => setIncoming(null)}>{SETTINGS.cancel}</Btn>
          </div>
        ) : null}
        {msg ? <p role="status" className="card-soft" data-testid="import-msg">{msg}</p> : null}
      </section>
      <section className="flex flex-col gap-2">
        <h2>{SETTINGS.del}</h2>
        {!del ? <Btn kind="secondary" onClick={() => setDel(true)} testid="delete-all">{SETTINGS.del}</Btn> : (
          <div className="card-soft">
            <p>{SETTINGS.delText}</p>
            <Btn kind="secondary" onClick={exp}>{SETTINGS.exportFirst}</Btn>
            <Btn kind="secondary" testid="delete-yes" onClick={() => { update((_s, e) => resetAll(e)); setDel(false); location.hash = '#/welcome'; }}>{SETTINGS.delYes}</Btn>
            <Btn kind="quiet" onClick={() => setDel(false)}>{SETTINGS.delCancel}</Btn>
          </div>
        )}
      </section>
      </> : null}
      <div className="flex gap-4"><Link to="/check-first">{SETTINGS.checkFirst}</Link><Link to="/about">{SETTINGS.about}</Link></div>
    </Screen>
  );
}
