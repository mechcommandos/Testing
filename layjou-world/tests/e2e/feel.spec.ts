import { expect, test } from '@playwright/test';
import { boot, events, player } from './helpers';

test.describe('feel and comfort (0.17)', () => {
  test('round shadows, tap to walk, tap to pick up, and a ball to kick', async ({ page }) => {
    await boot(page);
    expect(await page.evaluate(() => window.__layjou!.shadows!())).toBeGreaterThanOrEqual(2);

    // The ball waits on dry land next to the start; walking into it kicks it.
    const ball = (await page.evaluate(() => window.__layjou!.ball!()))!;
    expect(ball).not.toBeNull();
    await page.evaluate(([x, z]) => window.__layjou!.tapGoal!(x!, z!, true), [ball.x, ball.z]);
    expect(await page.evaluate(() => window.__layjou!.goal!())).not.toBeNull();
    await expect.poll(() => events(page), { timeout: 20_000 }).toContain('ball:kick');
    const kicked = (await page.evaluate(() => window.__layjou!.ball!()))!;
    expect(Math.hypot(kicked.x - ball.x, kicked.z - ball.z)).toBeGreaterThan(0.05);

    // A tap on something to pick up: the character walks there and takes it.
    const start = await player(page);
    const pickup = await page.evaluate(
      ([px, pz]) =>
        window.__layjou!
          .targets!()
          .filter((t) => t.kind === 'pickup' && t.enabled && window.__layjou!.ground!(t.x, t.z) > window.__layjou!.waterLevel! + 0.2)
          .sort((a, b) => Math.hypot(a.x - px!, a.z - pz!) - Math.hypot(b.x - px!, b.z - pz!))[0]!,
      [start.x, start.z],
    );
    await page.evaluate(([x, z]) => window.__layjou!.teleport!(x! - 2.5, z!), [pickup.x, pickup.z]);
    await page.evaluate(([x, z]) => window.__layjou!.tapGoal!(x!, z!), [pickup.x, pickup.z]);
    expect((await page.evaluate(() => window.__layjou!.goal!()))?.target).toBe(pickup.id);
    await expect.poll(async () => (await events(page)).some((e) => e.startsWith('collected:')), { timeout: 20_000 }).toBe(true);
    expect(await page.evaluate(() => window.__layjou!.goal!())).toBeNull();
  });

  test('comfort options: left-handed and big buttons move the touch pad', async ({ page }) => {
    await boot(page);
    await page.keyboard.press('Escape');
    const sheet = page.locator('.lw-sheet');
    await sheet.getByRole('switch', { name: /Mode gaucher|Left-handed/ }).check();
    await sheet.getByRole('switch', { name: /Grands boutons|Big buttons/ }).check();
    await expect(page.locator('body')).toHaveClass(/lw-left-handed/);
    await expect(page.locator('body')).toHaveClass(/lw-big-buttons/);
    // Stored: still there after a reload.
    await page.reload();
    await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
    await expect(page.locator('body')).toHaveClass(/lw-left-handed/);
  });
});
