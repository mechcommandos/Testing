import { test, expect } from '@playwright/test';

test.describe('step 9: installable, offline web app', () => {
  test.use({ serviceWorkers: 'allow' });

  test('manifest and icons are served', async ({ request }) => {
    const res = await request.get('/manifest.webmanifest');
    expect(res.ok()).toBe(true);
    const m = await res.json();
    expect(m.name).toBe('Layjou World');
    expect(m.display).toBe('fullscreen');
    for (const icon of m.icons) expect((await request.get(`/${icon.src}`)).ok()).toBe(true);
    expect(m.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true);
  });

  test('the game starts again without network once visited', async ({ page, context }) => {
    await page.goto('/');
    await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
    expect(await page.evaluate(() => window.__layjou!.serviceWorker)).toBe('registered');
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 30_000 });
    // Second visit, now controlled by the worker: every file the zone needs goes into the cache.
    await page.reload();
    await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
    await context.setOffline(true);
    await page.reload();
    await page.waitForFunction(() => window.__layjou?.ready || window.__layjou?.error, null, { timeout: 80_000 });
    expect(await page.evaluate(() => window.__layjou!.error)).toBeUndefined();
    expect(await page.evaluate(() => window.__layjou!.world!().zone)).toBe('beach');
    await context.setOffline(false);
  });
});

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
