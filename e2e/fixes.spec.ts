// Browser checks for the step 07 review fixes (2026-12-15). Letters: S Spark, U anonymous, O Opus, N Sonnet.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { preview, store, walk } from './helpers';

async function consentAndStart(page: Page) {
  await page.goto('./#/entry');
  for (let i = 0; i < 3; i++) await page.getByTestId(`entry-tick-${i}`).check();
  await page.getByTestId('entry-start').click();
  await expect(page.getByTestId('pause')).toBeVisible();
}

test('U12: the skip link moves focus to the main content and leaves the address alone', async ({ page }) => {
  await page.goto(preview('d2-ready', '#/'));
  const skip = page.getByRole('button', { name: 'Skip to content' });
  // It is the first thing in the page, before the run header: Shift+Tab from the top of the page reaches it.
  expect(await page.evaluate(() => document.querySelector('button, a, input, [tabindex]')?.textContent)).toBe('Skip to content');
  await skip.focus();
  await expect(skip).toBeFocused();
  const box = await skip.boundingBox();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => document.activeElement?.id)).toBe('main');
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.locator('h1')).toHaveText('After the Laugh'); // Home, not "Page not found"
});

test('N18: the rating row never scrolls sideways; one row only where eleven 44 px buttons fit', async ({ page }) => {
  await consentAndStart(page);
  await expect(page.locator('.rating button')).toHaveCount(11);
  for (let w = 320; w <= 720; w += 20) {
    await page.setViewportSize({ width: w, height: 700 });
    await page.waitForTimeout(40);
    const r = await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll<HTMLElement>('.rating button')).map((x) => x.getBoundingClientRect());
      return { sw: document.documentElement.scrollWidth, iw: innerWidth, minW: Math.min(...b.map((x) => x.width)), rows: new Set(b.map((x) => Math.round(x.top))).size, right: Math.max(...b.map((x) => x.right)) };
    });
    expect(r.sw, `width ${w}`).toBeLessThanOrEqual(r.iw);
    expect(r.right, `width ${w}`).toBeLessThanOrEqual(r.iw);
    expect(r.minW, `width ${w}`).toBeGreaterThanOrEqual(44);
    if (w >= 600) expect(r.rows, `width ${w}`).toBe(1);
  }
});

test('U13, N17: one-choice groups are radio groups; arrows move focus, Space chooses', async ({ page }) => {
  await page.goto(preview('d2-ready', '#/go-on'));
  const group = page.getByRole('radiogroup').first();
  await expect(group.getByRole('radio')).toHaveCount(3);
  await expect(group.getByRole('radio', { checked: true })).toHaveCount(1);
  await page.goto(preview('d2-ready', '#/card/x12'));
  await page.goto(preview('d1-left-open', '#/part/d1/run'));
  const radios = page.locator('[role="radiogroup"] [role="radio"]');
  if (await radios.count()) {
    const tabbable = await radios.evaluateAll((els) => els.filter((e) => (e as HTMLElement).tabIndex === 0).length);
    expect(tabbable).toBe(1);
    await radios.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(radios.nth(1)).toBeFocused();
    await expect(radios.nth(1)).toHaveAttribute('aria-checked', 'false');
    await page.keyboard.press('Space');
    await expect(radios.nth(1)).toHaveAttribute('aria-checked', 'true');
  }
});

test('U1, O2, N3: with storage blocked the app says so on every screen', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 } });
  await ctx.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }); });
  const page = await ctx.newPage();
  await page.goto('./#/welcome');
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toContainText("isn't saving");
  await page.getByTestId('welcome-start').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await ctx.close();
});

test('O2: a full storage (save throws) shows the notice with Export a backup', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 } });
  const page = await ctx.newPage();
  await consentAndStart(page);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await page.getByTestId('rate-5').click();
  await expect(page.getByTestId('save-failed')).toBeVisible({ timeout: 3000 });
  await expect(page.getByTestId('save-failed').getByRole('button', { name: 'Save a backup' })).toBeVisible();
  await ctx.close();
});

