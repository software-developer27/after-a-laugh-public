// Shared components (DS §4): Screen with footer, buttons, choices, ticks, fields, RatingPad, body map.
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { EMERGENCY, M, T, X12_AREAS, type Seg } from '../data/protocol';
import type { Region } from '../storage/schema';
import type { Footer as FooterKind } from '../engine/guards';
import { FOOTER } from '../engine/guards';
import { useApp } from '../state/app';

export function Segs({ segs }: { segs: Seg[] }) {
  return (
    <>
      {segs.map((s, i) => s.tel ? <a key={i} href={`tel:${s.tel}`}>{s.text}</a>
        : s.sms ? <a key={i} href={`sms:${s.sms}`}>{s.text}</a> : <span key={i}>{s.text}</span>)}
    </>
  );
}

export function EmergencyLine({ region }: { region: Region }) {
  return (
    <p data-testid="emergency-line">
      <Segs segs={EMERGENCY[region]} />
      {region === 'unset' ? <> <Link to="/settings?focus=region">{T.setRegion}</Link></> : null}
    </p>
  );
}

export function Footer({ kind }: { kind: FooterKind }) {
  const { store } = useApp();
  if (kind === 'none') return null;
  return (
    <footer className="page pb-8 pt-2 text-[0.94rem] muted" data-footer={kind}>
      <div className="flex flex-col gap-2 border-t pt-4" style={{ borderColor: 'var(--line)' }}>
        <p data-testid="privacy-line">{T.privacy}</p>
        {kind === 'full' ? <EmergencyLine region={store.settings.region} /> : null}
      </div>
    </footer>
  );
}

/** A page with an h1 that takes focus on arrival [DS §6], and the footer the screen kind needs (R36). */
export function Screen({ title, kind, children, head, sub }: { title: string; kind: keyof typeof FOOTER; children?: ReactNode; head?: ReactNode; sub?: ReactNode }) {
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => { h.current?.focus(); document.title = `${title} · After the Laugh`; }, [title]);
  return (
    <>
      {head}
      <main id="main" tabIndex={-1} className="page pt-6 pb-6 outline-none" data-screen={kind}>
        <div className="flex flex-col gap-1">
          <h1 ref={h} tabIndex={-1}>{title}</h1>
          {sub ? <p className="muted">{sub}</p> : null}
        </div>
        {children}
      </main>
      <Footer kind={FOOTER[kind]} />
    </>
  );
}

type BtnKind = 'primary' | 'secondary' | 'quiet';
export function Btn({ kind = 'secondary', children, onClick, disabled, to, testid, className = '' }: {
  kind?: BtnKind; children: ReactNode; onClick?: () => void; disabled?: boolean; to?: string; testid?: string; className?: string;
}) {
  const cls = `btn btn-${kind} ${kind === 'quiet' ? 'self-start' : 'w-full'} ${className}`;
  if (to) return <Link className={cls} to={to} data-testid={testid}>{children}</Link>;
  return <button type="button" className={cls} onClick={onClick} disabled={disabled} data-testid={testid}>{children}</button>;
}

export function Paras({ paras, className = '' }: { paras: string[]; className?: string }) {
  return <div className={`flex flex-col gap-3 ${className}`}>{paras.map((p, i) => <p key={i}>{p}</p>)}</div>;
}

/**
 * One-choice groups are radio groups (review U13, N17): role radio with aria-checked, one tab stop, arrow keys move focus.
 * Arrows only move focus; Space or Enter chooses. Some choices open the next screen, so an arrow must never choose.
 */
export function radioKeys(e: KeyboardEvent<HTMLElement>) {
  const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'];
  if (!keys.includes(e.key)) return;
  const group = e.currentTarget;
  const items = Array.from(group.querySelectorAll<HTMLElement>('[role="radio"]')).filter((x) => x.closest('[role="radiogroup"]') === group);
  const i = items.indexOf(document.activeElement as HTMLElement);
  if (i < 0) return;
  e.preventDefault();
  const n = items.length;
  const j = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? (i + 1) % n : (i - 1 + n) % n;
  items[j].focus();
}
export const radio = (on: boolean, idx: number, anyOn: boolean) =>
  ({ role: 'radio' as const, 'aria-checked': on, tabIndex: on || (!anyOn && idx === 0) ? 0 : -1 });

