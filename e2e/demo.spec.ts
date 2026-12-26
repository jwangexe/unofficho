import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const STATS = {
  generatedAt: Date.UTC(2026, 11, 23, 9),
  users: { total: 1234, confirmed: 9, google: 4, password: 8, new1: 3, new30: 56 },
  signupsByDay: [],
  countries: [
    { country: 'GB', users: 1200, active30: 6, minutes30: 300 },
    { country: 'FR', users: 30, active30: 1, minutes30: 20 },
    { country: null, users: 4, active30: 1, minutes30: 20 },
  ],
  heard: { answered: 0, sources: [] },
  active: { day1: 2, day7: 78, day30: 90 },
  time: { totalMinutes: 900, minutes7: 140, minutes30: 320, perActiveUser30: 46, daily: [] },
  practice: { answers: 4200, answered7: 4, sections: {}, levels: {} },
};

// Contrast is measured on finished screens, not halfway through a fade.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const steps = (page: Page) => page.getByRole('navigation', { name: 'Demo' });
const attempts = (page: Page) =>
  page.evaluate(async () => {
    const name = (await indexedDB.databases()).map((d) => d.name!).find((x) => /unofficho/i.test(x))!;
    const db = await new Promise<IDBDatabase>((ok) => {
      const open = indexedDB.open(name);
      open.onsuccess = () => ok(open.result);
    });
    return new Promise<number>((ok) => {
      const count = db.transaction('attempts').objectStore('attempts').count();
      count.onsuccess = () => ok(count.result);
    });
  });

async function axe(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(
    violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 160)} ${n.any[0]?.message}`)),
  ).toEqual([]);
}

test('the demo needs no account or level, runs through each step, and saves nothing', async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.goto('/demo');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // 14.0 g in 400 cm³: one block, both values, then the answer.
  const card = page.getByRole('article');
  await card.getByRole('region', { name: 'Blocks' }).getByRole('button', { name: 'Divide', exact: true }).click();
  const nodes = card.locator('.react-flow__node');
  const block = (name: string) => nodes.filter({ has: page.getByRole('group', { name, exact: true }) });
  const given = (text: string) => nodes.filter({ hasText: text }).filter({ has: page.locator('[data-handleid="out"]') });
  await given('14.0 g').locator('.react-flow__handle.source').click();
  await block('Divide').locator('[data-handleid="a"]').click();
  await given('400 cm').locator('.react-flow__handle.source').click();
  await block('Divide').locator('[data-handleid="b"]').click();
  await expect(block('Divide')).toContainText(' = ');
  await block('Divide').locator('.react-flow__handle.source').click();
  await block('Answer').locator('[data-handleid="in"]').click();
  await block('Answer').getByRole('button', { name: 'Submit' }).click();
  await expect(card.getByText('✓ Correct')).toBeVisible();
  await axe(page);
  await card.getByRole('button', { name: 'Next ↓' }).click();

  await expect(steps(page).getByRole('button', { name: 'Reagents' })).toHaveAttribute('aria-current', 'step');
  await page.getByRole('button', { name: 'Oxidising agent' }).click();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('✓ All correct')).toBeVisible();
  await axe(page);
  await page.getByRole('button', { name: 'Next ↓' }).click();

  await expect(page.getByRole('heading', { name: 'Choosing a hydride reducing agent' })).toBeVisible();
  await page.getByRole('button', { name: 'NaBH₄ in MeOH' }).click();
  await expect(page.getByText('Correct.')).toBeVisible();
  await axe(page);
  expect(await attempts(page)).toBe(0);

  // The totals are the owner's: no step for them, and no request, on anyone else's device.
  await expect(steps(page).getByRole('button', { name: 'Stats' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Start again' }).click();
  await expect(card.getByText('✓ Correct')).toHaveCount(0);
  await expect(block('Divide')).toHaveCount(0);
});

test('on the owner’s device the demo ends with the totals', async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.route('**/api/admin/stats', (route) => route.fulfill({ json: STATS }));
  await page.addInitScript(() => localStorage.setItem('unofficho.inboxToken', 'owner-test'));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/demo?step=book');
  await page.getByRole('button', { name: 'Next: Stats' }).click();
  await expect(page.getByText('1,234')).toBeVisible();
  await expect(page.getByText('56 new this month')).toBeVisible();
  // Two countries: "not given" is not one.
  await expect(page.getByText('2', { exact: true })).toBeVisible();
  await expect(page.getByText('4,200')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await axe(page);
});

test('a signed-out visitor can stop the snow once the Christmas card has gone', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-28T12:00:00'));
  // These tests ask for less motion, which starts with the snow off.
  await page.addInitScript(() => localStorage.setItem('unofficho.snow', '1'));
  await page.route('**/api/**', (route) => route.fulfill({ status: 401, contentType: 'application/json', body: '{}' }));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/about');
  await page.getByRole('button', { name: 'Turn the snow off' }).click();
  await expect(page.locator('canvas[data-snow]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Let it snow' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
