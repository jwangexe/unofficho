import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const USER = { id: 'test', email: 'test@example.com', name: 'Test', country: null, emailVerified: true, hasPassword: true, google: false };

async function start(page: Page, { language, signedIn = true }: { language?: string; signedIn?: boolean } = {}) {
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
  await page.getByRole('combobox', { name: 'Langue' }).selectOption('en');
  await expect(page.getByRole('link', { name: 'Start practising' })).toBeVisible();
});

test.describe('with a browser set to Chinese as used in Taiwan', () => {
  test.use({ locale: 'zh-TW' });
  test('the app starts in Traditional Chinese', async ({ page }) => {
    await start(page, { signedIn: false });
    await page.goto('/signin');
    await expect(page.getByRole('heading', { name: '登入', level: 1 })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant');
  });
});

for (const language of ['zh-Hans', 'zh-Hant', 'es', 'fr']) {
  test(`${language}: the main screens fit a phone and have no serious violations`, async ({ page }) => {
    await start(page, { language });
    for (const path of ['/', '/calc', '/reagents', '/progress', '/settings']) {
      await page.goto(path);
      // The app itself, not the pre-rendered page it replaces.
      await expect(page.locator('#main[tabindex]').locator('h1, article, section').first()).toBeVisible();
      for (const width of [320, 360, 375, 412, 480]) {
        await page.setViewportSize({ width, height: 640 });
        const fits = await page.getByRole('banner').evaluate((el) => el.scrollWidth <= el.clientWidth);
        expect(fits, `header on ${path} at ${width} px`).toBe(true);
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

for (const language of ['zh-Hans', 'zh-Hant', 'es', 'fr']) {
  test(`${language}: the signed-out header fits a phone`, async ({ page }) => {
    await start(page, { language, signedIn: false });
    await page.goto('/signin');
    await expect(page.locator('#main[tabindex] h1')).toBeVisible();
    for (const width of [320, 360, 375, 412, 480]) {
      await page.setViewportSize({ width, height: 640 });
      const fits = await page.getByRole('banner').evaluate((el) => el.scrollWidth <= el.clientWidth);
      expect(fits, `${width} px`).toBe(true);
    }
  });
}
