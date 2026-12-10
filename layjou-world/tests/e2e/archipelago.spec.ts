import { test, expect } from '@playwright/test';
import { boot, player, waitPlayer } from './helpers';

test.describe('archipelago & sea life', () => {
  test('every island is linked and walking over the bridge leads to the park', async ({ page }) => {
    await boot(page);
    const bridges = await page.evaluate(() => window.__layjou!.bridges!());
    // 5 links, drawn from every island (three walkable from the beach: forest, park, festival).
    expect(bridges.length).toBe(5);
    const toPark = bridges.find((b) => b.walkable && [b.a, b.b].includes('park'))!;
    expect(toPark.axis).toBe('x');
    // Stand on the deck just before the middle of the channel, then walk east (D = +X at start).
    await page.evaluate((b) => window.__layjou!.teleport!(38.5, b.lateral), toPark);
    const onDeck = await player(page);
    expect(onDeck.y).toBeGreaterThan(await page.evaluate(() => window.__layjou!.waterLevel!));
    // 1.6.1: near the middle of the channel, the park's files are fetched quietly beforehand.
    await page.waitForFunction(() => window.__layjou!.events.includes('prefetch:park'), null, { timeout: 30_000 });
    // Walking over: no loading screen on the way out...
    await page.evaluate(() => {
      const splash = document.querySelector('#launch-screen')!;
      new MutationObserver(() => {
        if (!splash.classList.contains('hidden')) sessionStorage.setItem('test-departure-splash', 'visible');
      }).observe(splash, { attributes: true, attributeFilter: ['class'] });
    });
    let resumeLoad!: () => void;
    const hold = new Promise<void>(resolve => { resumeLoad = resolve; });
    await page.route('**/assets/manifest.json', async route => { await hold; await route.continue(); });
    const loaded = page.waitForEvent('domcontentloaded', { timeout: 30_000 });
    await page.keyboard.down('KeyD');
    await loaded;
    expect(await page.evaluate(() => sessionStorage.getItem('test-departure-splash'))).toBeNull();
    // ...and on the way in, the last picture of the beach instead of the splash (no logo, a small spinner).
    await expect(page.locator('.lw-crossing')).toBeVisible();
    await expect(page.locator('#launch-screen')).toHaveClass(/crossing/);
    await expect(page.locator('#launch-screen .lw-splash-logo')).toBeHidden();
    resumeLoad();
    await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
    expect(await page.evaluate(() => window.__layjou!.world!().zone)).toBe('park');
    // Once the park is there, the picture fades away and is forgotten.
    await expect(page.locator('.lw-crossing')).toHaveCount(0, { timeout: 5000 });
    expect(await page.evaluate(() => sessionStorage.getItem('lw-crossing'))).toBeNull();
    const p = await player(page);
    // Arrived on the park side of the same bridge, a little past the middle line.
    expect(p.x).toBeLessThan(-35);
    expect(Math.abs(p.z - toPark.lateral)).toBeLessThan(1.5);
  });

  test('diving shows schools of fish of several species', async ({ page }) => {
    await boot(page);
    expect((await page.evaluate(() => window.__layjou!.underwater!())).view).toBe(false);
    const spot = await page.evaluate(() => {
      const l = window.__layjou!;
      for (let r = 20; r < 38; r += 1) for (let a = 0; a < 6.28; a += 0.3) {
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (l.ground!(x, z) < l.waterLevel! - 2.2) return { x, z };
      }
      return null;
    });
    expect(spot).not.toBeNull();
    await page.evaluate((s) => window.__layjou!.teleport!(s!.x, s!.z), spot);
    await waitPlayer(page, `p.mode === 'swim'`);
    await page.keyboard.down('KeyC');
    await waitPlayer(page, `p.mode === 'dive'`);
    // Underwater the character lies flat and does the breaststroke (no walking).
    await waitPlayer(page, `p.diveBlend === 1 && p.anim === 'dive'`);
    await page.waitForFunction(() => window.__layjou!.underwater!().view && window.__layjou!.underwater!().fish >= 8 && window.__layjou!.underwater!().species.length >= 2, null, { timeout: 20_000 });
    const uw = await page.evaluate(() => window.__layjou!.underwater!());
    expect(uw.fish).toBeGreaterThanOrEqual(8);
    expect(uw.species.length).toBeGreaterThanOrEqual(2);
    // The procedural underwater ambience is playing.
    expect(uw.sound).toBeGreaterThan(0);
    await page.keyboard.up('KeyC');
  });
});

test.describe('touch controls', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } });
  test('bubble buttons follow the context', async ({ page }) => {
    await boot(page);
    const pad = page.locator('.lw-pad');
    await expect(pad).toBeVisible();
    const dive = page.locator('.lw-bubble[data-action=dive]');
    await expect(dive).toBeHidden();
    // Every button is a comfortable thumb target.
    for (const b of await page.locator('.lw-bubble:not([hidden])').all()) {
      const box = (await b.boundingBox())!;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    }
    // Jump through the bubble.
    await page.locator('.lw-bubble[data-action=jump]').dispatchEvent('pointerdown', { pointerId: 7, isPrimary: true });
    await waitPlayer(page, `p.mode === 'air'`);
    await page.locator('.lw-bubble[data-action=jump]').dispatchEvent('pointerup', { pointerId: 7 });
    // In the water the dive droplet appears.
    const spot = await page.evaluate(() => {
      const l = window.__layjou!;
      for (let r = 20; r < 38; r += 1) for (let a = 0; a < 6.28; a += 0.3) {
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (l.ground!(x, z) < l.waterLevel! - 2.2) return { x, z };
      }
      return null;
    });
    await page.evaluate((s) => window.__layjou!.teleport!(s!.x, s!.z), spot);
    await waitPlayer(page, `p.mode === 'swim'`);
    await expect(dive).toBeVisible();
    // The tool bubble shows the equipped tool's icon; the small bubble cycles tools.
    const before = await page.evaluate(() => window.__layjou!.inventory!().equipped);
    await page.locator('.lw-bubble[data-action=nextTool]').dispatchEvent('pointerdown', { pointerId: 8 });
    await expect.poll(() => page.evaluate(() => window.__layjou!.inventory!().equipped)).not.toBe(before);
    await expect(page.locator('.lw-bubble[data-action=useTool] img')).toHaveCount(1);
  });
});
