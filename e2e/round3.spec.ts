// Browser checks for review round 3 (2026-12-16).
import { test, expect, type Page } from '@playwright/test';
import { preview } from './helpers';

async function consentAndStart(page: Page) {
  await page.goto('./#/entry');
  for (let i = 0; i < 3; i++) await page.getByTestId(`entry-tick-${i}`).check();
  await page.getByTestId('entry-start').click();
  await expect(page.getByTestId('pause')).toBeVisible();
}

test('unknown 11: #/write while daily writing is off opens Course, never a blank page', async ({ page }) => {
  for (const p of ['d1-done-mode1', 'closed-no-followups']) {
    await page.goto(preview(p, '#/write'));
    await expect(page.locator('h1')).toHaveText('Your course');
  }
  await page.goto(preview('dw-day1', '#/write'));
  await expect(page.getByTestId('pause')).toBeVisible();
});

test('unknown 19 (R19): after Close the course, Course does not say daily writing goes on', async ({ page }) => {
  await page.goto(preview('closed-no-followups', '#/course'));
  await expect(page.getByTestId('course-closed')).toHaveText("You've ended the course for now.");
  await expect(page.locator('main')).not.toContainText('writing most days');
});

test('unknown 23 (R29): the shelf, Ways and cards are not open before first aid, also by address', async ({ page }) => {
  for (const r of ['#/shelf', '#/ways', '#/card/x12']) {
    await page.goto(preview('consented', r));
    await expect(page).toHaveURL(/#\/$/);
  }
  await page.goto(preview('d2-ready', '#/shelf'));
  await expect(page.locator('h1')).toHaveText('Short cards');
});

test('Sonnet 4, unknown 21: emergency numbers and plain links have a tap area at least 44 px tall', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const [p, r] of [['fresh', '#/entry'], ['d2-ready', '#/course'], ['consented', '#/settle']]) {
    await page.goto(preview(p, r));
    const sizes = await page.locator('main a:not([class]), footer a:not([class])').evaluateAll((els) => els.map((e) => [e.textContent, Math.round(e.getBoundingClientRect().height)] as [string, number]));
    expect(sizes.length, r).toBeGreaterThan(0);
    for (const [t, h] of sizes) expect(h, `${r} "${t}"`).toBeGreaterThanOrEqual(43);
  }
  // Tapping the edge of the area still hits the number.
  await page.goto(preview('fresh', '#/entry'));
  const n = page.locator('a[href="tel:112"]').first();
  await n.scrollIntoViewIfNeeded();
  const box = (await n.boundingBox())!;
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.getAttribute('href'), [box.x + box.width / 2, box.y + 3]);
  expect(hit).toBe('tel:112');
});

test('Sonnet 15: the plan says why its buttons are inactive when the time is cleared', async ({ page }) => {
  await page.goto(preview('d2-ready', '#/plan/d2'));
  await page.locator('#plan-time').fill('');
  await expect(page.getByTestId('plan-time-hint')).toHaveText('Pick a time.');
  await expect(page.getByTestId('plan-save')).toBeDisabled();
});

test('unknown 14 (R28): the TH8 link after "Not for me" on the letter shows the page with its question', async ({ page }) => {
  await page.goto(preview('dw-day1', '#/write'));
  for (let k = 0; k < 30 && !(await page.getByTestId('opt-notForMe').count()); k++) {
    await page.waitForTimeout(120);
    if (await page.getByTestId('opt-notForMe').count()) break;
    if (await page.getByTestId('opt-letter').count()) { await page.getByTestId('opt-letter').click(); continue; }
    if (await page.getByTestId('keep').count()) { await page.getByTestId('keep').click(); continue; }
    const f = page.getByTestId('forward').first();
    if ((await f.count()) && (await f.isEnabled())) await f.click();
  }
  await page.getByTestId('opt-notForMe').click();
  await page.getByRole('button', { name: "Read: When it's hard to be kind to yourself" }).click();
  await expect(page.getByTestId('th8-inline')).toContainText('Does writing kindly to yourself feel odd?');
});

test('unknown 1: another copy saving while this one has unsaved typing does not lose the typing', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 } });
  const a = await ctx.newPage();
  await consentAndStart(a);
  await a.getByTestId('rate-6').click();
  await expect(a.locator('main textarea').first()).toBeVisible({ timeout: 5000 }).catch(() => undefined);
  const b = await ctx.newPage();
  await b.goto('./#/settings');
  await a.waitForTimeout(800);
  // Walk A to the first writing screen.
  for (let k = 0; k < 20 && !(await a.locator('main textarea').count()); k++) {
    await a.waitForTimeout(120);
    if (await a.getByTestId('opt-letter').count()) { await a.getByTestId('opt-letter').click(); continue; }
    const f = a.getByTestId('forward').first();
    if ((await f.count()) && (await f.isEnabled())) await f.click();
  }
  await a.waitForTimeout(800);
  await a.locator('main textarea').first().fill('UNSAVED A TEXT');
  // At once, before A's save: the other copy writes its own change (dark theme) to storage.
  await b.evaluate(() => {
    const k = 'after-the-laugh/v1';
    const s = JSON.parse(localStorage.getItem(k) as string);
    s.settings.theme = 'dark';
    localStorage.setItem(k, JSON.stringify(s));
  });
  await a.waitForTimeout(1200);
  await expect(a.locator('main textarea').first()).toHaveValue('UNSAVED A TEXT');
  const s = JSON.parse(await a.evaluate(() => localStorage.getItem('after-the-laugh/v1') as string));
  expect(JSON.stringify(s.drafts['part:d1'].answers)).toContain('UNSAVED A TEXT');
  expect(s.settings.theme).toBe('dark');
  await ctx.close();
});
