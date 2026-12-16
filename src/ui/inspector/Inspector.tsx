// Developer Inspector (#/inspect): every screen with preview links, every string with its element's tags,
// every rule with its test, the element register with the live count, media records and internal notices [L0 6, 20].
import { useMemo, useState } from 'react';
import * as P from '../../data/protocol';
import { ELEMENTS, INTERNAL_NOTICES, NEEDS_REVIEW, RULES, STRING_OWNERS, designChoiceCount } from '../../data/register';
import { PRESET_NAMES, STEPS_PRESETS } from '../../preview/presets';
import { useApp } from '../../state/app';

const SCREENS: [string, string, string][] = [
  ['Welcome', '#/welcome', 'fresh'], ['Entry', '#/entry', 'fresh'], ['Check first', '#/check-first', 'consented'], ['Home (first)', '#/', 'consented'],
  ['Home (carry on)', '#/', 'd1-left-open'], ['Home (ready)', '#/', 'd2-ready'], ['Home (stuck help)', '#/', 'd2-stuck'], ['Home (daily writing)', '#/', 'dw-day1'],
  ['Home (next date)', '#/', 'd1-done-mode1'], ['Home (undated)', '#/', 'mode3-undated'], ['Home (closed)', '#/', 'closed-no-followups'], ['Home (course done)', '#/', 'course-done'],
  ['Home (gentle return)', '#/', 'return-after-break'], ['Home (backup reminder)', '#/', 'backup-due'], ['Home (quiet day)', '#/', 'quiet-day'],
  ['Course', '#/course', 'd3-ready'], ['How to go on', '#/go-on', 'd1-done-mode1'], ['Part intro d2', '#/part/d2', 'd2-option1-done-before'],
  ['First aid run', '#/part/d1/run', 'd1-left-open'], ['Done d1 (mode 1, 2, 3)', '#/part/d1/done', 'd1-done-mode2'], ['Daily writing', '#/write', 'dw-day1'],
  ['Close the course', '#/close', 'close-early'], ['Plan', '#/plan/d2', 'd2-ready'], ['Daily plan after switch', '#/plan/daily?part=d2', 'switch-3-to-2'],
  ['Stop question', '#/stop', 'consented'], ['Settle', '#/settle', 'consented'], ['Kit', '#/kit', 'd2-ready'], ['Pick your line', '#/kit/line', 'd2-ready'],
  ['Before a gathering', '#/gathering', 'd2-ready'], ['Shelf', '#/shelf', 'd2-ready'], ['Ways', '#/ways', 'd2-ready'], ['A card (TH3)', '#/card/th3', 'd2-ready'],
  ['Log', '#/log', 'course-done'], ['Summary', '#/summary', 'course-done'], ['Settings', '#/settings', 'keep-off'], ['About', '#/about', 'consented'],
  ['Damaged data', '#/recover', 'damaged'], ['Steps back offer (in d3)', '#/part/d3/run', 'd3-steps-offer'], ['Steps back first step', '#/steps', 'steps-added'],
  ['Step log', '#/step/1', 'step-due'], ['Step check', '#/step/1/check', 'step-compare-pending'], ['Step stuck', '#/', 'step-not-yet-twice'], ['Steps done', '#/steps/done?line=last', 'steps-three-done'],
];

