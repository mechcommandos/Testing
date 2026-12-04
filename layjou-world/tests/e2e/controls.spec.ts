import { test, expect } from '@playwright/test';
import { boot, events, player, waitPlayer } from './helpers';

test.describe('keyboard & mouse', () => {
  test('walk, run, jump, glide', async ({ page }) => {
    const errors = await boot(page);
    const start = await player(page);
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(1200);
    const walking = await player(page);
    expect(walking.anim).toBe('walk');
    await page.keyboard.down('ShiftLeft');
    await page.waitForTimeout(700);
    expect((await player(page)).anim).toBe('run');
    await page.keyboard.up('ShiftLeft');
    await page.keyboard.up('KeyW');
    const moved = await player(page);
    expect(Math.hypot(moved.x - start.x, moved.z - start.z)).toBeGreaterThan(2);

    // Jump, then press again while airborne to open the glider.
    await page.keyboard.press('Space');
    await waitPlayer(page, `p.mode === 'air'`);
    await page.keyboard.press('Space');
    await waitPlayer(page, `p.mode === 'ground'`);
    const ev = await events(page);
    expect(ev).toContain('jump');
    expect(ev).toContain('glideStart');
    expect(ev).toContain('land');
    expect(errors).toEqual([]);
  });

  test('swim and dive beyond the shore', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => window.__layjou!.teleport!(0, 40));
    await waitPlayer(page, `p.mode === 'swim'`);
    expect((await player(page)).anim).toBe('swim');
    await page.keyboard.down('KeyC');
    await waitPlayer(page, `p.mode === 'dive'`);
    await page.waitForTimeout(400);
    const deep = await player(page);
    await page.keyboard.up('KeyC');
    await waitPlayer(page, `p.mode === 'swim' && p.y > ${deep.y + 0.3}`);
  });

  test('climb the workshop and mantle onto the roof', async ({ page }) => {
    await boot(page);
    const box = (await page.evaluate(() => window.__layjou!.boxes!())).find((b) => b.climbable)!;
    expect(box).toBeTruthy();
    // Camera looks along -Z at start, so D = +X (toward the wall) and W = forward/up.
    await page.evaluate(({ x, z }) => window.__layjou!.teleport!(x, z), { x: box.minX - 1.2, z: (box.minZ + box.maxZ) / 2 });
    await page.keyboard.down('KeyD');
    await page.keyboard.down('KeyW');
    await waitPlayer(page, `p.mode === 'climb'`);
    await page.keyboard.up('KeyD');
    await waitPlayer(page, `p.mode === 'ground' && p.y > ${box.maxY - 0.2}`, 20_000);
    await page.keyboard.up('KeyW');
    expect(await events(page)).toContain('mantle');
  });

  test('remap a key in the settings, persisted after reload', async ({ page }) => {
    await boot(page);
    await page.keyboard.press('Escape');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('radio', { name: 'English' }).click();
    await expect(dialog.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Change : Jump / glide' }).click();
    await page.keyboard.press('KeyJ');
    await expect(dialog.locator('kbd', { hasText: /^J$/ })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await page.keyboard.press('KeyJ');
    await waitPlayer(page, `p.mode === 'air'`);

    await page.reload();
    await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await waitPlayer(page, `p.mode === 'ground'`);
    await page.keyboard.press('KeyJ');
    await waitPlayer(page, `p.mode === 'air'`);
  });
});

test.describe('touch', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

  test('virtual joystick moves the player and the jump button jumps', async ({ page }) => {
    const errors = await boot(page);
    await expect(page.locator('.lw-touch')).toBeVisible();
    const start = await player(page);
    await page.evaluate(() => {
      const zone = document.querySelector('.lw-touch')!;
      const fire = (type: string, x: number, y: number) =>
        zone.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: true }));
      fire('pointerdown', 150, 250);
      fire('pointermove', 150, 170); // full up = forward
    });
    await page.waitForTimeout(1200);
    const moved = await player(page);
    expect(moved.anim).toBe('run'); // full deflection >= runThreshold
    expect(Math.hypot(moved.x - start.x, moved.z - start.z)).toBeGreaterThan(2);
    await page.evaluate(() => {
      document.querySelector('.lw-touch')!.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', bubbles: true }));
      const jump = document.querySelector('[data-action=jump]')!;
      jump.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 8, pointerType: 'touch', bubbles: true }));
    });
    await waitPlayer(page, `p.mode === 'air'`);
    await page.evaluate(() =>
      document.querySelector('[data-action=jump]')!.dispatchEvent(new PointerEvent('pointerup', { pointerId: 8, pointerType: 'touch', bubbles: true })),
    );
    await page.screenshot({ path: 'test-results/touch.png' });
    expect(errors).toEqual([]);
  });
});

test.describe('gamepad', () => {
  test('left stick moves and runs, A jumps (standard mapping)', async ({ page }) => {
    // Stub the Gamepad API: left stick fully forward, then press A.
    await page.addInitScript(() => {
      const pad = {
        id: 'stub', index: 0, connected: true, mapping: 'standard', timestamp: 0,
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
      };
      (window as unknown as { __pad: typeof pad }).__pad = pad;
      Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] });
    });
    const errors = await boot(page);
    const start = await player(page);
    await page.evaluate(() => ((window as unknown as { __pad: { axes: number[] } }).__pad.axes[1] = -1));
    await waitPlayer(page, `p.anim === 'run' && Math.hypot(p.x - ${start.x}, p.z - ${start.z}) > 2`);
    const moved = await player(page);
    expect(moved.anim).toBe('run');
    expect(Math.hypot(moved.x - start.x, moved.z - start.z)).toBeGreaterThan(2);
    await page.evaluate(() => {
      const pad = (window as unknown as { __pad: { axes: number[]; buttons: Array<{ pressed: boolean }> } }).__pad;
      pad.axes[1] = 0;
      pad.buttons[0]!.pressed = true;
    });
    await waitPlayer(page, `p.mode === 'air'`);
    expect(errors).toEqual([]);
  });
});
