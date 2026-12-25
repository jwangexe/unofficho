/** The GCSE knowledge map on Progress. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Signed in as a cached student at GCSE, with the API cut off (see smoke.spec.ts).
const TEST_USER = {
  id: 'test',
  email: 'test@example.com',
  name: 'Test',
  country: null,
  emailVerified: true,
  hasPassword: true,
  google: false,
};
// Contrast is measured on finished screens, not halfway through a fade.
test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 320, height: 640 } });
test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.addInitScript((user) => {
    localStorage.setItem('unofficho.account', JSON.stringify(user));
    localStorage.setItem('unofficho.level', 'gcse');
    localStorage.setItem('unofficho.snow', '0');
    localStorage.setItem('unofficho.tutorial.calc', '1');
    localStorage.setItem('unofficho.tutorial.mechanisms', '1');
    localStorage.setItem('unofficho.calcView', 'chips');
  }, TEST_USER);
});

interface Answer {
  id: string;
  score: number;
  meta?: Record<string, unknown>;
}

const map = (page: Page) => page.getByRole('region', { name: 'Knowledge map' });

/** Open Progress with these answers saved, oldest first, and a course if one is given. */
async function openProgress(page: Page, answers: Answer[] = [], course?: object) {
  await page.goto('/progress');
  await expect(map(page)).toBeVisible();
  await page.evaluate(
    ({ answers, course }) =>
      new Promise<void>((done, fail) => {
        const open = indexedDB.open('unofficho');
        open.onerror = () => fail(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction(['attempts', 'settings'], 'readwrite');
          const now = Date.now() - 3_600_000;
          answers.forEach(({ id, score, meta }, i) =>
            tx.objectStore('attempts').add({ itemId: `calc:${id}`, section: 'calc', topic: 'stoich', ts: now + i, score, meta }),
          );
          if (course) tx.objectStore('settings').put({ key: 'gcseCourse', value: course });
          tx.onerror = () => fail(tx.error);
          tx.oncomplete = () => {
            open.result.close();
            done();
          };
        };
      }),
    { answers, course },
  );
  await page.reload();
  await expect(map(page)).toBeVisible();
}

const wrong = (id: string, skill: string): Answer => ({ id, score: 0, meta: { revealed: false, mistakes: [{ type: 'concept', skill }] } });
/** Gaps in moles and in limiting reactants. The moles come first. */
const GAPS: Answer[] = [
  { id: 'calc-gc-mass-from-moles', score: 1, meta: { revealed: false, mistakes: [] } },
  wrong('calc-gc-mass-from-moles', 'moles-mass'),
  wrong('calc-gc-moles-from-mass', 'moles-mass'),
  wrong('calc-gc-moles-from-mass', 'moles-mass'),
  wrong('calc-gc-limiting-acid', 'limiting'),
  wrong('calc-gc-limiting-acid', 'limiting'),
  wrong('calc-gc-limiting-thermite', 'limiting'),
  wrong('calc-gc-limiting-thermite', 'limiting'),
];

const noSidewaysScroll = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(await page.locator('main').evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
};

for (const theme of ['light', 'dark'])
  test(`the map names the earliest gap, and each skill opens to its evidence (${theme}, 320 px)`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('unofficho.theme', t), theme);
    await openProgress(page, GAPS);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await expect(map(page).getByRole('heading', { name: 'Work on Moles and mass next' })).toBeVisible();
    await expect(map(page).getByText(/^These build on it and are not secure yet: (.+; ){2}.+, and \d+ more\.$/)).toBeVisible();

    // By keyboard.
    const moles = map(page).getByRole('button', { name: /^Moles and mass\s*Gap$/ });
    await moles.focus();
    await page.keyboard.press('Enter');
    await expect(moles).toHaveAttribute('aria-expanded', 'true');
    await expect(map(page).getByText('1 of 4 right, across 2 questions')).toBeVisible();
    await expect(page.locator('#skill-moles-mass').getByText('Builds on: Formula mass.')).toBeVisible();
    await expect(map(page).getByRole('button', { name: /^Formula mass\s*Not enough yet$/ })).toBeVisible();

    const skills = map(page).getByRole('button');
    await expect(skills).toHaveCount(25);
    for (const box of await skills.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height)))
      expect(box).toBeGreaterThanOrEqual(44);
    for (const link of await map(page).getByRole('link').all()) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await noSidewaysScroll(page);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations).toEqual([]);
    if (process.env.SHOTS) {
      // Tall enough to show the whole map, which scrolls inside the page.
      await page.setViewportSize({ width: 320, height: 2600 });
      await map(page).screenshot({ path: `${process.env.SHOTS}/skill-map-${theme}.png` });
    }
  });

test('Practise it opens Calculations on the questions for that skill', async ({ page }) => {
  // A saved filter that leaves questions out must not narrow them.
  await page.addInitScript(() => localStorage.setItem('unofficho.calcMode', 'single'));
  await openProgress(page, GAPS);
  const link = map(page).getByRole('link', { name: 'Practise it', exact: true });
  const ids = new URL((await link.getAttribute('href'))!, 'http://x').searchParams.get('ids')!.split(',');
  expect(ids).toContain('calc:calc-gc-moles-from-mass');
  await link.click();
  await expect(page).toHaveURL(/\/calc\?ids=/);
  await expect(page.getByText(`Moles and mass · ${ids.length} items`)).toBeVisible();
  await expect(page.getByRole('region', { name: 'Question 1' })).toBeVisible();
});

test('the map shows only the skills on the course, and says how it fills in', async ({ page }) => {
  await openProgress(page, [], { board: 'aqa', higher: false, separate: false });
  await expect(map(page).getByRole('heading', { name: 'Nothing to show yet' })).toBeVisible();
  // AQA Foundation, Combined Science.
  await expect(map(page).getByRole('button')).toHaveCount(6);
  await expect(map(page).getByRole('button', { name: /^Titration/ })).toHaveCount(0);
  await noSidewaysScroll(page);
});

test('other levels see the map only when the filter is GCSE', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.level', 'icho'));
  await page.goto('/progress');
  await expect(page.getByRole('region', { name: 'Weak spots' })).toBeVisible();
  await expect(map(page)).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Show' }).selectOption('gcse');
  await expect(map(page)).toBeVisible();
});

test('a right answer left in the working, with something else submitted, is saved as solved', async ({ page }) => {
  await page.goto('/calc?ids=calc%3Acalc-gc-rf-value');
  const card = page.getByRole('region', { name: 'Question 1' });
  await card.getByRole('button', { name: '+ Operation' }).click();
  const sheet = page.getByRole('dialog', { name: 'Choose an operation' });
  await sheet.getByRole('tab', { name: 'maths' }).click();
  await sheet.getByRole('button', { name: 'Divide', exact: true }).click();
  const chips = card.getByLabel('Givens and results');
  await chips.getByRole('button').nth(0).click();
  await chips.getByRole('button').nth(1).click();
  await card.getByRole('region', { name: 'Divide' }).getByRole('button', { name: 'Compute' }).click();
  // The distance itself, not the Rf value just worked out.
  await chips.getByRole('button').first().click();
  await card.getByRole('button', { name: /^Submit/ }).click();
  await expect(card.getByRole('status')).toContainText('You worked out the right answer');
  const solved = () =>
    page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const open = indexedDB.open('unofficho');
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const get = open.result.transaction('attempts').objectStore('attempts').getAll();
            get.onsuccess = () => {
              open.result.close();
              resolve(get.result.at(-1)?.meta.solved);
            };
          };
        }),
    );
  await expect.poll(solved).toBe(true);
});
