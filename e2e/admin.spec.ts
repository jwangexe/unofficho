/** The Admin tab: who sees it, what is on it, and how a super admin gives others access. The Worker is stood in for here. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const USER = {
  id: 'test',
  email: 'test@example.com',
  name: 'Test',
  country: null,
  countryAsked: true,
  emailVerified: true,
  hasPassword: true,
  google: false,
};
const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });
type P = { email: string; name: string; levels: string[]; privileges: string[]; superAdmin: boolean };

async function start(page: Page, extra: object, language = 'en') {
  const user = { ...USER, ...extra };
  const people: P[] = [{ email: 'test@example.com', name: 'Test', levels: [], privileges: [], superAdmin: true }];
  await page.addInitScript(
    ([u, l]) => {
      localStorage.setItem('unofficho.account', JSON.stringify(u));
      localStorage.setItem('unofficho.level', 'gcse');
      localStorage.setItem('unofficho.snow', '0');
      localStorage.setItem('unofficho.language', l as string);
    },
    [user, language] as const,
  );
  await page.route('**/api/**', (route) => {
    const r = route.request();
    const { pathname } = new URL(r.url());
    if (pathname === '/api/auth/me') return route.fulfill(json({ user }));
    if (pathname === '/api/suggestions')
      return route.fulfill(
        json({
          suggestions: [{ id: 1, created_at: '2026-12-29 10:00:00', kind: 'idea', message: 'More titrations', name: null, page: '/calc' }],
        }),
      );
    if (pathname === '/api/admin/stats') return route.fulfill(json({ error: 'Wrong password.' }, 401));
    if (pathname === '/api/admin/people') {
      if (r.method() === 'PUT') {
        const b = r.postDataJSON() as P;
        const i = people.findIndex((p) => p.email === b.email);
        if (i > 0) people.splice(i, 1);
        if (b.levels.length + b.privileges.length) people.push({ ...b, name: 'Ben', superAdmin: false });
      }
      return route.fulfill(json({ people }));
    }
    return route.abort();
  });
  await page.setViewportSize({ width: 375, height: 800 });
}
const tab = (page: Page) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Admin' });
const fits = async (page: Page, width = 375) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
};

test('a student has no Admin tab, and /admin has nothing for them', async ({ page }) => {
  await start(page, {});
  await page.goto('/admin');
  await expect(page.getByText('This account has no admin tools.')).toBeVisible();
  await expect(tab(page)).toHaveCount(0);
  await page.goto('/admin/people');
  await expect(page.getByText('This account has no admin tools.')).toBeVisible();
});

test('someone given suggestions sees only that tool, without a password', async ({ page }) => {
  await start(page, { privileges: ['suggestions'] });
  await page.goto('/');
  await tab(page).click();
  const main = page.getByRole('main');
  await expect(main.getByRole('listitem')).toHaveCount(1);
  await main.getByRole('link', { name: 'Suggestions' }).click();
  await expect(page.getByText('More titrations')).toBeVisible();
  await expect(page.getByLabel(/password/i)).toHaveCount(0);
  await fits(page);
  await page.getByRole('link', { name: '← Admin' }).click();
  await expect(page).toHaveURL(/\/admin$/);
});

test('stats taken away since the last visit: the page says so', async ({ page }) => {
  await start(page, { privileges: ['stats'] });
  // The device still thinks it may; the server answers about the stats first, then about the account.
  let answer = () => {};
  const asked = new Promise<void>((resolve) => (answer = resolve));
  await page.route('**/api/auth/me', async (route) => {
    await asked;
    await route.fulfill(json({ user: { ...USER, privileges: [] } }));
  });
  await page.goto('/stats');
  const gone = page.getByRole('alert');
  await expect(gone).toHaveText('This account can no longer see stats.');
  answer();
  await expect(tab(page)).toHaveCount(0);
  await expect(gone).toHaveText('This account can no longer see stats.');
});

test('stats taken away: the totals kept on the device go too', async ({ page }) => {
  await start(page, {});
  await page.addInitScript(() => localStorage.setItem('unofficho.stats.3', '{}'));
  await page.goto('/stats');
  await expect(page.getByLabel(/Password/)).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('unofficho.stats.3'))).toBeNull();
});

test('a super admin gives, changes and removes access', async ({ page }) => {
  await start(page, { admin: true });
  await page.goto('/admin');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(4);
  await fits(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/admin.png` });
  await page
    .getByRole('main')
    .getByRole('link', { name: /^People/ })
    .click();

  const list = page.getByRole('list', { name: 'People with access' });
  const form = page.getByRole('form', { name: 'Give access' });
  const save = form.getByRole('button', { name: 'Save access' });
  await expect(list).toContainText('Super admin: everything');
  await expect(list.getByRole('button')).toHaveCount(0);
  await form.getByLabel('Email of their account').fill('ben@example.com');
  await expect(save).toBeDisabled();
  await form.getByRole('checkbox', { name: 'Stats' }).check();
  await form.getByRole('checkbox', { name: 'GCSE' }).check();
  await save.click();
  await expect(list).toContainText('Stats, Review (GCSE)');
  await expect(form.getByRole('checkbox', { name: 'Stats' })).not.toBeChecked();
  await fits(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/admin-people.png` });

  // Typing an address already listed brings what they have, so adding one tool does not take the others away.
  await form.getByLabel('Email of their account').fill('Ben@example.com');
  await expect(form.getByRole('checkbox', { name: 'GCSE' })).toBeChecked();
  // But not on to someone else.
  await form.getByLabel('Email of their account').fill('ben@example.community');
  await expect(form.getByRole('checkbox', { name: 'GCSE' })).not.toBeChecked();
  await expect(form.getByRole('checkbox', { name: 'Stats' })).not.toBeChecked();
  await list.getByRole('button', { name: 'Change ben@example.com' }).click();
  await form.getByRole('checkbox', { name: 'Suggestions' }).check();
  await save.click();
  await expect(list).toContainText('Suggestions, Stats, Review (GCSE)');

  page.on('dialog', (d) => void d.accept());
  await list.getByRole('button', { name: 'Remove ben@example.com' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(1);
});

for (const language of ['en', 'zh-Hans', 'zh-Hant', 'es', 'fr']) {
  test(`${language}: six tabs fit a 320 px phone`, async ({ page }) => {
    await start(page, { admin: true }, language);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/admin');
    const nav = page.getByRole('navigation').last();
    await expect(nav.getByRole('listitem')).toHaveCount(6);
    const { width, right, gap, wrapped } = await nav.evaluate((el) => {
      const li = [...el.querySelectorAll('li')];
      const labels = li.map((t) => {
        const range = document.createRange();
        range.selectNodeContents(t.querySelector('a')!.lastChild!);
        return { box: range.getBoundingClientRect(), lines: range.getClientRects().length };
      });
      return {
        width: Math.min(...li.map((t) => t.getBoundingClientRect().width)),
        right: li.at(-1)!.getBoundingClientRect().right,
        gap: Math.min(...labels.slice(1).map((l, i) => l.box.left - labels[i]!.box.right)),
        wrapped: labels.filter((l) => l.lines > 1).length,
      };
    });
    // Wide enough to tap, on the screen, and no label running into the next.
    expect(width).toBeGreaterThanOrEqual(44);
    expect(right).toBeLessThanOrEqual(320);
    expect(gap).toBeGreaterThanOrEqual(3);
    expect(wrapped).toBe(0);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/tabs-${language}.png` });
  });
}
