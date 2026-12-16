import { expect, test } from '@playwright/test';

test('step 1: Pastelia test scene loads through the manifests, then travels and releases memory', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  expect(await page.evaluate(() => window.__buzz?.planet?.())).toBe('planet_pastelia');
  expect(await page.evaluate(() => window.__buzz?.placeholders)).toEqual([]);
  // The models have no clip to climb or dive, and Galaxy has nothing to climb nor water deep enough to
  // swim in. The fall is written at load (D41, MISSING_ASSETS M-09).
  expect([...(await page.evaluate(() => window.__buzz!.missingClips))].sort()).toEqual(['model.skin-berry#climb', 'model.skin-berry#dive']);
  await page.waitForTimeout(1500);
  const stats = await page.evaluate(() => window.__buzz!.stats!());
  console.log('pastelia', JSON.stringify(stats));
  expect(stats.drawCalls).toBeGreaterThan(10);
  expect(stats.drawCalls).toBeLessThanOrEqual(150);
  await page.screenshot({ path: 'test-results/step1-pastelia.png' });

  const travel = await page.evaluate(() => window.__buzz!.travel!('planet_cristallis'));
  expect(travel.failed).toEqual([]);
  expect(travel.released).toBeGreaterThan(20);
  await page.waitForTimeout(1000);
  const after = await page.evaluate(() => window.__buzz!.stats!());
  console.log('cristallis', JSON.stringify(after), 'released', travel.released);
  expect(after.drawCalls).toBeLessThanOrEqual(150);
  await page.screenshot({ path: 'test-results/step1-cristallis.png' });
  expect(errors).toEqual([]);
});

test('step 2: keyboard walking, jump height follows the planet gravity, camera stays above ground', async ({ page }) => {
  // Two jumps measured until landing, with retries: slow on the software renderer of the CI machine.
  test.setTimeout(360_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  await page.locator('#game').click({ position: { x: 20, y: 20 } });

  const start = await page.evaluate(() => window.__buzz!.player!());
  // Held until the player has moved (the first frames are very slow on a software renderer), 8 s at most.
  await page.keyboard.down('KeyW');
  await page
    .waitForFunction((from) => {
      const p = window.__buzz!.player!();
      return Math.hypot(p.x - from.x, p.z - from.z) > 0.6;
    }, { x: start.x, z: start.z }, { timeout: 8000 })
    .catch(() => undefined);
  await page.keyboard.up('KeyW');
  await page.waitForTimeout(300);
  const walked = await page.evaluate(() => window.__buzz!.player!());
  const dist = Math.hypot(walked.x - start.x, walked.z - start.z);
  console.log('walked', dist.toFixed(2), walked.mode);
  expect(dist).toBeGreaterThan(0.5);
  expect(walked.mode).toBe('ground');

  /** Samples the peak height of one jump (key tapped, not held: no jetpack). */
  const jumpPeak = async (): Promise<number> => {
    // Slow CI runners: start from a player standing still on the ground, and try again if a key was missed.
    for (let attempt = 0; attempt < 3; attempt++) {
      await page.waitForFunction(
        () =>
          new Promise<boolean>((resolve) => {
            const a = window.__buzz!.player!();
            setTimeout(() => {
              const b = window.__buzz!.player!();
              resolve(a.mode === 'ground' && b.mode === 'ground' && Math.abs(a.y - b.y) < 0.01);
            }, 300);
          }),
        null,
        { timeout: 20_000 },
      );
      const rise = await jumpOnce();
      if (rise > 0.05) return rise;
      console.log('jump missed', attempt, JSON.stringify(await page.evaluate(() => window.__buzz!.player!())));
    }
    return 0;
  };
  const jumpOnce = async () => {
    const base = (await page.evaluate(() => window.__buzz!.player!())).y;
    const peak = page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          // Until the landing, not for a fixed time: on a slow machine the game clock runs behind
          // the wall clock, and a long low-gravity jump would be cut before its peak.
          let max = -Infinity;
          let flew = false;
          const t0 = performance.now();
          const step = () => {
            const p = window.__buzz!.player!();
            max = Math.max(max, p.y);
            if (p.mode !== 'ground') flew = true;
            const ms = performance.now() - t0;
            if ((flew && p.mode === 'ground' && ms > 600) || ms > 12_000 || (!flew && ms > 2500)) resolve(max);
            else requestAnimationFrame(step);
          };
          step();
        }),
    );
    await page.keyboard.down('Space');
    await page.waitForTimeout(250);
    await page.keyboard.up('Space');
    return (await peak) - base;
  };

  const pastelia = await jumpPeak();
  const gP = await page.evaluate(() => window.__buzz!.gravity!());
  await page.evaluate(() => window.__buzz!.travel!('planet_nebuleuse'));
  await page.waitForTimeout(500);
  const nebuleuse = await jumpPeak();
  const gN = await page.evaluate(() => window.__buzz!.gravity!());
  console.log('jump pastelia', pastelia.toFixed(2), JSON.stringify(gP), 'nebuleuse', nebuleuse.toFixed(2), JSON.stringify(gN));
  expect(gN.gravity).toBeLessThan(gP.gravity);
  expect(pastelia).toBeGreaterThan(0.3);
  // The physics gives a ratio of 1.20 (v²/2g: 1.58 m against 1.32 m); frame steps move it a little on a slow machine.
  expect(nebuleuse).toBeGreaterThan(pastelia * 1.1);
  await page.screenshot({ path: 'test-results/step2-nebuleuse.png' });
  // D41: a fall has its own clip (arms up, legs paddling) instead of the jump clip looped; back on the
  // ground the model's clips take over.
  await page.waitForFunction(() => window.__buzz!.player!().mode === 'ground');
  await page.evaluate(() => window.__buzz!.lift!(40));
  await page.waitForFunction(() => window.__buzz!.player!().anim === 'fall' && window.__buzz!.player!().clip === 'fall');
  await page.waitForFunction(() => window.__buzz!.player!().mode === 'ground' && window.__buzz!.player!().clip !== 'fall', null, { timeout: 60_000 });
  // D38: the body is heard and felt. A jump and its landing play Galaxy's own sounds.
  const cues = await page.evaluate(() => window.__buzz!.feedback!());
  expect(cues).toContain('jump');
  expect(cues.some((c) => c === 'land' || c === 'thud')).toBe(true);
  expect(await page.evaluate(() => window.__buzz!.sounds!())).toContain('audio_galaxy_jump');

  const perf = await page.evaluate(
    () =>
      new Promise<{ frames: number; avgMs: number }>((resolve) => {
        const times: number[] = [];
        let last = performance.now();
        const step = (now: number) => {
          times.push(now - last);
          last = now;
          if (times.length < 120) requestAnimationFrame(step);
          else resolve({ frames: times.length, avgMs: times.reduce((a, b) => a + b, 0) / times.length });
        };
        requestAnimationFrame(step);
      }),
  );
  console.log('frame', perf.avgMs.toFixed(1), 'ms', JSON.stringify(await page.evaluate(() => window.__buzz!.stats!())));
  expect(errors).toEqual([]);
});

