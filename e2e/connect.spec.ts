import AxeBuilder from '@axe-core/playwright';
import { devices, expect, test, type Page } from '@playwright/test';

const USER = { id: 'test', email: 'test@example.com', name: 'Test', country: null, emailVerified: true, hasPassword: true, google: false };

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.addInitScript((user) => {
    localStorage.setItem('unofficho.account', JSON.stringify(user));
    localStorage.setItem('unofficho.level', 'icho');
    localStorage.setItem('unofficho.snow', '0');
  }, USER);
});

/** Problem 3 of the starter sequence: a mass, an Mr and a blank canvas. */
async function open(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto('/start');
  await page.getByRole('button', { name: 'Problem 3' }).click();
  await expect(node(page, 'g.m')).toBeVisible();
}
const node = (page: Page, id: string) => page.locator(`.react-flow__node[data-id="${id}"]`);
const block = (page: Page, name: string) =>
  page.locator('.react-flow__node').filter({ has: page.getByRole('group', { name, exact: true }) });
const add = (page: Page, name: string) => page.getByRole('region', { name: 'Blocks' }).getByRole('button', { name, exact: true }).click();
const bar = (page: Page) => page.getByRole('group', { name: 'Connect', exact: true });
const arrows = (page: Page) => page.locator('.react-flow__edge:not(.flow-link)');
const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/connect-${name}.png` });
};
async function axe(page: Page) {
  await page.waitForFunction(() =>
    document.getAnimations().every((x) => x.playState !== 'running' || x.effect?.getComputedTiming().endTime === Infinity),
  );
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([]);
}

test('mouse: a value, then a gap; what is selected and every open gap show, and it can be undone or disconnected', async ({ page }) => {
  await open(page, 1280, 800);
  await add(page, 'Moles from mass');
  const moles = block(page, 'Moles from mass');
  await node(page, 'g.m').getByRole('button').click();
  await expect(bar(page)).toContainText('m selected. Now tap a gap.');
  await expect(node(page, 'g.m').getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  // Every gap is offered alike, the wrong ones too.
  await expect(page.locator('button[data-gap][data-open]')).toHaveCount(3);
  await axe(page);
  await shot(page, 'laptop-selected');
  await moles.getByRole('button', { name: 'Mass', exact: true }).click();
  await expect(arrows(page)).toHaveCount(1);
  await expect(bar(page)).toHaveCount(0);
  await expect(page.locator('[data-open]')).toHaveCount(0);

  // The other way round: the block's next gap, then the value.
  await moles.getByRole('button', { name: 'Relative mass, Ar or Mr' }).click();
  await expect(bar(page)).toContainText('tap the value to connect');
  await node(page, 'g.Mr').getByRole('button').click();
  await expect(moles).toContainText('= 5.000 mol');

  await moles.getByRole('button', { name: 'Disconnect Mass' }).click();
  await expect(arrows(page)).toHaveCount(1);
  await expect(moles).toContainText('Connect every gap');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(arrows(page)).toHaveCount(2);

  // Letting go: the same value again, Esc, or the empty canvas.
  const m = node(page, 'g.m').getByRole('button');
  await m.click();
  await m.click();
  await expect(bar(page)).toHaveCount(0);
  await m.click();
  await page.keyboard.press('Escape');
  await expect(bar(page)).toHaveCount(0);
  await m.click();
  await page.locator('.react-flow__pane').click({ position: { x: 300, y: 20 } });
  await expect(bar(page)).toHaveCount(0);

  // A block that is dragged is moved, not selected to connect.
  const box = (await node(page, 'g.m').boundingBox())!;
  await page.mouse.move(box.x + 30, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 30, box.y - 60, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await node(page, 'g.m').boundingBox())!.y).toBeLessThan(box.y - 40);
  await expect(bar(page)).toHaveCount(0);
});

test('keyboard: a calculation built, connected and submitted without a pointer', async ({ page }) => {
  await open(page, 1280, 800);
  const press = async (target: ReturnType<Page['locator']>, key = 'Enter') => {
    await target.focus();
    await page.keyboard.press(key);
  };
  await press(page.getByRole('region', { name: 'Blocks' }).getByRole('button', { name: 'Moles from mass', exact: true }));
  const moles = block(page, 'Moles from mass');
  await press(node(page, 'g.m').getByRole('button'));
  // The gaps can be reached with Tab from there.
  const mass = moles.getByRole('button', { name: 'Mass', exact: true });
  for (let i = 0; i < 25 && !(await mass.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(mass).toBeFocused();
  await page.keyboard.press('Space');
  await expect(arrows(page)).toHaveCount(1);
  // A gap first, then a value from the list, which leaves the focus on the gap.
  await press(moles.getByRole('button', { name: 'Relative mass, Ar or Mr' }));
  await press(bar(page).getByRole('button', { name: /^Mr/ }));
  await expect(moles.getByRole('button', { name: /^Relative mass, Ar or Mr: / })).toBeFocused();
  await press(moles.getByRole('button', { name: /^n = 5\.000 mol/ }));
  await press(node(page, 'answer').getByRole('button', { name: 'Connect your result' }));
  await press(page.getByRole('button', { name: 'Submit' }));
  await expect(page.getByRole('status').filter({ hasText: 'Correct' })).toBeVisible();
});

test.describe('touch', () => {
  test.use({ hasTouch: true, isMobile: true, userAgent: devices['Pixel 7'].userAgent });
  for (const width of [375, 320])
    test(`at ${width} px, whole blocks take the tap, and a choice of gaps is asked with full-size buttons`, async ({ page }) => {
      await open(page, width, 667);
      await add(page, 'Moles from mass');
      const moles = block(page, 'Moles from mass');
      await expect.poll(async () => (await moles.boundingBox())!.x + (await moles.boundingBox())!.width).toBeLessThan(width);
      /** A tap in the middle of a block. */
      const tapBlock = async (target: ReturnType<typeof node>) => {
        await page.waitForTimeout(150);
        const b = (await target.boundingBox())!;
        await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
      };
      await tapBlock(node(page, 'g.m'));
      await expect(bar(page)).toContainText('m selected');
      await shot(page, `phone-${width}-selected`);
      await tapBlock(moles);
      await expect(bar(page)).toContainText('Where does m go?');
      const mass = bar(page).getByRole('button', { name: /Mass$/ });
      expect((await mass.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await axe(page);
      await shot(page, `phone-${width}-choice`);
      await mass.tap();
      await expect(arrows(page)).toHaveCount(1);
      // A filled gap can be let go from the bar, full size.
      const undo = page.getByRole('button', { name: 'Undo' });
      await moles.locator('button[data-gap="m"]').tap();
      await bar(page).getByRole('button', { name: 'Disconnect', exact: true }).tap();
      await expect(arrows(page)).toHaveCount(0);
      await undo.tap();
      await expect(arrows(page)).toHaveCount(1);
      // A gap first, and its values are listed.
      await moles.locator('button[data-gap="M"]').tap();
      await expect(bar(page)).toContainText('Relative mass, Ar or Mr: tap the value to connect.');
      await bar(page).getByRole('button', { name: /^Mr/ }).tap();
      await expect(moles).toContainText('= 5.000 mol');
      await moles.locator('div[data-out]').tap();
      await tapBlock(node(page, 'answer'));
      await expect(arrows(page)).toHaveCount(3);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.getByRole('button', { name: 'Submit' }).tap();
      await expect(page.getByRole('button', { name: 'Next ↓' })).toBeVisible();
    });
});
