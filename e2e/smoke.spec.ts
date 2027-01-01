import { writeFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

const DISCLAIMER =
  'Unofficial and independent. Not affiliated with the International Chemistry Olympiad, the Royal Society of Chemistry, the University of Cambridge or any exam board.';

// Rad's first-visit tours and the level picker would cover the screen; tests that want them clear these flags.
// IChO is the level with every mode and all content. Practice needs an account: tests start signed in, as a cached
// student. The API is cut off (vite preview would pass /api to a local Worker if one is running), so the app keeps
// the cached account, as it does offline.
const TEST_USER = {
  id: 'test',
  email: 'test@example.com',
  name: 'Test',
  country: null,
  emailVerified: true,
  hasPassword: true,
  google: false,
};
test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.addInitScript((user) => {
    localStorage.setItem('unofficho.account', JSON.stringify(user));
    localStorage.setItem('unofficho.level', 'icho');
    // In December it snows, and the homepage has a card.
    localStorage.setItem('unofficho.snow', '0');
    localStorage.setItem('unofficho.tutorial.calc', '1');
    localStorage.setItem('unofficho.tutorial.mechanisms', '1');
    // Calculations opens in blocks; tests use the chips view unless they say otherwise.
    if (!localStorage.getItem('unofficho.calcView')) localStorage.setItem('unofficho.calcView', 'chips');
  }, TEST_USER);
});

/** Pages arrive pre-rendered, and their buttons do nothing until the app starts. Only the running app knows who is signed in. */
const appStarted = (page: Page) => expect(page.getByRole('link', { name: 'Signed in as Test' })).toBeVisible();

/**
 * One question, for tests that use its chips. The feed deals at random, and some questions have no givens, only
 * masses to look up, so there is no chip to tap.
 */
const WITH_GIVENS = '/calc?ids=calc%3Acalc-second-order-half-life';

const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name });

test('tab bar reaches every section, and About shows the disclaimer', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^I built UnoffIChO/);
  await expect(page.getByRole('img', { name: /Rad/ })).toBeVisible();
  await tab(page, 'Book').click();
  await expect(page.getByRole('heading', { name: 'Book', level: 1 })).toBeVisible();
  await expect(page).toHaveTitle('Book: short chemistry olympiad revision pages · UnoffIChO');
  await tab(page, 'Reagents').click();
  await expect(page.getByRole('navigation', { name: 'Reagent modes' })).toBeVisible();
  // This student is at IChO, which has no lessons.
  await tab(page, 'Learn').click();
  await expect(page.getByRole('heading', { name: 'Lessons are for GCSE so far' })).toBeVisible();
  await tab(page, 'Progress').click();
  await expect(page.getByRole('heading', { name: 'Progress', level: 1 })).toBeVisible();
  await page.getByRole('banner').getByRole('link', { name: 'Info' }).click();
  await expect(page.getByText(DISCLAIMER).first()).toBeVisible();
});

test('homepage button and sections open the right feature and mode', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Start practising' }).click();
  await expect(page).toHaveURL(/\/calc$/);
  await page.getByRole('link', { name: 'UnoffIChO', exact: true }).click();
  await page.getByRole('region', { name: 'Sections' }).getByRole('link', { name: 'Mechanisms' }).click();
  await expect(page).toHaveURL(/\/calc$/);
  await expect(page.getByRole('combobox', { name: 'Questions' })).toHaveValue('mechanisms');
});

test('What’s new and Credits are reachable from About', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('banner').getByRole('link', { name: 'Info' }).click();
  await page.getByRole('link', { name: "what's new" }).click();
  await expect(page.getByRole('heading', { name: "What's new" })).toBeVisible();
  await page.getByRole('banner').getByRole('link', { name: 'Info' }).click();
  await page.getByRole('link', { name: 'reviewers who check the content' }).click();
  await expect(page.getByText('Reviewers will be listed here.')).toBeVisible();
});

test('Rad’s three Calculations hints follow the first question, hide for good, and replay from Settings', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('hint-test')) {
      sessionStorage.setItem('hint-test', '1');
      localStorage.removeItem('unofficho.tutorial.calc');
    }
  });
  await page.goto(WITH_GIVENS);
  const card = page.getByRole('region', { name: 'Question 1' });
  const tip = card.getByRole('complementary', { name: 'Tip from Rad' });
  await expect(tip).toContainText('1 of 3');
  await expect(card).toContainText('Tap a chip to select it, or start an operation.');
  await card.getByRole('button', { name: /=/ }).first().click();
  await expect(tip).toContainText('2 of 3');
  await tip.getByRole('button', { name: 'Hide tips' }).click();
  await expect(tip).toBeHidden();

  await page.reload();
  await expect(page.getByRole('region', { name: 'Question 1' })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Tip from Rad' })).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // On a phone the account button stands in for the Settings gear.
  await page.getByRole('link', { name: 'Signed in as Test' }).click();
  await page.getByRole('button', { name: /Replay tutorial/ }).click();
  await expect(page).toHaveURL(/\/calc$/);
  await expect(page.getByRole('region', { name: 'Question 1' }).getByRole('complementary', { name: 'Tip from Rad' })).toContainText(
    '1 of 3',
  );
});

test('blocks view: Rad’s three hints follow the canvas: add a block, connect it, submit', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('unofficho.calcView', 'blocks');
    localStorage.removeItem('unofficho.tutorial.calc');
  });
  await page.goto('/calc');
  const card = page.getByRole('region', { name: 'Question 1' });
  const tip = card.getByRole('complementary', { name: 'Tip from Rad' });
  await expect(tip).toContainText('1 of 3: add a block');
  // A square root or ln has one gap, and a typed constant fills it, whatever the question gives.
  const tools = card.getByRole('region', { name: 'Blocks' });
  await tools.getByRole('button', { name: 'Constant', exact: true }).click();
  await expect(tip).toContainText('2 of 3: connect it');
  await tools.getByRole('button', { name: 'Natural log' }).click();
  const nodes = card.locator('.react-flow__node');
  const constant = nodes.filter({ has: page.getByRole('group', { name: 'Constant', exact: true }) });
  await constant.getByRole('textbox').fill('2');
  await constant.locator('.react-flow__handle.source').click();
  await nodes.locator('[data-handleid="a"]').click();
  await expect(tip).toContainText('3 of 3: submit');

  await tip.getByRole('button', { name: 'Hide tips' }).click();
  await expect(tip).toBeHidden();
  await page.getByRole('button', { name: 'How Calculations works' }).click();
  await expect(tip).toContainText('1 of 3: add a block');
});

test('signed out, practice asks you to sign in in place, and the public pages stay open', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('unofficho.account'));
  await page.goto('/calc');
  await expect(page).toHaveURL(/\/calc$/);
  await expect(page.getByRole('heading', { name: 'Calculations', level: 1 })).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByLabel('Your name')).toBeVisible();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('button', { name: 'Forgotten your password?' }).click();
  await expect(page.getByRole('button', { name: 'Email me a link' })).toBeVisible();
  // No server behind the preview build: the form says so instead of failing silently.
  await page.getByLabel('Email').fill('sam@example.com');
  await page.getByRole('button', { name: 'Email me a link' }).click();
  await expect(page.getByRole('alert')).toContainText('Could not reach UnoffIChO');

  await tab(page, 'Book').click();
  await expect(page.getByRole('heading', { name: 'Book', level: 1 })).toBeVisible();
  // The header's Sign in button comes back to this page afterwards.
  await page.getByRole('banner').getByRole('link', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/signin\?next=%2Fbook$/);
  await expect(page.getByRole('heading', { name: 'Sign in', level: 1 })).toBeVisible();
  await page.goto('/privacy');
  await expect(page.getByRole('heading', { name: 'Privacy', level: 1 })).toBeVisible();
});

test('Continue with Google shows only when the server has it set up, and returns to the page asked for', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('unofficho.account'));
  const button = page.getByRole('link', { name: 'Continue with Google' });
  await page.goto('/signin?next=%2Fbook');
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(button).toHaveCount(0);
  await page.route('**/api/auth/config', (route) => route.fulfill({ json: { google: true } }));
  await page.reload();
  await expect(button).toHaveAttribute('href', '/api/auth/google?next=%2Fbook');
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test('a student not yet asked for a country gets one popup, which saves and does not come back', async ({ page }) => {
  const user = { ...TEST_USER, name: 'Sam', google: true, hasPassword: false, countryAsked: false };
  await page.addInitScript((u) => localStorage.setItem('unofficho.account', JSON.stringify(u)), user);
  let saved: unknown = null;
  await page.route('**/api/auth/me', async (route) => {
    if (route.request().method() !== 'PATCH') return route.abort();
    saved = route.request().postDataJSON();
    return route.fulfill({ json: { user: { ...user, country: 'GB', countryAsked: true } } });
  });
  await page.goto('/book');
  const popup = page.getByRole('dialog');
  await expect(popup.getByText('Where are you studying?')).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
  await popup.getByLabel('Country').selectOption('GB');
  await popup.getByLabel('Teacher').check();
  await popup.getByRole('button', { name: 'Save' }).click();
  await expect(popup).toHaveCount(0);
  expect(saved).toEqual({ country: 'GB', heard: ['teacher'] });
  // The account cached on this device now says it was asked, so the popup does not come back.
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('unofficho.account')!).countryAsked)).toBe(true);
});

test('the country popup cannot be skipped, but does not get in the way offline', async ({ page }) => {
  const user = { ...TEST_USER, countryAsked: false };
  await page.addInitScript((u) => localStorage.setItem('unofficho.account', JSON.stringify(u)), user);
  await page.goto('/book');
  const popup = page.getByRole('dialog');
  await expect(popup).toBeVisible();
  await expect(popup.getByRole('button', { name: 'Close' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await popup.getByRole('button', { name: 'Save' }).click();
  await expect(popup).toBeVisible();
  // The API is cut off here: choosing still closes it, and it asks again on the next visit.
  await popup.getByLabel('Country').selectOption('GB');
  await popup.getByRole('button', { name: 'Save' }).click();
  await expect(popup).toHaveCount(0);
  await page.reload();
  await expect(popup).toBeVisible();
});

test('Settings: a country no longer offered stays on record, and neither it nor a blank can be chosen', async ({ page }) => {
  const user = { ...TEST_USER, country: 'ZZ', countryAsked: true };
  await page.addInitScript((u) => localStorage.setItem('unofficho.account', JSON.stringify(u)), user);
  let sent: unknown = null;
  await page.route('**/api/auth/me', (route) => {
    if (route.request().method() === 'PATCH') sent = route.request().postDataJSON();
    return route.fulfill({ json: { user } });
  });
  await page.goto('/settings');
  const country = page.getByLabel(/^Country/);
  await expect(country).toHaveValue('');
  await expect(country.locator('option:checked')).toHaveText('Choose a country');
  await expect(country.locator('option[value=""]')).toBeDisabled();
  await expect(country.locator('option', { hasText: /unknown/i })).toHaveCount(0);
  await page.getByLabel('Your name').fill('Sam');
  await page.locator('form').getByRole('button', { name: 'Save' }).click();
  await expect.poll(() => sent).toEqual({ name: 'Sam' });
});

test('creating an account needs a country', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('unofficho.account'));
  let sent: unknown = null;
  await page.route('**/api/auth/signup', (route) => {
    sent = route.request().postDataJSON();
    return route.fulfill({ status: 400, json: { error: 'Reached the server.' } });
  });
  await page.goto('/signin');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByLabel('Your name').fill('Sam');
  await page.getByLabel('Email').fill('sam@example.com');
  await page.getByLabel('Password').fill('correct horse');
  const country = page.getByLabel('Country');
  const create = page.locator('form').getByRole('button', { name: 'Create account' });
  await create.click();
  await expect(country).toBeFocused();
  expect(await country.evaluate((el: HTMLSelectElement) => el.validity.valueMissing)).toBe(true);
  expect(sent).toBeNull();
  await country.selectOption('GB');
  await create.click();
  await expect(page.getByRole('alert')).toHaveText('Reached the server.');
  // How they found the app is optional; more than one can be ticked.
  expect(sent).toMatchObject({ country: 'GB', heard: [] });
  for (const source of ['Friends or classmates', 'Discord', 'Reddit']) await page.getByLabel(source).check();
  await page.getByLabel('Discord').uncheck();
  await create.click();
  await expect.poll(() => sent).toMatchObject({ heard: ['peers', 'reddit'] });
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

/** A server that keeps the account's progress; without it, signing out stops because nothing could be saved. */
const progressServer = async (page: Page) => {
  await page.route('**/api/progress', (r) => r.fulfill({ json: { version: 1, ...(r.request().method() === 'GET' && { data: null }) } }));
  await page.route('**/api/auth/logout', (r) => r.fulfill({ json: { ok: true } }));
};

test('signing out stops when the last answers cannot be saved, and can be forced', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 667 });
  await page.route('**/api/**', (route) => route.abort());
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Sign out' }).click();
  const warning = page.getByRole('alert').filter({ hasText: 'could not be saved to your account' });
  await expect(warning).toBeVisible();
  await expect(page.getByText('test@example.com')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await warning.getByRole('button', { name: 'Stay signed in' }).click();
  await expect(warning).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await warning.getByRole('button', { name: 'Sign out anyway' }).click();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Sign in' })).toBeVisible();
  // Back online: the server is told, rather than signing the student back in.
  await page.unroute('**/api/**');
  let told = 0;
  await page.route('**/api/auth/logout', (r) => (told++, r.fulfill({ json: { ok: true } })));
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => told).toBe(1);
});

test('Settings shows the account, and signing out returns practice to the sign-in form', async ({ page }) => {
  await progressServer(page);
  await page.goto('/book');
  await page.getByRole('banner').getByRole('link', { name: 'Signed in as Test' }).click();
  await expect(page.getByText('test@example.com')).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('unofficho.account'))).toBeNull();
});

test('an unknown address shows the not-found page with a way home', async ({ page }) => {
  await page.goto('/no/such/page');
  await expect(page.getByRole('heading', { name: 'Page not found', level: 1 })).toBeVisible();
  await expect(page.getByRole('img', { name: /Rad/ })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('link', { name: 'Go to the homepage' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^I built UnoffIChO/);
});

test('a calculation card shows labelled chips and the keyboard moves the feed', async ({ page }) => {
  await page.goto(WITH_GIVENS);
  const first = page.getByRole('region', { name: 'Question 1' });
  await expect(first.getByRole('button', { name: /=/ }).first()).toBeVisible();
  await page.keyboard.press('j');
  await expect(page.getByText('Question 2', { exact: true })).toBeAttached();
  // The card that scrolled away is inert, so its buttons leave the tab order.
  await expect(first).toHaveAttribute('inert', '');
});

test('the arrow keys read a card taller than the screen to its end before moving on', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 420 });
  await page.goto('/calc?ids=calc%3Ams-methanol-k');
  const first = page.getByRole('region', { name: 'Question 1' });
  await expect(first.getByRole('button', { name: /=/ }).first()).toBeVisible();
  const scroller = first.locator('.overflow-y-auto').first();
  const left = () => scroller.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop);
  const before = await left();
  expect(before).toBeGreaterThan(10);
  await page.keyboard.press('ArrowDown');
  await expect.poll(left).toBeLessThan(before);
  await expect(first).not.toHaveAttribute('inert');
  await scroller.evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'instant' }));
  await page.keyboard.press('ArrowDown');
  await expect(first).toHaveAttribute('inert', '');
});