test('step 3: board the ship, star map with locks, hyperspace trip that preloads and releases, saved on reload', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  expect(await page.evaluate(() => window.__buzz?.placeholders)).toEqual([]);
  await page.locator('#game').click({ position: { x: 20, y: 20 } });

  const hull = (await page.evaluate(() => window.__buzz!.hull!()))!;
  expect(hull.model).toBe('dormant');
  // Walk up to the hull (teleport next to it), the interact prompt appears, E boards.
  await page.evaluate(({ x, z }) => window.__buzz!.teleport!(x * 0.45, z * 0.45), hull);
  await page.waitForFunction(() => window.__buzz!.focus!() === 'prompt.board');
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__buzz!.place!() === 'ship');
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'test-results/step3-cabin.png' });

  const consolePos = (await page.evaluate(() => window.__buzz!.console!()))!;
  await page.evaluate(({ x, z }) => window.__buzz!.teleport!(x, z - 1), consolePos);
  await page.waitForFunction(() => window.__buzz!.focus!() === 'prompt.starmap');
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__buzz!.starmap!().length === 6);
  const locked = await page.evaluate(() => window.__buzz!.starmap!());
  expect(locked.filter((p) => p.status === 'open').map((p) => p.planet)).toEqual(['planet_pastelia']);
  // aria-disabled: Playwright sees it as disabled, a child can still tap it and gets the hint.
  await page.locator('.lb-starmap .planet[data-planet=planet_cristallis]').click({ force: true });
  await expect(page.locator('.lb-starmap .note')).toHaveText(/asleep|dort/);
  expect(await page.evaluate(() => window.__buzz!.place!())).toBe('ship');
  await page.screenshot({ path: 'test-results/step3-starmap-locked.png' });
  await page.keyboard.press('Escape');

  await page.evaluate(() => window.__buzz!.grant!('event_space_first_seed'));
  expect((await page.evaluate(() => window.__buzz!.hull!()))!.model).toBe('restored');
  await page.locator('#game').click({ position: { x: 20, y: 20 } });
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__buzz!.starmap!().find((p) => p.planet === 'planet_cristallis')?.status === 'open');
  const before = await page.evaluate(() => ({ cache: window.__buzz!.stats!().cacheEntries, mem: window.__buzz!.memory!() }));
  const t0 = Date.now();
  await page.locator('.lb-starmap .planet[data-planet=planet_cristallis]').click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/step3-hyperspace.png' });
  await page.waitForFunction(() => window.__buzz!.planet!() === 'planet_cristallis' && window.__buzz!.place!() === 'planet' && !document.querySelector('.lb-warp.on'), null, { timeout: 30_000 });
  const ms = Date.now() - t0;
  const after = await page.evaluate(() => ({ cache: window.__buzz!.stats!().cacheEntries, mem: window.__buzz!.memory!(), events: window.__buzz!.events }));
  console.log('trip ms', ms, 'cache', before.cache, '->', after.cache, 'heap MB', before.mem?.toFixed(1), '->', after.mem?.toFixed(1));
  expect(after.events).toContain('warp:planet_cristallis');
  expect(ms).toBeGreaterThan(2000);
  expect(await page.evaluate(() => window.__buzz!.placeholders)).toEqual([]);
  await page.screenshot({ path: 'test-results/step3-cristallis.png' });

  // The save keeps the planet and the event across a reload.
  await page.reload();
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz!.planet!())).toBe('planet_cristallis');
  expect(await page.evaluate(() => (window.__buzz!.save!() as { events: string[] }).events)).toEqual(['event_space_first_seed']);
  expect(errors).toEqual([]);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('step 3: the trip is a short fade without the tunnel', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
    await page.evaluate(() => window.__buzz!.grant!('event_space_first_seed'));
    const t0 = Date.now();
    const report = (await page.evaluate(() => window.__buzz!.trip!('planet_cristallis'))) as { ms: number; released: number };
    console.log('reduced-motion trip ms', Date.now() - t0, JSON.stringify(report));
    expect(report.released).toBeGreaterThan(20);
    expect(await page.evaluate(() => window.__buzz!.events.filter((e) => e.startsWith('warp:')))).toEqual(['warp:planet_cristallis']);
    expect(await page.evaluate(() => !!document.querySelector('.lb-warp.tunnel'))).toBe(false);
  });
});

test('step 4: Pastelia day and night, wildlife by period, weather particles, music cross-fade, Bulbine present', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  expect(await page.evaluate(() => window.__buzz!.aliens!())).toContain('npc_bulbine');
  await page.locator('#game').click({ position: { x: 20, y: 20 } });

  const morning = await page.evaluate(() => window.__buzz!.clock!());
  expect(morning.period).toBe('morning');
  expect(morning.daylight).toBeGreaterThan(0.9);
  const dayCreatures = await page.evaluate(() => window.__buzz!.creatures!());
  expect(dayCreatures.length).toBe(8);
  expect(dayCreatures.filter((c) => c.visible).length).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.__buzz!.music!())).toContain('audio_space_prairie');
  // D38: the zone still names the pipeline track; Galaxy's minute-long tune plays in its place, and the
  // browser decodes it to the exact length of the loop (no gap at the seam).
  expect(await page.evaluate(() => window.__buzz!.resolveSound!('audio_space_prairie'))).toBe('audio_galaxy_music_pastelia_day');
  expect(await page.evaluate(() => window.__buzz!.resolveSound!('audio_prairie_night'))).toBe('audio_galaxy_music_pastelia_night');
  const decoded = await page.evaluate(async () => {
    const ctx = new OfflineAudioContext(2, 1, 44100);
    const read = async (path: string) => {
      const b = await ctx.decodeAudioData(await (await fetch(path)).arrayBuffer());
      return { seconds: b.duration, channels: b.numberOfChannels };
    };
    return { day: await read('assets/buzz/sound/music/pastelia-day.ogg'), night: await read('assets/buzz/sound/music/pastelia-night.ogg'), twin: await read('assets/buzz/sound/music/pastelia-day.aac') };
  });
  expect(decoded.day.seconds).toBeCloseTo(65.4545, 2);
  expect(decoded.night.seconds).toBeCloseTo(decoded.day.seconds, 3);
  // D40: the AAC twin (iPhones before iOS 18.4) is stereo and holds the loop with half a second of
  // itself on each side: the game loops one exact turn inside it, whatever the decoder adds at the start.
  expect(decoded.twin.channels).toBe(2);
  expect(decoded.twin.seconds).toBeGreaterThan(decoded.day.seconds + 0.9);
  expect(decoded.twin.seconds).toBeLessThan(decoded.day.seconds + 1.2);
  await page.evaluate(() => window.__buzz!.setWeather!('petals'));
  await page.waitForFunction(() => window.__buzz!.particles!() > 5, null, { timeout: 15_000 });
  await page.waitForTimeout(1500);
  const dayStats = await page.evaluate(() => window.__buzz!.stats!());
  await page.screenshot({ path: 'test-results/step4-pastelia-petals.png' });

  await page.evaluate(() => window.__buzz!.setHour!(22.5));
  await page.waitForFunction(() => window.__buzz!.clock!().period === 'night');
  await page.waitForTimeout(800);
  const night = await page.evaluate(() => window.__buzz!.clock!());
  expect(night.daylight).toBeLessThan(0.05);
  const nightCreatures = await page.evaluate(() => window.__buzz!.creatures!());
  const visibleNight = nightCreatures.filter((c) => c.visible).map((c) => c.species).sort();
  const visibleDay = dayCreatures.filter((c) => c.visible).map((c) => c.species).sort();
  expect(visibleNight.length).toBeGreaterThan(0);
  expect(visibleNight).not.toEqual(visibleDay);
  await page.waitForFunction(() => window.__buzz!.music!().includes('audio_prairie_night'), null, { timeout: 15_000 });
  await page.evaluate(() => window.__buzz!.setWeather!('dew'));
  await page.waitForTimeout(2500);
  const nightStats = await page.evaluate(() => window.__buzz!.stats!());
  console.log('step4 day', JSON.stringify(dayStats), 'night', JSON.stringify(nightStats), 'music', JSON.stringify(await page.evaluate(() => window.__buzz!.music!())));
  expect(dayStats.drawCalls).toBeLessThanOrEqual(150);
  expect(nightStats.drawCalls).toBeLessThanOrEqual(150);
  await page.screenshot({ path: 'test-results/step4-pastelia-night.png' });
  // D19: the splat ground shader is on the terrain.
  expect(await page.evaluate(() => window.__buzz!.ground!())).toBe('ground-planet_pastelia');
  expect(errors).toEqual([]);
});

