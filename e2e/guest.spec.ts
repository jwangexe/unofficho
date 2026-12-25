import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type Route } from '@playwright/test';

/** Without an account: the starter problems, and keeping what was made there. */
const user = (id: string, name: string) => ({
  id,
  email: `${id}@example.com`,
  name,
  country: 'GB',
  countryAsked: true,
  emailVerified: true,
  hasPassword: true,
  google: false,
});

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.addInitScript(() => {
    if (!localStorage.getItem('unofficho.level')) localStorage.setItem('unofficho.level', 'icho');
    localStorage.setItem('unofficho.snow', '0');
  });
});

/** A stand-in for the server's accounts: who is signed in, and each student's saved progress. */
async function server(page: Page, signedIn: ReturnType<typeof user> | null) {
  const state = { me: signedIn, saved: {} as Record<string, { version: number; data: Saved }>, signups: [] as unknown[] };
  await page.route('**/api/auth/me', (r) =>
    state.me ? r.fulfill({ json: { user: state.me } }) : r.fulfill({ status: 401, json: { error: 'Not signed in.' } }),
  );
  const enter = async (r: Route) => {
    state.signups.push(r.request().postDataJSON());
    state.me = user('bea', 'Bea');
    await r.fulfill({ json: { user: state.me } });
  };
  await page.route('**/api/auth/signup', enter);
  await page.route('**/api/auth/login', enter);
  await page.route('**/api/progress', (r) => {
    if (!state.me) return r.fulfill({ status: 401, json: { error: 'Not signed in.' } });
    const { id } = state.me;
    if (r.request().method() === 'GET') return r.fulfill({ json: state.saved[id] ?? { version: 0, data: null } });
    const { data } = r.request().postDataJSON() as { data: Saved };
    state.saved[id] = { version: (state.saved[id]?.version ?? 0) + 1, data };
    return r.fulfill({ json: { version: state.saved[id].version } });
  });
  return state;
}
interface Saved {
  data: { attempts: { itemId: string }[]; settings: { key: string; value: Record<string, { nodes: unknown[] }> }[] };
}
const flowsOf = (s: Saved | undefined) => Object.keys(s?.data.settings.find((x) => x.key === 'starterFlows')?.value ?? {});