test('a sheet holds the focus, and Escape gives it back to what opened it', async ({ page }) => {
  await page.goto('/calc');
  const card = page.getByRole('region', { name: 'Question 1' });
  await card.getByRole('button', { name: '+ Operation' }).press('Enter');
  const sheet = page.getByRole('dialog', { name: 'Choose an operation' });
  const inside = () => sheet.evaluate((el) => el.contains(document.activeElement));
  await expect.poll(inside).toBe(true);
  await page.keyboard.press('Shift+Tab');
  expect(await inside()).toBe(true);
  await page.keyboard.press('Tab');
  expect(await inside()).toBe(true);
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(card.getByRole('button', { name: '+ Operation' })).toBeFocused();
});

test('skipping a question with an operation open leaves the keys working', async ({ page }) => {
  await page.goto('/calc');
  const card = page.getByRole('region', { name: 'Question 1' });
  await card.getByRole('button', { name: '+ Operation' }).click();
  await page.getByRole('dialog').getByRole('tab', { name: 'Maths' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Divide' }).click();
  await expect(card.getByRole('region', { name: 'Divide' })).toBeVisible();
  await card.getByRole('button', { name: 'Skip to next question' }).click();
  await expect(card).toHaveAttribute('inert', '');
  await page.keyboard.press('j');
  await expect(page.getByRole('region', { name: 'Question 2', exact: true })).toHaveAttribute('inert', '');
});

test('a focus finds its question whichever filter was saved', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.calcMode', 'single'));
  await page.goto('/calc?ids=calc%3Ams-methanol-k');
  await expect(page.getByRole('region', { name: 'Question 1' }).getByRole('button', { name: /=/ }).first()).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Questions' })).toHaveValue('feed');
  // The saved filter is back once the focus is cleared.
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(page.getByRole('combobox', { name: 'Questions' })).toHaveValue('single');
});

test.describe('without the offline copy', () => {
  test.use({ serviceWorkers: 'block' });
  test('a page that does not arrive says so, and the rest of the app still works', async ({ page }) => {
    await page.route('**/assets/About-*.js', (route) => route.abort());
    await page.goto('/book');
    await appStarted(page);
    await page.getByRole('banner').getByRole('link', { name: 'Info' }).click();
    await expect(page.getByRole('heading', { name: 'This page did not load', level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reload' })).toBeVisible();
    await tab(page, 'Book').click();
    await expect(page.getByRole('heading', { name: 'Book', level: 1 })).toBeVisible();
  });
});

test('dragging a chip onto the answer zone submits it, and a tapped chip turns the zone into Submit', async ({ page }) => {
  await page.goto(WITH_GIVENS);
  const card = page.getByRole('region', { name: 'Question 1' });
  const chips = card.getByRole('button', { name: /=/ });
  const zone = card.getByText('Answer: drag a chip here, or tap one');

  await chips.first().click();
  await expect(card.getByRole('button', { name: /^Submit / })).toBeVisible();
  await card.getByRole('button', { name: 'Deselect' }).click();

  const from = (await chips.first().boundingBox())!;
  const to = (await zone.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2 + 20, { steps: 3 });
  await expect(card.getByText(/^Drop to submit /)).toBeVisible();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(card.getByRole('button', { name: 'Next ↓' })).toBeVisible();
});

test('on a wide screen, Formulas, Maths and Table show side by side without tabs', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/calc');
  await page.getByRole('region', { name: 'Question 1' }).getByRole('button', { name: '+ Operation' }).click();
  const sheet = page.getByRole('dialog', { name: 'Choose an operation' });
  for (const name of ['Formulas', 'Maths', 'Table']) await expect(sheet.getByRole('region', { name })).toBeVisible();
  await expect(sheet.getByRole('tablist')).toBeHidden();
});

/** Press on one element, move, and release over another, as a mouse drag. */
async function dragTo(page: Page, from: Locator, to: Locator) {
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 10, a.y + a.height / 2 + 10, { steps: 3 });
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up();
}

/** Drag an arrow from one block's output dot to a gap of another. */
async function wire(page: Page, from: Locator, gap: string, to: Locator) {
  await dragTo(page, from.locator('.react-flow__handle.source'), to.locator(`.react-flow__handle[data-handleid="${gap}"]`));
}

/** The arrows the student draws, not the question's fixed ones. */
const ARROWS = '.react-flow__edge:not(.flow-link)';

test('Calculations opens in Blocks on a phone, in every mode, until Chips is chosen', async ({ page }) => {
  // Undo the setting the other tests start with, on the first visit only.
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('visited')) localStorage.removeItem('unofficho.calcView');
    sessionStorage.setItem('visited', '1');
  });
  await page.goto('/calc');
  const blocks = page.getByRole('region', { name: /^(Question|Mechanism) 1$/ }).getByRole('button', { name: 'Blocks', exact: true });
  const questions = page.getByRole('combobox', { name: 'Questions' });
  await expect(questions).toBeVisible();
  const modes = await questions.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  expect(modes).toContain('mechanisms');
  for (const mode of modes) {
    await questions.selectOption(mode);
    await expect(blocks.first(), mode).toHaveAttribute('aria-pressed', 'true');
    // A few mechanisms have no canvas (see CONTENT.md).
    if (mode !== 'mechanisms') await expect(page.locator('.flow-canvas').first(), mode).toBeVisible();
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/default-${mode}.png` });
  }
  await questions.selectOption('feed');
  await blocks.click();
  await page.reload();
  await expect(blocks).toHaveAttribute('aria-pressed', 'false');
});

test('blocks view: the question is a block, with a fixed arrow from each number to its given', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => localStorage.setItem('unofficho.calcView', 'blocks'));
  await page.goto('/calc?ids=calc%3Ams-methanol-k');
  const card = page.getByRole('region', { name: 'Question 1' });
  const question = card.getByRole('group', { name: 'Question', exact: true });
  await expect(question).toContainText('Find K');
  // Told once: there is no other copy of it beside the canvas.
  await expect(card.locator('[data-given="T"]')).toHaveCount(1);
  const links = card.locator('.flow-link');
  await expect(links).toHaveCount(6);

  // Each arrow starts level with its number and ends at the left of the block showing that number.
  const ends = () =>
    card.evaluate((el) =>
      [...el.querySelectorAll('.flow-link')].map((g) => {
        const key = g.getAttribute('data-id')!.replace('link-', '');
        const path = g.querySelector<SVGPathElement>('.react-flow__edge-path')!;
        const m = path.getScreenCTM()!;
        const [a, b] = [0, path.getTotalLength()].map((l) => path.getPointAtLength(l).matrixTransform(m));
        const n = el.querySelector(`[data-given="${key}"]`)!.getBoundingClientRect();
        const t = el.querySelector(`.react-flow__node[data-id="g.${key}"]`)!.getBoundingClientRect();
        return Math.abs(a!.y - n.bottom) < 10 && Math.abs(b!.x - t.left) < 4 && b!.y > t.top && b!.y < t.bottom;
      }),
    );
  await expect.poll(ends).toEqual(Array(6).fill(true));
  const given = card.locator('.react-flow__node[data-id="g.T"]');
  const kelvin = (await question.locator('[data-given="T"]').innerText()).replace(/[^0-9]/g, '');
  await expect(given).toContainText(`${kelvin} K`);

  // They cannot be picked or cut, nor can the question be deleted.
  const start = (await question.boundingBox())!;
  await page.mouse.click(start.x + start.width + 6, start.y + start.height / 2);
  await page.keyboard.press('Delete');
  await question.click({ position: { x: 20, y: 10 } });
  await page.keyboard.press('Delete');
  await expect(links).toHaveCount(6);
  await expect(question).toBeVisible();

  // The arrow follows its block when that is moved.
  const t = (await given.boundingBox())!;
  await page.mouse.move(t.x + 50, t.y + 12);
  await page.mouse.down();
  await page.mouse.move(t.x + 150, t.y + 32, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await given.boundingBox())!.x).toBeGreaterThan(t.x + 50);
  await expect.poll(ends).toEqual(Array(6).fill(true));
});

test('blocks view: blocks on a canvas, wired with arrows by dragging or tapping, and the answer submitted', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.calcView', 'blocks'));
  // Not a random question: some have no givens to drag, only masses to look up.
  await page.goto('/calc?ids=calc%3Acalc-second-order-half-life');
  const card = page.getByRole('region', { name: 'Question 1' });
  await expect(card.getByRole('button', { name: 'Blocks' })).toHaveAttribute('aria-pressed', 'true');
  // The answer is the canvas's Answer block: no answer zone under the card.
  await expect(card.getByText('Answer: drag a chip here, or tap one')).toHaveCount(0);

  await card.getByRole('button', { name: 'Divide' }).click();
  const nodes = card.locator('.react-flow__node');
  const divide = nodes.filter({ has: page.getByRole('group', { name: 'Divide', exact: true }) });
  // All of it is brought into view, wherever there was room for it.
  await onScreen(divide);
  const givens = nodes.filter({ has: page.locator('[data-handleid="out"]') }).filter({ hasNot: page.locator('[data-handleid="a"]') });
  const answer = nodes.filter({ has: page.getByRole('group', { name: 'Answer', exact: true }) });

  // An arrow by dragging, and one by tapping the dot and then the gap.
  await wire(page, givens.first(), 'a', divide);
  await givens.nth(1).locator('.react-flow__handle.source').click();
  await divide.locator('[data-handleid="b"]').click();
  await expect(card.locator(ARROWS)).toHaveCount(2);
  await expect(divide).toContainText(' = ');
  await expect(answer.getByRole('button', { name: 'Submit' })).toBeDisabled();

  // The block widens once it has a value, so its dot has settled by now.
  await divide.locator('.react-flow__handle.source').click();
  await answer.locator('[data-handleid="in"]').click();
  await expect(answer).toContainText(/=\s*[-−\d]/);
  await answer.getByRole('button', { name: 'Submit' }).click();
  await expect(card.getByRole('button', { name: 'Next ↓' })).toBeVisible();
  // Answered: the palette goes, and the canvas stays to look at.
  await expect(card.getByRole('region', { name: 'Blocks' })).toHaveCount(0);
  await expect(card.getByRole('button', { name: 'Delete block' })).toHaveCount(0);
});

test('blocks view: a constant block takes a typed number and feeds it on from its one dot', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.calcView', 'blocks'));
  await page.goto('/calc');
  const card = page.getByRole('region', { name: 'Question 1' });
  await expect(card.getByRole('button', { name: 'Multiply by a coefficient' })).toHaveCount(0);

  await card.getByRole('button', { name: 'Constant', exact: true }).click();
  const constant = card.locator('.react-flow__node').filter({ has: page.getByRole('group', { name: 'Constant', exact: true }) });
  await expect(constant.locator('.react-flow__handle')).toHaveCount(1);
  const box = constant.getByRole('textbox', { name: 'Constant' });
  // Home and End do not move the caret on a Mac, so it is placed directly.
  const caretAt = (n: number) =>
    box.evaluate((el: HTMLInputElement, n) => {
      el.focus();
      el.setSelectionRange(n, n);
    }, n);
  await box.fill('100');

  await card.getByRole('button', { name: 'Log base 10' }).click();
  const log = card.locator('.react-flow__node').filter({ has: page.getByRole('group', { name: 'Log base 10', exact: true }) });
  await constant.locator('.react-flow__handle.source').click();
  await log.locator('[data-handleid="a"]').click();
  await expect(log).toContainText('log 100 = 2');
  // Changing the number changes what it feeds; Backspace edits the text and leaves the block.
  await caretAt(3);
  await box.press('Backspace');
  await expect(log).toContainText('log 10 = 1');
  // Typing at the front keeps the caret there.
  await caretAt(0);
  await box.pressSequentially('25');
  await expect(box).toHaveValue('2510');
  await box.fill('abc');
  await expect(constant.getByText('Type a number')).toBeVisible();
});

test('blocks view: undo and redo, by keys and by buttons', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => localStorage.setItem('unofficho.calcView', 'blocks'));
  await page.goto('/calc?ids=calc%3Ams-methanol-k');
  const card = page.getByRole('region', { name: 'Question 1' });
  const nodes = card.locator('.react-flow__node');
  const arrows = card.locator(ARROWS);
  const undo = card.getByRole('button', { name: 'Undo' });
  const redo = card.getByRole('button', { name: 'Redo' });
  await expect(nodes).toHaveCount(8);
  // Laying out the question is not a step.
  await expect(undo).toBeDisabled();
  await expect(redo).toBeDisabled();

  await card.getByRole('button', { name: 'Multiply', exact: true }).click();
  const block = nodes.filter({ has: page.getByRole('group', { name: 'Multiply', exact: true }) });
  await onScreen(block);
  await wire(page, nodes.filter({ has: page.getByRole('group', { name: 'T', exact: true }) }), 'a', block);
  await expect(arrows).toHaveCount(1);
  await card.getByRole('button', { name: 'Constant', exact: true }).click();
  const number = card.getByRole('textbox', { name: 'Constant' });
  await number.pressSequentially('12.5');

  // The number goes in one step, from inside its box, and comes back.
  await page.keyboard.press('Control+z');
  await expect(number).toHaveValue('');
  await page.keyboard.press('Control+Shift+z');
  await expect(number).toHaveValue('12.5');

  // Deleting a block takes its arrow with it: one undo brings back both.
  await block.getByRole('button', { name: 'Delete block' }).click();
  await expect(arrows).toHaveCount(0);
  await page.keyboard.press('Meta+z');
  await expect(block).toHaveCount(1);
  await expect(arrows).toHaveCount(1);
  await expect(block).toContainText(' K');

  // A drag is one step.
  const at = async () => (await block.boundingBox())!;
  const before = await at();
  await page.mouse.move(before.x + 60, before.y + 20);
  await page.mouse.down();
  await page.mouse.move(before.x + 90, before.y + 120, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await at()).y).toBeGreaterThan(before.y + 60);
  await undo.click();
  await expect.poll(async () => Math.abs((await at()).y - before.y)).toBeLessThan(2);

  // All the way back to the question, and forward again.
  for (let i = 0; i < 4; i++) await undo.click();
  await expect(nodes).toHaveCount(8);
  await expect(arrows).toHaveCount(0);
  await expect(undo).toBeDisabled();
  await page.keyboard.press('Control+y');
  await page.keyboard.press('Control+y');
  await expect(nodes).toHaveCount(9);
  await expect(arrows).toHaveCount(1);
});

test('blocks view: at IChO, K has no units and is written with the question’s species as they are connected', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => {
    localStorage.setItem('unofficho.calcView', 'blocks');
    localStorage.setItem('unofficho.level', 'icho');
  });
  await page.goto('/calc?ids=calc%3Acalc-al-kc-find-concentration');
  const card = page.getByRole('region', { name: 'Question 1' });
  const nodes = card.locator('.react-flow__node');
  const block = (name: string) => nodes.filter({ has: page.getByRole('group', { name, exact: true }) });
  await expect(block('Kc')).not.toContainText('mol');
  await expect(card.getByRole('button', { name: 'Kc from equilibrium concentrations' })).toHaveCount(0);
  const name = 'Kc from concentrations relative to c° (no units)';
  await card.getByRole('button', { name }).click();
  const kc = nodes.filter({ has: page.getByRole('group', { name }) });
  await kc.getByRole('button', { name: '+ Add species' }).click();
  // The block never ends behind the zoom buttons, however much it grows.
  const zoom = card.getByRole('button', { name: 'Undo' });
  const clear = () =>
    expect
      .poll(async () => {
        const [a, b] = [(await kc.boundingBox())!, (await zoom.boundingBox())!];
        return a.y + a.height - b.y;
      })
      .toBeLessThan(0);
  await clear();
  await expect(kc).not.toContainText('X₁');
  await wire(page, block('[SO₂]'), 'X1', kc);
  await expect(kc.getByRole('group', { name: 'SO₂', exact: true })).toBeVisible();
  await kc.getByRole('button', { name: 'Decrease coefficient of SO₂' }).click();
  await wire(page, block('[O₂]'), 'X2', kc);
  await kc.getByRole('button', { name: 'Decrease coefficient of O₂' }).click();
  await kc.getByRole('combobox').selectOption({ label: 'Species 3' });
  // The unknown is the one the question asks for.
  await kc.getByRole('button', { name: 'Increase coefficient of SO₃' }).click();
  await wire(page, block('Kc'), 'K', kc);
  await expect(kc).toContainText('[SO₃] =');
  await clear();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/kc-named.png` });
  await wire(page, kc, 'in', block('Answer'));
  await card.getByRole('button', { name: 'Submit' }).click();
  await expect(card.getByRole('button', { name: 'Save as image' })).toBeVisible();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/kc-solved.png` });
});

test('blocks view: a weighted sum, with a sign and a number for each term', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => {
    localStorage.setItem('unofficho.calcView', 'blocks');
    localStorage.setItem('unofficho.level', 'alevel');
  });
  await page.goto('/calc');
  const card = page.getByRole('region', { name: 'Question 1' });
  const nodes = card.locator('.react-flow__node');
  await card.getByRole('button', { name: 'Weighted sum', exact: true }).click();
  const sum = nodes.filter({ has: page.getByRole('group', { name: 'Weighted sum', exact: true }) });
  await expect(sum.getByRole('button', { name: /^Remove term/ })).toHaveCount(0);
  await sum.getByRole('button', { name: '+ Add term' }).click();
  // 2 × 10 − 3 × 4 + 1 × 1
  const number = (i: number) => sum.getByRole('textbox', { name: `Coefficient ${i}` });
  await number(1).fill('2');
  await number(2).fill('3');
  await sum.getByRole('button', { name: 'Subtract term 2' }).click();
  await expect(number(2)).toHaveValue('−3');
  for (const [i, n] of ['10', '4', '1'].entries()) {
    await card.getByRole('region', { name: 'Blocks' }).getByRole('button', { name: 'Constant', exact: true }).click();
    const box = card.getByRole('textbox', { name: 'Constant' }).nth(i);
    await box.fill(n);
    await wire(page, nodes.filter({ has: page.getByRole('textbox', { name: 'Constant' }) }).nth(i), `t${i + 1}`, sum);
  }
  await expect(sum).toContainText('= 9');
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
  // A change of sign is a step of its own to undo, and the box shows it.
  await sum.getByRole('button', { name: 'Subtract term 3' }).click();
  await expect(sum).toContainText('= 7');
  await card.getByRole('button', { name: 'Undo' }).click();
  await expect(number(3)).toHaveValue('1');
  await expect(sum).toContainText('= 9');
  // Taking off term 1: the others keep their numbers and arrows.
  await sum.getByRole('button', { name: 'Remove term 1' }).click();
  await expect(number(1)).toHaveValue('−3');
  await expect(sum).toContainText('= −11');
});

test('blocks view: an arrow crossing another block leaves its dot free', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => localStorage.setItem('unofficho.calcView', 'blocks'));
  await page.goto('/calc?ids=calc%3Acalc-al-reacting-mass');
  const card = page.getByRole('region', { name: 'Question 1' });
  const node = (name: string) => card.locator('.react-flow__node').filter({ has: page.getByRole('group', { name, exact: true }) });
  for (const name of ['Natural log', 'Constant'])
    await card.getByRole('region', { name: 'Blocks' }).getByRole('button', { name, exact: true }).click();
  await card.getByRole('textbox', { name: 'Constant' }).fill('2');
  await wire(page, node('Constant'), 'a', node('Natural log'));
  // Selecting a block lifts it, but not its arrows.
  await node('Natural log').click({ position: { x: 60, y: 20 } });
  await expect(card.locator('.react-flow__node.selected')).toHaveCount(1);
  const layers = await card.evaluate((el) =>
    [...el.querySelectorAll<SVGElement>('.react-flow__edges > svg')].map((svg) => getComputedStyle(svg).zIndex),
  );
  expect(new Set(layers)).toEqual(new Set(['0']));
});

test('GCSE blocks: bond energies in one weighted sum, and it fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => {
    localStorage.setItem('unofficho.calcView', 'blocks');
    localStorage.setItem('unofficho.level', 'gcse');
  });
  await page.goto('/calc?ids=calc%3Acalc-gc-bond-hydrogen-chloride');
  const card = page.getByRole('region', { name: 'Question 1' });
  const nodes = card.locator('.react-flow__node');
  const block = (name: string) => nodes.filter({ has: page.getByRole('group', { name, exact: true }) });
  await card.getByRole('button', { name: 'Weighted sum', exact: true }).click();
  const sum = block('Weighted sum');
  await sum.getByRole('button', { name: '+ Add term' }).click();
  await wire(page, block('H–H'), 't1', sum);
  await wire(page, block('Cl–Cl'), 't2', sum);
  await wire(page, block('H–Cl'), 't3', sum);
  await sum.getByRole('textbox', { name: 'Coefficient 3' }).fill('2');
  await sum.getByRole('button', { name: 'Subtract term 3' }).click();
  await wire(page, sum, 'in', block('Answer'));
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/sum-block.png` });
  await card.getByRole('button', { name: 'Submit' }).click();
  await expect(card.getByRole('button', { name: 'Save as image' })).toBeVisible();
  await expect(sum).toContainText('−2 ×');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/sum-solved.png` });

  await page.setViewportSize({ width: 375, height: 700 });
  await page.reload();
  await card.getByRole('button', { name: 'Weighted sum', exact: true }).click();
  await sum.getByRole('button', { name: '+ Add term' }).click();
  await expect.poll(async () => (await sum.boundingBox())!.x + (await sum.boundingBox())!.width).toBeLessThanOrEqual(375);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/sum-phone.png` });
});

