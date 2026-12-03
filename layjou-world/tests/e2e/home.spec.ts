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
