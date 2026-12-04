import { expect, test } from '@playwright/test';

test('step 1: Pastelia test scene loads through the manifests, then travels and releases memory', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 60_000 });
  expect(await page.evaluate(() => window.__buzz?.error ?? null)).toBeNull();
  expect(await page.evaluate(() => window.__buzz?.planet?.())).toBe('planet_pastelia');
  expect(await page.evaluate(() => window.__buzz?.placeholders)).toEqual([]);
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
