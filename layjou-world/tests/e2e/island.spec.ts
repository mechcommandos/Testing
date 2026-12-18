import { expect, test, type Page } from '@playwright/test';

/** Waits for the game, and skips the encounters so nothing talks to the player. */
const ready = async (page: Page) => {
  await page.waitForFunction(() => window.__layjou?.ready || window.__layjou?.error, null, { timeout: 100_000 });
  expect(await page.evaluate(() => window.__layjou?.error)).toBeUndefined();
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

/** The park with every ride already repaired (the repair itself is tested in story.spec.ts and progress.spec.ts). */
async function repairedPark(page: Page, query = 'hour=11&weather=clear') {
  await page.goto(`/?zone=park&${query}`);
  await ready(page);
  const save = await page.evaluate(() => window.__layjou!.snapshot!());
  save.puzzles.solved = ['park:wheel', 'park:carousel', 'park:balloon', 'park:booth', 'park:sign', 'park:fence', 'park:spinner', 'park'];
  await page.evaluate((s) => window.__layjou!.importSave!(JSON.stringify(s)), save);
  await ready(page);
}

test.describe('1.10: islands', () => {
  test('the travel panel shows a round photo of each island', async ({ page }) => {
    await page.goto('/');
    await ready(page);
    await page.locator('canvas').click();
    await approach(page, 'travel');
    await page.keyboard.press('KeyE');
    await expect(page.locator('.lw-travel')).toBeVisible();
    const buttons = page.locator('.lw-travel [data-zone]');
    await expect(buttons).toHaveCount(5);
    const zones = await buttons.evaluateAll((all) => all.map((b) => (b as HTMLElement).dataset.zone));
    expect(zones).toEqual(['beach', 'forest', 'mountain', 'park', 'festival']);
    for (const zone of zones) {
      const b = page.locator(`.lw-travel [data-zone="${zone}"]`);
      const pic = b.locator('.pic');
      const box = (await pic.boundingBox())!;
      // A circle: square, round on the four corners, big enough for a small finger.
      expect(Math.abs(box.width - box.height), zone).toBeLessThan(1);
      expect(box.width, zone).toBeGreaterThanOrEqual(56);
      expect(await pic.evaluate((e) => getComputedStyle(e).borderRadius), zone).toBe('50%');
      // The photo is really there (loaded, not a broken picture).
      await expect.poll(() => b.locator('img').evaluate((i) => (i as HTMLImageElement).naturalWidth), { message: zone }).toBeGreaterThan(100);
      // Its name is written under it.
      await expect(b.locator('.name')).not.toBeEmpty();
    }
    // The island we stand on is shown, with a pin, and cannot be chosen.
    await expect(page.locator('.lw-travel [data-zone="beach"]')).toBeDisabled();
    await expect(page.locator('.lw-travel [data-zone="beach"] .here')).toBeVisible();
    await expect(page.locator('.lw-travel [data-zone="forest"] .here')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.locator('.lw-travel')).toBeHidden();
  });

  for (const [zone, index] of [['forest', 24], ['mountain', 11]] as const) {
    test(`a wooden crate lies on the ${zone} island and goes into the bag`, async ({ page }) => {
      await page.goto(`/?zone=${zone}&hour=11&weather=clear`);
      await ready(page);
      await page.locator('canvas').click();
      const crates = async () => (await page.evaluate(() => window.__layjou!.inventory!())).slots.reduce((n, s) => n + (s?.item === 'crate' ? s.count : 0), 0);
      const before = await crates();
      await approach(page, `pickup:${zone}:${index}`);
      await page.keyboard.press('KeyE');
      await expect.poll(crates).toBe(before + 1);
      // It was a crate of the island, not a bridge pickup: it is gone from the ground.
      expect((await page.evaluate(() => window.__layjou!.targets!())).some((t) => t.id === `pickup:${zone}:${index}` && t.enabled)).toBe(false);
    });
  }

  test('the repaired Ferris wheel turns by itself, lights up at night, and carries the rider in a car', async ({ page }) => {
    test.setTimeout(150_000);
    await repairedPark(page);
    const wheel = () => page.evaluate(() => window.__layjou!.wheel!());
    const first = (await wheel())!;
    expect(first.restored).toBe(true);
    expect(first.glow).toBe(0);
    // It turns slowly on its own.
    await expect.poll(async () => Math.abs((await wheel())!.angle - first.angle), { timeout: 30_000 }).toBeGreaterThan(0.03);

    await page.locator('canvas').click();
    await approach(page, 'ride:wheel');
    const before = await page.evaluate(() => window.__layjou!.player!());
    await page.keyboard.press('KeyE');
    await expect.poll(() => page.evaluate(() => window.__layjou!.riding!())).toBe('wheel');
    expect((await wheel())!.riding).toBe(true);
    // Up in the air in a car, then a jump gets off and the wheel is free again.
    await expect.poll(async () => (await page.evaluate(() => window.__layjou!.player!())).y, { timeout: 60_000 }).toBeGreaterThan(before.y + 2);
    await page.keyboard.press('Space');
    await expect.poll(() => page.evaluate(() => window.__layjou!.riding!())).toBeNull();
    expect((await wheel())!.riding).toBe(false);
    const after = await page.evaluate(() => window.__layjou!.player!());
    expect(Math.abs(after.y - before.y)).toBeLessThan(0.6);
  });

  test('the Ferris wheel bulbs are lit at night', async ({ page }) => {
    await repairedPark(page, 'hour=22&weather=clear');
    expect((await page.evaluate(() => window.__layjou!.wheel!()))!.glow).toBe(1);
  });

  test('the broken wheel does not turn and has no light', async ({ page }) => {
    await page.goto('/?zone=park&hour=22&weather=clear');
    await ready(page);
    const a = (await page.evaluate(() => window.__layjou!.wheel!()))!;
    expect(a.restored).toBe(false);
    await page.waitForTimeout(2500);
    const b = (await page.evaluate(() => window.__layjou!.wheel!()))!;
    expect(b.angle).toBe(a.angle);
  });

  test('the balloon rises into the sky with the rider, tied to the ground by its rope, and comes back', async ({ page }) => {
    // Software rendering runs at a few frames a second and the game clock is capped per frame: a 16 s ride takes a while.
    test.setTimeout(180_000);
    await repairedPark(page);
    await page.locator('canvas').click();
    const rest = (await page.evaluate(() => window.__layjou!.balloon!()))!;
    expect(rest.scale).toBeGreaterThan(1.3);
    await approach(page, 'ride:balloon');
    const before = await page.evaluate(() => window.__layjou!.player!());
    await page.keyboard.press('KeyE');
    await expect.poll(() => page.evaluate(() => window.__layjou!.riding!())).toBe('balloon');
    // The whole balloon climbs, and so does the rider; the rope grows to follow, still tied to the same stake.
    await expect.poll(async () => (await page.evaluate(() => window.__layjou!.balloon!()))!.lift, { timeout: 90_000 }).toBeGreaterThan(8);
    const up = (await page.evaluate(() => window.__layjou!.balloon!()))!;
    expect(up.rope).toBeGreaterThan(up.lift);
    expect(up.rope).toBeLessThan(up.lift + 4);
    const rider = await page.evaluate(() => window.__layjou!.player!());
    expect(rider.y).toBeGreaterThan(before.y + 6);
    // A jump brings it back down gently to where it was.
    await page.keyboard.press('Space');
    await expect.poll(() => page.evaluate(() => window.__layjou!.riding!()), { timeout: 40_000 }).toBeNull();
    const down = (await page.evaluate(() => window.__layjou!.balloon!()))!;
    expect(down.y).toBeCloseTo(rest.y, 3);
    expect(down.rope).toBeCloseTo(rest.rope, 1);
    const after = await page.evaluate(() => window.__layjou!.player!());
    expect(Math.abs(after.y - before.y)).toBeLessThan(0.6);
  });
});
