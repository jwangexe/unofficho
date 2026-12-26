import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const USER = { id: 'test', email: 'test@example.com', name: 'Test', country: null, emailVerified: true, hasPassword: true, google: false };

/** Outside the snow season and inside it: by the device's clock the header, homepage and settings differ. */
const SPRING = new Date('2027-03-01T12:00:00');
const WINTER = new Date('2026-12-28T12:00:00');

async function start(
  page: Page,
  { language, signedIn = true, date = SPRING }: { language?: string; signedIn?: boolean; date?: Date } = {},
) {
  await page.clock.setFixedTime(date);
  await page.route('**/api/**', (route) => route.abort());
  await page.addInitScript(
    ([user, lang]) => {
      if (user) localStorage.setItem('unofficho.account', JSON.stringify(user));
      if (lang) localStorage.setItem('unofficho.language', lang);
      localStorage.setItem('unofficho.level', 'icho');
      localStorage.setItem('unofficho.tutorial.calc', '1');
    },
    [signedIn ? USER : null, language ?? null] as const,
  );
}

test('a student can change the language, and the choice is kept', async ({ page }) => {
  await start(page);
  await page.goto('/settings');
  await page.getByRole('main').getByRole('combobox', { name: 'Language' }).first().selectOption('fr');
  await expect(page.getByRole('heading', { name: 'Réglages', level: 1 })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Commencer' })).toBeVisible();
  // The globe at the top of every page.
  await page.getByRole('banner').getByRole('combobox', { name: 'Langue' }).selectOption('en');
  await expect(page.getByRole('link', { name: 'Start practising' })).toBeVisible();
});

test.describe('with a browser set to Chinese as used in Taiwan', () => {
  test.use({ locale: 'zh-TW' });
  test('the app still starts in English', async ({ page }) => {
    await start(page, { signedIn: false });
    await page.goto('/signin');
    await expect(page.getByRole('heading', { name: 'Sign in', level: 1 })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
  });
});

for (const language of ['en', 'zh-Hans', 'zh-Hant', 'es', 'fr']) {
  test(`${language}: the main screens fit a phone and have no serious violations`, async ({ page }) => {
    await start(page, { language });
    for (const path of ['/', '/learn', '/calc', '/reagents', '/progress', '/settings']) {
      await page.goto(path);
      // The app itself, not the pre-rendered page it replaces.
      await expect(page.locator('#main[tabindex]').locator('h1, article, section').first()).toBeVisible();
      for (const width of [320, 360, 375, 400, 412, 480, 540]) {
        await page.setViewportSize({ width, height: 640 });
        const fits = await page.getByRole('banner').evaluate((el) => el.scrollWidth <= el.clientWidth);
        expect(fits, `header on ${path} at ${width} px`).toBe(true);
        // Each tab's label stays inside its tab.
        const wide = await page
          .getByRole('navigation')
          .last()
          .locator('li')
          .evaluateAll((tabs) =>
            tabs
              .filter((t) => {
                const text = document.createRange();
                text.selectNodeContents(t.querySelector('a')!.lastChild!);
                return text.getBoundingClientRect().width > t.getBoundingClientRect().width + 0.1 || text.getClientRects().length > 1;
              })
              .map((t) => t.textContent),
          );
        expect(wide, `tabs at ${width} px`).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} at ${width} px`).toBeLessThanOrEqual(width);
      }
      await page.setViewportSize({ width: 412, height: 839 });
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(
        violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
        path,
      ).toEqual([]);
    }
  });
}

for (const language of ['en', 'zh-Hans', 'zh-Hant', 'es', 'fr']) {
  for (const [season, date] of [
    ['spring', SPRING],
    ['winter', WINTER],
  ] as const) {
    test(`${language}: the signed-out header fits a phone in ${season}`, async ({ page }) => {
      await start(page, { language, signedIn: false, date });
      await page.goto('/signin');
      await expect(page.locator('#main[tabindex] h1')).toBeVisible();
      for (const width of [320, 360, 375, 400, 412, 480, 540]) {
        await page.setViewportSize({ width, height: 640 });
        const fits = await page.getByRole('banner').evaluate((el) => el.scrollWidth <= el.clientWidth);
        expect(fits, `${width} px`).toBe(true);
      }
    });
  }
}

for (const language of ['zh-Hans', 'zh-Hant', 'es', 'fr']) {
  test(`${language}: Rad’s Mechanisms tour fits a 320 px phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await start(page, { language });
    await page.goto('/calc?ids=mech%3Amech-consecutive');
    const tour = page.getByRole('dialog');
    await expect(tour).toBeVisible();
    for (let step = 0; step < 6; step++) {
      const inside = await tour.locator('[aria-live]').evaluate((el) => {
        const box = el.getBoundingClientRect();
        const buttons = [...el.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
        return box.top >= 0 && box.bottom <= innerHeight && buttons.every((b) => b.left >= box.left && b.right <= box.right);
      });
      expect(inside, `step ${step + 1}`).toBe(true);
      await tour.getByRole('button').last().click();
    }
    await expect(tour).toBeHidden();
  });
}
