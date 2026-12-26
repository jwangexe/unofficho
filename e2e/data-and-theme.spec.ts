/** The theme switches, and the export and import buttons on Progress. */
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const USER = { id: 'test', email: 'test@example.com', name: 'Test', country: null, emailVerified: true, hasPassword: true, google: false };

test.use({ colorScheme: 'light' });

async function start(page: Page) {
  await page.route('**/api/**', (route) => route.abort());
  await page.addInitScript((user) => {
    localStorage.setItem('unofficho.account', JSON.stringify(user));
    localStorage.setItem('unofficho.level', 'icho');
    localStorage.setItem('unofficho.snow', '0');
  }, USER);
}

const themed = async (page: Page, theme: 'light' | 'dark') => {
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', theme === 'dark' ? '#1e2b26' : '#faf8f3');
};

test('the header button and the Settings switch change the theme, and the choice is kept', async ({ page }) => {
  await start(page);
  await page.goto('/settings');
  const toggle = page.getByRole('main').getByRole('switch', { name: 'Dark mode' });
  await expect(toggle).not.toBeChecked();
  await themed(page, 'light');
  await toggle.check();
  await themed(page, 'dark');
  await page.reload();
  await expect(toggle).toBeChecked();
  await themed(page, 'dark');
  await page.getByRole('banner').getByRole('button', { name: 'Light' }).click();
  await themed(page, 'light');
  await expect(toggle).not.toBeChecked();
});

test('progress exported on one device imports on another, and a wrong file says so', async ({ page, browser, baseURL }) => {
  await start(page);
  await page.goto('/reagents');
  await page.getByRole('button', { name: 'Fast' }).click();
  await page.getByRole('region', { name: 'Reagent 1' }).getByRole('button', { name: 'Reducing agent' }).click();
  await expect(page.getByRole('region', { name: 'Reagent 1' }).getByRole('status')).toBeVisible();
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Progress' }).click();
  await expect(page.getByText(/^1 answers recorded/)).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export progress' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^unofficho-progress-\d{4}-\d{2}-\d{2}\.json$/);
  const buffer = await readFile(await file.path());

  const context = await browser.newContext({ baseURL });
  const other = await context.newPage();
  await start(other);
  await other.goto('/progress');
  await expect(other.getByText(/^0 answers recorded/)).toBeVisible();
  const choose = async (name: string, contents: Buffer) => {
    const chooser = other.waitForEvent('filechooser');
    await other.getByRole('button', { name: 'Import progress' }).click();
    await (await chooser).setFiles({ name, mimeType: 'application/json', buffer: contents });
  };
  await choose('notes.json', Buffer.from('{"hello":1}'));
  await expect(other.getByText(/^That file could not be imported/)).toBeVisible();
  await choose(file.suggestedFilename(), buffer);
  await expect(other.getByText('Imported 1 answers, 0 flags and 1 review states.')).toBeVisible();
  await expect(other.getByText(/^1 answers recorded/)).toBeVisible();
  await context.close();
});