test('periodic table: opens from the corner, and elements make a formula mass, in both views', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.level', 'gcse'));
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/calc?ids=calc%3Acalc-gc-moles-from-mass');
  const card = page.getByRole('region', { name: 'Question 1' });
  await expect(card).not.toContainText('100');
  const map = card.getByRole('button', { name: 'Periodic table', exact: true });
  const table = card.getByRole('region', { name: 'Periodic table' });
  const axe = async () =>
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
  const shot = async (name: string) => {
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/pt-${name}.png` });
  };
  const element = (name: string) => table.getByRole('button', { name: new RegExp(`\\b${name}\\b`) });
  await onScreen(map);
  await axe();
  await shot('chips-map');
  await map.click();
  await expect(table.getByRole('button', { name: /\[?\d/ })).toHaveCount(118);
  const [panel, tile] = [(await table.boundingBox())!, (await element('Hydrogen').boundingBox())!];
  expect(panel.x).toBeGreaterThanOrEqual(0);
  expect(panel.x + panel.width).toBeLessThanOrEqual(375);
  expect(Math.min(tile.width, tile.height)).toBeGreaterThanOrEqual(44);
  await axe();
  await shot('chips-open');

  // Tapped once it is added, tapped again it goes.
  await element('Calcium').click();
  await expect(table.getByRole('status')).toHaveText('Calcium added');
  await element('Iron').click();
  await element('Iron').click();
  await expect(table.getByRole('status')).toHaveText('Iron taken off');
  await element('Carbon').click();
  await element('Oxygen').click();
  await page.keyboard.press('Escape');
  await expect(table).toHaveCount(0);
  await expect(map).toBeFocused();
  const chips = card.getByLabel('Givens and results');
  const ca = chips.getByRole('button', { name: /^Ca = 40/ });
  await expect(ca).toBeVisible();
  await expect(chips.getByRole('button', { name: /^Fe/ })).toHaveCount(0);
  await shot('chips-added');

  // Straight into a waiting slot: 40 × 1 + 12 × 1.
  await card.getByRole('button', { name: '+ Operation' }).click();
  const sheet = page.getByRole('dialog', { name: 'Choose an operation' });
  await sheet.getByRole('tab', { name: 'Maths' }).click();
  // Hess's law is not on GCSE courses, so its name stays out of the menu.
  await sheet.getByRole('button', { name: 'Weighted sum or difference', exact: true }).click();
  const sum = card.getByRole('region', { name: 'Weighted sum or difference' });
  await map.click();
  await element('Calcium').click();
  await element('Carbon').click();
  await shot('chips-slot');
  await page.keyboard.press('Escape');
  await sum.getByRole('button', { name: 'Compute' }).click();
  await expect(chips.getByRole('button', { name: /52/ })).toBeVisible();

  // Blocks: the element's own box, with its mass as the output.
  await page.setViewportSize({ width: 1280, height: 800 });
  await card.getByRole('button', { name: 'Blocks' }).click();
  await map.click();
  await expect(element('Oganesson')).toBeVisible();
  await shot('blocks-open');
  for (const e of ['Calcium', 'Carbon', 'Oxygen']) await element(e).click();
  await table.getByRole('button', { name: 'Close periodic table' }).click();
  const block = (name: string) => card.locator('.react-flow__node').filter({ has: page.getByRole('group', { name, exact: true }) });
  await expect(block('Calcium')).toContainText(/40(?! g)/);
  const tools = card.getByRole('region', { name: 'Blocks' });
  await tools.getByRole('button', { name: 'Weighted sum', exact: true }).click();
  const sigma = block('Weighted sum');
  await sigma.getByRole('button', { name: '+ Add term' }).click();
  await sigma.getByRole('textbox', { name: 'Coefficient 3' }).fill('3');
  await tools.getByRole('button', { name: 'Divide', exact: true }).click();
  await expectApart(card.locator('.react-flow__node'));
  await wire(page, block('Calcium'), 't1', sigma);
  await wire(page, block('Carbon'), 't2', sigma);
  await wire(page, block('Oxygen'), 't3', sigma);
  await expect(sigma).toContainText('= 100');
  const divide = block('Divide');
  await wire(page, card.locator('.react-flow__node[data-id="g.m"]'), 'a', divide);
  await wire(page, sigma, 'b', divide);
  await wire(page, divide, 'in', card.locator('.react-flow__node[data-id="answer"]'));
  await axe();
  await shot('blocks-built');
  await card.getByRole('button', { name: 'Submit' }).click();
  await expect(card.getByText('From the periodic table')).toBeVisible();
  await expect(card).toContainText('Mr(CaCO₃) = 40 + 12 + 3 × 16 = 100');
  // Answered: nothing more to look up.
  await expect(map).toHaveCount(0);
  await shot('blocks-solved');
});

for (const [level, id, hydrogen] of [
  ['gcse', 'calc-gc-moles-from-mass', '1'],
  ['alevel', 'calc-al-gas-volume', '1.0'],
  // One with no masses of its own shows the student's level's table.
  ['c3l6', 'ms-methanol-k', '1.0'],
  ['ukcho2', 'calc-r2-edta-hardness', '1.008'],
  ['icho', 'ms-methanol-k', '1.008'],
] as const) {
  test(`periodic table: ${level} masses, and clear of the zoom buttons on a small phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.addInitScript((l) => {
      localStorage.setItem('unofficho.level', l);
      localStorage.setItem('unofficho.calcView', 'blocks');
    }, level);
    await page.goto(`/calc?ids=calc%3A${id}`);
    const card = page.getByRole('region', { name: 'Question 1' });
    const map = card.getByRole('button', { name: 'Periodic table', exact: true });
    await expect(map).toBeVisible();
    const [m, zoom] = [(await map.boundingBox())!, (await card.locator('.react-flow__controls').boundingBox())!];
    expect(m.y + m.height).toBeLessThanOrEqual(zoom.y);
    await map.click();
    const tile = card.getByRole('region', { name: 'Periodic table' }).getByRole('button', { name: /Hydrogen/ });
    await expect(tile).toHaveText(new RegExp(`[^\\d.]${hydrogen.replace('.', '\\.')}$`));
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/pt-320-${level}.png` });
  });
}

test('mechanism canvas: undo and redo go back as far as the last Check', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => localStorage.setItem('unofficho.calcView', 'blocks'));
  await page.goto('/calc?ids=mech%3Amech-consecutive');
  const card = page.getByRole('region', { name: 'Mechanism 1' });
  const nodes = card.locator('.react-flow__node');
  const undo = card.getByRole('button', { name: 'Undo' });
  await expect(undo).toBeDisabled();
  const start = await nodes.count();
  await card.getByRole('button', { name: 'Steady state' }).click();
  await expect(nodes).toHaveCount(start + 1);
  await page.keyboard.press('Control+z');
  await expect(nodes).toHaveCount(start);
  await page.keyboard.press('Control+y');
  await expect(nodes).toHaveCount(start + 1);
  await card.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(undo).toBeDisabled();
});

test('blocks view: blocks added by tapping never cover one another, even when a phone canvas is full', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.calcView', 'blocks'));
  await page.goto('/calc');
  const card = page.getByRole('region', { name: 'Question 1' });
  const nodes = card.locator('.react-flow__node');
  await expect(nodes.first()).toBeVisible();
  const before = await nodes.count();
  for (const name of ['Constant', 'Divide', 'Multiply', 'Constant']) await card.getByRole('button', { name, exact: true }).click();
  await expect(nodes).toHaveCount(before + 4);
  const boxes = await nodes.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));
  for (const [i, a] of boxes.entries())
    for (const b of boxes.slice(i + 1)) expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
});

/** Every block apart from every other, on screen. */
async function expectApart(nodes: Locator) {
  const boxes = await nodes.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));
  for (const [i, a] of boxes.entries())
    for (const b of boxes.slice(i + 1)) expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
}

/** Tap "Save as image" and return the PNG's bytes and name. */
async function saveFlowchart(page: Page, card: Locator) {
  const saved = page.waitForEvent('download');
  await card.getByRole('button', { name: 'Save as image' }).click();
  const file = await saved;
  const chunks: Buffer[] = [];
  for await (const c of await file.createReadStream()) chunks.push(c as Buffer);
  const png = Buffer.concat(chunks);
  if (process.env.SHOTS) await writeFile(`${process.env.SHOTS}/${file.suggestedFilename()}`, png);
  // Width and height are at fixed places in a PNG's header.
  return { name: file.suggestedFilename(), png, width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

test('a right answer tidies the blocks into a flowchart, which saves as an image under the problem', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('unofficho.calcView', 'blocks');
    // Downloads rather than a phone's share sheet, which a test cannot open.
    Object.defineProperty(navigator, 'canShare', { value: undefined });
  });
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto('/calc?ids=calc%3Ams-methanol-k');
  const card = page.getByRole('region', { name: 'Question 1' });
  const nodes = card.locator('.react-flow__node');
  await expect(nodes.first()).toBeVisible();
  await expect(card.getByRole('button', { name: 'Save as image' })).toHaveCount(0);
  const named = (name: string) => nodes.filter({ has: page.getByRole('group', { name, exact: true }) });
  const add = async (name: string) => {
    const before = await nodes.count();
    await card.getByRole('region', { name: 'Blocks' }).first().getByRole('button', { name, exact: true }).click();
    await expect(nodes).toHaveCount(before + 1);
    const id = await nodes.last().getAttribute('data-id');
    return card.locator(`.react-flow__node[data-id="${id}"]`);
  };
  let arrows = 0;
  const join = async (from: Locator, to: Locator, gap: string) => {
    // Dispatched, as the canvas zooms while blocks are added and a dot may sit under the edge of the view.
    await from.locator('.react-flow__handle.source').dispatchEvent('click');
    await to.locator(`.react-flow__handle[data-handleid="${gap}"]`).dispatchEvent('click');
    await expect(card.locator(ARROWS)).toHaveCount(++arrows);
  };
  const dH = await add('Subtract');
  await join(named('ΔfH°(CH₃OH)'), dH, 'a');
  await join(named('ΔfH°(CO)'), dH, 'b');
  const two = await add('Constant');
  await two.getByRole('textbox', { name: 'Constant' }).fill('2');
  const twoS = await add('Multiply');
  await join(two, twoS, 'a');
  await join(named('S°(H₂)'), twoS, 'b');
  const part = await add('Subtract');
  await join(named('S°(CH₃OH)'), part, 'a');
  await join(named('S°(CO)'), part, 'b');
  const dS = await add('Subtract');
  await join(part, dS, 'a');
  await join(twoS, dS, 'b');
  const dG = await add('Gibbs energy from ΔH and ΔS');
  await join(dH, dG, 'dH');
  await join(dS, dG, 'dS');
  await join(named('T'), dG, 'T');
  const K = await add('Standard Gibbs energy and K');
  await K.getByRole('combobox').selectOption('K');
  await join(dG, K, 'dG0');
  await join(named('T'), K, 'T');
  // A block that leads nowhere.
  await add('Divide');
  await join(K, named('Answer'), 'in');
  await named('Answer').getByRole('button', { name: 'Submit' }).dispatchEvent('click');
  await expect(card.getByText('✓ Correct').first()).toBeVisible();

  // Tidied: only the blocks that lead to the answer (the question, six givens, seven more and the answer), apart, with no controls.
  await expect(card.getByRole('button', { name: 'Save as image' })).toBeVisible();
  await expect(nodes).toHaveCount(15);
  await expectApart(nodes);
  await expect(nodes.getByRole('button')).toHaveCount(0);
  await expect(nodes.getByRole('combobox')).toHaveCount(0);
  await expect(card.locator(ARROWS)).toHaveCount(arrows);
  // The question keeps its lines of text, and its own arrows, one to each given.
  expect(await named('Question').evaluate((el) => (el as HTMLElement).offsetWidth)).toBeLessThan(400);
  await expect(card.locator('.flow-link')).toHaveCount(6);
  // The whole flowchart, its Save button and the way on are on the screen together.
  for (const [width, height] of [
    [1280, 800],
    [375, 812],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    await onScreen(card.locator('.flow-canvas'));
    await onScreen(card.getByRole('button', { name: 'Save as image' }));
    await onScreen(card.getByRole('button', { name: 'Next ↓' }));
    for (const n of await nodes.all()) await onScreen(n);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/solved-${width}.png` });
  }

  // The sheet exists only while the picture is made, so note its header as it appears.
  await page.evaluate(() => {
    new MutationObserver(() => {
      const top = document.querySelector('.flow-sheet > div');
      if (top) document.body.dataset.sheetTop = `${(top as HTMLElement).innerText} ${!!top.querySelector('.rad')}`;
    }).observe(document.body, { childList: true });
  });
  const { name, width, height } = await saveFlowchart(page, card);
  const top = (await page.locator('body').getAttribute('data-sheet-top'))!.replace(/\s+/g, ' ');
  expect(top).toMatch(/^UnoffIChO Test \d{1,2} [A-Z][a-z]+ \d{4}, \d{2}:\d{2} true$/);
  expect(name).toBe('methanol-synthesis-k-from-tabulated-data.png');
  expect(width).toBeGreaterThan(1000);
  expect(height).toBeGreaterThan(600);
  await expect(card.getByRole('button', { name: 'Save as image' })).toBeEnabled();
});