test('step 5: pick up dew, respawn, craft a cushion at the workbench, observe a species, album and bag saved', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  await page.locator('#game').click({ position: { x: 20, y: 20 } });

  const goTo = async (x: number, z: number, back = 0.9) => {
    await page.evaluate(({ x, z, back }) => {
      const b = window.__buzz!;
      const len = Math.hypot(x, z) || 1;
      b.teleport!(x - (x / len) * back, z - (z / len) * back);
      b.face!(x, z);
    }, { x, z, back });
    await page.waitForTimeout(250);
  };

  const dew = (await page.evaluate(() => window.__buzz!.pickups!())).find((p) => p.item === 'item_space_dew')!;
  expect(dew.available).toBe(true);
  await goTo(dew.x, dew.z);
  await page.waitForFunction((key) => window.__buzz!.target!() === `pickup:${key}`, dew.key);
  await expect(page.locator('.lw-prompt')).toBeVisible();
  await page.screenshot({ path: 'test-results/step5-prompt.png' });
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__buzz!.bag!().item_space_dew === 1);
  expect((await page.evaluate(() => window.__buzz!.pickups!())).find((p) => p.item === 'item_space_dew')!.available).toBe(false);

  // Seven in-game hours later the dew pool is full again (respawn: 6 h).
  await page.evaluate(() => window.__buzz!.setHour!(window.__buzz!.clock!().hour + 7));
  await page.waitForFunction(() => window.__buzz!.pickups!().find((p) => p.item === 'item_space_dew')!.available, null, { timeout: 20_000 });
  await goTo(dew.x, dew.z);
  await page.waitForFunction((key) => window.__buzz!.target!() === `pickup:${key}`, dew.key);
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__buzz!.bag!().item_space_dew === 2);

  // Observe a visible creature: its album page fills in.
  const creature = (await page.evaluate(() => window.__buzz!.creatures!())).find((c) => c.visible)!;
  await goTo(creature.x, creature.z, 1.2);
  await page.waitForFunction((id) => window.__buzz!.target!() === `creature:${id}`, creature.species);
  await page.keyboard.press('KeyE');
  await page.waitForFunction((id) => window.__buzz!.albumState!()[id]?.count === 1, creature.species);

  // Workbench in the cabin.
  const hull = (await page.evaluate(() => window.__buzz!.hull!()))!;
  await goTo(hull.x, hull.z, 2.6);
  await page.waitForFunction(() => window.__buzz!.target!() === 'hull');
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__buzz!.place!() === 'ship');
  await page.evaluate(() => {
    // The rose craft table stands at (1.25, 1.15) in cabins.json.
    window.__buzz!.teleport!(0.55, 0.35);
    window.__buzz!.face!(1.25, 1.15);
  });
  await page.waitForFunction(() => window.__buzz!.target!() === 'workbench');
  await page.keyboard.press('KeyE');
  await expect(page.locator('.lw-craft')).toBeVisible();
  await page.locator('.lw-craft [data-recipe=recipe_space_cushion]').click();
  await page.waitForFunction(() => window.__buzz!.bag!().item_space_cushion === 1);
  expect((await page.evaluate(() => window.__buzz!.bag!())).item_space_dew ?? 0).toBe(0);
  await page.screenshot({ path: 'test-results/step5-workshop.png' });
  await page.keyboard.press('Escape');

  await page.locator('.lw-album-btn').click();
  await expect(page.locator('.lb-album')).toBeVisible();
  expect(await page.locator('.lb-album .cell').count()).toBe(8);
  expect(await page.locator('.lb-album .cell:not(.unknown)').count()).toBe(1);
  await page.screenshot({ path: 'test-results/step5-album.png' });
  await page.keyboard.press('Escape');

  await page.reload();
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz!.bag!())).toEqual({ item_space_cushion: 1 });
  expect(await page.evaluate(() => window.__buzz!.place!())).toBe('ship');
  expect(errors).toEqual([]);
});

