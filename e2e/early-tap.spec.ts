import { expect, test, type Page } from '@playwright/test';

/** The page arrives pre-rendered, and the app's own code only when `start` is called: a slow phone, held still. */
async function heldBack(page: Page, path: string) {
  await page.addInitScript(() => localStorage.setItem('unofficho.level', 'ukcho1'));
  await page.route('**/api/**', (r) => r.fulfill({ status: 401, contentType: 'application/json', body: '{}' }));
  let start!: () => void;
  const go = new Promise<void>((r) => (start = r));
  await page.route('**/assets/App-*.js', async (r) => {
    await go;
    await r.continue();
  });
  await page.goto(path, { waitUntil: 'commit' });
  return start;
}

test.use({ serviceWorkers: 'block' });

test('a button tapped before the app starts is pressed once it has', async ({ page }) => {
  const start = await heldBack(page, '/book/diels-alder');
  await page.getByRole('button', { name: 'Flag as wrong' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  start();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('a quick check answered too soon is answered', async ({ page }) => {
  const start = await heldBack(page, '/book/diels-alder');
  await page.getByRole('button', { name: 'Think, then show answer' }).click();
  await expect(page.getByRole('button', { name: 'Got it' })).toHaveCount(0);
  start();
  await expect(page.getByRole('button', { name: 'Got it' })).toBeVisible();
});

test('nothing is pressed when the student tapped something else since', async ({ page }) => {
  const start = await heldBack(page, '/book/diels-alder');
  await page.getByRole('button', { name: 'Flag as wrong' }).click();
  await page.getByRole('heading', { level: 1 }).click();
  start();
  await expect(page.getByRole('link', { name: /Sign in/ }).first()).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a button tapped before the app starts is pressed in another language too', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.language', 'fr'));
  const start = await heldBack(page, '/book/diels-alder');
  await page.getByRole('button', { name: 'Think, then show answer' }).click();
  start();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  // "Got it" (src/i18n/fr.json): the quick check's answer is showing.
  await expect(page.getByRole('button', { name: 'Compris', exact: true })).toBeVisible();
});
