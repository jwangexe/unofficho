/** Controls outside the question screen are at least 44 px, and still fit a 320 px phone. */
import { expect, test, type Locator, type Page } from '@playwright/test';

const USER = { id: 'test', email: 'test@example.com', name: 'Test', country: null, emailVerified: true, hasPassword: true, google: false };

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.addInitScript((user) => {
    localStorage.setItem('unofficho.account', JSON.stringify(user));
    localStorage.setItem('unofficho.level', 'icho');
    localStorage.setItem('unofficho.snow', '0');
    localStorage.setItem('unofficho.tutorial.calc', '1');
  }, USER);
  await page.setViewportSize({ width: 320, height: 640 });
});

async function bigEnough(page: Page, controls: Locator) {
  await expect(controls.first()).toBeVisible();
  // A panel still opening is measured smaller than it is.
  await page.waitForFunction(() =>
    document.getAnimations().every((x) => x.playState !== 'running' || x.effect?.getComputedTiming().endTime === Infinity),
  );
  // Again if the app has just taken over from the pre-rendered page, whose controls are gone.
  await expect(async () => {
    for (const c of await controls.all()) {
      const box = await c.boundingBox();
      expect(Math.min(box?.width ?? 0, box?.height ?? 0), await c.innerText({ timeout: 1000 })).toBeGreaterThanOrEqual(44);
    }
  }).toPass({ timeout: 10_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
}

test('the homepage’s guide links', async ({ page }) => {
  await page.goto('/');
  await bigEnough(page, page.getByRole('region', { name: 'Guides by competition' }).getByRole('link'));
});

test('the Reagents and Book chips', async ({ page }) => {
  await page.goto('/reagents');
  await bigEnough(page, page.getByRole('navigation', { name: 'Reagent modes' }).getByRole('button'));
  await page.goto('/book');
  await bigEnough(page, page.getByRole('navigation', { name: 'Chapters' }).getByRole('button'));
});

test('Rad’s Mechanisms tour, and the mechanism card', async ({ page }) => {
  await page.goto('/calc?ids=mech%3Amech-consecutive');
  const tour = page.getByRole('dialog');
  await bigEnough(page, tour.getByRole('button'));
  await tour.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Blocks', exact: true }).click();
  await bigEnough(page, page.getByRole('group', { name: 'How to answer' }).getByRole('button'));
});