/** A short one-choice row (colours, region). */
export function Segmented<V extends string>({ label, value, opts, onPick, id }: { label: string; value: V; opts: [V, string][]; onPick: (v: V) => void; id?: string }) {
  return (
    <fieldset className="flex flex-col gap-2" id={id}>
      <legend className="font-semibold mb-2">{label}</legend>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(opts.length, 4)}, minmax(0, 1fr))` }} role="radiogroup" aria-label={label} onKeyDown={radioKeys}>
        {opts.map(([v, l], i) => <button key={v} type="button" {...radio(value === v, i, opts.some(([x]) => x === value))} className="choice items-center text-center" onClick={() => onPick(v)} data-testid={`set-${v}`}>{l}</button>)}
      </div>
    </fieldset>
  );
}

export interface ChoiceOpt { id: string; label: string; sub?: string; extra?: ReactNode }
export function ChoiceList({ opts, value, onPick, multi, label }: { opts: ChoiceOpt[]; value: string[]; onPick: (id: string) => void; multi?: boolean; label?: string }) {
  if (multi) return (
    <fieldset className="flex flex-col gap-2">
      {label ? <legend className="sr-only">{label}</legend> : null}
      {opts.map((o) => (
        <div key={o.id} className="flex flex-col gap-2">
          <Tick checked={value.includes(o.id)} onChange={() => onPick(o.id)} testid={`opt-${o.id}`}>
            <span className="flex flex-col"><span>{o.label}</span>{o.sub ? <span className="muted text-[0.94rem]">{o.sub}</span> : null}</span>
          </Tick>
          {value.includes(o.id) && o.extra ? o.extra : null}
        </div>
      ))}
    </fieldset>
  );
  const anyOn = opts.some((o) => value.includes(o.id));
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-col gap-2" onKeyDown={radioKeys}>
      {opts.map((o, idx) => {
        const on = value.includes(o.id);
        return (
          <div key={o.id} className="flex flex-col gap-2">
            <button type="button" className="choice" {...radio(on, idx, anyOn)} onClick={() => onPick(o.id)} data-testid={`opt-${o.id}`}>
              <span className="font-medium">{o.label}</span>
              {o.sub ? <span className="sub">{o.sub}</span> : null}
            </button>
            {on && o.extra ? o.extra : null}
          </div>
        );
      })}
    </div>
  );
}

export function Tick({ checked, onChange, children, testid }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; testid?: string }) {
  return (
    <label className="tick">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} data-testid={testid} />
      <span>{children}</span>
    </label>
  );
}

export function TextField({ label, value, onChange, placeholder, single, testid, labelHidden }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; single?: boolean; testid?: string; labelHidden?: boolean;
}) {
  const id = useId();
  const ta = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ta.current;
    if (el) { el.style.height = 'auto'; el.style.height = `${Math.max(el.scrollHeight + 4, 112)}px`; }
  }, [value]);
  const n = value.length;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className={labelHidden ? 'sr-only' : 'font-medium'}>{label}</label>
      {single
        ? <input id={id} className="field" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} data-testid={testid} autoComplete="off" />
        : <textarea id={id} ref={ta} className="field" rows={4} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} data-testid={testid} />}
      {n > 4500 ? <p className="muted text-sm" aria-live="polite">{n.toLocaleString('en')} of 5,000 characters</p> : null}
    </div>
  );
}

/** 0 to 10 buttons with word labels at both ends, plus Skip. Never a slider [L0 1]. */
export function RatingPad({ value, onPick, lo, hi, question }: { value?: string; onPick: (v: string) => void; lo: string; hi: string; question: string }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="rating" role="radiogroup" aria-label={question} onKeyDown={radioKeys}>
        {Array.from({ length: 11 }, (_, i) => (
          <button key={i} type="button" {...radio(value === String(i), i, value !== undefined && value !== '' && value !== 'skip')} onClick={() => onPick(String(i))} data-testid={`rate-${i}`}
            aria-label={i === 0 ? `0, ${lo}` : i === 10 ? `10, ${hi}` : String(i)}>{i}</button>
        ))}
      </div>
      <div className="flex justify-between gap-4 text-[0.94rem] muted" aria-hidden="true">
        <span>0 {lo}</span><span className="text-right">10 {hi}</span>
      </div>
      <Btn kind="quiet" onClick={() => onPick('skip')} testid="rate-skip">{M.skip}</Btn>
    </div>
  );
}

export function UndoBar({ text, onUndo, ms = 10_000, onDone }: { text: string; onUndo: () => void; ms?: number; onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, ms); return () => clearTimeout(t); }, [ms, onDone]);
  return (
    <div role="status" className="card-soft flex-row items-center justify-between">
      <span>{text.replace(/\.\s*Undo$/, '.')}</span>
      <Btn kind="quiet" onClick={onUndo} testid="undo">{T.undo}</Btn>
    </div>
  );
}

/** Plain, gender-neutral front outline with no face; the list is the real control [X12]. */
export function BodyMap({ value, onToggle }: { value: string[]; onToggle: (id: string) => void }) {
  const zone = (id: string) => ({ onClick: () => onToggle(id), style: { cursor: 'pointer' }, fill: value.includes(id) ? 'var(--accent)' : 'transparent', fillOpacity: value.includes(id) ? 0.35 : 0 });
  return (
    <svg viewBox="0 0 200 300" aria-hidden="true" className="mx-auto" style={{ maxHeight: '30vh', width: 'auto' }}>
      <g fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round">
        <ellipse cx="100" cy="38" rx="24" ry="28" />
        <path d="M90 66 L90 80 M110 66 L110 80" />
        <path d="M58 88 Q100 74 142 88 L150 150 Q150 196 128 204 L72 204 Q50 196 50 150 Z" />
        <path d="M58 90 L36 170 L30 210 M142 90 L164 170 L170 210" />
        <path d="M76 204 L72 292 M124 204 L128 292" />
      </g>
      <ellipse cx="100" cy="38" rx="24" ry="28" {...zone('face')} />
      <rect x="86" y="64" width="28" height="20" rx="6" {...zone('throat')} />
      <rect x="62" y="90" width="76" height="52" rx="10" {...zone('chest')} />
      <rect x="62" y="144" width="76" height="56" rx="10" {...zone('stomach')} />
      <circle cx="30" cy="214" r="14" {...zone('hands')} />
      <circle cx="170" cy="214" r="14" {...zone('hands')} />
    </svg>
  );
}
export const AREAS = X12_AREAS;

export function useNow(ms = 1000): Date {
  const [n, setN] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setN(new Date()), ms); return () => clearInterval(t); }, [ms]);
  return n;
}
