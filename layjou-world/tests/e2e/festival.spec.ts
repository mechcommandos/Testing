import { expect, test, type Page } from '@playwright/test';
import { events } from './helpers';

async function bootFestival(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/?zone=festival&hour=11&weather=clear');
  await page.waitForFunction(() => window.__layjou?.ready || window.__layjou?.error, null, { timeout: 80_000 });
  expect(await page.evaluate(() => window.__layjou?.error)).toBeUndefined();
  await page.evaluate(() => window.__layjou!.skipEncounters!());
  return errors;
}

const party = (page: Page) => page.evaluate(() => window.__layjou!.party!()!);
const goTo = (page: Page, x: number, z: number) => page.evaluate(([px, pz]) => window.__layjou!.teleport!(px!, pz!), [x, z]);
const waitEvent = (page: Page, name: string, timeout = 10_000) => page.waitForFunction((n) => window.__layjou!.events.includes(n), name, { timeout });

test.describe('festival island (1.4)', () => {
  test('the island: a bridge from the beach, Pibou at the stand, ten guests, nothing missing', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => window.__layjou?.ready || window.__layjou?.error, null, { timeout: 80_000 });
    const bridges = await page.evaluate(() => window.__layjou!.bridges!());
    const toParty = bridges.find((b) => [b.a, b.b].includes('festival'));
    expect(toParty, 'a bridge joins the beach and the festival island').toBeTruthy();
    expect([toParty!.a, toParty!.b].sort()).toEqual(['beach', 'festival']);
    expect(toParty!.walkable).toBe(true);
    // The forest and the park are still on the other sides of the beach.
    expect(bridges.filter((b) => [b.a, b.b].includes('beach')).flatMap((b) => [b.a, b.b]).filter((z) => z !== 'beach').sort()).toEqual(['festival', 'forest', 'park']);

    const errors = await bootFestival(page);
    expect((await page.evaluate(() => window.__layjou!.world!())).zone).toBe('festival');
    // No model or texture of the island is missing (animation clips the rigs never had are listed with a #).
    expect((await page.evaluate(() => window.__layjou!.missing)).filter((m) => !m.includes('#'))).toEqual([]);
    expect(await page.evaluate(() => window.__layjou!.dataIssues)).toBe(0);
    const p = await party(page);
    expect(p.guests).toHaveLength(10);
    expect(p.game).toBeNull();
    // 1.6: the characters near the camera have an outline, never more than the preset allows.
    await expect.poll(() => page.evaluate(() => window.__layjou!.ink!().outlined), { timeout: 5000 }).toBeGreaterThan(0);
    const ink = await page.evaluate(() => window.__layjou!.ink!());
    expect(ink.outlined).toBeLessThanOrEqual(12);
    // The player and the ten guests are outlined, the faces are not (their small parts are skipped).
    expect(new Set(ink.parts.filter((x) => x.inked).map((x) => x.root)).size).toBeGreaterThanOrEqual(11);
    // Guests are solid like the other characters: one collider each, where the guest stands.
    const bodies = await page.evaluate(() => window.__layjou!.guestCircles!());
    expect(bodies).toHaveLength(10);
    for (const b of bodies) {
      expect(b.radius).toBeGreaterThan(0.2);
      expect(p.guests.some((g) => Math.hypot(g.x - b.x, g.z - b.z) < 0.5)).toBe(true);
    }
    // Dropped inside a guest, the player is pushed out instead of standing in it.
    const body = bodies[0]!;
    await goTo(page, body.x + 0.05, body.z);
    await expect
      .poll(async () => {
        const at = await page.evaluate(() => window.__layjou!.player!());
        const now = (await page.evaluate(() => window.__layjou!.guestCircles!()))[0]!;
        return Math.hypot(at.x - now.x, at.z - now.z) - now.radius;
      }, { timeout: 8000 })
      .toBeGreaterThan(0.2);
    expect((await page.evaluate(() => window.__layjou!.npcs!())).map((n) => n.id)).toEqual(['pibou']);
    // The way back is a bridge too.
    const back = (await page.evaluate(() => window.__layjou!.bridges!())).filter((b) => [b.a, b.b].includes('festival'));
    expect(back).toHaveLength(1);
    expect(back[0]!.walkable).toBe(true);
    // The arrow shows the stand; talking to Pibou opens the four games.
    await expect.poll(() => page.evaluate(() => window.__layjou!.guide!()?.npc)).toBe('pibou');
    await page.locator('canvas').click();
    await page.evaluate(() => {
      window.__layjou!.teleport!(0, -1.6);
      window.__layjou!.face!(0, -4);
    });
    await page.waitForFunction(() => window.__layjou!.focus!()?.kind === 'npc');
    await page.keyboard.press('KeyE');
    const menu = page.locator('.lw-party');
    await expect(menu).toBeVisible();
    await expect(menu.locator('[data-game]')).toHaveCount(4);
    await menu.locator('[data-game="drinks"]').click();
    await expect(menu).toBeHidden();
    await expect(page.locator('.lw-partyhud')).toHaveAttribute('data-game', 'drinks');
    await expect(page.locator('.lw-partyhud .count')).toHaveText('0/10');
    // The rule is said aloud.
    await expect.poll(() => page.evaluate(() => window.__layjou!.narration!()), { timeout: 8000 }).toMatch(/colour|couleur/);
    // The way out: everybody goes home, nothing is won.
    await page.locator('.lw-partyhud [data-party-quit]').click();
    await expect(page.locator('.lw-partyhud')).toBeHidden();
    expect((await party(page)).game).toBeNull();
    expect(errors).toEqual([]);
  });

  test('tea party: the right colour for each guest, a wrong one costs nothing, a prize at the end', async ({ page }) => {
    const errors = await bootFestival(page);
    await page.locator('canvas').click();
    await page.evaluate(() => window.__layjou!.partyStart!('drinks'));
    const crates = (await page.evaluate(() => window.__layjou!.partyCrates!()))!;
    let p = await party(page);
    expect(new Set(p.guests.map((g) => g.wish)).size).toBe(3);
    const fill = async (drink: string) => {
      // Leave the crate first, so walking up to it counts as a new visit.
      await goTo(page, 9, 9);
      await page.waitForTimeout(150);
      await goTo(page, crates[drink]![0]!, crates[drink]![2]! + 1.2);
      await page.waitForFunction((d) => window.__layjou!.party!()!.tray.drink === d && window.__layjou!.party!()!.tray.left === 3, drink);
    };
    // A wrong colour: the guest waits, the tray stays full.
    const first = p.guests[0]!;
    const wrong = ['berry', 'mint', 'citrus'].find((d) => d !== first.wish)!;
    await fill(wrong);
    await goTo(page, first.x + 1, first.z);
    await waitEvent(page, `party:wrong:${first.id}`);
    p = await party(page);
    expect(p.tray).toEqual({ drink: wrong, left: 3 });
    expect(p.done).toBe(0);
    await expect(page.locator('.lw-partyhud .tray')).toHaveAttribute('data-left', '3');
    // Then everybody gets their colour, three glasses per trip.
    for (const drink of ['berry', 'mint', 'citrus']) {
      const mine = p.guests.filter((g) => g.wish === drink);
      for (let i = 0; i < mine.length; i++) {
        if (i % 3 === 0) await fill(drink);
        await goTo(page, mine[i]!.x + 1, mine[i]!.z);
        await waitEvent(page, `party:served:${mine[i]!.id}`);
      }
    }
    await waitEvent(page, 'party:win:drinks');
    await expect(page.locator('.lw-partyhud')).toBeHidden();
    const inv = await page.evaluate(() => window.__layjou!.inventory!());
    expect(inv.slots.filter(Boolean).length).toBeGreaterThan(0);
    await expect.poll(() => page.evaluate(() => window.__layjou!.stickers!()), { timeout: 5000 }).toContain('party:drinks');
    expect(errors).toEqual([]);
  });

  test('hide and seek, then the conga line to the dance floor', async ({ page }) => {
    const errors = await bootFestival(page);
    await page.locator('canvas').click();
    await page.evaluate(() => window.__layjou!.partyStart!('hide'));
    let p = await party(page);
    const hidden = p.guests.filter((g) => g.state === 'hidden');
    expect(hidden).toHaveLength(6);
    expect(p.total).toBe(6);
    // Nobody hides in the water or on somebody else.
    for (const [i, a] of hidden.entries()) for (const b of hidden.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1.5);
    for (const g of hidden) {
      await goTo(page, g.x + 1.2, g.z);
      await waitEvent(page, `party:found:${g.id}`);
    }
    await waitEvent(page, 'party:win:hide');

    await page.evaluate(() => window.__layjou!.partyStart!('conga'));
    p = await party(page);
    expect(p.floorOpen).toBe(false);
    for (const g of p.guests) {
      await goTo(page, g.x + 1, g.z);
      await waitEvent(page, `party:join:${g.id}`);
    }
    // In the line, guests follow the player without blocking the way.
    expect((await page.evaluate(() => window.__layjou!.guestCircles!())).every((b) => b.radius === 0)).toBe(true);
    await page.waitForFunction(() => window.__layjou!.party!()!.floorOpen);
    p = await party(page);
    expect(p.guests.every((g) => g.state === 'line')).toBe(true);
    await goTo(page, 0, 3.5);
    await waitEvent(page, 'party:win:conga');
    const got = await page.evaluate(() => window.__layjou!.stickers!());
    expect(got).toEqual(expect.arrayContaining(['party:hide', 'party:conga']));
    expect((await events(page)).filter((e) => e.startsWith('party:win')).length).toBe(2);
    expect(errors).toEqual([]);
  });

  test('four floodlights: off by day, on one after the other at night, lighting the dance floor', async ({ page }) => {
    const errors = await bootFestival(page);
    const lights = () => page.evaluate(() => window.__layjou!.floodlights!()!);
    const day = await lights();
    expect(day.colliders).toBe(4);
    expect(day.power).toEqual([0, 0, 0, 0]);
    await page.evaluate(() => window.__layjou!.setHour!(22));
    await expect.poll(async () => (await lights()).power.every((p) => p === 1), { timeout: 20_000 }).toBe(true);
    const night = await lights();
    expect(night.pools.every((p) => p.strength > 0)).toBe(true);
    await page.evaluate(() => window.__layjou!.setHour!(11));
    await expect.poll(async () => (await lights()).power.every((p) => p === 0), { timeout: 20_000 }).toBe(true);
    expect(errors).toEqual([]);
  });

  test('bubbles: twelve to pop; the prize of the day is given once', async ({ page }) => {
    // Two whole rounds of chasing: slow under a parallel run.
    test.setTimeout(240_000);
    const errors = await bootFestival(page);
    await page.locator('canvas').click();
    // Day 2: an ordinary day (on the first day of a season the season's treat comes with the prize).
    await page.evaluate(() => window.__layjou!.setDay!(2));
    const count = async () => (await page.evaluate(() => window.__layjou!.inventory!())).slots.reduce((n, s) => n + (s?.count ?? 0), 0);
    const before = await count();
    const play = async () => {
      await page.evaluate(() => window.__layjou!.partyStart!('bubbles'));
      for (let i = 0; i < 120; i++) {
        const p = await party(page);
        if (p.game !== 'bubbles') break;
        const b = [...p.bubbles].sort((x, y) => x.y - y.y)[0];
        if (b) {
          await goTo(page, b.x, b.z);
          await page.keyboard.press('Space');
        }
        await page.waitForTimeout(120);
      }
      expect((await party(page)).game).toBeNull();
    };
    await play();
    await waitEvent(page, 'party:win:bubbles');
    expect(await count()).toBe(before + 1);
    // A second win the same day is for the fun of it.
    await play();
    expect(await count()).toBe(before + 1);
    expect(errors).toEqual([]);
  });
});