test('step 6: Bulbine quest in three gestures repairs the ship and opens Cristallis; gift and friendship saved', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  await page.locator('#game').click({ position: { x: 20, y: 20 } });

  const bulbine = (await page.evaluate(() => window.__buzz!.alien!('npc_bulbine')))!;
  expect(bulbine).not.toBeNull();
  const talk = async () => {
    await page.evaluate(({ x, z }) => {
      const b = window.__buzz!;
      b.teleport!(x, z + 1.1);
      b.face!(x, z);
    }, bulbine);
    await page.waitForFunction(() => window.__buzz!.target!() === 'npc:npc_bulbine');
    await page.keyboard.press('KeyE');
    await expect(page.locator('.lw-dialogue')).toBeVisible();
  };

  // First meeting: an alien line, the quest starts, Cristallis is still locked.
  await talk();
  await expect(page.locator('.lw-dialogue .text')).not.toBeEmpty();
  await expect(page.locator('.lw-dialogue [data-choice=give]')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/step6-meet.png' });
  await page.locator('.lw-dialogue [data-choice=bye]').click();
  await expect(page.locator('.lw-dialogue')).toBeHidden();
  expect((await page.evaluate(() => window.__buzz!.social!())).quests).toMatchObject({ active: ['quest_space_bulbine'] });

  // With the dew: hand it in, then the three gestures.
  await page.evaluate(() => window.__buzz!.give!('item_space_dew', 2));
  await talk();
  await page.locator('.lw-dialogue [data-choice=give]').click();
  for (let i = 0; i < 3; i++) {
    await page.locator('.lw-dialogue [data-choice=gesture]').click();
  }
  await page.waitForFunction(() => window.__buzz!.events.includes('event:event_space_first_seed'));
  await expect(page.locator('.lw-dialogue [data-choice=gesture]')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/step6-done.png' });

  // A present: the second dew.
  await page.locator('.lw-dialogue [data-choice=gift]').click();
  await page.locator('.lw-dialogue [data-gift=item_space_dew]').click();
  await page.keyboard.press('Escape');
  const social = await page.evaluate(() => window.__buzz!.social!());
  expect(social.quests).toMatchObject({ done: ['quest_space_bulbine'] });
  expect(social.levels.npc_bulbine).toBeGreaterThanOrEqual(1);
  expect(social.events).toContain('event_space_first_seed');
  expect(await page.evaluate(() => window.__buzz!.bag!())).toMatchObject({ item_space_seed: 1 });
  await page.waitForFunction(() => window.__buzz!.hull!()?.model === 'restored');
  // The save is written asynchronously: wait until the stored copy has the friendship of the present.
  await page.waitForFunction(() => {
    const raw = localStorage.getItem('CapacitorStorage.layjou-buzz.save');
    return !!raw && JSON.stringify(JSON.parse(raw).friendship) === JSON.stringify((window.__buzz!.save!() as { friendship?: unknown }).friendship);
  });

  await page.reload();
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  const after = await page.evaluate(() => window.__buzz!.social!());
  expect(after.levels.npc_bulbine).toBe(social.levels.npc_bulbine);
  expect(after.quests).toMatchObject({ done: ['quest_space_bulbine'] });
  // The repair event is what opens Cristallis on the star map (step 3 checks the map itself).
  expect(after.events).toContain('event_space_first_seed');
  await page.waitForFunction(() => window.__buzz!.hull!()?.model === 'restored');
  expect(errors).toEqual([]);
});

test('step 7: decorate the cabin (place, rotate, colour, store, tap the floor), wardrobe skin and space wear, saved on reload', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  await page.locator('#game').click({ position: { x: 20, y: 20 } });

  const hull = (await page.evaluate(() => window.__buzz!.hull!()))!;
  await page.evaluate(({ x, z }) => {
    window.__buzz!.teleport!(x, z + 2.6);
    window.__buzz!.face!(x, z);
  }, hull);
  await page.waitForFunction(() => window.__buzz!.target!() === 'hull');
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__buzz!.place!() === 'ship');

  // The daybed (-1.2, -0.8 in cabins.json) opens the decoration bar.
  await page.evaluate(() => {
    window.__buzz!.teleport!(-0.45, -0.3);
    window.__buzz!.face!(-1.2, -0.8);
  });
  await page.waitForFunction(() => window.__buzz!.target!() === 'decor');
  await page.keyboard.press('KeyE');
  await expect(page.locator('.lw-decor')).toBeVisible();
  const catalog = (await page.evaluate(() => window.__buzz!.decor!())).catalog;
  expect(catalog.length).toBeGreaterThanOrEqual(10);

  // Pick in the bar, then tap the floor in front of the camera (real pointer, floor-plane ray).
  await page.locator('.lw-decor [data-furniture=fern-pot]').click();
  const box = (await page.locator('#game').boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.8);
  await page.waitForFunction(() => window.__buzz!.decor!().items.length === 1);
  // Stations cannot be covered: a pot dropped on the console lands next to it.
  await page.evaluate(() => window.__buzz!.decorPick!('toy-whale'));
  expect(await page.evaluate(() => window.__buzz!.decorTap!(0, 1.55))).toBe(true);
  const items = (await page.evaluate(() => window.__buzz!.decor!())).items;
  expect(items).toHaveLength(2);
  const whale = items.find((i) => i.furniture === 'toy-whale')!;
  expect(Math.hypot(whale.x - 0, whale.z - 1.55)).toBeGreaterThan(0.2);
  await page.evaluate(() => window.__buzz!.decorTool!('rotate'));
  await page.evaluate(() => window.__buzz!.decorTool!('color'));
  const edited = (await page.evaluate(() => window.__buzz!.decor!())).items.find((i) => i.furniture === 'toy-whale')!;
  expect(edited.rot).toBe(1);
  expect(edited.variant).toBe(1);
  await page.screenshot({ path: 'test-results/step7-decor.png' });
  await page.evaluate(() => window.__buzz!.decorTool!('store'));
  expect((await page.evaluate(() => window.__buzz!.decor!())).items).toHaveLength(1);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !window.__buzz!.decor!().active);
  await expect(page.locator('.lw-decor')).toBeHidden();

  // Wardrobe: another skin and the space suit; the pilot helmet waits for Tournelle's quest.
  await page.locator('.lw-hanger').click();
  await expect(page.locator('.lw-wardrobe')).toBeVisible();
  await page.locator('.lw-wardrobe [data-skin=skin-royal]').click();
  await page.waitForFunction(() => window.__buzz!.look!().skin === 'skin-royal');
  await page.locator('.lw-wardrobe [data-tab=accessories]').click();
  await page.locator('.lw-wardrobe [data-slot=body]').click();
  await page.locator('.lw-wardrobe [data-garment=outfit_space_suit]').click();
  await page.waitForFunction(() => window.__buzz!.look!().worn > 0);
  const look = await page.evaluate(() => window.__buzz!.look!());
  expect(look.available).toMatchObject({ outfit_space_pilot: false, outfit_space_suit: true });
  await page.screenshot({ path: 'test-results/step7-wardrobe.png' });
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    window.__buzz!.teleport!(0, -0.9);
    window.__buzz!.face!(0, 1.55);
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/step7-look.png' });

  await page.reload();
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz!.place!())).toBe('ship');
  expect((await page.evaluate(() => window.__buzz!.decor!())).items.map((i) => i.furniture)).toEqual(['fern-pot']);
  const after = await page.evaluate(() => window.__buzz!.look!());
  expect(after.skin).toBe('skin-royal');
  expect(after.outfit).toMatchObject({ body: { id: 'outfit_space_suit' } });
  expect(after.worn).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('step 8: Playora rides repaired with a ticket, a real star-shower game, keepsake in the wardrobe, panoramic coaster, saved', async ({ page }) => {
  // Two planets, a mini-game and a reload: slow on the software renderer of the CI machine.
  test.setTimeout(360_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  await page.locator('#game').click({ position: { x: 20, y: 20 } });
  await page.evaluate(() => window.__buzz!.travel!('planet_playora'));
  await page.waitForFunction(() => window.__buzz!.planet!() === 'planet_playora', null, { timeout: 30_000 });
  const park = await page.evaluate(() => window.__buzz!.park!());
  expect(park.rides).toHaveLength(6);
  expect(park.rides.every((r) => !r.restored)).toBe(true);
  const placeholders = await page.evaluate(() => window.__buzz!.placeholders);
  expect(placeholders.filter((p) => p.startsWith('ride_playora'))).toEqual([]);

  const goTo = async (id: string) => {
    const r = (await page.evaluate(() => window.__buzz!.park!())).rides.find((x) => x.id === id)!;
    await page.evaluate(({ x, z }) => {
      const len = Math.hypot(x, z);
      window.__buzz!.teleport!(x - (x / len) * 2.3, z - (z / len) * 2.3);
      window.__buzz!.face!(x, z);
    }, r);
    await page.waitForFunction((t) => window.__buzz!.target!() === t, `ride:${id}`);
  };

  // No ticket: the wheel stays dormant. With one: it is repaired and the ticket is kept (D20).
  await goTo('attraction_wheel');
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(300);
  expect((await page.evaluate(() => window.__buzz!.park!())).restored).toEqual([]);
  await page.evaluate(() => window.__buzz!.give!('item_playora_token', 1));
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__buzz!.park!().restored.includes('attraction_wheel'));
  expect(await page.evaluate(() => window.__buzz!.bag!())).toMatchObject({ item_playora_token: 1 });
  await page.screenshot({ path: 'test-results/step8-wheel.png' });

  // The wheel's mini-game, played with the mouse: follow the single lane (tier 1 of 3).
  await page.keyboard.press('KeyE');
  await expect(page.locator('.lb-mini')).toBeVisible();
  await expect(page.locator('.lb-mini [data-tier]')).toHaveCount(3);
  await page.locator('.lb-mini [data-tier="0"]').click();
  const canvas = page.locator('.lb-mini canvas');
  await expect(canvas).toBeVisible();
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.9);
  await page.waitForFunction(() => (window.__buzz!.minigame!()?.progress ?? 0) > 0, null, { timeout: 15_000 });
  await page.screenshot({ path: 'test-results/step8-game.png' });
  await expect(page.locator('.lb-mini .stars')).toBeVisible({ timeout: 20_000 });
  expect(await page.locator('.lb-mini .stars').getAttribute('data-stars')).toBe('3');
  await page.screenshot({ path: 'test-results/step8-stars.png' });
  await page.locator('.lb-mini [data-action=done]').click();
  const after = await page.evaluate(() => window.__buzz!.park!());
  expect(after.cosmetics).toEqual(['cosmetic_star_pin']);
  expect(after.scores.minigame_stars).toEqual({ best: 3, plays: 1 });
  expect((await page.evaluate(() => window.__buzz!.look!())).available).toMatchObject({ cosmetic_star_pin: true, cosmetic_kart_flag: false });

  // Every ride repaired: the park reopens; the coaster gives a panoramic ride.
  for (const r of park.rides.filter((x) => x.id !== 'attraction_wheel')) {
    await goTo(r.id);
    await page.keyboard.press('KeyE');
    await page.waitForFunction((id) => window.__buzz!.park!().restored.includes(id), r.id);
  }
  await page.waitForFunction(() => window.__buzz!.events.includes('park:inaugurated'));
  await goTo('attraction_coaster');
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__buzz!.park!().panorama);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/step8-panorama.png' });

  await page.reload();
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  const saved = await page.evaluate(() => window.__buzz!.park!());
  expect(saved.restored).toHaveLength(6);
  expect(saved.cosmetics).toEqual(['cosmetic_star_pin']);
  expect(errors).toEqual([]);
});

