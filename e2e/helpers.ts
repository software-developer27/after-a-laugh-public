import { expect, type Page } from '@playwright/test';

export const preview = (preset: string, route = '#/', speed = 40) => `?mode=preview&preset=${preset}&speed=${speed}${route}`;
export const KEY = 'after-the-laugh/v1';

/** Reads the saved store (the app saves 500 ms after the last change). */
export async function store(page: Page): Promise<Record<string, any>> {
  await page.waitForTimeout(700);
  return page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), KEY);
}

/** Pause and Stop must be visible without scrolling on every practice step [DS §3, acceptance 9]. */
export async function expectHeaderVisible(page: Page) {
  const vh = page.viewportSize()!.height;
  for (const id of ['pause', 'stop']) {
    const box = await page.getByTestId(id).boundingBox();
    expect(box, id).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.y + box!.height).toBeLessThanOrEqual(vh);
  }
}

const has = async (page: Page, id: string) => (await page.getByTestId(id).count()) > 0;
async function clickIf(page: Page, id: string) {
  const l = page.getByTestId(id).first();
  if ((await l.count()) && (await l.isEnabled()) && (await l.getAttribute('aria-checked')) !== 'true') { await l.click(); return true; }
  return false;
}

/** Answers any step of any sitting with simple choices, until the sitting ends. Returns the headings seen. */
export async function walk(page: Page, o: { check?: (p: Page) => Promise<void>; max?: number; prefer?: string[] } = {}): Promise<string[]> {
  const seen: string[] = [];
  for (let k = 0; k < (o.max ?? 60); k++) {
    await page.waitForTimeout(120);
    if (!(await has(page, 'pause'))) return seen;
    if (o.check) await o.check(page);
    seen.push((await page.locator('h1').first().textContent()) ?? '');
    if (await has(page, 'pause-step')) { await page.getByTestId('skip-wait').click(); continue; }
    if (await clickIf(page, 'rate-5')) continue;
    let done = false;
    for (const id of [...(o.prefer ?? []), 'opt-yes', 'opt-letter', 'opt-checkins', 'th-skip', 'sbo-no', 'scope-next']) {
      if (await clickIf(page, id)) { done = true; break; }
    }
    if (done) continue;
    for (let i = 0; i < 5; i++) if (await has(page, `tick-${i}`)) await page.getByTestId(`tick-${i}`).check();
    for (const id of ['opt-t', 'opt-calm', 'opt-calm1', 'opt-speak', 'opt-goingOver', 'opt-face', 'opt-better', 'opt-easier', 'opt-preparing', 'opt-plan']) {
      const l = page.getByTestId(id).first();
      if ((await l.count()) && (await l.getAttribute('aria-checked')) !== 'true' && !(await l.isChecked().catch(() => false))) { await l.click(); break; }
    }
    // A step that needs its words (c3.what): fill it so forward opens.
    const fwd = page.getByTestId('forward').first();
    if ((await fwd.count()) && !(await fwd.isEnabled())) {
      const f = page.locator('main textarea:visible, main input.field:visible').first();
      if ((await f.count()) && !(await f.inputValue())) await f.fill('say one sentence at the meeting');
    }
    if (await clickIf(page, 'plan-save')) continue;
    if (await clickIf(page, 'keep')) continue;
    if (await clickIf(page, 'forward')) continue;
    const choice = page.locator('main button.choice').first();
    if (await choice.count()) { await choice.click(); await page.waitForTimeout(80); if (await clickIf(page, 'forward')) continue; continue; }
    throw new Error(`Stuck at "${seen[seen.length - 1]}"`);
  }
  throw new Error('Too many steps');
}
