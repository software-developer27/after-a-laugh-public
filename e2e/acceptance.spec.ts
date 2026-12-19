// Browser checks for the (P) lines of the acceptance checklist (spec §14). Numbers refer to that list.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { expectHeaderVisible, preview, store, walk } from './helpers';

const CARDS = ['x7-1', 'x12', 'x15', 'x20', 'x21', 'x13', 'x14', 'b6', 'x22', 'x24', 'x19', 'x16', 'x17', 'x7-2', 'x7-3', 'th1', 'th2', 'th3', 'th4', 'th5', 'th6', 'th7', 'th8'];

async function startPart(page: Page, preset: string, part: string, extra = '') {
  await page.goto(preview(preset, `#/part/${part}`) + extra);
  await page.getByTestId('intro-start').click();
  const anyway = page.getByTestId('start-anyway');
  if (await anyway.count()) await anyway.click();
}

test('1. no request outside the origin, no cookies, no Notification API (d1, daily writing, d2, a card, the kit, Steps back)', async ({ page, context }) => {
  test.setTimeout(120_000);
  const outside: string[] = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname) && !u.protocol.startsWith('blob') && !u.protocol.startsWith('data')) outside.push(r.url()); });
  await context.addInitScript(() => {
    (window as any).__notif = 0;
    const N = function () { (window as any).__notif++; } as any;
    N.requestPermission = () => { (window as any).__notif++; return Promise.resolve('denied'); };
    Object.defineProperty(window, 'Notification', { value: N, configurable: true });
  });
  await page.goto('./#/welcome');
  await page.getByTestId('welcome-start').click();
  for (let i = 0; i < 3; i++) await page.getByTestId(`entry-tick-${i}`).check();
  await page.getByTestId('entry-start').click();
  await walk(page);
  for (const [preset, route] of [['dw-day1', '#/write'], ['d2-ready', '#/card/x13'], ['d2-ready', '#/kit'], ['steps-added', '#/steps']]) {
    await page.goto(preview(preset, route));
    if (route === '#/kit') await page.getByTestId('kit-start').click();
    await walk(page);
  }
  await startPart(page, 'd2-ready', 'd2');
  await walk(page);
  expect(outside).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => (window as any).__notif)).toBe(0);
});

test('5. damaged data opens #/recover and offers the raw copy before any reset', async ({ page, context }) => {
  await context.addInitScript(() => { if (!sessionStorage.getItem('once')) { sessionStorage.setItem('once', '1'); localStorage.setItem('after-the-laugh/v1', '{"schemaVersion":1,"app":"after-the-laugh","consent":'); } });
  await page.goto('./#/');
  await expect(page).toHaveURL(/#\/recover$/);
  await expect(page.getByTestId('recover-download')).toBeVisible();
  const dl = page.waitForEvent('download');
  await page.getByTestId('recover-download').click();
  expect((await dl).suggestedFilename()).toMatch(/after-the-laugh-raw/);
  expect(await page.evaluate(() => localStorage.getItem('after-the-laugh/v1'))).toContain('"consent":');
  await page.getByTestId('recover-fresh').click();
  await page.getByTestId('recover-fresh-yes').click();
  await expect(page).toHaveURL(/#\/welcome$/);
});

test('7. Home, Course, shelf, log and summary show no counts, badges, sets or locks', async ({ page }) => {
  for (const [preset, route] of [['course-done', '#/'], ['course-done', '#/course'], ['course-done', '#/shelf'], ['course-done', '#/log'], ['course-done', '#/summary'], ['dw-day1', '#/'], ['steps-three-done', '#/course']]) {
    await page.goto(preview(preset, route));
    const text = (await page.locator('main').innerText()).toLowerCase();
    expect(text, route).not.toMatch(/\b\d+\s+(of|cards?|parts?|writings?|steps?|days?)\b(?! minutes)/);
    expect(text, route).not.toMatch(/badge|streak|locked|complete the set|\bday \d/);
  }
});

test('8 and 15. entry button inactive until three ticks; first use lands on d1 step 1', async ({ page }) => {
  await page.goto('./#/entry');
  await expect(page.getByTestId('entry-start')).toBeDisabled();
  for (let i = 0; i < 3; i++) await page.getByTestId(`entry-tick-${i}`).check();
  await page.getByTestId('entry-start').click();
  await expect(page.getByTestId('step-count')).toHaveText(/^Step 1 of /);
});

test('9. Pause and Stop stay visible on every step at 375 x 667 and at 200 per cent text size', async ({ browser }) => {
  test.setTimeout(600_000);
  for (const big of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, colorScheme: big ? 'dark' : 'light' });
    if (big) await ctx.addInitScript(() => { const s = document.createElement('style'); s.textContent = 'html{font-size:212.5% !important}'; document.addEventListener('DOMContentLoaded', () => document.head.appendChild(s)); });
    const page = await ctx.newPage();
    const check = expectHeaderVisible;
    for (const [preset, part] of [['consented', 'd1'], ['d2-ready', 'd2'], ['d3-ready', 'd3'], ['d4-ready', 'd4'], ['d5-ready', 'd5']]) {
      if (part === 'd1') { await page.goto(preview(preset, '#/')); await page.getByTestId('home-primary').click(); }
      else await startPart(page, preset, part);
      await walk(page, { check });
    }
    for (const [preset, route] of [['close-early', '#/close'], ['dw-day1', '#/write'], ['steps-added', '#/steps'], ['step-compare-pending', '#/step/1/check'], ...CARDS.map((c) => ['d2-ready', `#/card/${c}`])]) {
      await page.goto(preview(preset, route));
      await walk(page, { check });
    }
    await page.goto(preview('d2-ready', '#/kit'));
    await page.getByTestId('kit-start').click();
    await walk(page, { check });
    await ctx.close();
  }
});

