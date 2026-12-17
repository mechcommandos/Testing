import { expect, test, type Page } from '@playwright/test';
import { boot } from './helpers';

const inv = (page: Page) => page.evaluate(() => window.__layjou!.inventory!());
const has = async (page: Page, item: string) => (await inv(page)).slots.some((s) => s?.item === item);

test.describe('step 6: fishing, cooking, album', () => {
  test('cast toward deep water, wait for the bite, pull, and the fish goes to the album', async ({ page }) => {
    const errors = await boot(page);
    await page.locator('canvas').click();
    // Find a shore point with deep water 6 m ahead (rod range), walking out from the island centre.
    const spot = await page.evaluate(() => {
      const l = window.__layjou!;
      for (let a = 0; a < Math.PI * 2; a += 0.2) {
        const dx = Math.sin(a);
        const dz = Math.cos(a);
        for (let r = 4; r < 60; r += 0.5) {
          const x = dx * r;
          const z = dz * r;
          if (l.ground!(x, z) < l.waterLevel! + 0.1) {
            // Stand on dry sand just before the shoreline.
            let back = 0.5;
            while (l.ground!(x - dx * back, z - dz * back) < l.waterLevel! + 0.05 && back < 4) back += 0.25;
            const fx2 = x - dx * back + dx * 5.5;
            const fz2 = z - dz * back + dz * 5.5;
            if (l.ground!(fx2, fz2) < l.waterLevel! - 0.8) return { x: x - dx * back, z: z - dz * back, yaw: a };
            break;
          }
        }
      }
      return null;
    });
    expect(spot).not.toBeNull();
    await page.evaluate((s) => {
      const l = window.__layjou!;
      l.teleport!(s.x, s.z);
      l.face!(s.x + Math.sin(s.yaw), s.z + Math.cos(s.yaw));
      l.equip!('tool-rod');
      l.fishingSpeed!(20);
    }, spot!);
    await page.waitForTimeout(600);
    expect((await page.evaluate(() => window.__layjou!.player!())).mode).toBe('ground');
    await page.keyboard.press('KeyF');
    await expect.poll(() => page.evaluate(() => window.__layjou!.fishing!().phase)).toMatch(/waiting|nibble/);
    await page.waitForFunction(() => window.__layjou!.fishing!().phase === 'bite', null, { timeout: 15_000, polling: 30 });
    await expect(page.locator('.lw-bite')).toBeVisible();
    await page.keyboard.press('KeyF');
    await expect.poll(() => page.evaluate(() => window.__layjou!.fishing!().phase)).toBe('idle');
    const album = (await page.evaluate(() => window.__layjou!.album!())) as { fish: Record<string, { bestCm: number }> };
    const caught = Object.keys(album.fish);
    expect(caught).toHaveLength(1);
    expect(await has(page, caught[0]!)).toBe(true);

    await page.evaluate(() => document.exitPointerLock());
    await page.locator('.lw-album-btn').click();
    await expect(page.locator(`.lw-album [data-entry="${caught[0]}"]`)).not.toHaveClass(/unknown/);
    await expect(page.locator('.lw-album .cell.unknown')).toHaveCount(5);
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('cook a tomato soup with the timing mini-game', async ({ page }) => {
    await boot(page);
    await page.locator('canvas').click();
    await page.evaluate(() => {
      window.__layjou!.give!('apricot', 1);
      window.__layjou!.give!('turnip', 1);
      const b = window.__layjou!.boxes!().find((x) => x.id === 'workshop')!;
      const cx = (b.minX + b.maxX) / 2;
      window.__layjou!.teleport!(cx, b.maxZ + 0.8);
      window.__layjou!.face!(cx, (b.minZ + b.maxZ) / 2);
    });
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    await page.locator('.lw-craft [data-recipe="cook-tomato-soup"]').click();
    await expect(page.locator('.lw-cook')).toBeVisible();
    for (let round = 0; round < 3; round++) {
      // The key is pressed inside the page, in the very frame the cursor is seen in the zone: on a busy
      // machine a press sent by the test runner arrives several frames late, after the cursor has left.
      await page.evaluate(
        () =>
          new Promise<void>((resolve, reject) => {
            const until = performance.now() + 10_000;
            const tick = () => {
              const c = window.__layjou!.cooking!();
              if (c && c.cursor > c.zone.start + 0.03 && c.cursor < c.zone.end - 0.03) {
                document.querySelector('.lw-cook')!.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true, cancelable: true }));
                return resolve();
              }
              if (performance.now() > until) return reject(new Error('the cursor was never seen in the zone'));
              requestAnimationFrame(tick);
            };
            tick();
          }),
      );
    }
    await page.locator('.lw-cook [data-choice="serve"]').click();
    await expect(page.locator('.lw-cook')).toBeHidden();
    expect(await has(page, 'tomato-soup')).toBe(true);
    const album = (await page.evaluate(() => window.__layjou!.album!())) as { dishes: Record<string, { bestStars: number }> };
    expect(album.dishes['tomato-soup']!.bestStars).toBeGreaterThanOrEqual(2);
  });
});
