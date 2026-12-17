// Build flags (see .env and README). Read only here; the engine gets them through Env.
import type { Flags } from './engine/env';

declare const __APP_VERSION__: string;
declare const __BUILD_DATE__: string;

export const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';
export const BUILD_DATE = typeof __BUILD_DATE__ === 'string' ? __BUILD_DATE__ : '';

const env = import.meta.env;
export const FLAGS: Flags = {
  stepsBack: (env.VITE_STEPS_BACK ?? 'on') !== 'off',
  web: (env.VITE_DISTRIBUTION ?? 'web') !== 'play',
  supportUrl: (env.VITE_SUPPORT_URL ?? '').trim(),
};

/**
 * Anonymous step counts (owner decision B). off = a build with no counting at all: no sending, no switch, no words in About.
 * Never sent in preview mode or in npm run dev (see state/app.tsx).
 */
export const COUNTS = (env.VITE_COUNTS ?? 'on') !== 'off';

/** Inspector (#/inspect) and preview links: on for test and review builds, off for the public release (VITE_INSPECTOR=off). */
export const INSPECTOR = (env.VITE_INSPECTOR ?? 'on') !== 'off';

/** The support link shows only in the web build and only when a checkout address is set (D6). */
export const showSupport = (f: Flags) => f.web && /^https:\/\//.test(f.supportUrl);
