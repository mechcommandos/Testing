import { expect, test } from '@playwright/test';
import { boot } from './helpers';

test('beach world: vegetation, day/night, weather, draw-call budget', async ({ page }) => {
  const errors = await boot(page);
  const world = () => page.evaluate(() => window.__layjou!.world!());

  const w0 = await world();
  expect(w0.vegetation).toBeGreaterThan(100);
  // One draw call per plant kind (thin instances): models, shells, and the procedural sea-floor plants.
  expect(w0.vegetationDrawCalls).toBeLessThanOrEqual(30);

  // Night: daylight drops and the period event fires.
  await page.evaluate(() => window.__layjou!.setHour!(18.99));
  await page.waitForFunction(() => window.__layjou!.events.includes('period:night'), null, { timeout: 20_000 });
  await page.evaluate(() => window.__layjou!.setHour!(23));
  await expect.poll(async () => (await world()).daylight).toBe(0);

  // Rain: the particle system starts emitting after the blend.
  await page.evaluate(() => window.__layjou!.setWeather!('rain'));
  await expect.poll(async () => (await world()).raining, { timeout: 20_000 }).toBe(true);
  expect((await world()).weather).toBe('rain');
  // The clock is not shown any more (only the place name): check the game time itself.
  expect(Math.floor((await world()).hour)).toBe(23);
  await page.screenshot({ path: 'test-results/beach-night-rain.png' });

  const stats = await page.evaluate(() => window.__layjou!.stats!());
  expect(stats.drawCalls).toBeLessThanOrEqual(150);
  expect(errors).toEqual([]);
});
