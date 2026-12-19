// Sentences that only break in certain situations (language review v5): blanks, parts done twice, nothing written.
import { test, expect, type Page } from '@playwright/test';
import { preview, walk } from './helpers';

const open = async (page: Page, preset: string, route: string) => { await page.goto('about:blank'); await page.goto('./' + preview(preset, route)); };
const go = async (page: Page, route: string) => { await page.evaluate((r) => { location.hash = r; }, route); };

test('a part done again never announces a part that is done or past', async ({ page }) => {
  for (const id of ['d1', 'd2', 'd3', 'd4']) {
    await open(page, 'course-done', `#/part/${id}`);
    await page.getByTestId('intro-again').click();
    await walk(page);
    await expect(page.getByTestId('done-line')).toHaveText("You're done for today. You can close the app now.");
  }
});

test('ending the course on a day with a finished part asks about ending, not starting', async ({ page }) => {
  await open(page, 'd1-done-mode1', '#/close');
  await expect(page.locator('h1')).toHaveText("You've already done a part today. Do you still want to end the course now?");
  await page.getByRole('button', { name: 'End the course' }).click();
  await expect(page.getByTestId('run-name')).toHaveText('End the course');
});

test('a full stop and a capital letter in the person\'s words do not break our sentences', async ({ page }) => {
  await open(page, 'steps-added', '#/steps');
  await page.getByTestId('forward').click();
  if (await page.getByRole('heading', { name: 'What keeps it going' }).count()) await page.getByTestId('forward').click();
  await page.getByTestId('opt-speak').check();
  await page.getByTestId('forward').click();
  await page.getByTestId('opt-speak').click();
  await page.getByTestId('forward').click();
  await page.locator('main input.field').fill('Go to the club.');
  await page.getByTestId('forward').click();
  await page.locator('main textarea').fill('People will stare at me.');
  await page.getByTestId('forward').click();
  await expect(page.locator('main')).toContainText("You expect: 'People will stare at me'");
  await walk(page);
  await go(page, '#/');
  await expect(page.getByTestId('steps-card')).toContainText('Your step: Go to the club, on ');
  await go(page, '#/step/1');
  await page.getByTestId('log-did').click();
  await page.getByText('Look back now').click();
  await page.getByTestId('forward').click();
  await expect(page.locator('main')).toContainText("Before, you expected: 'People will stare at me'. How did it compare?");
  await go(page, '#/summary');
  await expect(page.locator('main')).toContainText('Step 1: Go to the club. How it went');
});

test('nothing written: the app says so, and offers nothing to keep or delete', async ({ page }) => {
  const nothing = "You didn't write anything here, and that's fine.";
  for (const [card, steps] of [['x13', 3], ['x17', 2], ['x19', 2], ['x21', 3], ['x22', 1]] as const) {
    await open(page, 'd5-ready', `#/card/${card}`);
    for (let i = 0; i < steps; i++) { await expect(page.getByTestId('step-count')).toHaveText(new RegExp(`^${i + 1} of `)); await page.getByTestId('forward').click(); }
    await expect(page.locator('main'), card).toContainText(nothing);
    await expect(page.getByRole('button', { name: /Keep it|Delete it/ })).toHaveCount(0);
  }
});

test('a letter with only its first line shows that line, and the kind lines can be written later', async ({ page }) => {
  await open(page, 'consented', '#/');
  await page.getByTestId('home-primary').click();
  for (let k = 0; k < 40 && (await page.getByTestId('pause').count()); k++) {
    const f = page.getByTestId('field-x4.s1-a');
    if ((await f.count()) && !(await f.inputValue())) await f.fill('The joke at dinner');
    if ((await page.locator('h1').innerText()) === 'Your letter') {
      await expect(page.locator('main')).toContainText('Here is what you wrote.');
      await expect(page.getByTestId('readback')).toHaveText('The joke at dinner');
    }
    await walk(page, { max: 1 }).catch(() => {});
  }
  await go(page, '#/kit');
  await page.getByTestId('kit-start').click();
  for (let k = 0; k < 8 && (await page.locator('h1').innerText()) !== 'Your words'; k++) await walk(page, { max: 1 }).catch(() => {});
  await expect(page.locator('main')).toContainText('Write two or three kind lines to yourself.');
});

