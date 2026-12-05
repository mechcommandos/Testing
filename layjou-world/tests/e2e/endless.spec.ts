import { expect, test } from '@playwright/test';
import { boot, waitPlayer } from './helpers';

test.describe('endless play (1.2)', () => {
  test('request of the day: a friend asks, the child brings it, a thank-you present', async ({ page }) => {
    const errors = await boot(page);
    await page.locator('canvas').click();
    const requests = await page.evaluate(() => window.__layjou!.requests!());
    expect(requests).toHaveLength(3);
    const here = new Set((await page.evaluate(() => window.__layjou!.npcs!())).map((n) => n.id));
    const mine = requests.find((r) => here.has(r.npc))!;
    expect(mine, 'one of today\'s requests is on the starting island').toBeTruthy();
    // The tracker shows the three requests with a picture and a count.
    const row = page.locator(`.lw-quests [data-quest="request:${mine.npc}"]`);
    await expect(row).toContainText(`0/${mine.count}`);
    await expect(row.locator('img')).toHaveCount(1);
    await page.evaluate(([item, count]) => window.__layjou!.give!(item as string, count as number), [mine.item, mine.count] as const);
    await expect(row).toHaveClass(/ready/);
    // With the thing in the bag, the arrow shows who to bring it to.
    await expect.poll(() => page.evaluate(() => window.__layjou!.guide!()?.npc)).toBe(mine.npc);
    const npc = (await page.evaluate(() => window.__layjou!.npcs!())).find((n) => n.id === mine.npc)!;
    await page.evaluate(([x, z]) => {
      window.__layjou!.teleport!(x, z - 1);
      window.__layjou!.face!(x, z);
    }, [npc.x, npc.z] as const);
    await page.waitForFunction(() => window.__layjou!.focus!()?.kind === 'npc');
    await page.keyboard.press('KeyE');
    await expect(page.locator('.lw-dialogue')).toBeVisible();
    await page.waitForFunction((id) => window.__layjou!.events.includes(`request:done:${id}`), mine.npc);
    const inv = await page.evaluate(() => window.__layjou!.inventory!());
    expect(inv.slots.some((s) => s?.item === mine.reward)).toBe(true);
    expect(inv.slots.some((s) => s?.item === mine.item)).toBe(false);
    await expect(row).toHaveCount(0);
    expect((await page.evaluate(() => window.__layjou!.requests!())).find((r) => r.npc === mine.npc)!.done).toBe(true);
    // The first helping hand is a sticker.
    await expect.poll(() => page.evaluate(() => window.__layjou!.stickers!()), { timeout: 5000 }).toContain('helper:1');
    expect(errors).toEqual([]);
  });

  test('toys: the stones sing one after the other, the mushroom sends the child up', async ({ page }) => {
    const errors = await boot(page);
    await page.locator('canvas').click();
    const toys = await page.evaluate(() => window.__layjou!.toys!());
    expect(toys.stones.length).toBeGreaterThanOrEqual(2);
    expect(toys.mushroom).not.toBeNull();
    for (const [i, s] of toys.stones.entries()) {
      await page.evaluate(([x, z]) => window.__layjou!.teleport!(x, z), [s.x, s.z] as const);
      await page.waitForFunction((n) => window.__layjou!.events.includes(`stone:${n}`), i);
    }
    await expect.poll(() => page.evaluate(() => window.__layjou!.stickers!()), { timeout: 5000 }).toContain('play:stones');
    const m = toys.mushroom!;
    await page.evaluate(([x, z]) => window.__layjou!.teleport!(x, z), [m.x, m.z] as const);
    await page.waitForFunction(() => window.__layjou!.events.includes('mushroom:bounce'));
    // Much higher than a jump (about 1.2 m).
    await page.waitForFunction((y) => window.__layjou!.player!().y > y + 2.2, m.y, { timeout: 5000 });
    await waitPlayer(page, 'p.mode === "ground"');
    expect(errors).toEqual([]);
  });

  test('photo mode: pose, frame, picture; it is in the album after a reload', async ({ page }) => {
    const errors = await boot(page);
    await page.locator('canvas').click();
    // The mouse is captured by the game after the first click: the button is pressed from the page.
    await page.evaluate(() => (document.querySelector('.lw-camera') as HTMLElement).click());
    const photo = page.locator('.lw-photo');
    await expect(photo).toBeVisible();
    // The rest of the interface steps aside.
    await expect(page.locator('.lw-hotbar')).toBeHidden();
    await photo.locator('[data-photo-act="pose"]').click();
    await expect.poll(() => page.evaluate(() => window.__layjou!.gesture!())).toBeTruthy();
    await photo.locator('[data-photo-act="frame"]').click();
    await expect(photo.locator('.view')).toHaveAttribute('data-frame', 'stars');
    await photo.locator('[data-photo-act="shoot"]').click();
    await expect.poll(() => page.evaluate(() => window.__layjou!.photos!())).toBe(1);
    await photo.locator('[data-photo-act="close"]').click();
    await expect(photo).toBeHidden();
    await expect(page.locator('.lw-hotbar')).toBeVisible();
    await page.evaluate(() => (document.querySelector('.lw-album-btn') as HTMLElement).click());
    await page.locator('.lw-album [data-tab="photos"]').click();
    const shot = page.locator('.lw-album [data-photo] img');
    await expect(shot).toHaveCount(1);
    // A real picture, not an empty one.
    expect(await shot.evaluate((img: HTMLImageElement) => img.src.length)).toBeGreaterThan(3000);
    await page.locator('.lw-album [data-tab="stickers"]').click();
    await expect(page.locator('.lw-album [data-page]').first()).toBeVisible();
    await expect(page.locator('.lw-album [data-sticker="play:photo"]')).not.toHaveClass(/unknown/);
    await page.evaluate(() => window.__layjou!.save!());
    await page.reload();
    await page.waitForFunction(() => window.__layjou?.ready);
    await expect.poll(() => page.evaluate(() => window.__layjou!.photos!())).toBe(1);
    expect(errors).toEqual([]);
  });
});