test('blocks view on a wide screen: the palette sits on the left, and a block dragged onto the canvas lands there', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => localStorage.setItem('unofficho.calcView', 'blocks'));
  await page.goto('/calc');
  const card = page.getByRole('region', { name: 'Question 1' });
  const palette = card.getByRole('region', { name: 'Blocks' }).first();
  await expect(palette).toBeVisible();
  await expect(card.getByRole('button', { name: '+ Operation' })).toHaveCount(0);
  const pane = card.locator('[data-flow-pane]');
  await pane.scrollIntoViewIfNeeded();
  const box = (await pane.boundingBox())!;
  const bottom = Math.min(box.y + box.height, page.viewportSize()!.height - 120);
  const tile = palette.getByRole('button', { name: 'Multiply', exact: true });
  const t = (await tile.boundingBox())!;
  await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
  await page.mouse.down();
  await page.mouse.move(t.x + t.width / 2 + 10, t.y + t.height / 2 + 10, { steps: 3 });
  await page.mouse.move(box.x + box.width / 2, bottom - 40, { steps: 8 });
  await page.mouse.up();
  await expect(card.getByRole('group', { name: 'Multiply', exact: true })).toBeVisible();
  // Delete it again with its ✕.
  await card.getByRole('group', { name: 'Multiply', exact: true }).getByRole('button', { name: 'Delete block' }).click();
  await expect(card.getByRole('group', { name: 'Multiply', exact: true })).toHaveCount(0);
  // Back to chips: the sheet of operations.
  await card.getByRole('button', { name: 'Blocks' }).click();
  await expect(card.getByRole('button', { name: '+ Operation' })).toBeVisible();
});

/** Is the whole of this element on the screen? */
function onScreen(l: Locator) {
  return expect(l).toBeInViewport({ ratio: 0.99 });
}

for (const [width, height] of [
  [1280, 800],
  [375, 812],
  [375, 667],
] as const) {
  test(`blocks at ${width}×${height}: the question and the canvas share the screen, with nothing to scroll`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => {
      localStorage.setItem('unofficho.calcView', 'blocks');
      Math.random = () => 0;
    });
    for (const [id, region, question] of [
      ['calc%3Ams-methanol-k', 'Question 1', /^(Methanol is made by|For )/],
      ['mech%3Amech-consecutive', 'Mechanism 1', /in steady state/],
    ] as const) {
      await page.goto(`/calc?ids=${id}`);
      const card = page.getByRole('region', { name: region });
      const pane = card.locator('.flow-canvas');
      await onScreen(card.getByText(question).first());
      await onScreen(pane);
      const before = (await pane.boundingBox())!;
      // The canvas is most of a laptop's screen, and a workable part of a phone's.
      expect(before.width * before.height).toBeGreaterThan(width * height * (width > 1000 ? 0.4 : 0.2));
      // The wheel over the canvas moves neither the card nor the feed.
      await page.mouse.move(before.x + before.width / 2, before.y + 30);
      await page.mouse.wheel(0, 400);
      await page.waitForTimeout(300);
      expect((await pane.boundingBox())!.y).toBe(before.y);
      const overflow = await pane.evaluate((el) => {
        const box = el.parentElement!.parentElement!;
        return box.scrollHeight - box.clientHeight;
      });
      expect(overflow).toBeLessThanOrEqual(1);
      // A question folded on a phone opens over the canvas, which stays where it is, and closes with a tap elsewhere.
      const read = card.getByRole('button', { name: /^Read the (whole )?question/ });
      expect(await read.count()).toBe(width === 1280 ? 0 : 1);
      if (width !== 1280) {
        await read.click();
        await onScreen(card.getByRole('button', { name: /^Close/ }));
        expect(await pane.boundingBox()).toEqual(before);
        await page.mouse.click(before.x + before.width / 2, before.y + before.height - 70);
        await expect(read).toBeVisible();
      }

      // Full screen hides the app's bars for a bigger canvas; Escape brings them back, on the same card.
      await card.getByRole('button', { name: 'Full screen', exact: true }).click();
      await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0);
      await expect.poll(async () => (await pane.boundingBox())!.height).toBeGreaterThan(before.height + 100);
      await onScreen(card.getByText(question).first());
      await onScreen(pane);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
      await onScreen(pane);
    }
  });
}

test('answering in Fast mode is recorded on the Progress screen', async ({ page }) => {
  await page.goto('/reagents');
  await page.getByRole('button', { name: 'Fast' }).click();
  await page.getByRole('region', { name: 'Reagent 1' }).getByRole('button', { name: 'Reducing agent' }).click();
  await expect(page.getByRole('status').first()).toBeVisible();
  await tab(page, 'Progress').click();
  await expect(page.getByText(/^1 answers recorded/)).toBeVisible();
  await expect(page.getByRole('meter', { name: 'Reagents accuracy' })).toBeAttached();
});

test('a reagent comes back at the front of the feed when it is due', async ({ page }) => {
  await page.goto('/reagents');
  await page.getByRole('button', { name: 'Fast' }).click();
  const first = page.getByRole('region', { name: 'Reagent 1', exact: true });
  const name = await first.getByRole('heading').first().innerText();
  await first.getByRole('button', { name: 'Reducing agent' }).click();
  await expect(first.getByRole('status')).toBeVisible();
  // The verdict shows before the answer is saved: wait for its row, or the reload can lose it.
  await page.waitForFunction(
    () =>
      new Promise<boolean>((done) => {
        const open = indexedDB.open('unofficho');
        open.onsuccess = () => {
          const count = open.result.transaction('srs').objectStore('srs').count();
          count.onsuccess = () => {
            open.result.close();
            done(count.result > 0);
          };
        };
      }),
  );
  await page.clock.setFixedTime(Date.now() + 10 * 86_400_000);
  await page.reload();
  await expect(first.getByRole('heading').first()).toHaveText(name);
  // The feed goes on past the first few cards, without repeating the one just seen.
  for (let i = 2; i <= 9; i++) {
    await page.keyboard.press('j');
    const card = page.getByRole('region', { name: `Reagent ${i}`, exact: true });
    await expect(card).toBeInViewport({ ratio: 0.9 });
    await expect(card.getByRole('heading').first()).not.toHaveText(name);
  }
});

test('A-Level Reagents open on Conversions, which mark the choice and move on', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.level', 'alevel'));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/reagents?ids=conversion:conv-1-bromobutane-butan-1-ol,conversion:conv-propan-2-ol-propanone');
  const cards = page.getByRole('region', { name: /^Question \d+$/ });
  await expect(page.getByRole('button', { name: 'Conversions', exact: true })).toHaveAttribute('aria-current', 'page');
  const answers: Record<string, string> = {
    '1-Bromobutane to Butan-1-ol': 'NaOH(aq), heat under reflux',
    'Propan-2-ol to Propanone': 'NaBH₄ in water',
  };
  for (const i of [0, 1]) {
    const card = cards.nth(i).getByRole('article');
    const name = (await card.getAttribute('aria-label'))!;
    await expect(card.getByRole('group', { name: 'Options' }).getByRole('button')).toHaveCount(4);
    await card.getByRole('button', { name: answers[name]!, exact: true }).click();
    await expect(card.getByText(name.startsWith('Propan') ? '✗ Not those' : '✓ Correct')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    if (i === 0) {
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await card.getByRole('button', { name: 'Next ↓' }).click();
      await expect(cards.nth(1)).toBeInViewport({ ratio: 0.9 });
    }
  }
  await tab(page, 'Progress').click();
  await expect(page.getByText(/^2 answers recorded/)).toBeVisible();
});

test('Will it react: picking a product brings the explanation into view and stays on the card', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/reagents');
  await page.getByRole('button', { name: 'Will it react?' }).click();
  const card = page.getByRole('region', { name: 'Question 1', exact: true });
  await card.locator('button[aria-pressed]').first().click();
  await card.getByRole('button', { name: 'Check groups' }).click();
  await card.getByRole('list').getByRole('button').first().click();
  await expect(card.getByText(/Correct product|Not that one/)).toBeInViewport({ ratio: 1 });
  await expect(card).toBeInViewport({ ratio: 1 });
  await expect(card.getByRole('button', { name: 'Next ↓' })).toBeVisible();
});

test('a book page renders maths and structures, and its quick check responds', async ({ page }) => {
  await page.goto('/book/choosing-a-hydride');
  await expect(page.getByRole('heading', { name: 'Choosing a hydride reducing agent' })).toBeVisible();
  await expect(page.locator('article table')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Keto-ester' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Keto-ester' }).locator('path, line').first()).toBeAttached();
  await page.getByRole('button', { name: 'NaBH₄ in MeOH' }).click();
  await expect(page.getByText(/^Correct\./)).toBeVisible();
  await page.goto('/book/steady-state-pre-equilibrium');
  await expect(page.locator('article .katex-display').first()).toBeVisible();
});

test('Mechanisms mode: pick a rate law, then switch approximations in the derivation', async ({ page }) => {
  await page.goto('/calc?ids=mech%3Amech-lindemann');
  const card = page.getByRole('region', { name: 'Mechanism 1' });
  await expect(card.getByRole('heading', { name: /Lindemann/ })).toBeVisible();
  await card.getByRole('button', { name: 'Pick the rate law' }).click();
  await card.getByRole('group', { name: 'Rate laws' }).getByRole('button').first().click();
  await expect(card.getByRole('status')).toContainText(/Correct|Not quite/);
  await expect(card.getByRole('region', { name: 'Derivation' }).getByText('Rate law', { exact: true })).toBeVisible();

  // The Book's tool starts from steady state on A*; switching to a pre-equilibrium takes A* over.
  await page.goto('/book/deriving-rate-laws');
  const tool = page.getByRole('figure', { name: /Lindemann/ });
  await expect(tool.getByText('Steady state on')).toBeVisible();
  await tool.getByRole('button', { name: 'Step 1', exact: true }).click();
  await expect(tool.getByText('Fast pre-equilibrium in step 1')).toBeVisible();
  await expect(tool.getByRole('button', { name: '[A*]' })).toBeDisabled();
});

test('derive it yourself: equations, then solving by substitution', async ({ page }) => {
  // Math.random() = 0 deals the first challenge: steady state on A*.
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/calc?ids=mech%3Amech-lindemann');
  const card = page.getByRole('region', { name: 'Mechanism 1' });
  await card.getByRole('button', { name: 'Derive it' }).click();

  const eqs = card.getByRole('region', { name: 'Write the equations' });
  const coef = (term: string) => eqs.getByRole('group', { name: `Coefficient of ${term}` });
  await coef('k 1 [A][M]').getByRole('button', { name: '+' }).click();
  await coef('k minus 1 [M][A star]').getByRole('button', { name: '+' }).click();
  await eqs.getByRole('button', { name: 'Check equations' }).click();
  await expect(eqs.getByText(/so its term is negative/)).toBeVisible();
  await coef('k minus 1 [M][A star]').getByRole('button', { name: '−' }).click();
  await coef('k 2 [A star]').getByRole('button', { name: '−' }).click();
  await eqs.getByRole('button', { name: 'Check equations' }).click();
  await expect(eqs.getByText('✓ Equations right')).toBeVisible();

  const solve = card.getByRole('region', { name: 'Solve by substitution' });
  await solve.getByRole('button', { name: /Solve for/ }).click();
  const chip = (term: string) => solve.getByRole('button', { name: new RegExp(`^${term.replace(/[[\]]/g, '\\$&')}:`) });
  await chip('k 1 [A][M]').click(); // → numerator
  await chip('k 2').click();
  await chip('k 2').click(); // → denominator
  await chip('k minus 1 [M]').click();
  await chip('k minus 1 [M]').click();
  await solve.getByRole('button', { name: 'Check', exact: true }).click();

  const rate = card.getByRole('region', { name: 'The rate law' });
  await rate.getByRole('button', { name: 'd[P] over dt equals k 1 k 2 [A][M] over k 2 plus k minus 1 [M]' }).click();
  await expect(rate.getByText('✓ Derived')).toBeVisible();
});

