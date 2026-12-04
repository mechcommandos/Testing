import { expect, test, type Page } from '@playwright/test';
import { boot } from './helpers';

const ready = async (page: Page) => {
  await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
  await page.evaluate(() => window.__layjou!.skipEncounters!());
};

async function approach(page: Page, id: string) {
  const t = (await page.evaluate(() => window.__layjou!.targets!())).find((x) => x.id === id)!;
  expect(t, id).toBeDefined();
  await page.evaluate(([x, z]) => {
    const l = window.__layjou!;
    l.teleport!(x, z - 1.4);
    l.face!(x, z);
  }, [t.x, t.z] as const);
  await page.waitForFunction((tid) => window.__layjou!.focus!()?.id === tid, id, { timeout: 15_000 });
}

test.describe('content (0.18)', () => {
  test('a finished quest leads to the next one, with a picture in the tracker', async ({ page }) => {
    const errors = await boot(page, { encounters: true });
    await page.locator('canvas').click();
    const melo = (await page.evaluate(() => window.__layjou!.npcs!())).find((n) => n.id === 'melo')!;
    await page.evaluate(([x, z]) => window.__layjou!.teleport!(x + 1, z + 1), [melo.x, melo.z] as const);
    const box = page.locator('.lw-dialogue');
    await expect(box).toBeVisible();
    await page.evaluate(() => window.__layjou!.give!('shell', 3));
    await box.locator('[data-choice="bye"]').click();
    await page.evaluate(([x, z]) => {
      window.__layjou!.teleport!(x, z - 1);
      window.__layjou!.face!(x, z);
    }, [melo.x, melo.z] as const);
    await page.waitForFunction(() => window.__layjou!.focus!()?.kind === 'npc');
    await page.keyboard.press('KeyE');
    await box.locator('[data-choice="give"]').click();
    await box.locator('[data-choice="next"]').click();
    // The chain goes on: LayJou asks for pebbles.
    await expect(box).toContainText(/galets|pebbles/);
    expect((await page.evaluate(() => window.__layjou!.quests!())).active).toEqual(['melo-pebbles']);
    const row = page.locator('.lw-quests [data-quest="melo-pebbles"]');
    await expect(row).toContainText('0/2');
    await expect(row.locator('img')).toHaveCount(1);
    await page.evaluate(() => window.__layjou!.give!('pebbles', 2));
    await expect(row).toHaveClass(/ready/);
    await box.locator('[data-choice="bye"]').click();
    expect(errors).toEqual([]);
  });

  test('species follow the island and the season; the oven bakes', async ({ page }) => {
    await page.goto('/?zone=beach&season=winter');
    await ready(page);
    const winter = await page.evaluate(() => window.__layjou!.species!());
    expect(winter.fish).toContain('moon-minnow');
    expect(winter.fish).not.toContain('coral-skipper');
    await page.goto('/?zone=beach&season=summer');
    await ready(page);
    const summer = await page.evaluate(() => window.__layjou!.species!());
    expect(summer.fish).toContain('coral-skipper');
    expect(summer.fish).not.toContain('moon-minnow');
    expect(summer.bugs).toContain('lemon-wing');
    // The workshop now has an oven: its recipes are listed with the others.
    await page.locator('canvas').click();
    await approach(page, 'station:workshop');
    await page.keyboard.press('KeyE');
    await expect(page.locator('.lw-craft [data-recipe="bake-honey-cake"]')).toBeVisible();
  });

  test('the watering can makes a dug vegetable plot grow back', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/?zone=forest');
    await ready(page);
    const g = (await page.evaluate(() => window.__layjou!.gardens!()))[0]!;
    await page.locator('canvas').click();
    await page.evaluate(() => window.__layjou!.equip!('tool-shovel'));
    await page.evaluate(([x, z, r]) => {
      window.__layjou!.teleport!(x - (r - 0.3), z);
      window.__layjou!.face!(x, z);
    }, [g.x, g.z, g.radius] as const);
    await page.keyboard.press('KeyF');
    await page.waitForFunction(() => window.__layjou!.events.some((e) => e.startsWith('collected:')));
    await page.evaluate(() => window.__layjou!.equip!('tool-watering-can'));
    await page.keyboard.press('KeyF');
    await page.waitForFunction(() => window.__layjou!.events.some((e) => e.startsWith('watered:')));
    expect((await page.evaluate(() => window.__layjou!.events)).find((e) => e.startsWith('watered:'))).toBe('watered:1');
    expect(errors).toEqual([]);
  });

  test('a repaired ride takes the player for a turn', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/?zone=park');
    await ready(page);
    await page.evaluate(() => {
      window.__layjou!.give!('crate', 2);
      window.__layjou!.give!('pebbles', 2);
    });
    await page.locator('canvas').click();
    await approach(page, 'ride:wheel');
    await page.keyboard.press('KeyE');
    await page.locator('.lw-ride [data-action="repair"]').click();
    await expect.poll(() => page.evaluate(() => window.__layjou!.events.includes('ride:wheel'))).toBe(true);
    const before = await page.evaluate(() => window.__layjou!.player!());
    await approach(page, 'ride:wheel');
    await page.keyboard.press('KeyE');
    await expect.poll(() => page.evaluate(() => window.__layjou!.riding!())).toBe('wheel');
    // Up in the air on the wheel, then a jump gets off, back where the ride started.
    await expect.poll(async () => (await page.evaluate(() => window.__layjou!.player!())).y, { timeout: 10_000 }).toBeGreaterThan(before.y + 1.5);
    await page.keyboard.press('Space');
    await expect.poll(() => page.evaluate(() => window.__layjou!.riding!())).toBeNull();
    const after = await page.evaluate(() => window.__layjou!.player!());
    expect(Math.abs(after.y - before.y)).toBeLessThan(0.6);
    expect(errors).toEqual([]);
  });
});
