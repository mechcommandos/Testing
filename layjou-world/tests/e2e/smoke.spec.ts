import { test, expect } from '@playwright/test';
import { boot } from './helpers';

test('beach loads with the player, HUD and data intact', async ({ page }) => {
  const errors = await boot(page);
  const state = await page.evaluate(() => ({ missing: window.__layjou?.missing, issues: window.__layjou?.dataIssues }));
  // Only the documented animation fallbacks (MISSING_ASSETS.md) may be reported.
  expect([...(state.missing ?? [])].sort()).toEqual(['model.chibi-base#climb', 'model.chibi-base#dive', 'model.chibi-base#fall']);
  expect(state.issues).toBe(0);
  await expect(page.locator('.lw-top')).toBeVisible();
  // The settings button is a gear icon only, still named for screen readers.
  const gear = page.locator('.lw-top .lw-btn').last();
  await expect(gear.locator('svg')).toBeVisible();
  await expect(gear).toHaveText('');
  await expect(gear).toHaveAttribute('aria-label', /.+/);
  await page.waitForTimeout(1000);
  const stats = await page.evaluate(() => window.__layjou?.stats?.());
  expect(stats?.drawCalls).toBeGreaterThan(0);
  expect(stats?.drawCalls).toBeLessThanOrEqual(150);
  expect(stats?.colliders).toBeGreaterThan(5);
  await page.screenshot({ path: 'test-results/beach.png' });
  expect(errors).toEqual([]);
});