/** A mechanism card in the Blocks view, with Math.random() = 0 dealing challenge 0. */
async function openMechanismBlocks(page: Page, id: string) {
  await page.addInitScript(() => {
    localStorage.setItem('unofficho.calcView', 'blocks');
    Math.random = () => 0;
  });
  await page.goto(`/calc?ids=mech%3A${id}`);
  const card = page.getByRole('region', { name: 'Mechanism 1' });
  await expect(card.getByRole('button', { name: 'Blocks' })).toHaveAttribute('aria-pressed', 'true');
  return card;
}

test('the Mechanisms tour describes the blocks canvas, and the chips view its own steps', async ({ page }) => {
  const card = await openMechanismBlocks(page, 'mech-consecutive');
  const tour = page.getByRole('dialog', { name: 'Mechanisms tutorial' });
  const titles = async () => {
    await page.getByRole('button', { name: 'How Mechanisms works' }).click();
    const seen: string[] = [];
    for (;;) {
      seen.push((await tour.getByRole('heading').textContent())!);
      const next = tour.getByRole('button', { name: 'Next', exact: true });
      if ((await next.count()) === 0) break;
      await next.click();
    }
    await tour.getByRole('button', { name: 'Got it' }).click();
    return seen;
  };
  expect(await titles()).toEqual([
    'Mechanisms',
    'The mechanism',
    '1. Build the equations',
    '2. Connect the rates',
    '3. Check, then solve',
    '4. The rate law',
  ]);
  await card.getByRole('button', { name: 'Blocks', exact: true }).click();
  expect(await titles()).toContain('2. Solve by substitution');
});

test('a mechanism canvas: a wrong arrow costs a slip, then solve and pick', async ({ page }) => {
  const card = await openMechanismBlocks(page, 'mech-consecutive');
  const nodes = card.locator('.react-flow__node');
  const block = (name: string) => nodes.filter({ has: page.getByRole('group', { name, exact: true }) });
  // Tap a block's out dot, then a gap of another.
  const join = async (from: string, gap: string, to: string) => {
    await block(from).locator('.react-flow__handle.source').click();
    await block(to).locator(`.react-flow__handle[data-handleid="${gap}"]`).click();
  };

  await card.getByRole('button', { name: 'Steady state', exact: true }).click();
  const ss = block('Steady state');
  await ss.getByRole('combobox', { name: 'Species' }).selectOption('I');
  await join('step 1 forward', 'formed', 'Steady state');
  await join('step 1 backward', 'formed', 'Steady state'); // wrong: it uses I up
  await join('step 2', 'used', 'Steady state');
  await expect(card.locator('.react-flow__edge')).toHaveCount(3);
  // No judgement before Check. An arrow's coefficient label takes taps: ×1 → ×2 → ×1.
  await expect(card.getByText(/slip/)).toHaveCount(0);
  await card.getByRole('button', { name: 'Coefficient ×1, change' }).last().click();
  await expect(card.getByRole('button', { name: 'Coefficient ×2, change' })).toHaveCount(1);
  await card.getByRole('button', { name: 'Coefficient ×2, change' }).click();
  await expect(card.getByRole('button', { name: 'Coefficient ×1, change' })).toHaveCount(3);
  await card.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(card.getByText('1 slip', { exact: true })).toBeVisible();
  await expect(card.getByText(/uses up/).first()).toBeVisible();

  // Delete the wrong arrow (select it from the keyboard), wire it into "Used up by" and check again.
  const wrong = card.locator('.react-flow__edge').nth(1);
  await wrong.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Delete');
  await expect(card.locator('.react-flow__edge')).toHaveCount(2);
  await join('step 1 backward', 'used', 'Steady state');
  await card.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(ss.getByRole('img', { name: 'Checked' })).toBeVisible();
  await expect(card.getByText('1 slip', { exact: true })).toBeVisible();

  // Solve it: [I] = k₁[A] / (k₋₁ + k₂).
  await card.getByRole('button', { name: 'Solve', exact: true }).click();
  await join('Steady state', 'eq', 'Solve');
  const solve = block('Solve');
  const chip = (term: string) => solve.getByRole('button', { name: new RegExp(`^${term.replace(/[[\]]/g, '\\$&')}:`) });
  await chip('k 1 [A]').click(); // → numerator
  await chip('k minus 1').click();
  await chip('k minus 1').click(); // → denominator
  await chip('k 2').click();
  await chip('k 2').click();
  await card.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(solve.getByRole('img', { name: 'Checked' })).toBeVisible();

  // Substitute into the rate, check, and pick.
  await join('Solve', 'sub:[I]', 'Rate');
  await card.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(card.getByText('1 slip', { exact: true })).toBeVisible();
  await block('Rate').getByRole('button', { name: 'd[P] over dt equals k 1 k 2 [A] over k minus 1 plus k 2' }).click();
  await expect(card.getByRole('button', { name: 'Next ↓' })).toBeEnabled();
  // Finished: the canvas is read-only.
  await expect(card.getByRole('button', { name: 'Solve', exact: true })).toBeDisabled();
  await expect(card.getByRole('button', { name: /^Delete / })).toHaveCount(0);
  await expect(card.getByRole('button', { name: 'Check', exact: true })).toBeDisabled();
  // And tidied into a flowchart that can be saved.
  await expect(card.getByRole('button', { name: 'Save as image' })).toBeVisible();
  await expect(nodes.getByRole('button')).toHaveCount(0);
  await expectApart(nodes);
  await page.evaluate(() => Object.defineProperty(navigator, 'canShare', { value: undefined }));
  const { name, width } = await saveFlowchart(page, card);
  expect(name).toMatch(/\.png$/);
  expect(width).toBeGreaterThan(1000);
});

/** Blocks on a mechanism canvas by their name, and a tap-tap arrow from one block's out dot to a gap of another. */
function canvasKit(page: Page, card: Locator) {
  const nodes = card.locator('.react-flow__node');
  const block = (name: string) => nodes.filter({ has: page.getByRole('group', { name, exact: true }) });
  const join = async (from: string, gap: string, to: string) => {
    await block(from).locator('.react-flow__handle.source').click();
    await block(to).locator(`.react-flow__handle[data-handleid="${gap}"]`).click();
  };
  return { block, join };
}

/** Is this element's centre the top thing on the page there (nothing covers it)? */
const onTop = (l: Locator) =>
  l.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return !!hit && (hit === el || el.contains(hit));
  });

test('at 375 px the mechanism canvas keeps every dot, coefficient and message clear', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const card = await openMechanismBlocks(page, 'mech-consecutive');
  const pane = card.locator('[data-mech-pane]');
  const { block, join } = canvasKit(page, card);

  // A new block, once widened by its dropdown, is brought wholly into view: its out dot too.
  await card.getByRole('button', { name: 'Steady state', exact: true }).click();
  const ss = block('Steady state');
  await ss.getByRole('combobox', { name: 'Species' }).selectOption('I');
  const inPane = async (l: Locator) => {
    const [a, b] = await Promise.all([pane.boundingBox(), l.boundingBox()]);
    return !!a && !!b && b.x >= a.x && b.y >= a.y && b.x + b.width <= a.x + a.width && b.y + b.height <= a.y + a.height;
  };
  await expect.poll(() => inPane(ss.locator('.react-flow__handle.source'))).toBe(true);
  await expect.poll(() => inPane(ss)).toBe(true);

  // Two arrows into one gap, one into the other gap; one of them wrong.
  await join('step 1 forward', 'formed', 'Steady state');
  await join('step 1 backward', 'formed', 'Steady state');
  await join('step 2', 'used', 'Steady state');
  await card.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(card.getByText('1 slip', { exact: true })).toBeVisible();

  // The arrow's message is listed under Check, saying which arrow it is about, not drawn over the canvas.
  await expect(card.getByRole('status').getByRole('listitem').first()).toHaveText(
    /^Steady state on .+: Step 1 backward uses up .+, so its term is negative\.$/,
  );
  await expect(pane.getByText(/uses up/)).toHaveCount(0);
  // The wrong arrow is red, arrowhead too.
  const red = await card.locator('.react-flow__edge').evaluateAll((edges) =>
    edges.map((e) => {
      const path = e.querySelector('.react-flow__edge-path')!;
      const marker = document
        .getElementById(path.getAttribute('marker-end')!.slice(4, -1).replace(/['"#]/g, ''))
        ?.querySelector('polyline');
      return [path.getAttribute('style') ?? '', marker?.getAttribute('style') ?? ''].map((x) => x.includes('var(--bad)'));
    }),
  );
  expect(red.filter(([stroke, head]) => stroke && head)).toHaveLength(1);
  expect(red.filter(([stroke, head]) => stroke || head)).toHaveLength(1);

  // The gap dots are not covered.
  for (const gap of ['formed', 'used']) expect(await onTop(ss.locator(`.react-flow__handle[data-handleid="${gap}"]`))).toBe(true);
  // Every coefficient button is apart from the others and takes a tap.
  const coefs = card.getByRole('button', { name: /^Coefficient ×/ });
  await expect(coefs).toHaveCount(3);
  const boxes = (await Promise.all((await coefs.all()).map((c) => c.boundingBox()))).map((b) => b!);
  for (const [i, a] of boxes.entries())
    for (const b of boxes.slice(i + 1))
      expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y).toBe(true);
  for (const [i, c] of (await coefs.all()).entries()) expect(await onTop(c), `coefficient ${i}`).toBe(true);
  for (let i = 0; i < 3; i++) {
    await coefs.nth(i).click();
    await expect(card.getByRole('button', { name: 'Coefficient ×2, change' })).toHaveCount(1);
    await coefs.nth(i).click();
    await expect(card.getByRole('button', { name: 'Coefficient ×1, change' })).toHaveCount(3);
  }
});

test('mechanism canvas: a checked equation’s substitution gap takes an arrow, which can be deleted (Michaelis–Menten)', async ({
  page,
}) => {
  const card = await openMechanismBlocks(page, 'mech-michaelis-menten');
  const { block, join } = canvasKit(page, card);
  const check = () => card.getByRole('button', { name: 'Check', exact: true }).click();
  await card.getByRole('button', { name: 'Steady state', exact: true }).click();
  await block('Steady state').getByRole('combobox', { name: 'Species' }).selectOption('ES');
  await join('step 1 forward', 'formed', 'Steady state');
  await join('step 1 backward', 'used', 'Steady state');
  await join('step 2', 'used', 'Steady state');
  await card.getByRole('button', { name: 'Mass balance', exact: true }).click();
  const mb = block('Mass balance');
  await mb
    .getByRole('group', { name: /^Coefficient of/ })
    .first()
    .getByRole('button', { name: '+' })
    .click();
  await mb
    .getByRole('group', { name: /^Coefficient of/ })
    .last()
    .getByRole('button', { name: '−' })
    .click();
  await check();
  await expect(block('Steady state').getByRole('img', { name: 'Checked' })).toBeVisible();
  await expect(mb.getByRole('img', { name: 'Checked' })).toBeVisible();
  // The checked equation grows an [E] ← gap, which takes the mass balance's arrow.
  await join('Mass balance', 'sub:[E]', 'Steady state');
  await expect(card.locator('.react-flow__edge')).toHaveCount(4);
  await card.getByRole('button', { name: 'Solve', exact: true }).click();
  await join('Steady state', 'eq', 'Solve');
  await expect(block('Solve').getByRole('button', { name: /:/ }).first()).toBeVisible();
  await expect(card.getByText(/slip/)).toHaveCount(0);
  // The substitution arrow into the checked equation can still be deleted; the Solve waits again.
  await card.locator('.react-flow__edge').nth(3).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Delete');
  await expect(card.locator('.react-flow__edge')).toHaveCount(4); // three term arrows, and equation → Solve
  await expect(block('Solve').getByText('Connect a checked equation')).toBeVisible();
});

test('competitive inhibition stays stacked in the Blocks view', async ({ page }) => {
  const card = await openMechanismBlocks(page, 'mech-competitive-inhibition');
  await expect(card.getByText(/derived step by step/)).toBeVisible();
  await expect(card.getByRole('button', { name: 'Check equations' })).toBeVisible();
  await expect(card.locator('[data-mech-pane]')).toHaveCount(0);
});

for (const theme of ['light', 'dark'] as const) {
  test(`the mechanism canvas in ${theme} mode has no serious axe violations`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('unofficho.theme', t), theme);
    const card = await openMechanismBlocks(page, 'mech-consecutive');
    const { block, join } = canvasKit(page, card);
    await card.getByRole('button', { name: 'Steady state', exact: true }).click();
    await block('Steady state').getByRole('combobox', { name: 'Species' }).selectOption('I');
    // One right arrow and one wrong one, so the coefficient labels and the Check's messages are scanned too.
    await join('step 1 forward', 'formed', 'Steady state');
    await join('step 1 backward', 'formed', 'Steady state');
    await card.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(card.getByRole('status')).toContainText('uses up');
    await expect(card.getByRole('button', { name: 'Coefficient ×1, change' })).toHaveCount(2);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });
}

test('the suggestion button sends the message, the page and nothing else', async ({ page }) => {
  let sent: unknown = null;
  await page.route('**/api/suggestions', async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ status: 201, contentType: 'application/json', body: '{"ok":true}' });
  });
  await page.goto('/book');
  await appStarted(page);
  await page.getByRole('button', { name: 'Suggest' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('radio', { name: 'Chemistry error' }).click();
  // Typed key by key, as a person would: focus must stay in the box between keystrokes.
  const box = sheet.getByLabel('Your suggestion');
  await box.click();
  await box.pressSequentially('A typo on the buffers page');
  await expect(box).toBeFocused();
  await expect(box).toHaveValue('A typo on the buffers page');
  await sheet.getByRole('button', { name: 'Send' }).click();
  await expect(sheet.getByText('Thank you!')).toBeVisible();
  expect(sent).toEqual({ kind: 'content-error', message: 'A typo on the buffers page', name: '', page: '/book', website: '' });
});

test('typing a flag note keeps focus in the text box', async ({ page }) => {
  await page.goto('/book/diels-alder');
  await appStarted(page);
  await page.getByRole('button', { name: 'Flag as wrong' }).click();
  const note = page.getByRole('dialog').getByRole('textbox');
  await note.click();
  await note.pressSequentially('Endo rule wording');
  await expect(note).toBeFocused();
  await expect(note).toHaveValue('Endo rule wording');
});