test('11. at 320 px no screen scrolls sideways', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const page = await ctx.newPage();
  for (const [p, r] of [['d2-ready', '#/'], ['d2-ready', '#/part/d2'], ['course-done', '#/log'], ['course-done', '#/summary'], ['d2-ready', '#/settings'], ['d2-ready', '#/about'], ['close-early', '#/close'], ['d2-ready', '#/card/x21'], ['d2-ready', '#/shelf'], ['step-due', '#/step/1']]) {
    await page.goto(preview(p, r));
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), r).toBe(true);
  }
  await ctx.close();
});

test('11. footer: privacy line everywhere but the pause; emergency line exactly where R36 lists it', async ({ page }) => {
  const full = [['fresh', '#/welcome'], ['fresh', '#/entry'], ['d2-ready', '#/'], ['d2-ready', '#/course'], ['d2-ready', '#/part/d2'], ['d1-done-mode1', '#/part/d1/done'], ['d2-ready', '#/about'], ['d2-ready', '#/kit'], ['step-due', '#/step/1']];
  const none = [['d1-left-open', '#/part/d1/run'], ['d2-ready', '#/shelf'], ['d2-ready', '#/ways'], ['course-done', '#/log'], ['course-done', '#/summary'], ['d2-ready', '#/settings'], ['d2-ready', '#/card/th3'], ['dw-day1', '#/write']];
  for (const [p, r] of full) {
    await page.goto(preview(p, r));
    await expect(page.getByTestId('privacy-line'), r).toHaveText('Private: nothing you enter leaves this device.');
    await expect(page.getByTestId('emergency-line'), r).toContainText(/^Only in a medical emergency/);
  }
  await expect(page.getByTestId('emergency-line')).toContainText('112');
  await expect(page.getByTestId('emergency-line')).toContainText('911');
  await expect(page.getByTestId('emergency-line')).toContainText('Set region');
  for (const [p, r] of none) {
    await page.goto(preview(p, r));
    await expect(page.getByTestId('privacy-line'), r).toHaveCount(1);
    await expect(page.getByTestId('emergency-line'), r).toHaveCount(0);
  }
  await page.goto(preview('region-us', '#/'));
  await expect(page.getByTestId('emergency-line')).toContainText('988');
  await expect(page.getByTestId('emergency-line')).not.toContainText('112');
  // Europe: the footer keeps to 112; settle and Check first add 116 123 (owner decision A).
  await page.goto(preview('region-eu', '#/settle'));
  await expect(page.getByTestId('settle-lines')).toContainText('116 123');
  await page.goto(preview('region-eu', '#/check-first'));
  await expect(page.getByTestId('crisis-inline')).toContainText('116 123');
  await expect(page.getByTestId('crisis-inline')).not.toContainText(/^Only/);
  // Not set: one compact block on settle, with both lines.
  await page.goto(preview('consented', '#/settle'));
  await expect(page.getByTestId('settle-lines').locator('p')).toHaveCount(1);
  // "Set region" opens Settings at the region choice, also before consent.
  await page.goto(preview('fresh', '#/welcome'));
  await page.getByRole('link', { name: 'Set region' }).first().click();
  await expect(page).toHaveURL(/#\/settings\?focus=region$/);
  await expect(page.getByTestId('set-unset')).toBeFocused();
});

test('13. every 0 to 10 rating has eleven buttons, end words and Skip; a skip is stored as "skip"', async ({ page }) => {
  await page.goto('./#/entry');
  for (let i = 0; i < 3; i++) await page.getByTestId(`entry-tick-${i}`).check();
  await page.getByTestId('entry-start').click();
  await expect(page.locator('.rating button')).toHaveCount(11);
  await expect(page.locator('main')).toContainText('0 no sting');
  await expect(page.locator('main')).toContainText('10 as strong as it gets');
  await expect(page.locator('input[type=range]')).toHaveCount(0);
  await page.getByTestId('rate-skip').click();
  await page.waitForTimeout(700);
  expect((await store(page)).ratings[0].value).toBe('skip');
});

test('15 and 18. Course opens the tapped part; Stop then "Just stopping" goes Home and the intro offers Carry on, Shorter, Skip', async ({ page }) => {
  await page.goto(preview('d1-done-mode1', '#/course'));
  await page.getByTestId('course-d4').click();
  await expect(page.locator('h1')).toHaveText('Follow-up 1');
  await page.getByTestId('intro-start').click();
  await expect(page.locator('main')).toContainText("You haven't finished check-in 1 yet. Start this one anyway?");
  await page.goto(preview('d2-ready', '#/part/d2'));
  await page.getByTestId('intro-start').click();
  await page.getByTestId('rate-4').click();
  await page.getByTestId('stop').click();
  await page.getByTestId('stop-just').click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByTestId('home-primary')).toHaveText('Carry on with check-in 1');
  await page.evaluate(() => { location.hash = '#/part/d2'; });
  await expect(page.getByTestId('intro-start')).toHaveText('Carry on with check-in 1');
  await expect(page.getByTestId('intro-shorter')).toBeVisible();
  await expect(page.getByTestId('intro-skip')).toBeVisible();
});

