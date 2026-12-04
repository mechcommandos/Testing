import { test, expect } from '@playwright/test';

test('graphics quality: choose a preset in the settings, kept after reload', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
  expect((await page.evaluate(() => window.__layjou!.quality!())).setting).toBe('auto');
  await page.keyboard.press('Escape');
  const dialog = page.getByRole('dialog');
  await dialog.locator('select').first().selectOption('en');
  await dialog.getByLabel('Graphics quality').selectOption('low');
  await expect.poll(() => page.evaluate(() => window.__layjou!.quality!())).toMatchObject({ setting: 'low', level: 'low', ratio: 1 });
  // Settings are written asynchronously: wait until they are stored before reloading.
  await expect.poll(() => page.evaluate(() => localStorage.getItem('CapacitorStorage.layjou.settings') ?? '')).toContain('"quality":"low"');
  await page.reload();
  await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
  expect((await page.evaluate(() => window.__layjou!.quality!())).level).toBe('low');
});