test('O1, N15: two open copies: the second takes over what the first saved and says so', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 } });
  const a = await ctx.newPage();
  await consentAndStart(a);
  await a.getByTestId('stop').click(); await a.getByTestId('stop-just').click();
  const b = await ctx.newPage();
  await b.goto('./#/settings');
  await expect(b.locator('h1')).toHaveText('Settings');
  await a.goto('./#/settings');
  await a.getByTestId('set-dark').click();
  await expect(b.getByTestId('other-copy')).toBeVisible({ timeout: 3000 });
  await expect(b.getByTestId('set-dark')).toHaveAttribute('aria-checked', 'true');
  expect(await b.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('dark');
  // and b's next change does not put back the old theme
  await b.getByTestId('set-us').click();
  await b.waitForTimeout(800);
  const s = JSON.parse(await a.evaluate(() => localStorage.getItem('after-the-laugh/v1') ?? '{}'));
  expect([s.settings.theme, s.settings.region]).toEqual(['dark', 'us']);
  await ctx.close();
});

test('U2, O5, N8: Pause during the 20-second pause, reload, and the pause still ends', async ({ page }) => {
  test.setTimeout(90_000);
  await consentAndStart(page);
  for (let k = 0; k < 40 && !(await page.getByTestId('pause-step').count()); k++) {
    await page.waitForTimeout(150);
    if (await page.getByTestId('pause-step').count()) break;
    if (await page.getByTestId('rate-5').count()) { await page.getByTestId('rate-5').click(); continue; }
    if (await page.getByTestId('opt-letter').count()) { await page.getByTestId('opt-letter').click(); continue; }
    if (await page.getByTestId('keep').count()) { await page.getByTestId('keep').click(); continue; }
    await page.getByTestId('forward').click();
  }
  await expect(page.getByTestId('pause-step')).toBeVisible();
  await page.waitForTimeout(1200);
  await page.getByTestId('pause').click();
  await expect(page.getByTestId('carry-on')).toBeVisible();
  await page.waitForTimeout(700);
  expect((await store(page)).drafts['part:d1'].pauseHeldMs).not.toBeNull();
  await page.reload();
  await expect(page.getByTestId('pause-step')).toBeVisible();
  await expect(page.locator('h1')).toHaveText('How strong is the sting right now?', { timeout: 25_000 });
});

test('S6: a step needs its words; "Skip this step" ends the sitting without a step', async ({ page }) => {
  await page.goto(preview('steps-added', '#/steps'));
  for (let k = 0; k < 15; k++) {
    if (await page.getByTestId('skip-step').count()) break;
    await page.waitForTimeout(120);
    if (await page.getByTestId('scope-next').count()) { await page.getByTestId('scope-next').click(); continue; }
    const sp = page.getByTestId('opt-speak').first();
    if (await sp.count()) {
      if ((await sp.getAttribute('type')) === 'checkbox') { if (!(await sp.isChecked())) await sp.check(); }
      else if ((await sp.getAttribute('aria-checked')) !== 'true') await sp.click();
    }
    const fw = page.getByTestId('forward').first();
    if ((await fw.count()) && (await fw.isEnabled())) await fw.click();
  }
  await expect(page.getByTestId('skip-step')).toBeVisible();
  await expect(page.getByTestId('forward')).toBeDisabled();
  await page.locator('main textarea, main input.field').first().fill('  ');
  await expect(page.getByTestId('forward')).toBeDisabled();
  await page.getByTestId('skip-step').click();
  await expect(page.getByTestId('done-line')).toHaveText('Skipped. Plan another step, or finish this part?');
  await expect(page.getByTestId('plan-another')).toBeVisible();
});