test('review mode is password-protected on the live build, then shows the review queue', async ({ page }) => {
  await page.route('**/api/admin/check', (route) =>
    route.fulfill(
      route.request().headers().authorization === 'Bearer right'
        ? { status: 204 }
        : { status: 401, contentType: 'application/json', body: '{"error":"Wrong password."}' },
    ),
  );
  await page.goto('/review');
  const password = page.getByLabel(/Password/);
  await password.fill('wrong');
  await page.getByRole('button', { name: 'Open review mode' }).click();
  await expect(page.getByRole('alert')).toHaveText('Wrong password.');
  await password.fill('right');
  await page.getByRole('button', { name: 'Open review mode' }).click();
  await expect(page.getByRole('list', { name: 'Progress' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Your answer' })).toBeVisible();
});

test('a returning visitor gets the newest page when online, and the saved one when the network hangs', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);

  // A deploy since the last visit: the server's page is no longer the one the service worker saved.
  let hang = false;
  await context.route('http://localhost:4173/', async (route) => {
    if (hang) return;
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace('<head>', '<head><meta name="newer">') });
  });
  await page.reload();
  await expect(page.locator('meta[name="newer"]')).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Start practising' })).toBeVisible();

  hang = true;
  await page.reload();
  await expect(page.locator('meta[name="newer"]')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Start practising' })).toBeVisible();
});

test('installable PWA that works offline after the first visit', async ({ page, context }) => {
  await page.goto('/');
  const manifest = await page.evaluate(async () => {
    const href = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')!.href;
    return (await fetch(href)).json();
  });
  expect(manifest).toMatchObject({ name: 'UnoffIChO', short_name: 'UnoffIChO', display: 'standalone', start_url: '/' });
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));

  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.goto('/book/diels-alder');
  await expect(page.getByRole('heading', { name: 'The Diels–Alder reaction' })).toBeVisible();
  await tab(page, 'Calculations').click();
  await expect(page.getByRole('region', { name: 'Question 1' })).toBeVisible();
  await context.setOffline(false);
});

test.describe('accessibility (axe, WCAG 2.1 AA)', () => {
  for (const [path, theme] of [
    ['/', 'dark'],
    ['/', 'light'],
    ['/calc', 'dark'],
    ['/calc', 'light'],
    ['/no/such/page', 'light'],
    ['/privacy', 'dark'],
    ['/reagents', 'dark'],
    ['/book/combining-potentials', 'dark'],
    ['/progress', 'light'],
    ['/book', 'light'],
    ['/about', 'light'],
    ['/guides/uk-chemistry-olympiad-round-1', 'light'],
  ] as const) {
    test(`${path} in ${theme} mode has no serious violations`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('unofficho.theme', t), theme);
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(
        serious.map(
          (v) =>
            `${v.id}: ${v.nodes
              .map((n) => n.target.join(' '))
              .slice(0, 3)
              .join(' | ')}`,
        ),
      ).toEqual([]);
    });
  }
});

for (const theme of ['light', 'dark'] as const) {
  test(`the blocks view with a block on the canvas in ${theme} mode has no serious violations`, async ({ page }) => {
    await page.addInitScript((t) => {
      localStorage.setItem('unofficho.calcView', 'blocks');
      localStorage.setItem('unofficho.theme', t);
    }, theme);
    await page.goto('/calc');
    const card = page.getByRole('region', { name: 'Question 1' });
    await card.getByRole('button', { name: 'Divide' }).click();
    await expect(card.getByRole('group', { name: 'Divide', exact: true })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`the sign-in form in ${theme} mode has no serious violations`, async ({ page }) => {
    await page.addInitScript((t) => {
      localStorage.removeItem('unofficho.account');
      localStorage.setItem('unofficho.theme', t);
    }, theme);
    await page.goto('/progress');
    await expect(page.getByLabel('Password')).toBeVisible();
    // Create account has the most fields, the country menu among them.
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Country').selectOption('GB');
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });
}

test('/stats asks for the owner password, then shows the totals', async ({ page }) => {
  const day = (i: number) => new Date(Date.now() - (29 - i) * 86_400_000).toISOString().slice(0, 10);
  const stats = {
    generatedAt: Date.now(),
    users: { total: 12, confirmed: 9, google: 4, password: 8, new1: 3, new30: 7 },
    signupsByDay: Array.from({ length: 30 }, (_, i) => ({ day: day(i), n: i })),
    countries: [
      { country: 'GB', users: 8, active30: 6, minutes30: 300 },
      { country: null, users: 4, active30: 1, minutes30: 20 },
    ],
    heard: {
      answered: 5,
      sources: [
        { source: 'teacher', users: 4 },
        { source: 'reddit', users: 2 },
      ],
    },
    active: { day1: 2, day7: 5, day30: 7 },
    time: {
      totalMinutes: 900,
      minutes7: 140,
      minutes30: 320,
      perActiveUser30: 46,
      daily: Array.from({ length: 30 }, (_, i) => ({ day: day(i), minutes: i * 3, users: 2 })),
    },
    practice: { answers: 420, answered7: 4, sections: { calc: 300, reagents: 120 }, levels: { ukcho1: 5, icho: 2 } },
  };
  await page.addInitScript(() => localStorage.setItem('unofficho.theme', 'dark'));
  await page.route('**/api/admin/stats', (route) =>
    route.request().headers().authorization === 'Bearer owner-test'
      ? route.fulfill({ json: stats })
      : route.fulfill({ status: 401, json: { error: 'Wrong password.' } }),
  );
  await page.goto('/stats');
  await page.getByLabel(/Password/).fill('wrong');
  await page.getByRole('button', { name: 'Show stats' }).click();
  await expect(page.getByRole('alert')).toHaveText('Wrong password.');
  await page.getByLabel(/Password/).fill('owner-test');
  await page.getByRole('button', { name: 'Show stats' }).click();
  await expect(page.getByRole('region', { name: 'Countries' })).toContainText('United Kingdom');
  await expect(page.getByRole('region', { name: 'Countries' })).toContainText('Not given');
  await expect(page.getByRole('region', { name: 'How they found UnoffIChO' })).toContainText('Teacher: 4');
  await expect(page.getByText('Per active student')).toBeVisible();
  await expect(page.getByText('3 new today, 7 this month')).toBeVisible();
  await expect(page.getByRole('region', { name: 'New students per day, last 30 days' })).toContainText('29 students');

  // The next visit shows the last totals at once, and swaps in the new ones when they arrive.
  let answer = () => {};
  const asked = new Promise<void>((resolve) => (answer = resolve));
  await page.unroute('**/api/admin/stats');
  await page.route('**/api/admin/stats', async (route) => {
    await asked;
    await route.fulfill({ json: { ...stats, practice: { ...stats.practice, answers: 555 } } });
  });
  await page.reload();
  await expect(page.getByText('420', { exact: true })).toBeVisible();
  await expect(page.getByText('Updating…')).toBeVisible();
  answer();
  await expect(page.getByText('555', { exact: true })).toBeVisible();
  await expect(page.getByText('Updating…')).toHaveCount(0);
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
});

test('first launch: the level picker, the placement quiz, and the chip that changes level', async ({ page }) => {
  // First load only: no level chosen yet (the stored choice then wins over the preset above).
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('picker-test')) {
      sessionStorage.setItem('picker-test', '1');
      localStorage.removeItem('unofficho.level');
    }
  });
  await page.goto('/');
  const picker = page.getByRole('dialog', { name: 'What are you preparing for?' });
  await expect(picker).toBeVisible();
  await expect(picker.getByRole('button', { name: /^C3L6/ })).toBeVisible();
  const start = picker.getByRole('button', { name: 'Choose a level to start' });
  await expect(start).toBeDisabled();

  // The quiz: a question per level, then a recommendation the student can change.
  await picker.getByRole('button', { name: /placement quiz/ }).click();
  const quiz = page.getByRole('dialog', { name: 'Placement quiz' });
  for (let i = 1; i <= 6; i++) {
    await expect(quiz.getByText(`Question ${i} of 6`)).toBeVisible();
    await quiz.getByRole('button', { name: 'I don’t know' }).click();
    await quiz.getByRole('button', { name: i === 6 ? 'See my level' : 'Next' }).click();
  }
  await expect(quiz.getByRole('heading', { name: 'I’d start you on GCSE' })).toBeVisible();
  await quiz.getByRole('button', { name: /^A-Level/ }).click();
  await quiz.getByRole('button', { name: 'Start with A-Level' }).click();
  await expect(quiz).toBeHidden();

  // A-level offers only All and Single questions; the level choice survives a reload.
  await page.getByRole('link', { name: 'Start practising' }).click();
  const questions = page.getByRole('combobox', { name: 'Questions' });
  await expect(questions.locator('option')).toHaveText(['All', 'Single questions']);
  const switchLevel = async (from: RegExp, to: RegExp) => {
    await page.getByRole('button', { name: from }).click();
    await page.getByRole('dialog').getByRole('button', { name: to }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).last().click();
  };
  await switchLevel(/^Level: A-Level\b/, /^IChO/);
  await expect(questions.locator('option', { hasText: 'Mechanisms' })).toHaveCount(1);
  // A filter the new level does not have falls back to All.
  await questions.selectOption('multi');
  await switchLevel(/^Level: IChO\b/, /^A-Level/);
  await expect(questions).toHaveValue('feed');
  await switchLevel(/^Level: A-Level\b/, /^IChO/);
  await page.reload();
  await expect(page.getByRole('button', { name: /^Level: IChO/ })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'What are you preparing for?' })).toBeHidden();
});

test('level picker has no accessibility violations and fits 320 px', async ({ page }) => {
  // First load only: no level chosen yet (the stored choice then wins over the preset above).
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('picker-test')) {
      sessionStorage.setItem('picker-test', '1');
      localStorage.removeItem('unofficho.level');
    }
  });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  const picker = page.getByRole('dialog', { name: 'What are you preparing for?' });
  await expect(picker).toBeVisible();
  // GCSE opens the course controls; AQA has all three.
  await picker.getByRole('button', { name: /^GCSE/ }).click();
  await picker.getByRole('combobox', { name: 'Exam board' }).selectOption('aqa');
  await expect(picker.getByRole('group', { name: 'Course' })).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('GCSE: the exam board, tier and course decide the questions and formulas, and are remembered', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.level', 'gcse'));
  await page.goto('/settings');
  const board = page.getByRole('combobox', { name: 'Exam board' });
  await expect(board).toHaveValue('');
  const pressed = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(pressed('Higher')).toHaveCount(0);
  await board.selectOption('cambridge');
  await expect(pressed('Extended')).toHaveAttribute('aria-pressed', 'true');
  await expect(pressed('Combined')).toHaveCount(0);
  await board.selectOption('aqa');
  await pressed('Foundation').click();
  await pressed('Combined').click();
  await expect(pressed('Combined')).toHaveAttribute('aria-pressed', 'true');

  // The choice is saved just after the tap; reload once it is there.
  const saved = () =>
    page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const open = indexedDB.open('unofficho');
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const get = open.result.transaction('settings').objectStore('settings').get('gcseCourse');
            get.onsuccess = () => {
              open.result.close();
              resolve(get.result?.value);
            };
          };
        }),
    );
  await expect.poll(saved).toEqual({ board: 'aqa', higher: false, separate: false });
  await page.reload();
  await expect(board).toHaveValue('aqa');
  await expect(pressed('Foundation')).toHaveAttribute('aria-pressed', 'true');
  await expect(pressed('Combined')).toHaveAttribute('aria-pressed', 'true');

  // A question on the course, with only the course's formulas beside it.
  await page.goto('/calc?ids=calc%3Acalc-gc-concentration-mass');
  await page.getByRole('region', { name: 'Question 1' }).getByRole('button', { name: '+ Operation' }).click();
  const sheet = page.getByRole('dialog', { name: 'Choose an operation' });
  await expect(sheet.getByRole('button', { name: /Concentration in g/ })).toBeVisible();
  await expect(sheet.getByText(/formulas not on your course are hidden/)).toBeVisible();
  await expect(sheet.getByRole('button', { name: /Atom economy/ })).toHaveCount(0);
  // Every formula fits its card.
  await sheet.getByRole('button', { name: 'Show all formulas' }).click();
  await expect(sheet.getByRole('button', { name: /Atom economy/ })).toBeVisible();
  const other = sheet.getByRole('button', { name: /Other topics/ });
  if ((await other.textContent())?.includes('▸')) await other.click();
  for (const name of [/Atom economy/, /Percentage purity/, /Solubility/, /Mean rate/, /Rf value/]) {
    const card = sheet.getByRole('button', { name });
    const [box, maths] = [(await card.boundingBox())!, (await card.locator('.katex-html').boundingBox())!];
    expect(maths.x + maths.width, String(name)).toBeLessThanOrEqual(box.x + box.width);
  }
});

test('a wrong GCSE answer says what kind of slip it was and at which step, and saves that', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.level', 'gcse'));
  await page.setViewportSize({ width: 320, height: 667 });
  await page.goto('/calc?ids=calc%3Acalc-gc-percent-water');
  const card = page.getByRole('region', { name: 'Question 1' });
  await card.getByRole('button', { name: '+ Operation' }).click();
  const sheet = page.getByRole('dialog', { name: 'Choose an operation' });
  await sheet.getByRole('tab', { name: 'Maths' }).click();
  await sheet.getByRole('button', { name: 'Divide', exact: true }).click();
  // The salt left behind over the crystals: the percentage of salt, not of water.
  const divide = card.getByRole('region', { name: 'Divide' });
  const chips = card.getByLabel('Givens and results');
  await chips.getByRole('button', { name: /^mass after heating/ }).click();
  await chips.getByRole('button', { name: /^mass before heating/ }).click();
  await divide.getByRole('button', { name: 'Compute' }).click();
  await chips.getByRole('button').last().click();
  await card.getByRole('button', { name: /^Submit/ }).click();

  const status = card.getByRole('status');
  await expect(status).toContainText('Concept · went wrong at step 1');
  await expect(status).toContainText('That is the percentage of the salt left behind.');
  await expect(status).toContainText('The rest of your working was right.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  // Half faded in, the text has too little contrast.
  await status.evaluate((el) => Promise.all(el.getAnimations().map((x) => x.finished)));
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
  if (process.env.SHOTS) {
    await page.setViewportSize({ width: 375, height: 800 });
    await status.scrollIntoViewIfNeeded();
    await status.screenshot({ path: `${process.env.SHOTS}/typed-mistake.png` });
  }

  const saved = () =>
    page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const open = indexedDB.open('unofficho');
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const get = open.result.transaction('attempts').objectStore('attempts').getAll();
            get.onsuccess = () => {
              open.result.close();
              resolve(get.result.at(-1)?.meta.mistakes);
            };
          };
        }),
    );
  await expect.poll(saved).toEqual([{ type: 'concept', step: 'w', skill: 'water' }]);
});

