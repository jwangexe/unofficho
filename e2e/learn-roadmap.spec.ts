/** The roadmap that Learn opens on. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const USER = { id: 'test', email: 'test@example.com', name: 'Test', country: null, emailVerified: true, hasPassword: true, google: false };

async function start(page: Page, storage: Record<string, string> = {}) {
  await page.route('**/api/**', (route) => route.abort());
  await page.addInitScript(
    (items) => {
      for (const [k, v] of Object.entries(items)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
    },
    { 'unofficho.account': JSON.stringify(USER), 'unofficho.level': 'gcse', 'unofficho.snow': '0', ...storage },
  );
}
/** Mark questions solved, as solving them would. */
const solve = (page: Page, ids: string[]) =>
  page.evaluate(
    (ids) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('unofficho');
        open.onsuccess = () => {
          const t = open.result.transaction('settings', 'readwrite');
          const value = Object.fromEntries(ids.map((id) => [id, { done: true, at: 1 }]));
          t.objectStore('settings').put({ key: 'paperMarks', value });
          t.oncomplete = () => (open.result.close(), resolve());
          t.onerror = () => reject(t.error);
        };
      }),
    ids,
  );
const stops = (page: Page) => page.getByRole('main').getByRole('listitem').getByRole('link');
const both = (id: string) => [`learn-${id}`, `learn-${id}-own`];

test('a new student starts at the first stop; Back returns to the road', async ({ page }) => {
  await start(page);
  await page.goto('/learn');
  await expect(page.getByRole('heading', { name: 'Learn', level: 1 })).toBeVisible();
  await expect(page.getByText('0 of 25 lessons done')).toBeVisible();
  await expect(stops(page)).toHaveCount(25);
  await expect(stops(page).first()).toHaveAttribute('aria-current', 'step');
  await expect(stops(page).first()).toContainText('Start here');
  await expect(page.locator('main [aria-current]')).toHaveCount(1);

  await stops(page).filter({ hasText: 'Titration' }).click();
  await expect(page.getByRole('combobox', { name: 'Lesson' }).locator('option:checked')).toHaveText(/Titration/);
  await expect(page.getByRole('region', { name: 'Question 1' })).toBeVisible();
  await page.goBack();
  // The road opens where they were, not at the top.
  const titration = stops(page).filter({ hasText: 'Titration' });
  await expect(titration).toHaveAttribute('aria-current', 'step');
  await expect(titration).toBeInViewport();
});

for (const [width, theme] of [
  [320, 'light'],
  [375, 'dark'],
  [1280, 'light'],
] as const)
  test(`shows what is done, and fits ${width} px (${theme})`, async ({ page }) => {
    await start(page, { 'unofficho.theme': theme });
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/learn');
    await expect(stops(page)).toHaveCount(25);
    await solve(page, [...both('formula-mass'), ...both('isotopes'), 'learn-percentage-by-mass', 'learn-particles']);
    await page.evaluate(() => localStorage.setItem('unofficho.lesson', 'learn-isotopes'));
    await page.reload();
    await expect(page.getByText('2 of 25 lessons done')).toBeVisible();
    await expect(stops(page).nth(0)).toContainText('Done');
    // The one after the last finished, though half of it is done.
    await expect(stops(page).nth(2)).toHaveAttribute('aria-current', 'step');
    await expect(stops(page).nth(2)).toContainText('Continue');
    await expect(stops(page).nth(4)).toContainText('1/2 done');
    expect(await page.locator('main').evaluate((m) => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
    // No name runs into the next stop.
    const spill = await stops(page).evaluateAll((all) => all.filter((a) => a.scrollHeight > a.clientHeight + 1).map((a) => a.textContent));
    expect(spill).toEqual([]);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations).toEqual([]);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/roadmap-${width}.png` });
  });
