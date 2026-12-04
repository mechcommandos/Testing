import { expect, test, type Page } from '@playwright/test';
import { boot } from './helpers';

const ready = async (page: Page) => {
  await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
  await page.evaluate(() => window.__layjou!.skipEncounters!());
};

/** Stands in front of a target and waits until it is focused. */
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

test.describe('step 8: save, travel, park puzzle', () => {
  test('progress survives a reload, and an old v1 save is migrated', async ({ page }) => {
    const errors = await boot(page);
    await page.evaluate(() => {
      const l = window.__layjou!;
      l.give!('starfish', 4);
      l.teleport!(3, 3);
      l.setHour!(15);
    });
    expect(await page.evaluate(() => window.__layjou!.save!())).toBe(true);
    await page.reload();
    await ready(page);
    const after = await page.evaluate(() => ({ info: window.__layjou!.saveInfo, inv: window.__layjou!.inventory!(), p: window.__layjou!.player!(), w: window.__layjou!.world!() }));
    expect(after.info).toMatchObject({ loaded: true, migratedFrom: null });
    expect(after.inv.slots.some((s) => s?.item === 'starfish' && s.count >= 4)).toBe(true);
    expect(Math.hypot(after.p.x - 3, after.p.z - 3)).toBeLessThan(0.6);
    expect(after.w.hour).toBeGreaterThanOrEqual(15);

    // A version 1 file written by an older build: upgraded on load, then saved again as the current version.
    const v1 = await page.evaluate(() => {
      const s = window.__layjou!.snapshot!() as unknown as Record<string, unknown>;
      delete s.puzzles;
      return JSON.stringify({ ...s, version: 1 });
    });
    await page.evaluate((v) => localStorage.setItem('CapacitorStorage.layjou.save', v), v1);
    await page.reload();
    await ready(page);
    expect(await page.evaluate(() => window.__layjou!.saveInfo)).toMatchObject({ loaded: true, migratedFrom: 1 });
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('CapacitorStorage.layjou.save') ?? '{}').version)).toBe(4);

    // A broken import is refused without touching the save.
    expect(await page.evaluate(() => window.__layjou!.importSave!('{"version": 2, "nope": true}'))).toBe(false);
    expect(errors).toEqual([]);
  });

  test('travel from the beach sign to the park, repair a ride, and it stays repaired', async ({ page }) => {
    const errors = await boot(page);
    await page.locator('canvas').click();
    await approach(page, 'travel');
    await page.keyboard.press('KeyE');
    await expect(page.locator('.lw-travel')).toBeVisible();
    await expect(page.locator('.lw-travel [data-zone="beach"]')).toBeDisabled();
    // Travelling saves, then reloads the page: wait for the new page, not the old one.
    await Promise.all([page.waitForEvent('load', { timeout: 60_000 }), page.locator('.lw-travel [data-zone="park"]').click()]);
    await ready(page);
    expect((await page.evaluate(() => window.__layjou!.world!())).zone).toBe('park');
    expect((await page.evaluate(() => window.__layjou!.npcs!())).map((n) => n.id)).toEqual(['pibou']);

    await page.evaluate(() => {
      window.__layjou!.give!('crate', 2);
      window.__layjou!.give!('pebbles', 2);
    });
    await page.locator('canvas').click();
    await approach(page, 'ride:wheel');
    await page.keyboard.press('KeyE');
    await expect(page.locator('.lw-ride')).toBeVisible();
    await page.locator('.lw-ride [data-action="repair"]').click();
    await expect(page.locator('.lw-ride')).toBeHidden();
    await expect.poll(() => page.evaluate(() => window.__layjou!.events.includes('ride:wheel'))).toBe(true);
    const inv = await page.evaluate(() => window.__layjou!.inventory!());
    expect(inv.slots.some((s) => s?.item === 'crate')).toBe(false);

    // Leaving and coming back: the save keeps the zone and the repaired ride.
    await expect.poll(() => page.evaluate(() => window.__layjou!.events.some((e) => e.startsWith('save:auto')))).toBe(true);
    await page.reload();
    await ready(page);
    const snap = await page.evaluate(() => window.__layjou!.snapshot!());
    expect(snap.zone).toBe('park');
    expect(snap.puzzles.solved).toContain('park:wheel');
    expect(snap.puzzles.progress.park).toBe(1);
    expect(errors).toEqual([]);
  });

  test('new game starts in a new slot and keeps the old game', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => window.__layjou!.give!('starfish', 5));
    await page.evaluate(() => window.__layjou!.save!());
    await Promise.all([page.waitForEvent('load'), page.evaluate(() => void window.__layjou!.newGame!())]);
    await ready(page);
    expect(page.url()).not.toContain('newgame');
    const inv = await page.evaluate(() => window.__layjou!.inventory!());
    expect(inv.slots.some((s) => s?.item === 'starfish' && s.count >= 5)).toBe(false);
    // The first game is still there, in slot 1; the new one plays in slot 2 (no picker: it is a reload).
    expect(await page.evaluate(() => localStorage.getItem('CapacitorStorage.layjou.save'))).toContain('starfish');
    expect(await page.evaluate(() => window.__layjou!.slot!())).toBe('2');
    await expect(page.locator('.lw-saves')).toBeHidden();
  });
});
