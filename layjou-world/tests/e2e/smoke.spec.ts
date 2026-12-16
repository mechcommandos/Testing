import { test, expect } from '@playwright/test';
import { boot } from './helpers';

test('beach loads with the player, HUD and data intact', async ({ page }) => {
  const errors = await boot(page);
  const state = await page.evaluate(() => ({ missing: window.__layjou?.missing, issues: window.__layjou?.dataIssues }));
  // Only the documented animation fallbacks (MISSING_ASSETS.md) may be reported.
  expect([...(state.missing ?? [])].sort()).toEqual(['model.skin-berry#climb', 'model.skin-berry#fall']);
  expect(state.issues).toBe(0);
  await expect(page.locator('.lw-top')).toBeVisible();
  // Top bar: only the place name (elegant serif), a wardrobe and a settings icon, named for screen readers.
  await expect(page.locator('.lw-top .lw-place')).toHaveText(/Plage|Beach/);
  expect(await page.locator('.lw-place').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Marcellus/);
  const gear = page.locator('.lw-top .lw-gear');
  await expect(gear.locator('svg')).toBeVisible();
  await expect(gear).toHaveText('');
  await expect(gear).toHaveAttribute('aria-label', /.+/);
  await page.waitForTimeout(1000);
  const stats = await page.evaluate(() => window.__layjou?.stats?.());
  expect(stats?.drawCalls).toBeGreaterThan(0);
  expect(stats?.drawCalls).toBeLessThanOrEqual(150);
  expect(stats?.colliders).toBeGreaterThan(5);
  await page.screenshot({ path: 'test-results/beach.png' });
  expect(errors).toEqual([]);
});

test('wardrobe: choose an outfit, worn at once and kept after reload', async ({ page }) => {
  const errors = await boot(page);
  expect((await page.evaluate(() => window.__layjou!.skin!())).skin).toBe('skin-berry');
  await page.locator('.lw-top .lw-hanger').click();
  const dialog = page.locator('.lw-modal.lw-wardrobe');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.lw-outfit')).toHaveCount(6);
  await expect(dialog.locator('[data-skin="skin-berry"]')).toHaveAttribute('aria-pressed', 'true');
  await dialog.locator('[data-skin="skin-dj"]').click();
  await expect.poll(() => page.evaluate(() => window.__layjou!.skin!())).toEqual({ skin: 'skin-dj', model: 'model.skin-dj' });
  await expect(dialog.locator('[data-skin="skin-dj"]')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  // So does the mouth: a smile on the ground, a round "oh!" in the air.
  expect(await page.evaluate(() => window.__layjou!.mouth!())).toEqual({ mood: 'smile', visible: true });
  await page.locator('canvas').click();
  await page.keyboard.press('Space');
  await expect.poll(() => page.evaluate(() => window.__layjou!.mouth!().mood)).toBe('wow');
  // The software renderer of the test machine can drop to 2 frames a second: the jump then lasts well over 5 s.
  await expect.poll(() => page.evaluate(() => window.__layjou!.mouth!().mood), { timeout: 30_000 }).toBe('smile');
  // The tool stays in hand on the new outfit.
  await page.evaluate(() => window.__layjou!.equip!('tool-shovel'));
  await expect.poll(() => page.evaluate(() => window.__layjou!.heldTool!())).toEqual({ item: 'tool-shovel', visible: true });
  // Saved: the outfit comes back after a reload.
  await expect.poll(() => page.evaluate(() => localStorage.getItem('CapacitorStorage.layjou.save') ?? '')).toContain('"skin":"skin-dj"');
  await page.reload();
  await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
  expect((await page.evaluate(() => window.__layjou!.skin!())).skin).toBe('skin-dj');
  expect(errors).toEqual([]);
});

test('round sea and painted sky: no square corners, horizon shared with the sea', async ({ page }) => {
  await boot(page);
  const meshes = await page.evaluate(() => window.__layjou!.meshes!());
  const water = meshes.find((m) => m.name.startsWith('water-') && m.material === 'world-water')!;
  const [minX = 0, , minZ = 0, maxX = 0, , maxZ = 0] = water.box;
  expect(maxX - minX).toBeCloseTo(maxZ - minZ, -1); // a disc, centered
  expect(meshes.some((m) => m.material === 'sky-dome')).toBe(true);
  // No geometry rises above the sky (the seabed mesh used to make a sand wall around the archipelago).
  for (const m of meshes.filter((x) => x.name.startsWith('terrain-'))) expect(m.box[4], m.name).toBeLessThan(40);
  const sky = await page.evaluate(() => window.__layjou!.sky!());
  expect(sky.horizon.every((c) => c >= 0 && c <= 1)).toBe(true);
});