test('step 9: the four planet puzzles in the world; a quest gesture waits for its puzzle; saved', async ({ page }) => {
  test.setTimeout(360_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  await page.locator('#game').click({ position: { x: 20, y: 20 } });

  const travel = async (planet: string) => {
    await page.evaluate((p) => window.__buzz!.travel!(p), planet);
    await page.waitForFunction((p) => window.__buzz!.planet!() === p && !!window.__buzz!.puzzle!(), planet, { timeout: 30_000 });
  };
  /** Walks up to a target from the first side that is free (props have colliders). */
  const reach = async (id: string, spot: { x: number; z: number }) => {
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      await page.evaluate(({ x, z, a }) => {
        window.__buzz!.teleport!(x + Math.sin(a) * 1.25, z + Math.cos(a) * 1.25);
        window.__buzz!.face!(x, z);
      }, { ...spot, a });
      try {
        await page.waitForFunction((t) => window.__buzz!.target!() === t, id, { timeout: 600 });
        return;
      } catch {
        /* next side */
      }
    }
    throw new Error(`cannot reach ${id}`);
  };
  const press = async (model: string) => {
    const t = (await page.evaluate(() => window.__buzz!.puzzle!()))!.targets.find((x) => x.id === `puzzle:${model}`);
    expect(t, model).toBeDefined();
    await reach(t!.id, t!);
    const before = await page.evaluate(() => window.__buzz!.events.filter((e) => e.startsWith('puzzle:')).length);
    await page.keyboard.press('KeyE');
    await page.waitForFunction((n) => window.__buzz!.events.filter((e) => e.startsWith('puzzle:')).length > n, before, { timeout: 30_000 });
  };
  const talk = async (npc: string) => {
    const p = (await page.evaluate((id) => window.__buzz!.alien!(id), npc))!;
    await reach(`npc:${npc}`, p);
    await page.keyboard.press('KeyE');
    await expect(page.locator('.lw-dialogue')).toBeVisible();
  };

  // Aquarion: Ondélie's quest stops at its middle gesture until three bubbles reach the bell.
  await travel('planet_aquarion');
  // Its ground is the textured one of every planet (D34), not the see-through jelly.
  expect(await page.evaluate(() => window.__buzz!.ground!())).toBe('ground-planet_aquarion');
  expect(await page.evaluate(() => window.__buzz!.puzzle!())).toMatchObject({ kind: 'carry', solved: false, result: false });
  await talk('npc_ondelie');
  await page.locator('.lw-dialogue [data-choice=bye]').click();
  await page.evaluate(() => window.__buzz!.give!('item_aquarion_pearl', 1));
  await talk('npc_ondelie');
  await page.locator('.lw-dialogue [data-choice=give]').click();
  await page.locator('.lw-dialogue [data-choice=gesture]').click();
  await expect(page.locator('.lw-dialogue [data-choice=gesture]')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/step9-wait.png' });
  await page.keyboard.press('Escape');
  for (const pearl of ['prop_space_aquarion_pearl_1', 'prop_space_aquarion_pearl_2', 'prop_space_aquarion_pearl_3']) {
    await press(pearl);
    expect((await page.evaluate(() => window.__buzz!.puzzle!()))!.carrying).toBe(true);
    if (pearl.endsWith('_1')) await page.screenshot({ path: 'test-results/step9-bubble.png' });
    await press('prop_space_aquarion_bell_1');
  }
  expect(await page.evaluate(() => window.__buzz!.puzzle!())).toMatchObject({ solved: true, result: true, carrying: false });
  await page.screenshot({ path: 'test-results/step9-garden.png' });
  await talk('npc_ondelie');
  await page.locator('.lw-dialogue [data-choice=gesture]').click();
  await page.locator('.lw-dialogue [data-choice=gesture]').click();
  await page.keyboard.press('Escape');
  expect(((await page.evaluate(() => window.__buzz!.social!())).quests as { done: string[] }).done).toContain('quest_ondelie');

  // Cristallis: two mirrors to turn (rotor once, dial twice); the first solve gives a star-seed.
  await travel('planet_cristallis');
  const seeds = (await page.evaluate(() => window.__buzz!.bag!())).item_cristallis_seed ?? 0;
  await press('prop_space_cristallis_rotor');
  await press('prop_space_cristallis_dial');
  expect((await page.evaluate(() => window.__buzz!.puzzle!()))!.solved).toBe(false);
  await press('prop_space_cristallis_dial');
  expect((await page.evaluate(() => window.__buzz!.puzzle!()))!.solved).toBe(true);
  expect((await page.evaluate(() => window.__buzz!.bag!())).item_cristallis_seed).toBe(seeds + 1);
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/step9-mirrors.png' });

  // Ferraille: three washers, then each on its outline at the crank.
  await travel('planet_ferraille');
  await press('prop_space_ferraille_crank_1');
  expect(await page.evaluate(() => window.__buzz!.events.includes('puzzle:need:puzzle_ferraille_engrenages'))).toBe(true);
  for (const w of ['prop_space_ferraille_washer_1', 'prop_space_ferraille_washer_3', 'prop_space_ferraille_washer_5']) await press(w);
  await press('prop_space_ferraille_crank_1');
  await expect(page.locator('.lb-gears')).toBeVisible();
  await page.locator('.lb-gears [data-washer="0"]').click();
  await page.locator('.lb-gears [data-slot="1"]').click();
  expect(await page.evaluate(() => window.__buzz!.events.includes('puzzle:wrong:puzzle_ferraille_engrenages'))).toBe(true);
  await page.screenshot({ path: 'test-results/step9-gears.png' });
  for (const i of [0, 1, 2]) {
    await page.locator(`.lb-gears [data-washer="${i}"]`).click();
    await page.locator(`.lb-gears [data-slot="${i}"]`).click();
  }
  await expect(page.locator('.lb-gears')).toBeHidden();
  expect(await page.evaluate(() => window.__buzz!.puzzle!())).toMatchObject({ solved: true, result: true });

  // Nébuleuse: the vanes in order (a skipped one sends you back), then the perch.
  await travel('planet_nebuleuse');
  await press('prop_space_nebuleuse_vane_1');
  await press('prop_space_nebuleuse_vane_5');
  expect((await page.evaluate(() => window.__buzz!.puzzle!()))!.state).toEqual([1]);
  await press('prop_space_nebuleuse_vane_3');
  await press('prop_space_nebuleuse_vane_5');
  await press('prop_space_nebuleuse_perch_1');
  expect(await page.evaluate(() => window.__buzz!.puzzle!())).toMatchObject({ solved: true, result: true });
  await page.screenshot({ path: 'test-results/step9-sail.png' });
  await page.waitForFunction(() => {
    const raw = localStorage.getItem('CapacitorStorage.layjou-buzz.save');
    return !!raw && JSON.stringify(JSON.parse(raw).puzzles) === JSON.stringify((window.__buzz!.save!() as { puzzles?: unknown }).puzzles);
  });

  await page.reload();
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  // Nébuleuse is still locked in this save (the test travels directly): the game starts back on Pastelia.
  await travel('planet_nebuleuse');
  expect(await page.evaluate(() => window.__buzz!.puzzle!())).toMatchObject({ solved: true, result: true });
  await travel('planet_aquarion');
  expect(await page.evaluate(() => window.__buzz!.puzzle!())).toMatchObject({ solved: true, result: true });
  expect(errors).toEqual([]);
});

/** Reads the gate question in words, as an adult would, and answers it in digits. */
const GATE_WORDS: Record<string, number> = { three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, trois: 3, quatre: 4, cinq: 5, sept: 7, huit: 8, neuf: 9 };
async function answerGate(page: import('@playwright/test').Page, right = true) {
  const gate = page.locator('.lw-gate');
  await expect(gate).toBeVisible();
  const q = (await gate.locator('.lw-gate-q').textContent())!.toLowerCase();
  const [a, b] = q.split(/[^a-zé]+/).filter((w) => w in GATE_WORDS).map((w) => GATE_WORDS[w]!);
  expect(a && b, q).toBeTruthy();
  expect(q).not.toMatch(/\d/);
  await gate.locator('input').fill(String(right ? a! * b! : a! * b! + 1));
  await gate.locator('[data-gate="ok"]').click();
}

test('step 10: accessory shop behind the parental gate, purchase, restore, saved; keepsakes never sold', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  const look = () => page.evaluate(() => window.__buzz!.look!());
  // World's accessories join the space wear: free ones are wearable, the pack's are locked.
  expect((await look()).available).toMatchObject({ 'cap-1': true, 'cap-5': false, 'bow-5': false });

  // A locked accessory leads to the shop.
  await page.locator('.lw-hanger').click();
  await page.locator('.lw-wardrobe [data-tab="accessories"]').click();
  await page.locator('.lw-wardrobe [data-slot="head"]').click();
  await page.locator('.lw-wardrobe [data-garment="cap-5"]').click();
  const shop = page.locator('.lw-store');
  await expect(shop).toBeVisible();
  await expect(shop.locator('.lw-test')).toBeVisible(); // test store: no real payment
  await expect(shop.locator('[data-product=pack_star] .lw-offer-items img')).toHaveCount(6);
  await expect(shop.locator('[data-buy=pack_star]')).toBeEnabled();
  await page.screenshot({ path: 'test-results/step10-shop.png' });

  // The gate first: a wrong answer, then cancel, buys nothing.
  await shop.locator('[data-buy=pack_star]').click();
  await answerGate(page, false);
  await expect(page.locator('.lw-gate-msg')).not.toBeEmpty();
  await page.screenshot({ path: 'test-results/step10-gate.png' });
  await page.locator('[data-gate="cancel"]').click();
  await expect(page.locator('.lw-gate')).toBeHidden();
  expect((await look()).available['cap-5']).toBe(false);

  // The right answer: bought, wearable.
  await shop.locator('[data-buy=pack_star]').click();
  await answerGate(page, true);
  await page.waitForFunction(() => window.__buzz!.events.some((e) => e === 'entitlements:pack_star'));
  await expect(shop.locator('[data-product=pack_star] .lw-owned')).toBeVisible();
  expect((await look()).available).toMatchObject({ 'cap-5': true, 'bow-5': true });
  // Keepsakes stay earned by playing, never sold.
  expect((await look()).available.cosmetic_star_pin).toBe(false);

  // Restore purchases is behind the gate too.
  await shop.locator('[data-store=restore]').click();
  await answerGate(page, true);
  await expect(page.locator('.lw-gate')).toBeHidden();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/step10-restored.png' });
  await page.keyboard.press('Escape');
  await expect(shop).toBeHidden();

  // Saved: the cache and the test store keep it after a reload.
  await page.reload();
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect((await look()).available['cap-5']).toBe(true);
  expect(errors).toEqual([]);
});