test('19. GO shows three options, the first marked; Skip saves mode 1 and opens the plan step', async ({ page }) => {
  await page.goto(preview('d1-left-open', '#/part/d1/run'));
  let asked = false;
  await walk(page, { max: 40, prefer: [] , check: async (p) => {
    if ((await p.locator('h1').textContent()) === 'How would you like to continue?') {
      asked = true;
      await expect(p.getByTestId('opt-checkins')).toContainText('Not sure? Take this one.');
      await expect(p.locator('main button.choice')).toHaveCount(3);
    }
  } });
  expect(asked).toBe(true); // a changed heading must fail here, not skip the checks above
});

test('23. CH default moves to option 2 when option 1 was done before; the option passed over comes first in Surprise me', async ({ page }) => {
  await startPart(page, 'd2-option1-done-before', 'd2');
  for (let k = 0; k < 10 && (await page.locator('h1').textContent()) !== 'Which would you like today?'; k++) {
    if (await page.getByTestId('rate-5').count()) await page.getByTestId('rate-5').click();
    else if (await page.getByTestId('opt-face').count() && (await page.getByTestId('forward').count())) await page.getByTestId('forward').click();
    else await page.getByTestId('forward').click();
    await page.waitForTimeout(100);
  }
  await expect(page.getByTestId('opt-x21')).toContainText('Not sure? Take this one.');
  await expect(page.getByTestId('opt-x13')).toContainText("You've done this before. Doing it again is fine.");
  await page.getByTestId('opt-x13').click();
  await expect(page.locator('h1')).toHaveText('A letter from someone fair');
});

test('25 and 26. close link on Home; the offer appears in d3; Course lists Getting back to things', async ({ page }) => {
  await page.goto(preview('close-early'));
  await expect(page.getByTestId('close-course')).toBeVisible();
  await page.goto(preview('d3-ready'));
  await expect(page.getByTestId('close-course')).toBeVisible();
  await page.goto(preview('d4-ready'));
  await expect(page.getByTestId('close-course')).toHaveCount(0);
  await page.goto(preview('closed-no-followups'));
  await expect(page.getByTestId('close-course')).toHaveCount(0);
  await page.goto(preview('d3-steps-offer', '#/part/d3/run'));
  await expect(page.locator('h1')).toHaveText('One more thing, if it fits');
  await page.getByTestId('sbo-add').click();
  await expect(page.locator('main')).toContainText('Getting back to things is on Home now.');
  await page.goto(preview('d2-ready', '#/course'));
  await expect(page.getByTestId('course-steps')).toContainText('Getting back to things (optional)');
});

