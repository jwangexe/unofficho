import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

const USER = { id: 'test', email: 'test@example.com', name: 'Test', country: null, emailVerified: true, hasPassword: true, google: false };

/** A signed-in student who has not used the flowchart before. */
test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.addInitScript((user) => {
    localStorage.setItem('unofficho.account', JSON.stringify(user));
    localStorage.setItem('unofficho.level', 'icho');
    localStorage.setItem('unofficho.snow', '0');
  }, USER);
});

const guide = (page: Page) => page.getByRole('complementary', { name: 'Rad’s guide' });
const block = (page: Page, name: string) =>
  page.locator('.react-flow__node').filter({ has: page.getByRole('group', { name, exact: true }) });
const add = (page: Page, name: string) => page.getByRole('region', { name: 'Blocks' }).getByRole('button', { name, exact: true }).click();
/** Connect by tapping the dot, then the gap's dot. */
async function connect(from: Locator, to: Locator, gap: string) {
  await from.locator('.react-flow__handle.source').click();
  await to.locator(`[data-handleid="${gap}"]`).click();
}
const given = (page: Page, key: string) => page.locator(`.react-flow__node[data-id="g.${key}"]`);
const answer = (page: Page) => page.locator('.react-flow__node[data-id="answer"]');
const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/start-${name}.png` });
};
async function axe(page: Page) {
  await page.waitForFunction(() =>
    document.getAnimations().every((x) => x.playState !== 'running' || x.effect?.getComputedTiming().endTime === Infinity),
  );
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
}

for (const [name, width, height] of [
  ['phone', 375, 667],
  ['laptop', 1280, 800],
] as const)
  test(`the starter sequence on a ${name}: one block missing, then two, then a blank canvas`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/start');
    await expect(guide(page)).toContainText('One block is missing');
    // The moles in one tablet are there already.
    await expect(block(page, 'Moles from mass')).toContainText('0.005');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await axe(page);
    await shot(page, `${name}-1`);
    await add(page, 'Multiply');
    await expect(guide(page)).toContainText('Now connect “Multiply”');
    const times = block(page, 'Multiply');
    await connect(page.locator('.react-flow__node[data-id="one"]'), times, 'a');
    await expect(guide(page)).toContainText('Fill the other gap');
    await connect(given(page, 'count'), times, 'b');
    await expect(guide(page)).toContainText('You have a result');
    await shot(page, `${name}-1-built`);
    await connect(times, answer(page), 'in');
    await expect(guide(page)).toContainText('Tap Submit');
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(guide(page)).toContainText('Solved');
    await shot(page, `${name}-1-solved`);
    await page.getByRole('button', { name: 'Next ↓' }).click();

    // From here a hint is there only when asked for, and goes after the next move.
    await expect(guide(page)).toContainText('Two blocks are missing');
    await shot(page, `${name}-2`);
    await guide(page).getByRole('button', { name: 'Hint' }).click();
    await expect(guide(page)).toContainText('do the same for the second');
    await add(page, 'Moles from mass');
    await expect(guide(page)).toContainText('if you get stuck');
    const second = block(page, 'Moles from mass').last();
    await connect(given(page, 'm2'), second, 'm');
    await connect(given(page, 'Mr'), second, 'M');
    await add(page, 'Add');
    const sum = block(page, 'Add');
    await connect(page.locator('.react-flow__node[data-id="first"]'), sum, 'a');
    await connect(second, sum, 'b');
    await shot(page, `${name}-2-built`);
    await connect(sum, answer(page), 'in');
    await page.getByRole('button', { name: 'Submit' }).click();
    await page.getByRole('button', { name: 'Next ↓' }).click();

    await expect(guide(page)).toContainText('blank canvas');
    await expect(block(page, 'Moles from mass')).toHaveCount(0);
    await add(page, 'Moles from mass');
    const moles = block(page, 'Moles from mass');
    await connect(given(page, 'm'), moles, 'm');
    await connect(given(page, 'Mr'), moles, 'M');
    await connect(moles, answer(page), 'in');
    await page.getByRole('button', { name: 'Submit' }).click();
    await page.getByRole('button', { name: 'Next ↓' }).click();
    await expect(page.getByRole('heading', { name: 'That’s how flowcharts work' })).toBeVisible();
    await axe(page);
    await shot(page, `${name}-end`);

    // Nothing here counts as an answer, and Calculations no longer offers the sequence or the general tips.
    await page.getByRole('link', { name: 'Go to Calculations' }).click();
    await expect(page.getByRole('region', { name: 'Question 1' })).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Tip from Rad' })).toHaveCount(0);
    const saved = await page.evaluate(
      () =>
        new Promise<number>((done) => {
          const open = indexedDB.open('unofficho');
          open.onsuccess = () => {
            const count = open.result.transaction('attempts').objectStore('attempts').count();
            count.onsuccess = () => done(count.result);
          };
        }),
    );
    expect(saved).toBe(0);
  });

test('Calculations offers the starter sequence on a first visit; it can be skipped, and replayed from Settings', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/calc');
  const card = page.getByRole('region', { name: 'Question 1' });
  const tip = card.getByRole('complementary', { name: 'Tip from Rad' });
  await expect(tip).toHaveCount(1);
  await expect(tip).toContainText('three short problems');
  await shot(page, 'invite');
  await tip.getByRole('link', { name: 'Start' }).click();
  await expect(page).toHaveURL(/\/start$/);
  await page.getByRole('link', { name: 'Skip to Calculations' }).click();
  // Skipped: the usual tips, one at a time.
  await expect(tip).toContainText('1 of 3');
  await page.reload();
  await expect(tip).toContainText('1 of 3');

  await page.goto('/settings');
  await page.getByRole('link', { name: /^Learn the flowchart/ }).click();
  await expect(guide(page)).toContainText('One block is missing');
  // Any of the three can be opened at once.
  await page.getByRole('button', { name: 'Problem 3' }).click();
  await expect(guide(page)).toContainText('blank canvas');
});

test('the starter sequence says what is wrong with a part answer, and the flowchart is kept to try again', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/start');
  await connect(page.locator('.react-flow__node[data-id="one"]'), answer(page), 'in');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('status')).toContainText('amount in one tablet');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(block(page, 'Moles from mass')).toContainText('0.005');
  await expect(guide(page)).toBeVisible();
});