test('step 10: a cancelled purchase unlocks nothing', async ({ page }) => {
  await page.goto('/?store=cancel');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  await page.locator('.lw-gift').click();
  await page.locator('.lw-store [data-buy=pack_star]').click();
  await answerGate(page, true);
  await expect(page.locator('.lw-store [data-buy=pack_star]')).toBeEnabled();
  expect((await page.evaluate(() => window.__buzz!.look!())).available['cap-5']).toBe(false);
});

test('step 11: settings panel with the options Buzz applies, saved on reload', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  await page.locator('.lw-gear').click();
  const panel = page.locator('.lw-settings');
  await expect(panel).toBeVisible();
  // Quality and colour aid are wired since D25; the options Buzz still lacks stay hidden.
  await expect(panel.locator('[data-value="protanopia"]')).toHaveCount(1);
  await expect(panel.locator('[data-value="high"]')).toHaveCount(1);
  await expect(panel.locator('input[type=range]')).not.toHaveCount(0);
  // 30 fps cap and French.
  await panel.locator('[role=radiogroup] [data-value="30"]').click();
  await panel.locator('[role=radiogroup] [data-value="fr"]').click();
  await page.waitForFunction(() => window.__buzz!.events.includes('settings'));
  await page.screenshot({ path: 'test-results/step11-settings.png' });
  await panel.locator('header button').click();
  await expect(panel).toBeHidden();
  // D38: a panel opens and closes with its own sound; Escape closes the settings wherever the focus is.
  await page.waitForFunction(() => window.__buzz!.feedback!().includes('close'));
  expect(await page.evaluate(() => window.__buzz!.feedback!())).toEqual(expect.arrayContaining(['tap', 'open', 'close']));
  await page.locator('.lw-gear').click();
  await expect(panel).toBeVisible();
  await page.locator('#game').focus().catch(() => undefined);
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await page.reload();
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('fr');
  await page.locator('.lw-gear').click();
  await expect(page.locator('.lw-settings [role=radiogroup] [data-value="30"]')).toHaveAttribute('aria-checked', 'true');
  expect(errors).toEqual([]);
});

