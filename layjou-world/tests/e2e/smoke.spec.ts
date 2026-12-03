import { test, expect } from '@playwright/test';

test('beach test scene loads, renders and animates the rig', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/');
  await page.waitForFunction(() => window.__layjou?.ready || window.__layjou?.error, null, { timeout: 80_000 });
  const state = await page.evaluate(() => ({
    error: window.__layjou?.error,
    missing: window.__layjou?.missing,
    animations: window.__layjou?.animations,
  }));
  expect(state.error).toBeUndefined();
  expect(state.missing).toEqual([]);
  expect(state.animations).toContain('run');
  expect(await page.evaluate(() => window.__layjou?.play?.('run'))).toBe(true);
  await page.waitForTimeout(1500);
  const stats = await page.evaluate(() => window.__layjou?.stats?.());
  expect(stats?.drawCalls).toBeGreaterThan(0);
  expect(stats?.drawCalls).toBeLessThanOrEqual(150);
  await page.screenshot({ path: 'test-results/beach.png' });
  expect(errors).toEqual([]);
});