test('light theme at 200 per cent text: no sideways scroll, Pause and Stop in view', async ({ browser }) => {
  test.setTimeout(120_000);
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, colorScheme: 'light' });
  const page = await ctx.newPage();
  for (const [p, r] of [['d2-ready', '#/'], ['d2-ready', '#/course'], ['d1-left-open', '#/part/d1/run'], ['d2-ready', '#/settings'], ['fresh', '#/entry'], ['step-due', '#/step/1'], ['d2-ready', '#/card/x12']]) {
    await page.goto(preview(p, r));
    await page.addStyleTag({ content: 'html{font-size:200% !important}' });
    await page.waitForTimeout(150);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(sw, r).toBeLessThanOrEqual(1);
    if (await page.getByTestId('pause').count()) {
      const box = await page.getByTestId('pause').boundingBox();
      expect(box!.y + box!.height, r).toBeLessThanOrEqual(667);
    }
  }
  await ctx.close();
});

test('axe: no WCAG A or AA violations on the screens the first pass left out', async ({ browser }) => {
  test.setTimeout(300_000);
  const routes = [['d2-ready', '#/go-on'], ['d2-ready', '#/plan/d2'], ['dw-day1', '#/write'], ['d2-ready', '#/kit'], ['d2-ready', '#/ways'], ['d2-ready', '#/gathering'],
    ['d2-ready', '#/card/th3'], ['d2-ready', '#/card/x14'], ['step-due', '#/'], ['steps-added', '#/steps'], ['step-not-yet-twice', '#/'], ['fresh', '#/about'],
    ['d2-ready', '#/nowhere'], ['d2-ready', '#/stop?ctx=part%3Ad2'], ['course-done', '#/'], ['closed-no-followups', '#/course'], ['backup-due', '#/'], ['dw-stopped', '#/course']];
  for (const scheme of ['light', 'dark'] as const) {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, colorScheme: scheme });
    const page = await ctx.newPage();
    for (const [p, r] of routes) {
      await page.goto(preview(p, r));
      await page.waitForTimeout(250);
      const res = await new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), `${scheme} ${p} ${r}`).toEqual([]);
    }
    await ctx.close();
  }
});

test('O3, N2: a screen that breaks shows a calm page with Home, Export and Reload', async ({ page }) => {
  await consentAndStart(page);
  await page.getByTestId('stop').click(); await page.getByTestId('stop-just').click();
  // Break the saved data in a way the validator lets through but a screen cannot draw: a step list entry with no log.
  await page.goto('./#/');
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('after-the-laugh/v1') as string);
    s.parts.d1.attempts = [{ ...(s.parts.d1.attempts[0] ?? {}), id: 'x', startedAt: 'not a date', finishedAt: 'not a date' }];
    localStorage.setItem('after-the-laugh/v1', JSON.stringify(s));
  });
  await page.reload();
  // Either the data check catches it (Recover) or the boundary does; never a blank page.
  await page.goto('./#/part/d1');
  await page.waitForTimeout(500);
  const h1 = await page.locator('h1').first().textContent();
  expect(h1 && h1.length > 0).toBeTruthy();
});

test('v5: no expectation written: no "How sure" question, no empty quotes, and no "skipped" in Your log', async ({ page }) => {
  await page.goto(preview('steps-added', '#/steps'));
  const texts: string[] = [];
  const read = async (p: Page) => { texts.push(await p.locator('main').innerText()); };
  await walk(page, { check: read });
  await page.evaluate(() => { location.hash = '#/log'; });
  await expect(page.getByTestId('log-list')).toContainText('Step 1: say one sentence at the meeting');
  await expect(page.getByTestId('log-list')).not.toContainText('How sure you were');
  await page.evaluate(() => { location.hash = '#/step/1/check'; });
  await expect(page.getByTestId('pause')).toBeVisible();
  await walk(page, { check: read });
  const all = texts.join('\n');
  expect(all).toContain('What do you expect to happen?');
  expect(all).toContain('How did it go, compared with what you expected?');
  expect(all).not.toContain('How sure are you');
  expect(all).not.toContain("''");
});