test('polish (D25): planet body, rim and sky, shadows, mirror beams, rewards, take-off and landing, daily present', async ({ page }) => {
  test.setTimeout(360_000);
  const missingSounds: string[] = [];
  page.on('response', (r) => {
    if (r.status() >= 400 && /\.(ogg|aac)(\?|$)/.test(r.url())) missingSounds.push(r.url());
  });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  await page.locator('#game').click({ position: { x: 20, y: 20 } });

  // Every planet is dressed: neighbour planets and soft shadows, within the draw-call budget. Since D28 the
  // planet goes all the way round: no body skirt nor rim rocks around the modelled centre.
  const d = (await page.evaluate(() => window.__buzz!.dressing!()))!;
  expect(d.rim).toBe(0);
  expect(d.bodies).toBe(5);
  expect(d.shadows).toBeGreaterThan(10);
  expect(await page.evaluate(() => window.__buzz!.events.filter((e) => e.startsWith('dressing:error')))).toEqual([]);
  await page.waitForTimeout(1500);
  expect((await page.evaluate(() => window.__buzz!.stats!())).drawCalls).toBeLessThan(150);
  // The first day starts with the story: no present, but the day is recorded.
  expect(await page.evaluate(() => window.__buzz!.events.filter((e) => e.startsWith('gift:')))).toEqual([]);
  await page.waitForFunction(() => typeof (window.__buzz!.save!() as { lastGift?: string }).lastGift === 'string');

  // Cristallis: no beam reaches its receiver until the mirrors are turned; solving bursts into confetti.
  await page.evaluate(() => window.__buzz!.travel!('planet_cristallis'));
  await page.waitForFunction(() => window.__buzz!.planet!() === 'planet_cristallis' && !!window.__buzz!.puzzle!(), null, { timeout: 30_000 });
  expect(await page.evaluate(() => window.__buzz!.beams!())).toBe(0);
  const press = async (model: string) => {
    const t = (await page.evaluate(() => window.__buzz!.puzzle!()))!.targets.find((x) => x.id === `puzzle:${model}`)!;
    // Each side is given a few frames, even at one or two frames per second (software renderer).
    let ok = false;
    for (let k = 0; k < 16 && !ok; k++) {
      const a = (k * Math.PI) / 4;
      await page.evaluate(({ x, z, a }) => {
        window.__buzz!.teleport!(x + Math.sin(a) * 1.25, z + Math.cos(a) * 1.25);
        window.__buzz!.face!(x, z);
      }, { x: t.x, z: t.z, a });
      ok = await page.waitForFunction((id) => window.__buzz!.target!() === id, t.id, { timeout: 2500 }).then(() => true, () => false);
    }
    expect(ok, model).toBe(true);
    const before = await page.evaluate(() => window.__buzz!.events.filter((e) => e.startsWith('puzzle:')).length);
    await page.keyboard.press('KeyE');
    await page.waitForFunction((n) => window.__buzz!.events.filter((e) => e.startsWith('puzzle:')).length > n, before, { timeout: 30_000 });
  };
  const parties = await page.evaluate(() => window.__buzz!.party!());
  await press('prop_space_cristallis_rotor');
  await press('prop_space_cristallis_dial');
  await press('prop_space_cristallis_dial');
  expect((await page.evaluate(() => window.__buzz!.puzzle!()))!.solved).toBe(true);
  await page.waitForFunction(() => window.__buzz!.beams!() === 2, null, { timeout: 15_000 });
  expect(await page.evaluate(() => window.__buzz!.party!())).toBeGreaterThan(parties);
  expect(await page.evaluate(() => window.__buzz!.events)).toContain('party:big');
  await page.screenshot({ path: 'test-results/polish-beams.png' });

  // A trip shows the take-off and the landing (the save is written before the landing).
  await page.evaluate(() => window.__buzz!.grant!('event_space_first_seed'));
  const trip = page.evaluate(() => window.__buzz!.trip!('planet_pastelia'));
  await page.waitForFunction(() => window.__buzz!.events.includes('takeoff'), null, { timeout: 30_000 });
  await trip;
  expect(await page.evaluate(() => window.__buzz!.events)).toContain('landing');
  // D38: the trip is heard and felt (engine, hyperspace, touch-down).
  expect(await page.evaluate(() => window.__buzz!.feedback!())).toEqual(expect.arrayContaining(['ignition', 'hyperspace', 'landing']));
  // D40: the tunnel's hum was held for the whole trip and is silent again; no sound file was missing,
  // though the pipeline sounds that Galaxy replaces are left out of the build.
  expect(await page.evaluate(() => window.__buzz!.loopLevel!('audio_galaxy_warp'))).toBe(0);
  expect(missingSounds).toEqual([]);
  expect(await page.evaluate(() => window.__buzz!.planet!())).toBe('planet_pastelia');
  await page.screenshot({ path: 'test-results/polish-landed.png' });

  // The next day, the first launch gives a present found on a visited planet.
  await page.evaluate(() => {
    const key = 'CapacitorStorage.layjou-buzz.save';
    const save = JSON.parse(localStorage.getItem(key)!) as { lastGift: string };
    save.lastGift = '2000-01-01';
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  await page.waitForFunction(() => window.__buzz!.events.some((e) => e.startsWith('gift:')), null, { timeout: 10_000 });
  expect(Object.values(await page.evaluate(() => window.__buzz!.bag!())).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  await page.screenshot({ path: 'test-results/polish-gift.png' });
  expect(errors).toEqual([]);
});

test('guide and voice (D26): marker and arrow to the next step, pictures in the talk, lines read aloud, hand on a phone', async ({ page, browser }) => {
  test.setTimeout(360_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  await page.locator('#game').click({ position: { x: 20, y: 20 } });

  // A new game points at the first friend, and the narrator says so.
  await page.waitForFunction(() => window.__buzz!.guide!().goal === 'npc:npc_bulbine:unknown' && window.__buzz!.guide!().marker);
  await page.waitForFunction(() => window.__buzz!.voice!()?.npc === 'narrator' && window.__buzz!.events.includes('guide:npc:npc_bulbine:unknown'));
  expect(await page.evaluate(() => window.__buzz!.guide!().hand)).toBe(false); // keyboard: no hand

  // Talking: the friend speaks with her own voice, the wanted item is a picture, the guide steps aside.
  const a = (await page.evaluate(() => window.__buzz!.alien!('npc_bulbine')))!;
  await page.evaluate(({ x, z }) => {
    window.__buzz!.teleport!(x + 0.9, z);
    window.__buzz!.face!(x, z);
  }, a);
  await page.waitForFunction(() => window.__buzz!.target!() === 'npc:npc_bulbine');
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__buzz!.voice!()?.npc === 'npc_bulbine');
  const narrator = 1.08;
  expect((await page.evaluate(() => window.__buzz!.voice!()))!.pitch).not.toBe(narrator);
  await expect(page.locator('.lw-dialogue .want img.missing')).toHaveCount(1);
  expect(await page.evaluate(() => window.__buzz!.guide!().marker)).toBe(false);
  await page.keyboard.press('Escape');

  // The quest is on: the guide shows the nearest dew; with it in the bag, back to the friend.
  await page.waitForFunction(() => window.__buzz!.guide!().goal === 'pickup:item_space_dew');
  await page.evaluate(() => window.__buzz!.give!('item_space_dew', 1));
  await page.waitForFunction(() => window.__buzz!.guide!().goal === 'npc:npc_bulbine:ready');

  // Reading aloud can be switched off in the settings.
  await page.locator('.lw-gear').click();
  const read = page.locator('.lw-settings .lw-switch').first();
  await expect(read).toBeChecked();
  await read.click();
  await page.waitForFunction(() => window.__buzz!.events.includes('settings'));
  await page.locator('.lw-settings header button').click();
  const said = await page.evaluate(() => window.__buzz!.voice!()?.text);
  await page.evaluate(({ x, z }) => {
    window.__buzz!.teleport!(x + 0.9, z);
    window.__buzz!.face!(x, z);
  }, a);
  await page.waitForFunction(() => window.__buzz!.target!() === 'npc:npc_bulbine');
  await page.keyboard.press('KeyE');
  await expect(page.locator('.lw-dialogue .want img')).toHaveCount(1);
  await expect(page.locator('.lw-dialogue .want img.missing')).toHaveCount(0);
  expect(await page.evaluate(() => window.__buzz!.voice!()?.text)).toBe(said);
  expect(errors).toEqual([]);

  // On a phone, a hand shows the joystick until the first steps. The first game is closed before the
  // second one starts: two games drawn in software at once made this start miss its deadline on a slow CI.
  await page.close();
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const phone = await ctx.newPage();
  await phone.goto('/');
  await phone.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 180_000 });
  await phone.touchscreen.tap(600, 200);
  await phone.waitForFunction(() => window.__buzz!.guide!().hand);
  await phone.waitForFunction(() => window.__buzz!.voice!()?.npc === 'narrator');
  await ctx.close();
});

test('D28: the whole planet streams by zones, is round and loops back on itself', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  // Zones around the landing point are built before the player appears.
  const start = (await page.evaluate(() => window.__buzz!.zones!()))!;
  expect(start.loaded.length).toBeGreaterThanOrEqual(8);
  expect(start.models.length).toBeGreaterThan(3);
  expect(start.instances).toBeGreaterThan(40);
  // Ground cover (D30): clumps of blades, flowers and pebbles, one draw call.
  expect(start.cover).toBeGreaterThan(100);
  // One ground (D32): the centre wears the same material as the zones around it.
  expect(start.adopted).toBeGreaterThan(0);
  const period = start.period;

  // Far from the centre: zones ahead are built, those behind released, decor colliders follow.
  await page.evaluate(() => window.__buzz!.teleport!(40, 0));
  await page.waitForFunction((ids) => {
    const z = window.__buzz!.zones!()!;
    return z.pending === 0 && z.released > 0 && z.loaded.some((id) => !ids.includes(id));
  }, start.loaded, { timeout: 30_000 });
  const far = (await page.evaluate(() => window.__buzz!.zones!()))!;
  expect(far.colliders).toBeGreaterThan(0);
  // Each zone is built within the frame budget's order of magnitude (software rendering is slow).
  expect(far.slowest).toBeLessThan(120);
  const ground = await page.evaluate(() => window.__buzz!.player!());
  expect(ground.mode).toBe('ground');

  // Straight on past half a period: back on the same ground, from the other side.
  await page.evaluate((x) => window.__buzz!.teleport!(x, 0), period / 2 + 2);
  await page.waitForFunction(() => window.__buzz!.events.includes('planet:loop'), null, { timeout: 10_000 });
  const looped = await page.evaluate(() => window.__buzz!.player!());
  expect(looped.x).toBeCloseTo(-period / 2 + 2, 3);
  await page.waitForTimeout(1500);
  const stats = await page.evaluate(() => window.__buzz!.stats!());
  expect(stats.drawCalls).toBeLessThanOrEqual(150);
  await page.screenshot({ path: 'test-results/d28-round-planet.png' });
  expect(errors).toEqual([]);
});