const node = (page: Page, id: string) => page.locator(`.react-flow__node[data-id="${id}"]`);
async function connect(page: Page, from: string, to: string, gap: string) {
  await node(page, from).locator('.react-flow__handle.source').click();
  await node(page, to).locator(`[data-handleid="${gap}"]`).click();
}
/** Problem 1: the block that is missing, joined up and submitted. */
async function solveFirst(page: Page) {
  await page.getByRole('region', { name: 'Blocks' }).getByRole('button', { name: 'Multiply', exact: true }).click();
  const id = await page
    .locator('.react-flow__node')
    .filter({ has: page.getByRole('group', { name: 'Multiply', exact: true }) })
    .getAttribute('data-id');
  await connect(page, 'one', id!, 'a');
  await connect(page, 'g.count', id!, 'b');
  await connect(page, id!, 'answer', 'in');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('button', { name: 'Next ↓' })).toBeVisible();
}
const inBrowser = (page: Page) => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('unofficho.guest.starter') ?? '{}')));
const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/guest-${name}.png` });
};
async function axe(page: Page) {
  await page.waitForFunction(() =>
    document.getAnimations().every((x) => x.playState !== 'running' || x.effect?.getComputedTiming().endTime === Infinity),
  );
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
}
async function signUp(page: Page) {
  await page.getByLabel('Your name').fill('Bea');
  await page.getByLabel('Email').fill('bea@example.com');
  await page.getByLabel('Password').fill('correct horse');
  await page.getByLabel('Country').selectOption('GB');
  await page.locator('form').getByRole('button', { name: 'Create account' }).click();
}

test('a guest can do the starter problems; every other practice page still asks for an account', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await server(page, null);
  const sent: string[] = [];
  page.on('request', (r) => r.method() !== 'GET' && /\/api\/(auth|progress)/.test(r.url()) && sent.push(r.url()));
  for (const path of ['/calc', '/calc?mode=mechanisms', '/learn', '/reagents', '/progress', '/settings']) {
    await page.goto(path);
    await expect(page.getByLabel('Password'), path).toBeVisible();
    await expect(page.locator('.react-flow'), path).toHaveCount(0);
  }
  await page.goto('/calc');
  await shot(page, 'gate');
  await page.getByRole('link', { name: 'Try three short problems first' }).click();
  await expect(page).toHaveURL(/\/start$/);
  // No sign-up in the way, before or after an answer.
  await solveFirst(page);
  await expect(page.getByLabel('Password')).toHaveCount(0);
  await axe(page);
  await shot(page, 'solved');
  expect(await inBrowser(page)).toEqual(['start-1']);

  // It is still there after closing the page: on to the second, with the first to look back at.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Problem 2' })).toHaveAttribute('aria-current', 'step');
  await page.getByRole('button', { name: 'Problem 1, done' }).click();
  await expect(page.getByRole('button', { name: 'Save as image' })).toBeVisible();

  // Nothing about it has been sent anywhere.
  expect(sent).toEqual([]);

  // Going on is what asks for an account.
  await page.getByRole('link', { name: 'Skip to Calculations' }).click();
  await expect(page.getByText('will be saved to your account')).toBeVisible();
  await expect(page.getByLabel('Your name')).toBeVisible();
});

test('signing up by email keeps a guest’s flowchart, and nothing of the student who was signed in here before', async ({ page }) => {
  // Ann's session has ended: her progress stays on the device, as hers, until she is back.
  const state = await server(page, user('ann', 'Ann'));
  await page.addInitScript(
    (u) => {
      if (sessionStorage.getItem('seen')) return;
      sessionStorage.setItem('seen', '1');
      localStorage.setItem('unofficho.account', JSON.stringify(u));
    },
    user('ann', 'Ann'),
  );
  state.saved.ann = {
    version: 1,
    data: {
      format: 'unofficho-progress',
      version: 1,
      exportedAt: 1,
      data: {
        srs: [],
        flags: [],
        attempts: [{ itemId: 'calc:hers', section: 'calc', topic: 'stoich', ts: 1, score: 1 }],
        settings: [
          { key: 'level', value: 'icho' },
          { key: 'accountId', value: 'ann' },
          { key: 'paperMarks', value: { 'start-1': { done: true, at: 1 } } },
        ],
      },
    } as unknown as Saved,
  };
  await page.goto('/start');
  await expect.poll(() => state.saved.ann!.version).toBeGreaterThan(1);
  const hers = JSON.stringify(state.saved.ann!.data.data);
  state.me = null;
  await page.goto('/start');
  await expect(page.getByRole('banner').getByRole('link', { name: 'Sign in' })).toBeVisible();

  // Her marks are not the guest's.
  await page.goto('/start');
  await expect(page.getByRole('button', { name: 'Problem 1', exact: true })).toHaveAttribute('aria-current', 'step');
  await solveFirst(page);
  await page.getByRole('link', { name: 'Save my flowchart' }).click();
  await expect(page.getByRole('heading', { name: 'Save your flowcharts', level: 1 })).toBeVisible();
  await axe(page);
  await signUp(page);

  // Back to where the guest was, with it saved to the new account and gone from the browser.
  await expect(page).toHaveURL(/\/start$/);
  await expect(page.getByRole('button', { name: 'Problem 1, done' })).toBeVisible();
  await expect.poll(() => flowsOf(state.saved.bea?.data), { timeout: 10_000 }).toEqual(['start-1']);
  expect(await inBrowser(page)).toEqual([]);
  expect(state.saved.bea!.data.data.attempts).toEqual([]);
  expect(JSON.stringify(state.saved.bea)).not.toContain('hers');
  expect(JSON.stringify(state.saved.ann!.data.data)).toBe(hers);
  // The flowchart is not sent with the sign-up itself.
  expect(Object.keys(state.signups[0] as object).sort()).toEqual(['country', 'email', 'heard', 'name', 'password']);
});

test('coming back from Google keeps a guest’s flowchart too, and it opens on another device', async ({ page, browser }) => {
  const state = await server(page, null);
  await page.route('**/api/auth/config', (r) => r.fulfill({ json: { google: true } }));
  await page.goto('/start');
  await solveFirst(page);
  await page.getByRole('link', { name: 'Save my flowchart' }).click();
  await expect(page.getByRole('link', { name: 'Continue with Google' })).toHaveAttribute('href', '/api/auth/google?next=%2Fstart');
  // Google sends the student back with a session: only the server knows until the app asks.
  state.me = { ...user('bea', 'Bea'), google: true };
  await page.goto('/start');
  await expect(page.getByRole('link', { name: 'Signed in as Bea' })).toBeVisible();
  await expect.poll(() => flowsOf(state.saved.bea?.data), { timeout: 10_000 }).toEqual(['start-1']);
  expect(await inBrowser(page)).toEqual([]);

  const other = await (await browser.newContext()).newPage();
  await other.addInitScript(() => localStorage.setItem('unofficho.snow', '0'));
  const there = await server(other, state.me);
  there.saved = state.saved;
  await other.goto('/start');
  await expect(other.getByRole('link', { name: 'Signed in as Bea' })).toBeVisible();
  await expect(other.getByRole('button', { name: 'Problem 1, done' })).toBeVisible();
  await other.reload();
  await other.getByRole('button', { name: 'Problem 1, done' }).click();
  await expect(other.getByRole('button', { name: 'Save as image' })).toBeVisible();
  await other.context().close();
});

for (const [name, width, height] of [
  ['phone', 375, 667],
  ['laptop', 1280, 800],
] as const)
  test(`a wrong answer on a ${name}: the step is marked and explained, without the answer, until it is changed`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await server(page, null);
    await page.goto('/start');
    await page.getByRole('button', { name: 'Problem 3' }).click();
    await page.getByRole('region', { name: 'Blocks' }).getByRole('button', { name: 'Moles from mass', exact: true }).click();
    const moles = page.locator('.react-flow__node').filter({ has: page.getByRole('group', { name: 'Moles from mass', exact: true }) });
    const id = (await moles.getAttribute('data-id'))!;
    await page.getByRole('region', { name: 'Blocks' }).getByRole('button', { name: 'Divide', exact: true }).click();
    const divide = page.locator('.react-flow__node').filter({ has: page.getByRole('group', { name: 'Divide', exact: true }) });
    const half = (await divide.getAttribute('data-id'))!;
    await connect(page, 'g.m', id, 'm');
    await connect(page, 'g.Mr', id, 'M');
    await connect(page, id, half, 'a');
    await connect(page, 'g.Mr', half, 'b');
    await connect(page, half, 'answer', 'in');
    await page.getByRole('button', { name: 'Submit' }).click();

    const result = page.getByRole('status').filter({ hasText: 'Not quite' });
    await expect(result).toContainText('Look at what your other blocks work out');
    await expect(node(page, 'answer')).toContainText('Look here');
    // Not the answer, the worked route or its formulas.
    await expect(page.getByText('Expected')).toHaveCount(0);
    await expect(page.getByText('Reference route')).toHaveCount(0);
    await axe(page);
    await shot(page, `fault-${name}`);

    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(node(page, 'answer')).toContainText('Look here');
    await shot(page, `fault-${name}-again`);
    await connect(page, id, 'answer', 'in');
    await expect(page.getByText('Look here')).toHaveCount(0);
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.getByText('✓ Correct')).toBeVisible();
  });

test('the answer and route are there on asking', async ({ page }) => {
  await server(page, null);
  await page.goto('/start');
  await connect(page, 'one', 'answer', 'in');
  await page.getByRole('button', { name: 'Submit' }).click();
  const result = page.getByRole('status').filter({ hasText: 'Not quite' });
  await expect(result).toContainText('There is more to do');
  await result.getByRole('button', { name: 'Show the answer and route' }).click();
  await expect(result).toContainText('Expected');
  await expect(result).toContainText('0.0200 mol');
  // Back at the working, Rad does not say to submit the same thing again.
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('Change your flowchart, then submit again.')).toBeVisible();
  await expect(page.getByText('Tap Submit')).toHaveCount(0);
});
