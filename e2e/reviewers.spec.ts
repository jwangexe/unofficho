/** /review for a reviewer let in by the owner, and for the owner with an admin account. The Worker is stood in for here. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const USER = { id: 'test', email: 'test@example.com', name: 'Test', country: null, emailVerified: true, hasPassword: true, google: false };
const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });

/** Signed in as this account, with a small server that keeps reviews and people. */
async function open(page: Page, extra: object, reviews: Record<string, unknown>[] = []) {
  const user = { ...USER, ...extra };
  let people: unknown[] = [];
  const state = { down: false };
  await page.addInitScript((u) => {
    localStorage.setItem('unofficho.account', JSON.stringify(u));
    localStorage.setItem('unofficho.level', 'gcse');
    localStorage.setItem('unofficho.snow', '0');
  }, user);
  await page.route('**/api/**', (route) => {
    const r = route.request();
    const { pathname, searchParams } = new URL(r.url());
    if (pathname === '/api/auth/me') return route.fulfill(json({ user }));
    if (pathname === '/api/admin/check') return route.fulfill('admin' in extra ? { status: 204 } : json({ error: 'Wrong password.' }, 401));
    if (pathname === '/api/admin/people') {
      if (r.method() === 'PUT') people = [{ ...r.postDataJSON(), name: 'Ben' }];
      return route.fulfill(json({ people }));
    }
    if (pathname === '/api/reviews' && !state.down) {
      if (r.method() === 'POST') reviews.unshift({ id: reviews.length + 1, at: 0, note: '', ...r.postDataJSON() });
      if (r.method() === 'DELETE')
        reviews.splice(
          reviews.findIndex((x) => String(x.id) === searchParams.get('id')),
          1,
        );
      return route.fulfill(json({ reviews }));
    }
    return route.abort();
  });
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/review');
  return { reviews, state };
}
const fits = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
};

test('a GCSE reviewer sees only GCSE questions, and each verdict is sent before the next question', async ({ page }) => {
  const { reviews, state } = await open(page, { reviewLevels: ['gcse'] });
  await expect(page.getByText('You are reviewing GCSE questions.')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Progress' })).not.toContainText('Past papers');
  await expect(page.getByRole('region', { name: 'Reviewers' })).toHaveCount(0);
  await fits(page);

  const title = page.getByRole('region', { name: 'Current item' }).getByRole('heading', { level: 2 });
  const first = (await title.textContent())!;
  const answer = page.getByRole('region', { name: 'Your answer' });
  await answer.getByRole('textbox').fill('1');
  await answer.getByRole('button').first().click();
  // Not sent: the question stays.
  state.down = true;
  await page.getByRole('button', { name: /^✓ Correct/ }).click();
  await expect(page.getByRole('alert')).toContainText('Not sent');
  await expect(title).toHaveText(first);
  state.down = false;
  await page.getByRole('button', { name: /^✓ Correct/ }).click();
  await expect(page.getByText('Sent: correct.')).toBeVisible();
  await expect(title).not.toHaveText(first);
  expect(reviews).toMatchObject([{ title: first, verdict: 'ok', level: 'gcse' }]);

  const mine = page.getByRole('region', { name: 'Your reviews' });
  await expect(mine).toContainText(first);
  // Taking one back does not disturb the question being answered.
  const second = (await title.textContent())!;
  await page.getByRole('button', { name: 'Problem found' }).click();
  await page.getByLabel('What is wrong?').fill('Half a thought');
  await mine.getByRole('button', { name: /^Remove the review/ }).click();
  await expect(mine).toContainText('Your reviews: 0');
  await expect(title).toHaveText(second);
  await expect(page.getByLabel('What is wrong?')).toHaveValue('Half a thought');
  await page.getByRole('button', { name: 'Skip →' }).click();
  await expect(title).toHaveText(first);
});

test('the admin needs no password, lets a reviewer in, and exports what they found', async ({ page }) => {
  const found = { id: 9, key: 'template:gone', title: 'Moles of water', verdict: 'problem', note: 'Wrong Mr', instance: null, at: 0 };
  await open(page, { admin: true }, [{ ...found, by: 'Ben', email: 'ben@example.com' }]);
  await expect(page.getByRole('region', { name: 'From reviewers' })).toContainText('Wrong Mr');
  const people = page.getByRole('region', { name: 'Reviewers', exact: true });
  await people.getByLabel('Email of their account').fill('ben@example.com');
  await expect(people.getByRole('checkbox', { name: 'GCSE' })).toBeChecked();
  await people.getByRole('button', { name: 'Save reviewer' }).click();
  await expect(people.getByRole('status')).toHaveText('ben@example.com can now review GCSE. Send them to /review.');
  await expect(people.getByRole('listitem')).toContainText('Ben (ben@example.com): GCSE');
  await fits(page);
  if (process.env.SHOTS) await people.screenshot({ path: `${process.env.SHOTS}/people.png` });

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download .md' }).click();
  const stream = await (await download).createReadStream();
  let md = '';
  for await (const chunk of stream) md += chunk;
  expect(md).toContain('PROBLEM, says Ben');
  expect(md).toContain('Note: Wrong Mr');
});
