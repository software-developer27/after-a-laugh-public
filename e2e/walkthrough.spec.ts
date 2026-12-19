// Step 06 walk-through: first open, safety screen, one full practice with rating, Stop with "felt unwell",
// backup export and import, theme switch, reload during a timer, offline reload.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { KEY, store, walk } from './helpers';

async function consentAndStart(page: import('@playwright/test').Page) {
  await page.goto('./#/');
  await expect(page).toHaveURL(/#\/welcome$/);
  await expect(page.getByTestId('emergency-line')).toContainText('Only in a medical emergency');
  await page.getByTestId('welcome-start').click();
  await expect(page.locator('h1')).toHaveText('Before you start');
  await expect(page.getByTestId('entry-start')).toBeDisabled();
  for (let i = 0; i < 2; i++) await page.getByTestId(`entry-tick-${i}`).check();
  await expect(page.getByTestId('entry-start')).toBeDisabled();
  await page.getByTestId('entry-tick-2').check();
  await page.getByTestId('entry-start').click();
}

test('first open, safety screen, first aid with ratings to the Done screen', async ({ page }) => {
  await consentAndStart(page);
  await expect(page.getByTestId('step-count')).toHaveText(/^Step 1 of/);
  await expect(page.locator('h1')).toHaveText('How strong is the sting right now?');
  const seen = await walk(page);
  expect(seen).toContain('Take a moment.');
  await expect(page.locator('h1')).toHaveText("You've finished the first part");
  const s = await store(page);
  expect(s.parts.d1.status).toBe('finished');
  expect(s.ratings.filter((r: any) => r.measure === 'M1').map((r: any) => r.moment).sort()).toEqual(['end', 'start']);
  expect(s.parts.d2.plannedFor).toBeTruthy();
});

for (const choice of ['stop-unwell', 'stop-toomuch']) {
  test(`Stop, then "${choice}", opens Stop and settle, never Done`, async ({ page }) => {
    await consentAndStart(page);
    await page.getByTestId('rate-6').click();
    await page.getByTestId('stop').click();
    await expect(page.locator('h1')).toHaveText('How are you leaving?');
    await page.getByTestId(choice).click();
    await expect(page).toHaveURL(/#\/settle$/);
    await expect(page.getByTestId('settle-lines')).toContainText('112');
    await expect(page.getByTestId('settle-lines')).toContainText('911');
    const s = await store(page);
    expect(s.parts.d1.status).toBe('leftOpen');
    expect(s.reminders.quietDay).toBeTruthy();
  });
}

test('backup export, delete everything, import with Replace', async ({ page }) => {
  await consentAndStart(page);
  await walk(page);
  await page.goto('./#/settings');
  const dl = page.waitForEvent('download');
  await page.getByTestId('export').click();
  const file = await (await dl).path();
  const text = readFileSync(file as string, 'utf8');
  expect(Object.keys(JSON.parse(text)).slice(0, 4)).toEqual(['schemaVersion', 'app', 'createdAt', 'exportedAt']);
  const before = await store(page);
  await page.getByTestId('delete-all').click();
  await page.getByTestId('delete-yes').click();
  await expect(page).toHaveURL(/#\/welcome$/);
  // Settings needs consent: give it again, then import.
  await page.goto('./#/entry');
  for (let i = 0; i < 3; i++) await page.getByTestId(`entry-tick-${i}`).check();
  await page.getByTestId('entry-start').click();
  await page.getByTestId('stop').click();
  await page.getByTestId('stop-just').click();
  await page.goto('./#/settings');
  await page.getByTestId('import-file').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"other"}') });
  await expect(page.getByTestId('import-msg')).toHaveText("This file can't be read as an After the Laugh backup. Nothing was changed.");
  await page.getByTestId('import-file').setInputFiles(file as string);
  await page.getByTestId('import-replace').click();
  await expect(page.getByTestId('import-msg')).toHaveText('Backup restored.');
  await page.waitForTimeout(700);
  const after = await store(page);
  expect(after.parts.d1).toEqual(before.parts.d1);
  expect(after.ratings).toEqual(before.ratings);
});

test('theme switch survives a reload, and forced Dark equals device Dark', async ({ browser }) => {
  const dev = await browser.newContext({ viewport: { width: 375, height: 667 }, colorScheme: 'dark' });
  const p1 = await dev.newPage();
  await p1.goto('./?mode=preview&preset=d2-ready#/about');
  await p1.waitForTimeout(300);
  const deviceDark = await p1.screenshot();
  const forced = await browser.newContext({ viewport: { width: 375, height: 667 }, colorScheme: 'light' });
  const p2 = await forced.newPage();
  await p2.goto('./#/welcome');
  await p2.getByTestId('welcome-start').click();
  for (let i = 0; i < 3; i++) await p2.getByTestId(`entry-tick-${i}`).check();
  await p2.getByTestId('entry-start').click();
  await p2.goto('./#/settings');
  await p2.getByTestId('set-dark').click();
  await expect(p2.locator('html')).toHaveAttribute('data-theme', 'dark');
  await p2.waitForTimeout(700);
  await p2.reload();
  await expect(p2.locator('html')).toHaveAttribute('data-theme', 'dark');
  await p2.goto('./?mode=preview&preset=d2-ready#/about');
  await p2.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await p2.waitForTimeout(300);
  expect((await p2.screenshot()).equals(deviceDark)).toBe(true);
  await p2.goto('./#/settings');
  await p2.getByTestId('set-system').click();
  await expect(p2.locator('html')).not.toHaveAttribute('data-theme', /.+/);
  await dev.close(); await forced.close();
});

test('reload during the 20-second pause keeps the same end time, then the end rating follows', async ({ page }) => {
  test.setTimeout(90_000);
  await consentAndStart(page);
  for (let k = 0; k < 40 && !(await page.getByTestId('pause-step').count()); k++) {
    await page.waitForTimeout(150);
    if (await page.getByTestId('pause-step').count()) break;
    if (await page.getByTestId('rate-5').count()) { await page.getByTestId('rate-5').click(); continue; }
    if (await page.getByTestId('opt-letter').count()) { await page.getByTestId('opt-letter').click(); continue; }
    if (await page.getByTestId('opt-calm1').count()) await page.getByTestId('opt-calm1').click();
    if (await page.getByTestId('keep').count()) { await page.getByTestId('keep').click(); continue; }
    await page.getByTestId('forward').click();
  }
  await expect(page.getByTestId('pause-step')).toBeVisible();
  await expect(page.getByTestId('privacy-line')).toHaveCount(0);
  await page.waitForTimeout(800);
  const end1 = (await store(page)).drafts['part:d1'].pauseEndsAt;
  expect(end1).toBeTruthy();
  await page.reload();
  await expect(page.getByTestId('pause-step')).toBeVisible();
  await page.waitForTimeout(600);
  expect((await store(page)).drafts['part:d1'].pauseEndsAt).toBe(end1);
  await expect(page.locator('h1')).toHaveText('How strong is the sting right now?', { timeout: 25_000 });
  await expect(page.getByTestId('rate-0')).toBeVisible();
});

test('offline: after the first load, a reload opens the app and first aid can be finished', async ({ page, context }) => {
  await page.goto('./#/welcome');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('h1')).toHaveText('After the Laugh');
  await page.getByTestId('welcome-start').click();
  for (let i = 0; i < 3; i++) await page.getByTestId(`entry-tick-${i}`).check();
  await page.getByTestId('entry-start').click();
  await walk(page);
  await expect(page.locator('h1')).toHaveText("You've finished the first part");
  await context.setOffline(false);
  void KEY;
});