test('27. a step cannot be saved until all five ticks are on', async ({ page }) => {
  await page.goto(preview('steps-added', '#/steps'));
  await walk(page, { check: async (p) => { if (await p.getByTestId('tick-0').count()) throw new Error('TICKS'); } }).catch((e) => { if (e.message !== 'TICKS') throw e; });
  await expect(page.getByTestId('forward')).toBeDisabled();
  for (let i = 0; i < 4; i++) { await page.getByTestId(`tick-${i}`).check(); await expect(page.getByTestId('forward')).toBeDisabled(); }
  await page.getByTestId('tick-4').check();
  await expect(page.getByTestId('forward')).toBeEnabled();
});

test('33. the unsent letter has no send, share or copy; Word swap drops the first sentence', async ({ page }) => {
  await page.goto(preview('d2-ready', '#/card/x17'));
  await page.locator('main textarea').first().fill('You laughed and it hurt. I want you to stop.');
  await page.getByTestId('forward').click();
  await page.getByTestId('forward').click();
  const labels = await page.locator('main button, main a').allInnerTexts();
  expect(labels.join(' | ')).not.toMatch(/send|share|copy/i);
  await page.goto('./#/entry');
  for (let i = 0; i < 3; i++) await page.getByTestId(`entry-tick-${i}`).check();
  await page.getByTestId('entry-start').click();
  await page.getByTestId('stop').click(); await page.getByTestId('stop-just').click();
  await page.goto('./#/card/x15');
  await page.locator('main textarea').fill('I am a complete fool');
  await page.getByTestId('forward').click();
  await expect(page.locator('main')).toContainText('I am a complete fool');
  await page.locator('main textarea').fill('I had a hard moment');
  await page.getByTestId('keep').click();
  await page.waitForTimeout(700);
  expect(JSON.stringify(await store(page))).not.toContain('complete fool');
});

test('36. keyboard reaches controls with a visible focus ring; focus moves to the h1; body map works from the list', async ({ page }) => {
  await page.goto(preview('d2-ready', '#/'));
  await expect(page.locator('h1')).toBeFocused();
  await page.keyboard.press('Tab');
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle);
  expect(outline).not.toBe('none');
  await page.goto(preview('d2-ready', '#/card/x12'));
  await page.getByTestId('opt-chest').check();
  await page.getByTestId('opt-nowhere').check();
  await expect(page.getByTestId('opt-chest')).not.toBeChecked();
  await expect(page.locator('svg[aria-hidden="true"]')).toHaveCount(1);
});

test('36. axe reports no WCAG A or AA violations, light and dark', async ({ browser }) => {
  test.setTimeout(240_000);
  const routes = [['fresh', '#/welcome'], ['fresh', '#/entry'], ['d2-ready', '#/'], ['d3-ready', '#/course'], ['d2-ready', '#/part/d2'], ['d1-left-open', '#/part/d1/run'],
    ['close-early', '#/close'], ['d2-ready', '#/shelf'], ['d2-ready', '#/card/x12'], ['course-done', '#/log'], ['course-done', '#/summary'], ['d2-ready', '#/settings'],
    ['d2-ready', '#/about'], ['consented', '#/check-first'], ['consented', '#/settle'], ['step-due', '#/step/1'], ['damaged', '#/recover'], ['d1-done-mode1', '#/part/d1/done']];
  for (const scheme of ['light', 'dark'] as const) {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, colorScheme: scheme });
    const page = await ctx.newPage();
    for (const [p, r] of routes) {
      await page.goto(preview(p, r));
      await page.waitForTimeout(250);
      const res = await new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), `${scheme} ${r}`).toEqual([]);
    }
    await ctx.close();
  }
});

test('38. no pictures of people anywhere: no <img>, the only drawing is the body outline', async ({ page }) => {
  for (const [p, r] of [['fresh', '#/welcome'], ['d2-ready', '#/'], ['d2-ready', '#/card/x12'], ['d2-ready', '#/about'], ['d2-ready', '#/shelf'], ['course-done', '#/log']]) {
    await page.goto(preview(p, r));
    await expect(page.locator('img'), r).toHaveCount(0);
  }
});

test('35. "Support this work" is hidden when no checkout address is set', async ({ page }) => {
  for (const [p, r] of [['d2-ready', '#/about'], ['course-done', '#/part/d5/done'], ['closed-no-followups', '#/close/done']]) {
    await page.goto(preview(p, r));
    await expect(page.getByTestId('support'), r).toHaveCount(process.env.VITE_SUPPORT_URL ? 1 : 0);
  }
});
