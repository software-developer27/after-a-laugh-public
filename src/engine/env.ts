// Everything the engine needs from outside: the clock, build flags and the preview speed.
export interface Flags { stepsBack: boolean; web: boolean; supportUrl: string }
export interface Env { now: Date; flags: Flags; speed: number; uuid: () => string }

export const HOUR = 3_600_000;
export function durations(speed: number) {
  const s = speed > 0 ? speed : 1;
  return { pauseMs: 20_000 / s, stuckMs: (12 * HOUR) / s, purgeMs: (24 * HOUR) / s, undoMs: 10_000 };
}

let counter = 0;
export function defaultUuid(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  counter += 1;
  return `id-${Date.now().toString(36)}-${counter}`;
}

let testCounter = 0;
export function testEnv(now: Date | string, flags: Partial<Flags> = {}): Env {
  return {
    now: typeof now === 'string' ? new Date(now) : now,
    flags: { stepsBack: true, web: true, supportUrl: '', ...flags },
    speed: 1,
    uuid: () => `u${++testCounter}`,
  };
}
