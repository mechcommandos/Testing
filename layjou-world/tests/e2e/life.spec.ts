import { expect, test, type Page } from '@playwright/test';
import { boot } from './helpers';

const life = (page: Page) => page.evaluate(() => window.__layjou!.life!());

test.describe('v2 step 8b: NPC routines, cabin visitors, seasons', () => {
  test('LayJou strolls around the spot by day and goes back to it at night', async ({ page }) => {
    const errors = await boot(page);
    const melo = (await life(page)).npcs.find((n) => n.id === 'melo')!;
    // Far from the player (who would make her stop), at mid-morning.
    await page.evaluate(([x, z]) => {
      window.__layjou!.teleport!(x + 9, z + 9);
      window.__layjou!.setHour!(10);
    }, [melo.home.x, melo.home.z] as const);
    await expect
      .poll(async () => {
        const m = (await life(page)).npcs.find((n) => n.id === 'melo')!;
        return Math.hypot(m.x - m.home.x, m.z - m.home.z);
      }, { timeout: 30_000 })
      .toBeGreaterThan(0.5);
    // Her talk bubble follows her.
    const m = (await life(page)).npcs.find((n) => n.id === 'melo')!;
    const target = (await page.evaluate(() => window.__layjou!.targets!())).find((t) => t.id === 'npc:melo')!;
    expect(Math.hypot(target.x - m.x, target.z - m.z)).toBeLessThan(0.3);

    await page.evaluate(() => window.__layjou!.setHour!(22));
    await expect
      .poll(async () => {
        const n = (await life(page)).npcs.find((x) => x.id === 'melo')!;
        return Math.hypot(n.x - n.home.x, n.z - n.home.z) + (n.moving ? 1 : 0);
      }, { timeout: 30_000 })
      .toBeLessThan(0.01);
    expect(errors).toEqual([]);
  });

  test('a friend visits the furnished cabin, waits by the door, and looks inside while decorating', async ({ page }) => {
    const errors = await boot(page);
    const save = await page.evaluate(() => window.__layjou!.snapshot!());
    save.friendship.points = { orlune: 25 };
    save.clock = { day: 2, hour: 10 };
    save.layout = {
      cabin: save.layout?.cabin ?? 'layjou-home',
      items: [
        { uid: 1, furniture: 'tea-table', variant: 0, x: -1, z: -1, rot: 0 },
        { uid: 2, furniture: 'daybed', variant: 0, x: 1, z: -1, rot: 0 },
        { uid: 3, furniture: 'cot', variant: 1, x: 1, z: 1, rot: 0 },
      ],
      nextUid: 4,
    };
    // The import reloads the page: wait for that reload, and accept that it cuts the call short.
    await Promise.all([page.waitForEvent('load'), page.evaluate((s) => window.__layjou!.importSave!(JSON.stringify(s)), save).catch(() => undefined)]);
    await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
    await page.evaluate(() => window.__layjou!.skipEncounters!());
    await expect.poll(async () => (await life(page)).visitor).toBe('orlune');
    await expect.poll(async () => (await life(page)).visitorShown).toBe(true);
    const npc = (await page.evaluate(() => window.__layjou!.targets!())).find((t) => t.id === 'npc:orlune')!;
    expect(npc).toBeDefined();
    // Walking up to the visitor: a toast says who came, and the visitor can be talked to.
    await page.evaluate(([x, z]) => {
      window.__layjou!.teleport!(x, z - 1);
      window.__layjou!.face!(x, z);
    }, [npc.x, npc.z] as const);
    await expect(page.locator('.lw-toast', { hasText: /Orlune/ })).toBeVisible();
    await page.waitForFunction(() => window.__layjou!.focus!()?.id === 'npc:orlune');
    await page.keyboard.press('KeyE');
    await expect(page.locator('.lw-dialogue')).toBeVisible();
    await page.keyboard.press('Escape');

    // Decorating: the visitor stands inside the cabin, on a free cell.
    await page.evaluate(() => window.__layjou!.enterDecor!());
    const home = (await page.evaluate(() => window.__layjou!.boxes!())).find((b) => b.id === 'home')!;
    await expect
      .poll(async () => {
        const v = (await page.evaluate(() => window.__layjou!.npcs!())).find((n) => n.id === 'orlune')!;
        return v.x > home.minX && v.x < home.maxX && v.z > home.minZ && v.z < home.maxZ;
      })
      .toBe(true);
    await page.evaluate(() => window.__layjou!.decorTool!('done'));

    // After visiting hours, the visitor goes home.
    await page.evaluate(() => window.__layjou!.setHour!(19));
    await expect.poll(async () => (await life(page)).visitorShown).toBe(false);
    expect(errors).toEqual([]);
  });

  test('seasons follow the day: autumn leaves, then winter snow instead of rain', async ({ page }) => {
    const errors = await boot(page);
    expect((await life(page)).season).toBe('spring');
    await page.evaluate(() => window.__layjou!.setDay!(7));
    await expect.poll(async () => (await life(page)).season).toBe('autumn');
    // Two messages that day: the new season, and its festival (0.19).
    await expect(page.locator('.lw-toast', { hasText: /automne|autumn/i }).first()).toBeVisible();
    await expect(page.locator('.lw-toast', { hasText: /fête de l.automne|autumn festival/i })).toBeVisible();
    await page.evaluate(() => {
      window.__layjou!.setDay!(10);
      window.__layjou!.setWeather!('rain');
    });
    await expect.poll(async () => (await life(page)).season).toBe('winter');
    await expect.poll(async () => (await life(page)).snowing, { timeout: 15_000 }).toBe(true);
    expect(errors).toEqual([]);
  });
});
