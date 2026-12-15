import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';
import { AppProvider, boot } from './state/app';

const b = boot();
// Preview mode opens the preset's screen unless the link names one.
if (b.preview && b.route && (location.hash === '' || location.hash === '#')) location.hash = b.route;

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <AppProvider b={b}>
      <App />
    </AppProvider>
  </StrictMode>,
);
