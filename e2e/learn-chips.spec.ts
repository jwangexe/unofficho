/** Learn worked in Chips, which needs no pointer, on the smallest phone. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const USER = { id: 'test', email: 'test@example.com', name: 'Test', country: null, emailVerified: true, hasPassword: true, google: false };

test('a lesson can be switched to Chips, and fits a 320 px phone', async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.addInitScript((user) => {
    localStorage.setItem('unofficho.account', JSON.stringify(user));
    localStorage.setItem('unofficho.level', 'gcse');
    localStorage.setItem('unofficho.snow', '0');
  }, USER);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/learn');
  await page.getByRole('combobox', { name: 'Lesson' }).selectOption({ label: '4. Moles and mass' });
  const card = page.getByRole('region', { name: 'Question 1' });
  const blocks = card.getByRole('button', { name: 'Blocks', exact: true });
  await expect(blocks).toHaveAttribute('aria-pressed', 'true');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/learn-blocks-320.png` });
  await blocks.focus();
  await page.keyboard.press('Enter');
  await expect(blocks).toHaveAttribute('aria-pressed', 'false');
  const guide = card.getByRole('complementary', { name: 'Rad’s guide' });
  await expect(guide).toContainText('Tap a chip to select it, or start an operation.');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/learn-chips-320.png` });
  await expect(card.getByRole('button', { name: /Operation/ })).toBeInViewport();
  // Rad's guide folds away to leave room for the question, which scrolls.
  await guide.locator('button[aria-expanded]').click();
  const chip = card.getByRole('button', { name: /=/ }).first();
  await chip.click();
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/learn-chips-folded.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const header = card.locator('header').first();
  expect(await header.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.waitForFunction(() =>
    document.getAnimations().every((x) => x.playState !== 'running' || x.effect?.getComputedTiming().endTime === Infinity),
  );
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 375, height: 667 });
  await guide.locator('button[aria-expanded]').click();
  await expect(chip).toBeInViewport();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/learn-chips-375.png` });
});
