import { expect, test } from '@playwright/test';
import { boot } from './helpers';

test.describe('reasons to come back (0.19)', () => {
  test('the daily surprise is found by walking into it, once a day', async ({ page }) => {
    const errors = await boot(page);
    await page.locator('canvas').click();
    const spot = await page.evaluate(() => window.__layjou!.surprise!());
    expect(spot).not.toBeNull();
    await page.evaluate(([x, z]) => window.__layjou!.teleport!(x, z), [spot!.x, spot!.z] as const);
    await page.waitForFunction(() => window.__layjou!.events.some((e) => e.startsWith('surprise:')));
    expect(await page.evaluate(() => window.__layjou!.surprise!())).toBeNull();
    // Tomorrow there is another one, somewhere else.
    await page.evaluate(() => window.__layjou!.setDay!(2));
    await expect.poll(() => page.evaluate(() => window.__layjou!.surprise!())).not.toBeNull();
    const next = await page.evaluate(() => window.__layjou!.surprise!());
    expect(Math.hypot(next!.x - spot!.x, next!.z - spot!.z)).toBeGreaterThan(0.5);
    expect(errors).toEqual([]);
  });

  test('sticker book: the island is there from the start, a festival treat on day 1', async ({ page }) => {
    const errors = await boot(page);
    await page.locator('canvas').click();
    expect(await page.evaluate(() => window.__layjou!.stickers!())).toEqual(['place:beach']);
    expect(await page.evaluate(() => window.__layjou!.festival!())).toBe('spring:0');
    // Talking to LayJou on a festival day: a treat, once.
    const melo = (await page.evaluate(() => window.__layjou!.npcs!())).find((n) => n.id === 'melo')!;
    await page.evaluate(([x, z]) => {
      window.__layjou!.teleport!(x, z - 1);
      window.__layjou!.face!(x, z);
    }, [melo.x, melo.z] as const);
    await page.waitForFunction(() => window.__layjou!.focus!()?.kind === 'npc');
    await page.keyboard.press('KeyE');
    const box = page.locator('.lw-dialogue');
    await expect(box).toContainText(/fête du printemps|spring festival/);
    expect((await page.evaluate(() => window.__layjou!.inventory!())).slots.some((s) => s?.item === 'berry-scone')).toBe(true);
    await box.locator('[data-choice="bye"]').click();
    // The album shows the book, with the beach sticker earned.
    await page.locator('.lw-album-btn').click();
    await page.locator('.lw-album [data-tab="stickers"]').click();
    await expect(page.locator('.lw-album [data-sticker="place:beach"]')).not.toHaveClass(/unknown/);
    await expect(page.locator('.lw-album [data-sticker="fish:ribbon-fin"]')).toHaveClass(/unknown/);
    expect(errors).toEqual([]);
  });
});