test('GCSE Exam: no formulas, only arithmetic, with numbers to type in', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.level', 'gcse'));
  await page.goto('/calc');
  const card = page.getByRole('region', { name: 'Question 1' });
  const sheet = page.getByRole('dialog', { name: 'Choose an operation' });
  // Practice keeps the formulas.
  await card.getByRole('button', { name: '+ Operation' }).click();
  await expect(sheet.getByRole('tab', { name: 'Formulas' })).toBeVisible();
  await sheet.getByRole('button', { name: 'Close' }).last().click();

  await page.getByRole('button', { name: 'Exam', exact: true }).click();
  await card.getByRole('button', { name: '+ Operation' }).click();
  await expect(sheet.getByRole('button', { name: 'Multiply', exact: true })).toBeVisible();
  await expect(sheet.getByRole('tab')).toHaveCount(0);
  await expect(sheet.locator('.katex')).toHaveCount(0);
  await expect(sheet.getByRole('listitem')).toHaveCount(6);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);

  // The periodic table is there, as it is in the exam.
  await expect(card.getByRole('button', { name: 'Periodic table', exact: true })).toBeAttached();

  // Two typed numbers: 1 ÷ 4.
  await sheet.getByRole('button', { name: 'Divide', exact: true }).click();
  const panel = card.getByRole('region', { name: 'Divide' });
  for (const n of ['1', '4']) {
    await panel.getByRole('textbox', { name: 'Type a number' }).fill(n);
    await panel.getByRole('button', { name: 'Use' }).click();
  }
  await panel.getByRole('button', { name: 'Constants' }).click();
  await expect(panel.getByRole('button', { name: /N_A|Nₐ|N A/ })).toHaveCount(1);
  await expect(panel.getByRole('button', { name: /^R\b/ })).toHaveCount(0);
  await panel.getByRole('button', { name: 'Compute' }).click();
  await expect(card.getByRole('button', { name: /0\.25/ }).first()).toBeVisible();

  // A difference in one step, 3 × 4 − 2 × 1, with the sign buttons a phone needs.
  await card.getByRole('button', { name: '+ Operation' }).click();
  await sheet.getByRole('button', { name: 'Weighted sum or difference' }).click();
  const sum = card.getByRole('region', { name: 'Weighted sum or difference' });
  for (const [i, coef, n] of [
    [1, '3', '4'],
    [2, '2', '1'],
  ] as const) {
    await sum.getByRole('textbox', { name: `Coefficient ${i}` }).fill(coef);
    await sum.getByRole('textbox', { name: 'Type a number' }).fill(n);
    await sum.getByRole('button', { name: 'Use' }).click();
  }
  await sum.getByRole('button', { name: 'Subtract term 2' }).click();
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
  await sum.getByRole('button', { name: 'Compute' }).click();
  await expect(card.getByRole('button', { name: /Σ.*10/ }).first()).toBeVisible();

  // Blocks: the same.
  await page.setViewportSize({ width: 1280, height: 800 });
  await card.getByRole('button', { name: 'Blocks' }).click();
  const blocks = card.getByRole('region', { name: 'Blocks' });
  await expect(blocks.getByRole('button', { name: 'Multiply' })).toBeVisible();
  await expect(blocks.getByRole('button', { name: 'Moles from mass' })).toHaveCount(0);
  await expect(blocks.getByRole('button', { name: 'Exponential' })).toHaveCount(0);
  await expect(blocks.getByRole('button', { name: 'Weighted sum' })).toBeVisible();
  await blocks.getByRole('button', { name: 'Constants' }).click();
  await expect(blocks.getByRole('button', { name: 'Avogadro constant' })).toBeVisible();
  await expect(blocks.getByRole('button', { name: 'Gas constant' })).toHaveCount(0);
});

test('GCSE: Reagents and the Book say what they have, and fit a phone', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.level', 'gcse'));
  await page.setViewportSize({ width: 320, height: 640 });
  const clean = async () => {
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  };
  await page.goto('/reagents');
  await expect(page.getByRole('heading', { name: 'Reagents start at A-Level' })).toBeVisible();
  await clean();
  await page.goto('/book');
  await expect(page.getByText('There are no GCSE pages yet. These are the A-Level ones.')).toBeVisible();
  await clean();
  await page.goto('/guides/gcse-igcse-chemistry');
  await expect(page.getByRole('region', { name: 'Exam board table' })).toBeVisible();
  await clean();
});

test('a practice page shows a worked example and opens that question in the app', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('unofficho.level'));
  await page.goto('/practice/born-haber-nacl');
  // Public landing page: no level picker over it.
  await expect(page.getByRole('dialog', { name: 'What are you preparing for?' })).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Born–Haber cycle: lattice enthalpy of NaCl', level: 1 })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Worked example' })).toContainText('Answer:');
  await expect(page.getByRole('region', { name: 'Common mistakes' })).toContainText('lattice dissociation');
  await page.getByRole('link', { name: 'Practise this with fresh numbers' }).first().click();
  await expect(page).toHaveURL(/\/calc\?/);
  await expect(page.getByText('Focus:')).toBeVisible();
});

test('C3L6 case studies: the stem shows above part (a), and part (b) folds it away', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.level', 'c3l6'));
  await page.goto('/calc?mode=case');
  await expect(page.getByRole('combobox', { name: 'Questions' })).toHaveValue('case');
  const first = page.getByRole('region', { name: 'Question 1' });
  await expect(first.getByText(/Case study: .* part \(a\) of 3/)).toBeVisible();
  await expect(first.locator('details')).toHaveAttribute('open', '');
  await page.keyboard.press('j');
  const second = page.getByRole('region', { name: 'Question 2' });
  await expect(second.getByText(/part \(b\) of 3/)).toBeVisible();
  await expect(second.locator('details')).not.toHaveAttribute('open', '');
});

test('C3L6 case studies time their parts with Exam on', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.level', 'c3l6'));
  await page.goto('/calc?mode=case');
  await page.getByRole('button', { name: 'Exam', exact: true }).click();
  const first = page.getByRole('region', { name: 'Question 1' });
  await expect(first.getByText(/Case study: .* part \(a\) of 3/)).toBeVisible();
  await expect(first.getByLabel(/^Time on this question, target/)).toBeVisible();
});

test('the Exam switch times questions, survives a reload, and hides for Mechanisms', async ({ page }) => {
  await page.goto('/calc');
  const exam = page.getByRole('button', { name: 'Exam', exact: true });
  await exam.click();
  await expect(exam).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('region', { name: 'Question 1' }).getByLabel(/^Time on this question, target/)).toBeVisible();
  // Only GCSE hides the formulas in Exam.
  await page.getByRole('region', { name: 'Question 1' }).getByRole('button', { name: '+ Operation' }).click();
  await expect(page.getByRole('dialog', { name: 'Choose an operation' }).getByRole('tab', { name: 'Formulas' })).toBeVisible();
  await page.reload();
  await expect(exam).toHaveAttribute('aria-pressed', 'true');
  const questions = page.getByRole('combobox', { name: 'Questions' });
  await questions.selectOption('mechanisms');
  await expect(exam).toHaveCount(0);
  await questions.selectOption('feed');
  await expect(exam).toHaveAttribute('aria-pressed', 'true');
});

for (const old of ['approach', 'exam']) {
  test(`an old saved ${old} mode opens All`, async ({ page }) => {
    await page.addInitScript((m) => localStorage.setItem('unofficho.calcMode', m), old);
    await page.goto('/calc');
    await expect(page.getByRole('combobox', { name: 'Questions' })).toHaveValue('feed');
    await expect(page.getByRole('region', { name: 'Question 1' })).toBeVisible();
    // Former Exam-tab users keep Exam on, as the switch.
    await expect(page.getByRole('button', { name: 'Exam', exact: true })).toHaveAttribute('aria-pressed', String(old === 'exam'));
  });
}

test('the Calculations header fits 320 px and has no serious axe violations', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.level', 'alevel'));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/calc');
  await expect(page.getByRole('combobox', { name: 'Questions' })).toBeVisible();
  // The page scrolls inside <main>, so check the header row itself: nothing cut off or scrolling sideways.
  const header = page.locator('[data-tour="modes"]');
  expect(await header.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  const help = (await page.getByRole('button', { name: 'How Calculations works' }).boundingBox())!;
  expect(help.x + help.width).toBeLessThanOrEqual(320);
  // Room to read the chosen filter.
  expect((await page.getByRole('combobox', { name: 'Questions' }).boundingBox())!.width).toBeGreaterThanOrEqual(64);
  // 16 px or more, so iPhones do not zoom in when the filter is tapped.
  expect(
    await page.getByRole('combobox', { name: 'Questions' }).evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
  ).toBeGreaterThanOrEqual(16);
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
});

test('Past papers: pick a problem, its tasks follow in order, and each shows the credit', async ({ page }) => {
  await page.goto('/calc?mode=papers');
  await expect(page.getByRole('combobox', { name: 'Questions' })).toHaveValue('papers');
  const problem = page.getByRole('combobox', { name: 'Problem', exact: true });
  await problem.selectOption({ label: '2022 Problem 5: Interconversion among nitrogen oxides' });
  const first = page.getByRole('region', { name: 'Question 1' });
  await expect(first.getByText(/IChO 2022, Problem 5: .* task 5\.3/)).toBeVisible();
  await expect(first.getByText(/The Competition Problems from the International Chemistry Olympiads/)).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(results.violations).toEqual([]);
  await page.locator('body').press('j');
  await expect(page.getByRole('region', { name: 'Question 2' }).getByText(/task 5\.4/)).toBeVisible();
  await page.reload();
  await expect(problem.locator('option:checked')).toHaveText(/2022 Problem 5/);
  // The old papers come from another volume, with its own credit.
  await problem.selectOption({ label: await problem.locator('option', { hasText: /^1988 Problem 2:/ }).innerText() });
  await expect(page.getByRole('region', { name: 'Question 1' }).getByText(/Olympiads, Volume 1”/)).toBeVisible();
});

/** Solve IChO 1981 task 2.1a in Blocks: [H⁺] from the pH, in one block. */
async function solvePastPaper(page: Page, card: Locator) {
  const nodes = card.locator('.react-flow__node');
  const named = (name: string) => nodes.filter({ has: page.getByRole('group', { name, exact: true }) });
  const given = named('pH').first();
  const answer = named('Answer');
  await expect(given).toBeVisible();
  const before = await nodes.count();
  await card.getByRole('region', { name: 'Blocks' }).first().getByRole('button', { name: 'pH', exact: true }).click();
  await expect(nodes).toHaveCount(before + 1);
  const block = card.locator(`.react-flow__node[data-id="${await nodes.last().getAttribute('data-id')}"]`);
  await block.getByRole('combobox').selectOption('H');
  await given.locator('.react-flow__handle.source').dispatchEvent('click');
  await block.locator('.react-flow__handle[data-handleid="pH"]').dispatchEvent('click');
  await block.locator('.react-flow__handle.source').dispatchEvent('click');
  await answer.locator('.react-flow__handle[data-handleid="in"]').dispatchEvent('click');
  await answer.getByRole('button', { name: 'Submit' }).dispatchEvent('click');
  await expect(card.getByText('✓ Correct').first()).toBeVisible();
  return before;
}

test('a past question met in a focused feed also starts again with a clean canvas', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.calcView', 'blocks'));
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto('/calc?ids=calc%3Aicho-1981-2-1a');
  const card = page.getByRole('region', { name: 'Question 1', exact: true });
  const before = await solvePastPaper(page, card);
  await card.getByRole('button', { name: 'Try again' }).click();
  await expect(card.getByText('✓ Correct')).toHaveCount(0);
  await expect(card.locator('.react-flow__node')).toHaveCount(before);
});

test('Past papers with Exam on: a done question keeps its mark but not its solution until it is answered', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('unofficho.calcView', 'blocks');
    localStorage.setItem('unofficho.paperProblem', 'icho-1981-2');
  });
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto('/calc?mode=papers');
  await page.getByRole('button', { name: /Exam/ }).first().click();
  const card = page.getByRole('region', { name: 'Question 1', exact: true });
  await expect(card.getByRole('timer')).toBeVisible();
  await solvePastPaper(page, card);
  await card.getByRole('button', { name: 'Try again' }).click();
  const bar = card.getByRole('group', { name: 'Your progress on this question' });
  await expect(bar.getByText('✓ Done')).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Mark as not done' })).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Show solution' })).toHaveCount(0);
});

