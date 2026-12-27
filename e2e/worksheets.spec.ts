import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** Teacher worksheets, always signed out: the page is public. */
test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.addInitScript(() => localStorage.setItem('unofficho.snow', '0'));
});

const sheet = (page: Page) => page.getByRole('region', { name: 'Worksheet' });
const answers = (page: Page) => page.getByRole('region', { name: 'Answers' });
const questions = (page: Page) => sheet(page).getByRole('listitem');

/** The pre-rendered page's controls do nothing until the app starts; only the app has the tab bar's Progress link. */
async function open(page: Page, query = '') {
  await page.goto(`/worksheets${query}`);
  await expect(page.getByRole('link', { name: 'Progress' })).toBeVisible();
  await expect(questions(page).first()).toBeVisible();
}

const overflow = (page: Page) =>
  page.evaluate(() => {
    const main = document.getElementById('main')!;
    return Math.max(main.scrollWidth - main.clientWidth, document.documentElement.scrollWidth - window.innerWidth);
  });

test('a signed-out teacher gets a sheet, and can show the answers', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('GCSE chemistry worksheets');
  await expect(questions(page)).toHaveCount(8);
  await expect(page.getByText('not all been checked by a chemist').filter({ visible: true })).toHaveCount(1);
  await expect(answers(page)).toBeHidden();
  await page.getByRole('button', { name: 'Show answers' }).click();
  await expect(answers(page).getByRole('heading', { level: 3 })).toHaveCount(8);

  await page.getByLabel('Number of questions').selectOption('4');
  await expect(questions(page)).toHaveCount(4);
  const before = await sheet(page).innerText();
  await page.getByRole('button', { name: 'New numbers' }).click();
  await expect.poll(() => sheet(page).innerText()).not.toBe(before);

  for (const topic of ['Formula mass', 'Moles and mass', 'Reacting masses']) await page.getByLabel(topic).uncheck();
  await expect(page.getByText('Choose at least one topic')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Print' })).toBeDisabled();
});

test('fits a 320 px phone with tap targets of at least 44 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, '?board=aqa&tier=higher&course=chemistry&n=12&topics=titration,limiting,bond-energies,gas-volume&seed=3');
  await page.getByRole('button', { name: 'Show answers' }).click();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  const main = page.getByRole('main');
  for (const target of await main.locator('button, select, label:has(input)').all()) {
    if (!(await target.isVisible())) continue;
    const box = (await target.boundingBox())!;
    expect(box.height, await target.innerText()).toBeGreaterThanOrEqual(44);
  }
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no accessibility violations in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await open(page);
    await page.getByRole('button', { name: 'Show answers' }).click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test('a copied link gives the same sheet, without changing the saved course', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page);
  await page.getByLabel('Exam board').selectOption('aqa');
  await page.getByLabel('Foundation').check();
  await page.getByRole('button', { name: 'New numbers' }).click();
  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect(page.getByRole('status')).toContainText('Link copied');
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const text = await sheet(page).innerText();

  const other = await context.newPage();
  await open(other, new URL(link).search);
  await expect.poll(() => sheet(other).innerText()).toBe(text);
  await expect(other.getByLabel('Exam board')).toHaveValue('aqa');
  await expect(other.getByLabel('Foundation')).toBeChecked();
  await expect(other.getByRole('alert')).toHaveCount(0);
  // A visit with no query still starts from any board: the choice was not saved.
  await open(other);
  await expect(other.getByLabel('Exam board')).toHaveValue('');
});

test('a link whose sheet has since changed says so, and one without a version opens quietly', async ({ page }) => {
  await open(page, '?n=8&seed=5&v=0');
  await expect(page.getByRole('alert')).toContainText('this is not the same sheet');
  await page.getByRole('button', { name: 'New numbers' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await open(page, '?n=8&seed=5');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('offers the link to select when copying fails', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } });
  });
  await open(page);
  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect(page.getByRole('status')).toContainText('Couldn’t copy');
  await expect(page.getByLabel('Link to this sheet')).toHaveValue(/\/worksheets\?topics=.*seed=1&v=[0-9a-z]+$/);
});

test('prints every question and answer on several black-on-white pages', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, '?n=12&topics=formula-mass,moles-mass,reacting-masses&seed=2');
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });

  for (const hidden of [page.getByRole('banner'), page.getByRole('navigation'), page.getByRole('button'), page.getByRole('combobox')])
    await expect(hidden.filter({ visible: true })).toHaveCount(0);
  await expect(page.getByRole('contentinfo')).toBeHidden();
  await expect(questions(page)).toHaveCount(12);
  for (const q of await questions(page).all()) await expect(q).toBeVisible();
  await expect(answers(page).getByRole('heading', { level: 3 })).toHaveCount(12);
  await expect(answers(page).getByRole('heading', { level: 3 }).last()).toBeVisible();
  await expect(page.getByText('not all been checked by a chemist').filter({ visible: true })).toHaveCount(1);
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(sheet(page)).toHaveCSS('color', 'rgb(0, 0, 0)');

  const pdf = await page.pdf({ preferCSSPageSize: true });
  // One "/Type /Page" object for each sheet of paper ("/Pages" is the list of them).
  expect(pdf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g)!.length).toBeGreaterThanOrEqual(3);
});

test('without the answers, only the sheet prints', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Show answers' }).click();
  await page.getByLabel('Print the answers too').uncheck();
  await page.emulateMedia({ media: 'print' });
  await expect(sheet(page)).toBeVisible();
  await expect(answers(page)).toBeHidden();
});

test('the GCSE guide links to the worksheets', async ({ page }) => {
  await page.goto('/guides/gcse-igcse-chemistry');
  await expect(page.getByRole('link', { name: 'Progress' })).toBeVisible();
  await page.getByRole('link', { name: 'Teachers: print a worksheet with answers' }).click();
  await expect(page).toHaveURL(/\/worksheets$/);
});

test('no formula makes the page wider than a 320 px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const seed of [1, 2, 3]) {
    await page.goto(`/worksheets?seed=${seed}&count=20`);
    await page.getByRole('button', { name: 'Show answers' }).click();
    await expect(page.getByRole('region', { name: 'Answers' })).toBeVisible();
    const extra = await page.locator('main').evaluate(async (main) => {
      await document.fonts.ready;
      return main.scrollWidth - main.clientWidth;
    });
    expect(extra, `seed ${seed}`).toBeLessThanOrEqual(0);
  }
});
