/** Blocks joined with the keyboard alone, on both canvases. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const USER = { id: 'test', email: 'test@example.com', name: 'Test', country: null, emailVerified: true, hasPassword: true, google: false };

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.addInitScript((user) => {
    localStorage.setItem('unofficho.account', JSON.stringify(user));
    localStorage.setItem('unofficho.level', 'icho');
    localStorage.setItem('unofficho.snow', '0');
    localStorage.setItem('unofficho.calcView', 'blocks');
    localStorage.setItem('unofficho.tutorial.calc', '1');
    localStorage.setItem('unofficho.tutorial.mechanisms', '1');
  }, USER);
  await page.setViewportSize({ width: 1100, height: 800 });
});

const axe = async (page: Page) =>
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/keys-${name}.png` });
};

test('Calculations: connect, cancel, replace and remove, then submit', async ({ page }) => {
  await page.goto('/calc?ids=calc%3Acalc-second-order-half-life');
  const card = page.getByRole('region', { name: 'Question 1' });
  const pane = card.locator('[data-flow-pane]');
  const hint = pane.locator('[data-dot-hint]');
  const edges = pane.locator('.react-flow__edge:not(.flow-link)');
  const from = pane.getByRole('button', { name: /^Connect from/ });
  const press = (key: string) => page.keyboard.press(key);

  // With only the Answer block, its gap is the one place to go. Escape goes back to the dot.
  await from.first().focus();
  await expect(hint).toHaveText('Press Enter to connect from here.');
  await press('Enter');
  await expect(pane.getByRole('button', { name: 'Gap Answer, empty' })).toBeFocused();
  await expect(hint).toContainText('Connecting from');
  await press('Escape');
  await expect(from.first()).toBeFocused();
  await expect(edges).toHaveCount(0);

  await card
    .getByRole('region', { name: 'Blocks' })
    .getByRole('button', { name: /Multiply/ })
    .first()
    .press('Enter');
  const [one, two] = ['Gap Input 1, Multiply', 'Gap Input 2, Multiply'];
  const gap = (name: string, state: string) => pane.getByRole('button', { name: `${name}, ${state}` });
  await from.first().focus();
  await press('Enter');
  await expect(gap(one!, 'empty')).toBeFocused();
  // The hint is clear of the title of the block being joined.
  const title = pane.getByRole('group', { name: 'Multiply' }).getByText('Multiply');
  await expect
    .poll(async () => (await title.boundingBox())!.y - (await hint.boundingBox())!.y - (await hint.boundingBox())!.height)
    .toBeGreaterThan(0);
  await shot(page, 'connecting');
  await axe(page);
  await press('Tab');
  await expect(gap(two!, 'empty')).toBeFocused();
  await press('Tab');
  await expect(gap('Gap Answer', 'empty')).toBeFocused();
  await press('Tab');
  await expect(gap(one!, 'empty')).toBeFocused();
  await press('Enter');
  await expect(edges).toHaveCount(1);
  await expect(gap(one!, 'filled')).toBeFocused();
  await expect(hint).toContainText('Press Delete to remove the arrow.');

  await press('Delete');
  await expect(edges).toHaveCount(0);
  await expect(gap(one!, 'empty')).toBeFocused();
  // The block itself is still there.
  await expect(pane.getByRole('group', { name: 'Multiply' })).toHaveCount(1);

  for (const i of [0, 1]) {
    await from.nth(i).focus();
    await press('Enter');
    await press('Enter');
  }
  await expect(edges).toHaveCount(2);
  // A block cannot feed itself, so the product has only the Answer block to go to.
  await pane.getByRole('button', { name: /^Connect from Multiply, / }).focus();
  await press('Enter');
  await expect(gap('Gap Answer', 'empty')).toBeFocused();
  await press('Enter');
  await expect(edges).toHaveCount(3);
  await shot(page, 'connected');
  await pane.getByRole('button', { name: 'Submit' }).press('Enter');
  await expect(card.getByText('Expected', { exact: true })).toBeVisible();
  // Marked: the working stays as it is.
  await expect(from).toHaveCount(0);
});

test('a dot out of view is brought into it', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/calc?ids=calc%3Acalc-second-order-half-life');
  const pane = page.getByRole('region', { name: 'Question 1' }).locator('[data-flow-pane]');
  const dot = pane.getByRole('button', { name: /^Connect from/ }).last();
  await expect(dot).toBeVisible();
  for (let i = 0; i < 4; i++) await pane.getByRole('button', { name: 'Zoom In' }).click();
  await dot.focus();
  await page.keyboard.press('Enter');
  const inside = () =>
    pane.evaluate((p) => {
      const a = p.getBoundingClientRect();
      const b = document.activeElement!.getBoundingClientRect();
      return (
        document.activeElement!.matches('.flow-handle.target') &&
        b.left >= a.left &&
        b.right <= a.right &&
        b.top >= a.top &&
        b.bottom <= a.bottom
      );
    });
  await expect.poll(inside).toBe(true);
  await shot(page, 'phone');
});

test('Mechanisms: the same keys, and a gap that takes several arrows', async ({ page }) => {
  await page.goto('/calc?ids=mech%3Amech-consecutive');
  const card = page.getByRole('region', { name: 'Mechanism 1' });
  const pane = card.locator('[data-mech-pane]');
  await card.getByRole('group', { name: 'Add a block' }).getByRole('button', { name: 'Steady state' }).press('Enter');
  const from = pane.getByRole('button', { name: /^Connect from step/i });
  const arrows = pane.locator('.react-flow__edge');
  const formed = pane.getByRole('button', { name: /^Gap Formed by, Steady state/ });
  const used = pane.getByRole('button', { name: /^Gap Used up by, Steady state/ });
  await from.first().focus();
  await page.keyboard.press('Enter');
  await expect(formed).toBeFocused();
  await axe(page);
  await page.keyboard.press('ArrowDown');
  await expect(used).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(arrows).toHaveCount(1);
  await from.nth(1).focus();
  await page.keyboard.press('Enter');
  for (let i = 0; i < 6 && !(await formed.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(arrows).toHaveCount(2);
  const title = pane.getByRole('group', { name: 'Steady state' }).getByText('Steady state on');
  const hint = pane.locator('[data-dot-hint]');
  await expect
    .poll(async () => (await title.boundingBox())!.y - (await hint.boundingBox())!.y - (await hint.boundingBox())!.height)
    .toBeGreaterThan(0);
  await shot(page, 'mechanism');
  await page.keyboard.press('Delete');
  await expect(arrows).toHaveCount(1);
  await expect(formed).toBeFocused();
});

test('undo and redo while joining blocks: the focus stays, and the hint says what is true', async ({ page }) => {
  await page.goto('/calc?ids=calc%3Acalc-second-order-half-life');
  const card = page.getByRole('region', { name: 'Question 1' });
  const pane = card.locator('[data-flow-pane]');
  const hint = pane.locator('[data-dot-hint]');
  const edges = pane.locator('.react-flow__edge:not(.flow-link)');
  const answer = (state: string) => pane.getByRole('button', { name: `Gap Answer, ${state}` });
  const from = pane.getByRole('button', { name: /^Connect from/ });

  // Undo straight after connecting.
  await from.first().focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(answer('filled')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(edges).toHaveCount(0);
  await expect(answer('empty')).toBeFocused();
  await expect(hint).toHaveText('Arrow removed.');
  await page.keyboard.press('ControlOrMeta+Shift+z');
  await expect(edges).toHaveCount(1);
  await expect(hint).toHaveText('Press Delete to remove this arrow.');
  await page.keyboard.press('Delete');
  await expect(edges).toHaveCount(0);

  // Undo takes away the block an arrow was being drawn from.
  await card
    .getByRole('region', { name: 'Blocks' })
    .getByRole('button', { name: /Multiply/ })
    .first()
    .press('Enter');
  const multiply = pane.getByRole('group', { name: 'Multiply' });
  await pane.getByRole('button', { name: /^Connect from Multiply/ }).focus();
  await page.keyboard.press('Enter');
  await expect(answer('empty')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(multiply).toHaveCount(0);
  await expect(hint).toBeEmpty();
  await page.keyboard.press('Enter');
  await expect(edges).toHaveCount(0);
  await expect(answer('empty')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+Shift+z');
  await expect(multiply).toHaveCount(1);

  // Undo takes away the block with the focus.
  await pane.getByRole('button', { name: /^Connect from Multiply/ }).focus();
  await expect(hint).not.toBeEmpty();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(multiply).toHaveCount(0);
  await expect(hint).toBeEmpty();
});
