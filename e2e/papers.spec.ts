import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Past papers download a year at a time. The service worker saves them all in the background and would answer for the
// network, so it is off here. The sign-in is as in smoke.spec.ts.
test.use({ serviceWorkers: 'block' });

const TEST_USER = {
  id: 'test',
  email: 'test@example.com',
  name: 'Test',
  country: null,
  emailVerified: true,
  hasPassword: true,
  google: false,
};
test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.addInitScript((user) => {
    localStorage.setItem('unofficho.account', JSON.stringify(user));
    localStorage.setItem('unofficho.level', 'icho');
    localStorage.setItem('unofficho.snow', '0');
    localStorage.setItem('unofficho.tutorial.calc', '1');
    localStorage.setItem('unofficho.tutorial.mechanisms', '1');
    localStorage.setItem('unofficho.calcView', 'chips');
  }, TEST_USER);
});

const YEAR_FILE = /\/assets\/icho-(\d{4})-[^/]+\.js/;

/** The years whose papers have been asked for so far. */
function yearsRequested(page: Page): string[] {
  const years: string[] = [];
  page.on('request', (r) => {
    const year = YEAR_FILE.exec(r.url())?.[1];
    if (year && !years.includes(year)) years.push(year);
  });
  return years;
}

const startAt = (page: Page, problem: string) => page.addInitScript((id) => localStorage.setItem('unofficho.paperProblem', id), problem);
const question = (page: Page, n: number) => page.getByRole('region', { name: `Question ${n}`, exact: true });
const problems = (page: Page) => page.getByRole('combobox', { name: 'Problem', exact: true });
const FAILED = 'These questions could not be loaded. Check your connection and try again.';

test('Calculations and Progress open without downloading a past paper', async ({ page }) => {
  const years = yearsRequested(page);
  await page.goto('/calc');
  await expect(question(page, 1).getByRole('button').first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.goto('/progress');
  await expect(page.getByRole('heading', { name: 'Progress', level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(years).toEqual([]);
});

test('Past papers download the year picked, and the next year when the feed runs on into it', async ({ page }) => {
  const years = yearsRequested(page);
  await startAt(page, 'icho-1981-2');
  await page.goto('/calc?mode=papers');
  await expect(
    question(page, 1)
      .getByText(/IChO 1981, Problem 2/)
      .first(),
  ).toBeVisible();
  expect(years[0]).toBe('1981');
  expect(years.length).toBeLessThanOrEqual(2);

  // On past the last problem of 1981: the list follows.
  const chosen = problems(page).locator('option:checked');
  for (let n = 2; !(await chosen.innerText()).includes('1980 Problem'); n++) {
    expect(n).toBeLessThan(60);
    await page.locator('body').press('ArrowDown');
    await expect(
      question(page, n)
        .getByText(/IChO 19\d\d, Problem/)
        .first(),
    ).toBeVisible();
    await expect(question(page, n)).not.toHaveAttribute('inert');
  }
  expect(years.slice(0, 2)).toEqual(['1981', '1980']);
  expect(await page.evaluate(() => localStorage.getItem('unofficho.paperProblem'))).toMatch(/^icho-1980-/);
});

test('a focus on a past-paper task downloads only its year', async ({ page }) => {
  const years = yearsRequested(page);
  await page.goto('/calc?ids=calc%3Aicho-1981-2-1a');
  await expect(
    question(page, 1)
      .getByText(/task 2\.1a/)
      .first(),
  ).toBeVisible();
  await expect(page.getByText('1 item')).toBeVisible();
  expect(years).toEqual(['1981']);
});

for (const [name, url] of [
  ['the picked problem', '/calc?mode=papers'],
  ['a focused feed', '/calc?ids=calc%3Aicho-1981-2-1a'],
] as const)
  test(`a paper that does not load says so and can be tried again: ${name}`, async ({ page }) => {
    await startAt(page, 'icho-1981-2');
    await page.route(YEAR_FILE, (route) => route.abort());
    await page.goto(url);
    await expect(page.getByText(FAILED)).toBeVisible();
    const retry = page.getByRole('button', { name: 'Try again' });
    expect((await retry.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations).toEqual([]);
    // Still offline: the same message again.
    await retry.click();
    await expect(page.getByText(FAILED)).toBeVisible();
    await page.unroute(YEAR_FILE);
    await retry.click();
    await expect(
      question(page, 1)
        .getByText(/task 2\.1a/)
        .first(),
    ).toBeVisible();
    await expect(page.getByText(FAILED)).toHaveCount(0);
  });

test('offline at the end of a year: the feed ends with the message, and trying again carries on', async ({ page }) => {
  // The last problem of its year; the first one of the next year does not load.
  await startAt(page, 'icho-2006-11');
  await page.route(/\/assets\/icho-2005-/, (route) => route.abort());
  await page.goto('/calc?mode=papers');
  const last = 2;
  for (let n = 1; n <= last; n++) {
    await expect(
      question(page, n)
        .getByText(/IChO 2006, Problem/)
        .first(),
    ).toBeVisible();
    await expect(question(page, n)).not.toHaveAttribute('inert');
    await page.locator('body').press('ArrowDown');
  }
  await expect(question(page, last + 1)).not.toHaveAttribute('inert');
  await expect(question(page, last + 1).getByText(FAILED)).toBeInViewport();
  await page.unroute(/\/assets\/icho-2005-/);
  await question(page, last + 1)
    .getByRole('button', { name: 'Try again' })
    .click();
  await expect(
    question(page, last + 1)
      .getByText(/IChO 2005, Problem/)
      .first(),
  ).toBeInViewport();
  await expect(problems(page).locator('option:checked')).toHaveText(/2005 Problem/);
});

test('a topic focus with no past papers to be had still deals its other questions', async ({ page }) => {
  await page.route(YEAR_FILE, (route) => route.abort());
  await page.goto('/calc?topic=kinetics');
  // By chance the first few may all be past-paper tasks; trying again picks others.
  await expect(async () => {
    const retry = page.getByRole('button', { name: 'Try again' });
    if (await retry.isVisible()) await retry.click();
    await expect(question(page, 1).getByRole('button', { name: /=/ }).first()).toBeVisible({ timeout: 1000 });
  }).toPass();
});

test('a paper that loads late does not replace the problem picked since', async ({ page }) => {
  await startAt(page, 'icho-1981-2');
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\/assets\/icho-1981-/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/calc?mode=papers');
  await expect(question(page, 1).getByText('Loading…')).toBeVisible();
  await problems(page).selectOption({ label: '2022 Problem 5: Interconversion among nitrogen oxides' });
  await expect(
    question(page, 1)
      .getByText(/IChO 2022, Problem 5/)
      .first(),
  ).toBeVisible();
  const arrived = page.waitForResponse(/\/assets\/icho-1981-/);
  release();
  await arrived;
  await page.waitForLoadState('networkidle');
  await expect(
    question(page, 1)
      .getByText(/IChO 2022, Problem 5/)
      .first(),
  ).toBeVisible();
  await expect(problems(page).locator('option:checked')).toHaveText(/2022 Problem 5/);
});
