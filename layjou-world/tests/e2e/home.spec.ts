import { expect, test } from '@playwright/test';
import { boot } from './helpers';

test('enter the cabin from its door and decorate it', async ({ page }) => {
  const errors = await boot(page);
  await page.locator('canvas').click();
  const door = (await page.evaluate(() => window.__layjou!.targets!())).find((t) => t.kind === 'home')!;
  expect(door).toBeDefined();
  await page.evaluate(([x, z]) => {
    window.__layjou!.teleport!(x, z - 0.8);
    window.__layjou!.face!(x, z + 2);
  }, [door.x, door.z] as const);
  await page.waitForFunction(() => window.__layjou!.focus!()?.kind === 'home');
  await page.keyboard.press('KeyE');
  await expect(page.locator('.lw-decor')).toBeVisible();
  await expect(page.locator('.lw-hotbar')).toBeHidden();
  expect((await page.evaluate(() => window.__layjou!.decor!())).active).toBe(true);

  // Pick a table in the catalogue and tap the middle of the screen (the cabin floor).
  await page.locator('.lw-decor [data-furniture="tea-table"]').click();
  await expect(page.locator('.lw-decor [data-furniture="tea-table"]')).toHaveAttribute('aria-pressed', 'true');
  const box = (await page.locator('canvas').boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.45);
  await expect.poll(async () => (await page.evaluate(() => window.__layjou!.decor!())).items.length).toBe(1);

  // Rotate, change colour, move with the arrows, then store it.
  const before = (await page.evaluate(() => window.__layjou!.decor!())).items[0]!;
  await page.locator('.lw-decor [data-tool="rotate"]').click();
  await page.keyboard.press('KeyC');
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await page.evaluate(() => window.__layjou!.decor!())).items[0]!.variant).toBe(1);
  const after = (await page.evaluate(() => window.__layjou!.decor!())).items[0]!;
  expect(after.rot).toBe(1);
  expect(after.x).not.toBe(before.x);
  await page.keyboard.press('Delete');
  await expect.poll(async () => (await page.evaluate(() => window.__layjou!.decor!())).items.length).toBe(0);

  await page.keyboard.press('Escape');
  await expect(page.locator('.lw-decor')).toBeHidden();
  expect((await page.evaluate(() => window.__layjou!.decor!())).active).toBe(false);
  expect(errors).toEqual([]);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true });

  test('a quick tap on the hand bubble opens the cabin, and furniture is placed, turned and moved by touch', async ({ page }) => {
    const errors = await boot(page);
    const door = (await page.evaluate(() => window.__layjou!.targets!())).find((t) => t.kind === 'home')!;
    await page.evaluate(([x, z]) => {
      window.__layjou!.teleport!(x, z - 0.8);
      window.__layjou!.face!(x, z + 2);
    }, [door.x, door.z] as const);
    await page.waitForFunction(() => window.__layjou!.focus!()?.kind === 'home');
    // Down and up in the same instant: the tap must not be lost between two frames.
    const hand = (await page.locator('.lw-bubble[data-action="interact"]').boundingBox())!;
    await page.touchscreen.tap(hand.x + hand.width / 2, hand.y + hand.height / 2);
    await expect(page.locator('.lw-decor')).toBeVisible();
    // The touch controls stay hidden while decorating, so taps reach the cabin floor.
    await expect(page.locator('.lw-bubble[data-action="interact"]')).toBeHidden();

    const slot = (await page.locator('.lw-decor [data-furniture="tea-table"]').boundingBox())!;
    await page.touchscreen.tap(slot.x + slot.width / 2, slot.y + slot.height / 2);
    await page.touchscreen.tap(457, 170);
    await expect.poll(async () => (await page.evaluate(() => window.__layjou!.decor!())).items.length).toBe(1);
    const placed = (await page.evaluate(() => window.__layjou!.decor!())).items[0]!;
    const rotate = (await page.locator('.lw-decor [data-tool="rotate"]').boundingBox())!;
    await page.touchscreen.tap(rotate.x + rotate.width / 2, rotate.y + rotate.height / 2);
    await page.touchscreen.tap(400, 200);
    await expect.poll(async () => (await page.evaluate(() => window.__layjou!.decor!())).items[0]!.x).not.toBe(placed.x);
    expect((await page.evaluate(() => window.__layjou!.decor!())).items[0]!.rot).toBe(1);
    expect(errors).toEqual([]);
  });
});
