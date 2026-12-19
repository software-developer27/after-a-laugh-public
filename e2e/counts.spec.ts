// Anonymous step counts in the browser: what is sent, and when nothing is.
import { test, expect, type Page } from '@playwright/test';
import { preview } from './helpers';

function beacons(page: Page) {
  const sent: { url: string; method: string; body: string | null }[] = [];
  page.on('request', (r) => { if (r.url().includes('/api/count')) sent.push({ url: r.url(), method: r.method(), body: r.postData() }); });
  return sent;
}
async function start(page: Page) {
  for (let i = 0; i < 3; i++) await page.getByTestId(`entry-tick-${i}`).check();
  await page.getByTestId('entry-start').click();
  await expect(page.getByTestId('pause')).toBeVisible();
  await page.waitForTimeout(400);
}

test('starting sends the one word "started": a POST with no body, to this site only', async ({ page, context }) => {
  const sent = beacons(page);
  await page.goto('./#/welcome');
  await expect(page.getByTestId('counts-line')).toHaveText('Anonymous usage statistics: on. Nothing you enter leaves this device. Turn off');
  await page.goto('./#/entry');
  await start(page);
  expect(sent.map((x) => new URL(x.url).pathname + new URL(x.url).search)).toEqual(['/api/count?e=started']);
  expect(sent[0].method).toBe('POST');
  expect(sent[0].body ?? '').toBe('');
  expect(new URL(sent[0].url).origin).toBe(new URL(page.url()).origin);
  expect(await context.cookies()).toEqual([]);
});

test('"Turn off" on the first screen: nothing is sent, and Settings shows it off', async ({ page }) => {
  const sent = beacons(page);
  await page.goto('./#/welcome');
  await page.getByTestId('counts-toggle').click();
  await expect(page.getByTestId('counts-line')).toHaveText('Anonymous usage statistics: off. Nothing you enter leaves this device. Turn on');
  await page.goto('./#/entry');
  await start(page);
  expect(sent).toEqual([]);
  await page.goto('./#/settings');
  await expect(page.getByTestId('counts-switch')).not.toBeChecked();
});

test('preview mode never sends', async ({ page }) => {
  const sent = beacons(page);
  await page.goto(preview('fresh', '#/entry'));
  await start(page);
  await page.goto(preview('d1-left-open', '#/part/d1/run'));
  await page.waitForTimeout(300);
  expect(sent).toEqual([]);
});

test('About lists every word that can be sent and says what the server keeps', async ({ page }) => {
  await page.goto(preview('d2-ready', '#/about'));
  const words = page.getByTestId('about-words');
  for (const w of ['started', 'firstaid', 'checkin1', 'checkin2', 'followup1', 'followup2', 'closed', 'daily', 'card', 'steps']) await expect(words).toContainText(`${w}:`);
  await expect(page.getByTestId('about-privacy')).toContainText('It does not keep your internet address');
  await expect(page.getByTestId('about-privacy')).not.toContainText('no analytics');
});