function flatten(v: unknown, path: string, out: [string, string][]) {
  if (typeof v === 'string') out.push([path, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => flatten(x, `${path}[${i}]`, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'kind') flatten(x, `${path}.${k}`, out);
}

export function Inspector() {
  const { env } = useApp();
  const [q, setQ] = useState('');
  const strings = useMemo(() => { const out: [string, string][] = []; for (const [k, v] of Object.entries(P)) if (typeof v !== 'function') flatten(v, k, out); return out; }, []);
  const ownerOf = (key: string) => { const m = /^M\.(m\d)/.exec(key); if (m) return m[1].toUpperCase(); const t = /^TH\[(\d+)\]/.exec(key); if (t) return `TH${Number(t[1]) + 1}`; return STRING_OWNERS[key.split(/[.[]/)[0]]; };
  const tagOf = (key: string) => { const owner = ownerOf(key); const el = ELEMENTS.find((e) => e.id === owner); return { owner, tags: el?.tags ?? 'rule', review: NEEDS_REVIEW.includes(owner) }; };
  const c1 = designChoiceCount(false), c2 = designChoiceCount(true);
  const f = env().flags;
  const link = (route: string, preset: string) => `?mode=preview&preset=${preset}&speed=10${route}`;
  return (
    <main id="main" tabIndex={-1} className="page py-6 text-[0.94rem] overflow-x-hidden outline-none" data-screen="inspect">
      <h1 tabIndex={-1}>Inspector</h1>
      <section className="card-soft"><h2>Internal notices</h2><ul className="list-disc pl-5">{INTERNAL_NOTICES.map((n) => <li key={n}>{n}</li>)}</ul>
        <p>Flags: Steps back {f.stepsBack ? 'on' : 'off'}, distribution {f.web ? 'web' : 'play'}, support link {f.supportUrl ? 'set' : 'not set (hidden)'}.</p></section>
      <section className="card"><h2>Screens (preview, speed 10)</h2>
        <ul className="flex flex-col gap-1 break-words">{SCREENS.filter(([, , p]) => f.stepsBack || !STEPS_PRESETS.includes(p)).map(([n, r, p]) => <li key={n + p}><a href={link(r, p)} target="_blank" rel="noreferrer">{n}</a> <span className="muted">{r} · {p}</span></li>)}</ul>
      </section>
      <section className="card"><h2>Presets ({PRESET_NAMES.length})</h2>
        <ul className="flex flex-wrap gap-x-3">{PRESET_NAMES.map((p) => <li key={p}><a href={link('#/', p)} target="_blank" rel="noreferrer">{p}</a></li>)}</ul>
      </section>
      <section className="card"><h2>Rules and their tests ({RULES.length})</h2>
        <table className="table-plain"><tbody>{RULES.map(([id, n, t]) => <tr key={id} className="align-top"><td className="pr-2 font-semibold">{id}</td><td className="pr-2">{n}</td><td className="muted">{t}</td></tr>)}</tbody></table>
      </section>
      <section className="card"><h2>Element register</h2>
        <p>Design choices, full version: {c2.dc} of {c2.total} ({c2.pct} per cent). Stage 1 alone: {c1.dc} of {c1.total} ({c1.pct} per cent). Dial: 50 per cent.</p>
        <table className="table-plain"><tbody>{ELEMENTS.map((e) => <tr key={e.id}><td className="pr-2 font-semibold">{e.id}</td><td className="pr-2">{e.name}</td><td className="pr-2 muted">{e.tags}</td><td className="pr-2">{e.designChoice ? 'design choice' : ''}</td><td>{NEEDS_REVIEW.includes(e.id) ? '[needs review]' : ''}</td></tr>)}</tbody></table>
      </section>
      <section className="card"><h2>Media licence records</h2>
        <ul>{P.MEDIA.map((m) => <li key={m.item}>{m.item}: {m.file}. {m.source}, {m.licence}, {m.credit}.</li>)}</ul>
      </section>
      <section className="card"><h2>Strings ({strings.length})</h2>
        <input className="field" placeholder="Filter by key or text" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter strings" />
        <table className="table-plain"><tbody>{strings.filter(([k, t]) => !q || (k + t).toLowerCase().includes(q.toLowerCase())).map(([k, t]) => {
          const g = tagOf(k);
          return <tr key={k} className="align-top border-t" style={{ borderColor: 'var(--line)' }}><td className="pr-2 font-mono text-xs">{k}</td><td className="pr-2">{t}</td><td className="muted text-xs">{g.owner} [{g.tags}]{g.review ? ' [needs review]' : ''}</td></tr>;
        })}</tbody></table>
      </section>
    </main>
  );
}
