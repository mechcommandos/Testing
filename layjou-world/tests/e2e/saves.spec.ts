import { expect, test, type Page } from '@playwright/test';
import { boot } from './helpers';

const ready = (page: Page) => page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
const starfish = (page: Page) => page.evaluate(() => window.__layjou!.inventory!().slots.some((s) => s?.item === 'starfish'));

test.describe('saved games (0.14)', () => {
  test('two games: the launch screen lists them, picks one, and erasing asks a grown-up', async ({ page }) => {
    await boot(page);
    // Game 1: a starfish in the bag. Then a new game (slot 2) without it.
    await page.evaluate(() => window.__layjou!.give!('starfish', 2));
    await page.evaluate(() => window.__layjou!.save!());
    await Promise.all([page.waitForEvent('load'), page.evaluate(() => void window.__layjou!.newGame!())]);
    await ready(page);
    expect(await starfish(page)).toBe(false);
    await page.evaluate(() => window.__layjou!.save!());
    expect((await page.evaluate(() => window.__layjou!.slots!())).slots.map((s) => s.id).sort()).toEqual(['1', '2']);

    // Next launch: the picker shows both games, with no close button (a choice is needed).
    await page.reload();
    const screen = page.locator('.lw-saves');
    await expect(screen).toBeVisible({ timeout: 60_000 });
    await expect(screen.locator('.lw-slot-card')).toHaveCount(2);
    await expect(screen.locator('header .lw-close')).toHaveCount(0);
    // Erasing waits for the parental gate; cancelling keeps the game.
    await screen.locator('[data-slot="2"] .lw-del').click();
    await expect(page.locator('.lw-gate')).toBeVisible();
    await page.locator('[data-gate="cancel"]').click();
    await expect(screen.locator('.lw-slot-card')).toHaveCount(2);
    // Game 1 is played again, with its starfish.
    await screen.locator('[data-slot="1"] .lw-slot-play').click();
    await ready(page);
    expect(await page.evaluate(() => window.__layjou!.slot!())).toBe('1');
    expect(await starfish(page)).toBe(true);

    // From the settings: "My games" lists them, the current one has no delete button; switching reloads into game 2.
    await page.keyboard.press('Escape');
    await page.locator('[data-save="slots"]').click();
    await expect(screen).toBeVisible();
    await expect(screen.locator('[data-slot="1"] .lw-del')).toHaveCount(0);
    await expect(screen.locator('[data-slot="1"] .lw-slot-thumb')).toHaveAttribute('src', /^data:image\/jpeg/, { timeout: 40_000 });
    await Promise.all([page.waitForEvent('load'), screen.locator('[data-slot="2"] .lw-slot-play').click()]);
    await ready(page);
    await expect(screen).toBeHidden();
    expect(await page.evaluate(() => window.__layjou!.slot!())).toBe('2');
    expect(await starfish(page)).toBe(false);
  });

  test('settings are a mobile sheet with a round close button', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await boot(page);
    await page.keyboard.press('Escape');
    const sheet = page.locator('.lw-sheet');
    await expect(sheet).toBeVisible();
    const box = (await sheet.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(840);
    expect(box.height).toBeGreaterThanOrEqual(386);
    // Every switch and segment is at least 42 px tall (finger size).
    for (const h of await sheet.locator('.lw-seg button, .lw-row').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(42);
    await sheet.locator('header .lw-close').click();
    await expect(sheet).toBeHidden();
  });
});
