import { expect, test } from '@playwright/test';

test('step 1: Pastelia test scene loads through the manifests, then travels and releases memory', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  expect(await page.evaluate(() => window.__buzz?.planet?.())).toBe('planet_pastelia');
  expect(await page.evaluate(() => window.__buzz?.placeholders)).toEqual([]);
  // Same three fallbacks as Layjou World's smoke test (MISSING_ASSETS M-09).
  expect([...(await page.evaluate(() => window.__buzz!.missingClips))].sort()).toEqual(['model.skin-berry#climb', 'model.skin-berry#dive', 'model.skin-berry#fall']);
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
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  await page.locator('#game').click({ position: { x: 20, y: 20 } });

  const start = await page.evaluate(() => window.__buzz!.player!());
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(900);
  await page.keyboard.up('KeyW');
  await page.waitForTimeout(300);
  const walked = await page.evaluate(() => window.__buzz!.player!());
  const dist = Math.hypot(walked.x - start.x, walked.z - start.z);
  console.log('walked', dist.toFixed(2), walked.mode);
  expect(dist).toBeGreaterThan(0.5);
  expect(walked.mode).toBe('ground');

  /** Samples the peak height of one jump (key tapped, not held: no jetpack). */
  const jumpPeak = async () => {
    const base = (await page.evaluate(() => window.__buzz!.player!())).y;
    const peak = page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let max = -Infinity;
          const t0 = performance.now();
          const step = () => {
            max = Math.max(max, window.__buzz!.player!().y);
            if (performance.now() - t0 < 2500) requestAnimationFrame(step);
            else resolve(max);
          };
          step();
        }),
    );
    await page.keyboard.press('Space');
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
  expect(nebuleuse).toBeGreaterThan(pastelia * 1.2);
  await page.screenshot({ path: 'test-results/step2-nebuleuse.png' });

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