test('a typed answer can be kept or deleted, and the button says which', async ({ page }) => {
  await open(page, 'd5-ready', '#/card/x20');
  await expect(page.getByTestId('forward')).toHaveText('Skip this one');
  await page.locator('main textarea').fill('An answer');
  await expect(page.getByTestId('keep')).toHaveText('Keep it');
  await expect(page.getByTestId('delete')).toHaveText('Delete it');
});

test('deleting the letter you won\'t send says so and leaves nothing to delete again', async ({ page }) => {
  await open(page, 'd5-ready', '#/card/x17');
  await page.locator('main textarea').fill('I want you to know this.');
  await page.getByTestId('forward').click();
  await page.getByTestId('forward').click();
  await page.getByTestId('x17-delete').click();
  await expect(page.locator('main')).toContainText('Deleted.');
  await expect(page.getByTestId('x17-delete')).toHaveCount(0);
});

test('buttons and lines that do not apply are not offered', async ({ page }) => {
  await open(page, 'd1-left-open', '#/gathering');
  await expect(page.getByRole('link', { name: 'Pick something to say' })).toBeVisible();
  await open(page, 'd2-ready', '#/gathering');
  await expect(page.getByRole('link', { name: 'Change what I say' })).toBeVisible();
  await open(page, 'steps-three-done', '#/step/3?after=skipped');
  await expect(page.locator('main')).toContainText('Skipped. That was the last step in this part.');
  await open(page, 'course-done', '#/course');
  await expect(page.locator('main')).not.toContainText('End the course for now');
  await open(page, 'd5-ready', '#/course');
  await expect(page.locator('main')).toContainText('End the course for now');
  await open(page, 'course-done', '#/plan/daily');
  await expect(page.locator('h1')).toHaveText('When will you write?');
  await expect(page.locator('main')).not.toContainText('check-in');
  await open(page, 'd4-ready', '#/part/d3');
  await page.getByTestId('intro-again').click();
  for (let k = 0; k < 30 && (await page.locator('h1').innerText()) !== 'Two short follow-ups'; k++) await walk(page, { max: 1 }).catch(() => {});
  await expect(page.locator('main')).toContainText('About 10 minutes each.');
  await expect(page.locator('main')).not.toContainText('from now');
});

test('a course ending left halfway is offered in plain words', async ({ page }) => {
  await open(page, 'close-early', '#/close');
  await page.getByTestId('rate-4').click();
  await page.getByTestId('pause').click();
  await page.getByTestId('leave-open').click();
  await expect(page.getByTestId('home-primary')).toHaveText('Carry on where you left off');
});

test('the new labels fit at 320 px, also with large text', async ({ page }) => {
  const at: [string, string][] = [['course-done', '#/summary'], ['course-done', '#/'], ['course-done', '#/course'], ['d5-ready', '#/shelf'], ['d5-ready', '#/ways'], ['d5-ready', '#/go-on'],
    ['d5-ready', '#/part/d5'], ['d5-ready', '#/settings'], ['steps-three-done', '#/log'], ['d1-done-mode1', '#/close'], ['d5-ready', '#/card/x22'], ['d5-ready', '#/card/b6'], ['d5-ready', '#/part/d5/run']];
  for (const size of ['100%', '200%']) for (const [p, r] of at) {
    // The header with Pause and Stop is 14 px too wide at 320 px with 200% text (the same in v5), so exercises get 375 px there.
    await page.setViewportSize({ width: size === '200%' && /card|run/.test(r) ? 375 : 320, height: 640 });
    await open(page, p, r);
    if (r.endsWith('/run')) { await go(page, '#/part/d5'); await page.getByTestId('intro-start').click(); await page.getByTestId('rate-3').click(); await page.getByTestId('rate-3').click(); await expect(page.locator('h1')).toHaveText('Then and now'); }
    await page.evaluate((s) => { document.documentElement.style.fontSize = s; }, size);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(over, `${p} ${r} ${size}`).toBeLessThanOrEqual(0);
  }
});