test('D31: after a round trip the planet keeps its scenery and the ship its room; faces and sky touches', async ({ page }) => {
  test.setTimeout(360_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?debugScene');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  await page.evaluate(() => window.__buzz!.grant!('event_space_first_seed'));
  const calls = async (): Promise<number> => {
    await page.waitForTimeout(1500);
    return Number((await page.evaluate(() => window.__buzz!.stats!())).drawCalls);
  };
  const outside = await calls();
  // Faces: the head of the player and of a friend carry their eye glints (no cheeks since D37).
  const heads = await page.evaluate(() => {
    const s = (window as unknown as { __scene: { meshes: { name: string; getTotalIndices(): number }[] } }).__scene;
    return s.meshes.filter((m) => /-head$/.test(m.name)).map((m) => m.getTotalIndices());
  });
  expect(heads.length).toBeGreaterThanOrEqual(2);
  // The neighbour planets are drawn by the sky itself: no mesh for them.
  expect((await page.evaluate(() => window.__buzz!.dressing!()))!.bodies).toBe(5);
  expect(await page.evaluate(() => (window as unknown as { __scene: { meshes: { name: string }[] } }).__scene.meshes.filter((m) => /^sky-(body|ring)/.test(m.name)).length)).toBe(0);

  await page.evaluate(() => window.__buzz!.board!());
  const room = async () =>
    page.evaluate(() => {
      const s = (window as unknown as { __scene: { meshes: { name: string; isEnabled(): boolean; getTotalIndices(): number }[] } }).__scene;
      const m = s.meshes.find((x) => x.name.startsWith('cabin-room-'));
      return m ? { on: m.isEnabled(), triangles: m.getTotalIndices() / 3 } : null;
    });
  const r = (await room())!;
  expect(r.on).toBe(true);
  expect(r.triangles).toBeGreaterThan(300);
  expect(r.triangles).toBeLessThan(1200);
  const inside = await calls();
  expect(inside).toBeLessThan(40);

  // There and back: what the ship and the first planet share with nothing else must still be drawn.
  expect(await page.evaluate(() => window.__buzz!.trip!('planet_cristallis'))).not.toBeNull();
  expect(await page.evaluate(() => window.__buzz!.planet!())).toBe('planet_cristallis');
  await page.evaluate(() => window.__buzz!.board!());
  expect(await calls()).toBeGreaterThanOrEqual(inside - 1);
  expect(await page.evaluate(() => window.__buzz!.trip!('planet_pastelia'))).not.toBeNull();
  expect(await page.evaluate(() => window.__buzz!.planet!())).toBe('planet_pastelia');
  expect(await calls()).toBeGreaterThanOrEqual(outside - 20);
  await page.evaluate(() => window.__buzz!.board!());
  expect(await calls()).toBeGreaterThanOrEqual(inside - 1);
  expect((await room())!.on).toBe(true);
  // No texture in use was released on the way (materials of planets left behind wait for their textures).
  const lost = await page.evaluate(() => {
    type M = { name: string; getActiveTextures(): { name: string; getInternalTexture(): unknown }[] };
    const s = (window as unknown as { __scene: { meshes: { material: M | null }[] } }).__scene;
    const used = new Set(s.meshes.map((m) => m.material).filter((m): m is M => !!m));
    return [...used].flatMap((m) => m.getActiveTextures().filter((t) => !t.getInternalTexture()).map((t) => `${m.name}:${t.name}`));
  });
  expect(lost).toEqual([]);
  expect(errors).toEqual([]);
});