test('Past papers: a right answer marks the question done; it can be tried again, solved or unmarked', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('started')) localStorage.setItem('unofficho.calcView', 'blocks');
    sessionStorage.setItem('started', '1');
    localStorage.setItem('unofficho.paperProblem', 'icho-1981-2');
  });
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto('/calc?mode=papers');
  const card = page.getByRole('region', { name: 'Question 1', exact: true });
  const bar = card.getByRole('group', { name: 'Your progress on this question' });
  const chosen = page.getByRole('combobox', { name: 'Problem', exact: true }).locator('option:checked');
  await expect(card.getByText(/task 2\.1a/).first()).toBeVisible();
  await expect(bar).toHaveCount(0);

  // [H+] from the pH, in one block.
  const nodes = card.locator('.react-flow__node');
  const given = nodes.filter({ has: page.getByRole('group', { name: 'pH', exact: true }) }).first();
  const answer = nodes.filter({ has: page.getByRole('group', { name: 'Answer', exact: true }) });
  await expect(given).toBeVisible();
  const before = await nodes.count();
  await card.getByRole('region', { name: 'Blocks' }).first().getByRole('button', { name: 'pH', exact: true }).click();
  await expect(nodes).toHaveCount(before + 1);
  const block = card.locator(`.react-flow__node[data-id="${await nodes.last().getAttribute('data-id')}"]`);
  await block.getByRole('combobox').selectOption('H');
  const join = async (from: Locator, to: Locator, gap: string) => {
    await from.locator('.react-flow__handle.source').dispatchEvent('click');
    await to.locator(`.react-flow__handle[data-handleid="${gap}"]`).dispatchEvent('click');
  };

  // A wrong answer leaves it as it was.
  await join(given, answer, 'in');
  await answer.getByRole('button', { name: 'Submit' }).dispatchEvent('click');
  await expect(card.getByText('✗ Not quite').first()).toBeVisible();
  await expect(bar).toHaveCount(0);
  await card.getByRole('button', { name: 'Try again' }).click();

  // The right one marks it, though it was not the first try.
  await join(given, block, 'pH');
  await join(block, answer, 'in');
  await answer.getByRole('button', { name: 'Submit' }).dispatchEvent('click');
  await expect(card.getByText('✓ Correct').first()).toBeVisible();
  await expect(bar.getByText('✓ Done')).toBeVisible();
  await expect(chosen).toHaveText(/^1\/\d+ done · 1981 Problem 2:/);

  // Try again: a clean canvas, still done.
  await card.getByRole('button', { name: 'Try again' }).click();
  await expect(card.getByText('✓ Correct')).toHaveCount(0);
  await expect(nodes).toHaveCount(before);
  await expect(bar.getByText('✓ Done')).toBeVisible();

  // It is still done after a reload, here in the chips view on a phone, where the solution comes into view.
  await page.setViewportSize({ width: 375, height: 812 });
  await page.evaluate(() => localStorage.setItem('unofficho.calcView', 'chips'));
  await page.reload();
  await expect(bar.getByText('✓ Done')).toBeVisible();
  for (const b of await bar.getByRole('button').all()) {
    const box = (await b.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x + box.width).toBeLessThanOrEqual(375);
  }
  await bar.getByRole('button', { name: 'Show solution' }).click();
  await expect(card.getByRole('region', { name: 'Explanation' })).toBeInViewport();
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/paper-done.png` });
  await bar.getByRole('button', { name: 'Hide solution' }).click();
  await expect(card.getByRole('region', { name: 'Explanation' })).toHaveCount(0);

  // Unmarked, with a way back; and it stays unmarked.
  await bar.getByRole('button', { name: 'Mark as not done' }).click();
  await expect(chosen).toHaveText(/^1981 Problem 2:/);
  await bar.getByRole('button', { name: 'Undo' }).click();
  await expect(bar.getByText('✓ Done')).toBeVisible();
  await bar.getByRole('button', { name: 'Mark as not done' }).click();
  // Saved in the background: wait for it, as a reload at the very same moment would cut it off.
  const saved = () =>
    page.evaluate(
      () =>
        new Promise<boolean | undefined>((resolve) => {
          const open = indexedDB.open('unofficho');
          open.onsuccess = () => {
            const get = open.result.transaction('settings').objectStore('settings').get('paperMarks');
            get.onsuccess = () => {
              open.result.close();
              resolve(get.result?.value['icho-1981-2-1a']?.done);
            };
          };
        }),
    );
  await expect.poll(saved).toBe(false);
  await page.reload();
  await expect(card.getByText(/task 2\.1a/).first()).toBeVisible();
  await expect(chosen).toHaveText(/^1981 Problem 2:/);
  await expect(bar).toHaveCount(0);
});

test('GCSE Learn: Rad gives the steps, the student builds the flowchart, and then does one alone', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('unofficho.level', 'gcse');
    // Learn is in Blocks whichever view was chosen elsewhere.
    localStorage.setItem('unofficho.calcView', 'chips');
  });
  const axe = async () => {
    // A panel still fading in would be measured paler than it is. (Animated arrows on the canvas never end.)
    await page.waitForFunction(() =>
      document.getAnimations().every((x) => x.playState !== 'running' || x.effect?.getComputedTiming().endTime === Infinity),
    );
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
  };
  const shot = async (name: string) => {
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/learn-${name}.png` });
  };
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');
  await tab(page, 'Learn').click();
  await expect(page).toHaveURL(/\/learn$/);
  const stop = (name: RegExp) => page.getByRole('main').getByRole('listitem').getByRole('link', { name });
  await expect(stop(/./)).toHaveCount(25);
  await stop(/Formula mass/).click();
  const picker = page.getByRole('combobox', { name: 'Lesson' });
  await expect(picker.getByRole('option')).toHaveCount(25);
  await expect(page.getByRole('button', { name: 'Exam' })).toHaveCount(0);
  await picker.selectOption({ label: '4. Moles and mass' });
  const card = page.getByRole('region', { name: 'Question 1' });
  const guide = card.getByRole('complementary', { name: 'Rad’s guide' });
  await expect(guide).toContainText('The idea');
  await axe();
  await shot('idea-phone');
  await guide.getByRole('button', { name: 'Start' }).click();
  await expect(guide).toContainText('Step 1 of 2: Mr of CaCO₃');
  await expect(guide).toContainText('Open the periodic table and tap Ca, C, O.');
  // The guide leaves the canvas room on a small phone.
  const [pane, panel] = [(await card.locator('[data-flow-pane]').boundingBox())!, (await guide.boundingBox())!];
  expect(Math.min(pane.y + pane.height, panel.y) - pane.y).toBeGreaterThanOrEqual(130);
  await guide.getByRole('button', { name: 'Hide the guide' }).click();
  await expect(guide).not.toContainText('periodic table');
  await guide.getByRole('button', { name: 'Show the guide' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await axe();
  await shot('step-phone');

  // Looking ahead and back.
  await guide.getByRole('button', { name: 'Next step' }).click();
  await expect(guide).toContainText('Step 2 of 2');
  await guide.getByRole('button', { name: 'Previous step' }).click();
  await expect(guide).toContainText('Step 1 of 2');

  await page.setViewportSize({ width: 1280, height: 800 });
  const block = (name: string) => card.locator('.react-flow__node').filter({ has: page.getByRole('group', { name, exact: true }) });
  await card.getByRole('button', { name: 'Periodic table', exact: true }).click();
  const table = card.getByRole('region', { name: 'Periodic table' });
  for (const e of ['Calcium', 'Carbon', 'Oxygen']) await table.getByRole('button', { name: new RegExp(`\\b${e}\\b`) }).click();
  await table.getByRole('button', { name: 'Close periodic table' }).click();
  const tools = card.getByRole('region', { name: 'Blocks' });
  await tools.getByRole('button', { name: 'Weighted sum', exact: true }).click();
  const sigma = block('Weighted sum');
  await sigma.getByRole('button', { name: '+ Add term' }).click();
  await sigma.getByRole('textbox', { name: 'Coefficient 3' }).fill('3');
  await wire(page, block('Calcium'), 't1', sigma);
  await wire(page, block('Carbon'), 't2', sigma);
  await expect(guide).toContainText('Step 1 of 2');
  await wire(page, block('Oxygen'), 't3', sigma);
  // It moves on by itself once the value is there.
  await expect(guide).toContainText('Step 2 of 2');
  await shot('step2');
  await tools.getByRole('button', { name: 'Moles from mass', exact: true }).click();
  const moles = block('Moles from mass');
  await wire(page, card.locator('.react-flow__node[data-id="g.m"]'), 'm', moles);
  await wire(page, sigma, 'M', moles);
  await expect(guide).toContainText('Last step: submit');
  await wire(page, moles, 'in', card.locator('.react-flow__node[data-id="answer"]'));
  await card.getByRole('button', { name: 'Submit' }).click();
  await expect(guide).toContainText('Solved');
  await expect(picker.locator('option:checked')).toHaveText('1/2 done · 4. Moles and mass');
  await shot('solved');

  // The next one has no steps, and its note goes once the student starts.
  await card.getByRole('button', { name: 'Next ↓' }).click();
  const own = page.getByRole('region', { name: 'Question 2' });
  const note = own.getByRole('complementary', { name: 'Rad’s guide' });
  await expect(note).toContainText('Your turn');
  await axe();
  await own.getByRole('button', { name: 'Moles from mass', exact: true }).click();
  await expect(note).toHaveCount(0);
  await own.getByRole('button', { name: 'Skip to next question' }).click();
  await expect(picker.locator('option:checked')).toHaveText('5. Number of particles');

  // The lesson and what is done are kept.
  await page.reload();
  await expect(picker.locator('option:checked')).toHaveText('5. Number of particles');
  await expect(picker.getByRole('option', { name: '4. Moles and mass' })).toHaveText('1/2 done · 4. Moles and mass');

  // Back on the roadmap, in one step whatever was scrolled through.
  await page.getByRole('link', { name: 'Roadmap' }).click();
  await expect(stop(/Moles and mass/)).toContainText('1/2 done');
  await expect(stop(/Number of particles/)).toHaveAttribute('aria-current', 'step');
});

test('December: snow settles, moves with the pointer and blocks nothing; the Christmas card closes for good', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('unofficho.snow'));
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00'));
  await page.goto('/');
  const snow = page.locator('canvas[data-snow]');
  const settled = async (where: 'ground' | 'ledges') => Number(await snow.getAttribute(`data-${where}`));
  await expect.poll(() => settled('ground'), { timeout: 15_000 }).toBeGreaterThan(120);
  // The Christmas card pushes the first button it can lie on below the screen.
  const start = page.getByRole('link', { name: 'Start practising' });
  await start.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await expect.poll(() => settled('ledges'), { timeout: 15_000 }).toBeGreaterThan(5);
  await page.locator('#main').evaluate((el) => {
    el.scrollTop = 0;
  });
  const bar = (await page.getByRole('navigation', { name: 'Main' }).boundingBox())!;
  const before = await settled('ground');
  await page.mouse.move(0, bar.y - 3);
  await page.mouse.move(bar.width, bar.y - 3, { steps: 40 });
  await expect.poll(() => settled('ground')).toBeLessThan(before);

  const card = page.getByRole('region', { name: 'Christmas message' });
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
  await expect(page.locator('svg.rad [data-hat]').first()).toBeVisible();
  // None lies on the hat, given time to. Flakes falling past it are see-through; only settled snow is solid.
  await page.waitForTimeout(3000);
  const onRad = await snow.evaluate((el: HTMLCanvasElement) => {
    const box = document.querySelector('svg.rad')!.getBoundingClientRect();
    const scale = el.width / innerWidth;
    const { data } = el.getContext('2d')!.getImageData(box.x * scale, box.y * scale, box.width * scale, box.height * scale);
    return data.filter((v, i) => i % 4 === 3 && v === 255).length;
  });
  expect(onRad).toBe(0);

  // The sliders: no more flakes and no depth clears what is there. They are kept, and Settings has them too.
  await card.getByRole('button', { name: 'Snow settings' }).click();
  await card.getByRole('slider', { name: 'Amount of snow' }).fill('0');
  await card.getByRole('slider', { name: 'Depth of the drifts' }).fill('0');
  await expect.poll(() => settled('ground')).toBe(0);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
  await page.goto('/settings');
  await expect(page.getByRole('slider', { name: 'Amount of snow' })).toHaveValue('0');
  await page.getByRole('button', { name: 'Back to normal snow' }).click();
  await expect(page.getByRole('slider', { name: 'Amount of snow' })).toHaveValue('1');
  await page.goto('/');
  await card.getByRole('button', { name: 'Turn the snow off' }).click();
  await expect(snow).toHaveCount(0);
  await card.getByRole('button', { name: 'Let it snow' }).click();
  await expect(snow).toHaveCount(1);
  await card.getByRole('button', { name: 'Close the Christmas message' }).click();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(card).toHaveCount(0);
});

test('a mouse rolls the snow into balls and stacks a snowman, which never blocks a button', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await page.addInitScript(() => localStorage.setItem('unofficho.snow', '1'));
  await page.clock.setFixedTime(new Date('2026-12-10T12:00:00'));
  await page.goto('/about');
  const snow = page.locator('canvas[data-snow]');
  await expect.poll(async () => Number(await snow.getAttribute('data-ground')), { timeout: 20_000 }).toBeGreaterThan(500);
  const { y } = (await page.getByRole('navigation', { name: 'Main' }).boundingBox())!;
  const balls = async () =>
    ((await snow.getAttribute('data-balls')) ?? '')
      .split(' ')
      .filter(Boolean)
      .map((b) => b.split(',').map(Number) as [number, number, number]);
  const drag = async (from: [number, number], to: [number, number]) => {
    await page.mouse.move(...from);
    await page.mouse.down();
    await page.mouse.move(...to, { steps: 25 });
    await page.mouse.up();
  };

  await drag([30, y - 5], [330, y - 5]);
  // The canvas says where they are a few times a second, so wait until it has caught up.
  await expect.poll(async () => (await balls()).map(([x]) => x)).toEqual([330]);
  await drag([970, y - 5], [700, y - 5]);
  await expect.poll(async () => (await balls()).map(([x]) => x)).toEqual([330, 700]);
  const [small, big] = (await balls()).sort((a, b) => a[2] - b[2]) as [[number, number, number], [number, number, number]];
  await drag([small[0], small[1]], [big[0] + 4, big[1] - 110]);
  await expect(snow).toHaveAttribute('data-snowmen', '1');
  expect(await page.evaluate(() => getSelection()!.toString())).toBe('');

  const head = (await balls()).sort((a, b) => a[1] - b[1])[0]!;
  await page.mouse.dblclick(head[0], head[1]);
  await expect(snow).toHaveAttribute('data-snowmen', '0');
  await expect.poll(async () => (await balls()).length).toBe(1);

  // With a ball lying right over a link, the link still takes the click.
  const link = page.locator('#main a[href="/changelog"]').first();
  await page.locator('#main').evaluate((el) => {
    el.scrollTop = 0;
  });
  // A shorter window brings the ground up to the link, and the ball with it.
  const box = (await link.boundingBox())!;
  const ground = Math.round(box.y + box.height + 4);
  await page.setViewportSize({ width: 1000, height: ground + 700 - Math.round(y) });
  await expect.poll(async () => (await balls()).every((b) => b[1] < ground)).toBe(true);
  const x = Math.round(box.x + box.width / 2);
  const [ball] = await balls();
  await drag([ball![0], ball![1]], [x, ground - 150]);
  await expect.poll(async () => (await balls()).map((b) => Math.abs(b[0] - x) < 2 && b[1] > ground - 60)).toEqual([true]);
  const [over] = await balls();
  const middle = box.y + box.height / 2;
  expect(Math.hypot(over![0] - x, over![1] - middle)).toBeLessThan(over![2]);
  await page.mouse.click(x, middle);
  await expect(page).toHaveURL(/\/changelog$/);
});

test('no snow for a device that asks for less motion, nor outside the season', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('unofficho.snow'));
  await page.clock.setFixedTime(new Date('2027-03-01T12:00:00'));
  await page.goto('/settings');
  await expect(page.getByRole('switch', { name: 'Dark mode' })).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Snow' })).toHaveCount(0);
  await expect(page.locator('canvas[data-snow]')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00'));
  await page.reload();
  await expect(page.getByRole('switch', { name: 'Snow' })).not.toBeChecked();
  await expect(page.locator('canvas[data-snow]')).toHaveCount(0);
});

test('New Year: fireworks on the homepage only, in place of the snow, blocking nothing', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('unofficho.snow', '1'));
  await page.clock.setFixedTime(new Date('2026-12-31T12:00:00'));
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto('/');
  await appStarted(page);
  const fireworks = page.locator('canvas[data-fireworks]');
  const snow = page.locator('canvas[data-snow]');
  await expect(fireworks).toHaveCount(1);
  await expect(fireworks).toHaveAttribute('aria-hidden', 'true');
  await expect(snow).toHaveCount(0);
  // Something is drawn.
  await expect
    .poll(() =>
      fireworks.evaluate((el: HTMLCanvasElement) =>
        el
          .getContext('2d')!
          .getImageData(0, 0, el.width, el.height)
          .data.some((v) => v > 0),
      ),
    )
    .toBe(true);
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);

  const banner = page.getByRole('region', { name: 'New Year message' });
  await expect(banner).toContainText('Happy New Year!');
  await banner.getByRole('button', { name: 'Close the New Year message' }).click();
  await expect(banner).toHaveCount(0);

  // Taps go through to the page; leaving it ends the fireworks, and the snow is back.
  await tab(page, 'Book').click();
  await expect(page.getByRole('heading', { name: 'Book', level: 1 })).toBeVisible();
  await expect(fireworks).toHaveCount(0);
  await expect(snow).toHaveCount(1);

  await page.goto('/');
  await page.getByRole('button', { name: 'Turn the fireworks off' }).click();
  await expect(fireworks).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Set off fireworks' })).toBeVisible();
  await expect(fireworks).toHaveCount(0);
  await expect(banner).toHaveCount(0);
});

test('no fireworks for a device that asks for less motion, nor after New Year', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(new Date('2027-01-01T12:00:00'));
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Set off fireworks' })).toBeVisible();
  await expect(page.locator('canvas[data-fireworks]')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.setFixedTime(new Date('2027-01-05T12:00:00'));
  await page.reload();
  await appStarted(page);
  await expect(page.getByRole('button', { name: /fireworks/ })).toHaveCount(0);
  await expect(page.locator('canvas[data-fireworks]')).toHaveCount(0);
});

test('fireworks start and stop at midnight on a homepage left open', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-25T23:59:00') });
  await page.goto('/');
  await appStarted(page);
  const fireworks = page.locator('canvas[data-fireworks]');
  await expect(fireworks).toHaveCount(0);
  await page.clock.fastForward('02:00');
  await expect(fireworks).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'New Year message' })).toBeVisible();
  await page.clock.fastForward(10 * 86_400_000);
  await expect(fireworks).toHaveCount(0);
});
