import { expect, test, type Page } from '@playwright/test';
import { boot } from './helpers';

const L = <T>(page: Page, fn: () => T) => page.evaluate(fn);

async function setVisibility(page: Page, state: 'hidden' | 'visible') {
  await page.evaluate((s) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s });
    document.dispatchEvent(new Event('visibilitychange'));
  }, state);
}

test.describe('step 8b: comfort and accessibility', () => {
  test('in the background the game saves and stops rendering; it resumes on return', async ({ page }) => {
    const errors = await boot(page);
    expect(await L(page, () => window.__layjou!.lifecycle!())).toMatchObject({ paused: false, loops: 1 });
    await setVisibility(page, 'hidden');
    await expect.poll(() => L(page, () => window.__layjou!.lifecycle!())).toMatchObject({ paused: true, loops: 0, pauses: 1 });
    await expect.poll(() => L(page, () => window.__layjou!.events.some((e) => e.startsWith('save:hidden')))).toBe(true);
    // No frame is drawn while paused: the clock does not move.
    const hour = (await L(page, () => window.__layjou!.world!())).hour;
    await page.waitForTimeout(800);
    expect((await L(page, () => window.__layjou!.world!())).hour).toBe(hour);
    await setVisibility(page, 'visible');
    await expect.poll(() => L(page, () => window.__layjou!.lifecycle!())).toMatchObject({ paused: false, loops: 1 });
    expect(errors).toEqual([]);
  });

  test('settings: 30 i/s cap, colour aid and ambience volume, kept after reload', async ({ page }) => {
    await boot(page);
    await page.keyboard.press('Escape');
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('radio', { name: 'English' }).click();
    await dialog.getByRole('radiogroup', { name: 'Frames per second' }).getByRole('radio', { name: /^30/ }).click();
    await dialog.getByRole('radiogroup', { name: 'Colour aid' }).getByRole('radio', { name: /Deuteranopia/ }).click();
    await dialog.getByLabel(/Ambience/).fill('0.3');
    await expect.poll(() => L(page, () => window.__layjou!.colorVision!())).toBe('deuteranopia');
    await expect.poll(() => L(page, () => window.__layjou!.music!().buses.ambience)).toBe(0.3);
    await expect.poll(() => L(page, () => window.__layjou!.lifecycle!().cap)).toBe(30);
    // Never more than ~30 frames drawn per second.
    await page.waitForTimeout(2500);
    expect((await L(page, () => window.__layjou!.lifecycle!())).fps).toBeLessThanOrEqual(32);
    await expect.poll(() => page.evaluate(() => localStorage.getItem('CapacitorStorage.layjou.settings') ?? '')).toContain('"colorVision":"deuteranopia"');
    await page.reload();
    await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
    expect(await L(page, () => window.__layjou!.colorVision!())).toBe('deuteranopia');
    expect((await L(page, () => window.__layjou!.lifecycle!())).cap).toBe(30);
  });

  test('night music takes over after dusk, day music comes back in the morning', async ({ page }) => {
    await boot(page);
    const m0 = await L(page, () => window.__layjou!.music!());
    expect(m0.day?.active).toBe(true);
    expect(m0.night?.active ?? false).toBe(false);
    await page.evaluate(() => window.__layjou!.setHour!(23));
    await expect.poll(() => L(page, () => window.__layjou!.music!().night?.active)).toBe(true);
    await expect.poll(async () => (await L(page, () => window.__layjou!.music!())).night?.level ?? 0).toBeGreaterThan(0.9);
    expect((await L(page, () => window.__layjou!.music!())).day?.level ?? 1).toBeLessThan(0.1);
    await page.evaluate(() => window.__layjou!.setHour!(11));
    await expect.poll(async () => (await L(page, () => window.__layjou!.music!())).day?.level ?? 0).toBeGreaterThan(0.9);
  });
});
