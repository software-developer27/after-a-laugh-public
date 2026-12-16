import { Component, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useApp } from './state/app';
import { FLAGS, INSPECTOR } from './config';
import { T } from './data/protocol';
import { useExport } from './ui/screens/home';
import { About, CheckFirst, Entry, NotFound, Recover, Settle, StopQ, Welcome } from './ui/screens/basic';
import { Home } from './ui/screens/home';
import { Course, GoOn, PartIntro, PlanScreen } from './ui/screens/course';
import { CloseDone, DailyDone, KitDone, PartDone, StepsDone } from './ui/screens/done';
import { AutoSitting, CardRoute, Gathering, KitIntro, KitLine, Shelf, StepLog, StepRoute, Ways } from './ui/screens/tools';
import { Log, Summary } from './ui/screens/log';
import { Settings } from './ui/screens/settings';
import { Inspector } from './ui/inspector/Inspector';
import { Sitting } from './ui/run/Run';
import { useParams } from 'react-router-dom';

function Theme() {
  const { store } = useApp();
  useEffect(() => {
    const t = store.settings.theme;
    const html = document.documentElement;
    if (t === 'light' || t === 'dark') html.setAttribute('data-theme', t); else html.removeAttribute('data-theme');
  }, [store.settings.theme]);
  return null;
}

// Settings is open before consent too: the "Set your region" link sits in the footer of Check first (review U14).
const OPEN = ['/welcome', '/entry', '/check-first', '/about', '/inspect', '/recover', '/settings'];
const STEPS_ROUTES = /^\/(steps|step\/)/;
const SHELF_ROUTES = /^\/(shelf|ways|card\/)/;
function Guard({ children }: { children: ReactNode }) {
  const { store, damaged } = useApp();
  const loc = useLocation();
  if (damaged && loc.pathname !== '/inspect' && loc.pathname !== '/recover') return <Navigate to="/recover" replace />;
  if (!damaged && loc.pathname === '/recover') return <Navigate to="/" replace />;
  if (!store.consent && !OPEN.includes(loc.pathname)) return <Navigate to="/welcome" replace />;
  // Build stage 1 (VITE_STEPS_BACK=off): every Steps back screen is hidden.
  if (!FLAGS.stepsBack && STEPS_ROUTES.test(loc.pathname)) return <Navigate to="/" replace />;
  // R29: the shelf, Ways and their cards come after first aid, also when an address is typed (review round 3, unknown 23).
  const d1 = store.parts.d1.status;
  if (SHELF_ROUTES.test(loc.pathname) && d1 !== 'finished' && d1 !== 'leftOpen') return <Navigate to="/" replace />;
  return <>{children}</>;
}

/** Shown on every screen when saving fails, and when another open copy changed the data (review U1, O1, O2, N3, N15). */
function Notices() {
  const { saveFailed, updatedElsewhere, dismissElsewhere, store } = useApp();
  const exp = useExport();
  if (!saveFailed && !updatedElsewhere) return null;
  return (
    <div className="page pt-4" data-testid="notices">
      {saveFailed ? (
        <div role="alert" className="card-soft" data-testid="save-failed">
          <p>{T.saveFailed}</p>
          {store.consent ? <button type="button" className="btn btn-secondary w-full" onClick={exp}>{T.exportBackup}</button> : null}
        </div>
      ) : null}
      {updatedElsewhere ? (
        <div role="status" className="card-soft flex-row items-center justify-between" data-testid="other-copy">
          <span>{T.otherCopy}</span>
          <button type="button" className="btn btn-quiet self-start" onClick={dismissElsewhere}>{T.gotIt}</button>
        </div>
      ) : null}
    </div>
  );
}

/** A screen that breaks shows a calm page instead of a blank one (review O3, N2). Saved data is untouched. */
class Boundary extends Component<{ children: ReactNode; onExport: () => void }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(e: Error, info: ErrorInfo) { console.error(e, info.componentStack); }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main id="main" tabIndex={-1} className="page pt-6 pb-6" data-screen="error">
        <h1>{T.error.heading}</h1>
        <p>{T.error.body}</p>
        <a className="btn btn-primary w-full" href="#/" onClick={() => this.setState({ broken: false })}>{T.error.home}</a>
        <button type="button" className="btn btn-secondary w-full" onClick={this.props.onExport}>{T.exportBackup}</button>
        <button type="button" className="btn btn-quiet self-start" onClick={() => location.reload()}>{T.error.reload}</button>
      </main>
    );
  }
}
function RouteBoundary({ children }: { children: ReactNode }) {
  const loc = useLocation();
  const exp = useExport();
  return <Boundary key={loc.pathname} onExport={exp}>{children}</Boundary>;
}

/** HashRouter owns the # part of the address, so the skip link moves focus itself instead of using href="#main" (review U12). */
function SkipLink() {
  return (
    <button type="button" className="skip-link" onClick={() => document.getElementById('main')?.focus()}>{T.skipLink}</button>
  );
}

function PartRun() {
  const { id } = useParams();
  return <Sitting key={id} ctxKey={`part:${id}`} />;
}

export function App() {
  return (
    <HashRouter>
      <Theme />
      <SkipLink />
      <Notices />
      <Guard>
        <RouteBoundary>
        <Routes>
          <Route path="/welcome" element={<Welcome />} />
          <Route path="/entry" element={<Entry />} />
          <Route path="/check-first" element={<CheckFirst />} />
          <Route path="/" element={<Home />} />
          <Route path="/course" element={<Course />} />
          <Route path="/go-on" element={<GoOn />} />
          <Route path="/part/:id" element={<PartIntro />} />
          <Route path="/part/:id/run" element={<PartRun />} />
          <Route path="/part/:id/done" element={<PartDone />} />
          <Route path="/write" element={<AutoSitting ctxKey="daily" limit="daily" />} />
          <Route path="/write/done" element={<DailyDone />} />
          <Route path="/close" element={<AutoSitting ctxKey="close" limit="close" />} />
          <Route path="/close/done" element={<CloseDone />} />
          <Route path="/plan/:target" element={<PlanScreen />} />
          <Route path="/steps" element={<AutoSitting ctxKey="steps:first" />} />
          <Route path="/steps/done" element={<StepsDone />} />
          <Route path="/step/:n" element={<StepLog />} />
          <Route path="/step/:n/check" element={<StepRoute kind="check" />} />
          <Route path="/step/:n/next" element={<StepRoute kind="next" />} />
          <Route path="/step/:n/edit" element={<StepRoute kind="edit" />} />
          <Route path="/step/:n/date" element={<StepRoute kind="date" />} />
          <Route path="/step/:n/write" element={<StepRoute kind="write" />} />
          <Route path="/stop" element={<StopQ />} />
          <Route path="/settle" element={<Settle />} />
          <Route path="/kit" element={<KitIntro />} />
          <Route path="/kit/run" element={<Sitting ctxKey="kit" />} />
          <Route path="/kit/done" element={<KitDone />} />
          <Route path="/kit/line" element={<KitLine />} />
          <Route path="/gathering" element={<Gathering />} />
          <Route path="/shelf" element={<Shelf />} />
          <Route path="/card/:id" element={<CardRoute />} />
          <Route path="/ways" element={<Ways />} />
          <Route path="/log" element={<Log />} />
          <Route path="/summary" element={<Summary />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/about" element={<About />} />
          <Route path="/recover" element={<Recover />} />
          {INSPECTOR ? <Route path="/inspect" element={<Inspector />} /> : null}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </RouteBoundary>
      </Guard>
    </HashRouter>
  );
}
