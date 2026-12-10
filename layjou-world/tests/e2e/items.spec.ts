import { expect, test, type Page } from '@playwright/test';
import { boot } from './helpers';
import { readFileSync } from 'node:fs';

const crops = Object.keys(JSON.parse(readFileSync('src/data/gameplay.json', 'utf8')).gardens.crops as object);

const L = (page: Page) => page.evaluate(() => window.__layjou!);
const inv = (page: Page) => page.evaluate(() => window.__layjou!.inventory!());
const count = async (page: Page, item: string) => (await inv(page)).slots.reduce((n, s) => n + (s?.item === item ? s.count : 0), 0);

/** Puts the player next to (x, z), on the given side, facing it. */
async function stand(page: Page, x: number, z: number, dx: number, dz: number) {
  await page.evaluate(([x, z, dx, dz]) => {
    const l = window.__layjou!;
    l.teleport!(x + dx, z + dz);
    l.face!(x, z);
  }, [x, z, dx, dz] as const);
  await page.waitForTimeout(150);
}

test.describe('step 4: interactions, inventory, tools, crafting', () => {
  test('pick up a beach item with the interact key', async ({ page }) => {
    const errors = await boot(page);
    await page.locator('canvas').click();
    const pickups = (await page.evaluate(() => window.__layjou!.targets!())).filter((t) => t.kind === 'pickup');
    expect(pickups.length).toBeGreaterThan(0);
    const before = (await inv(page)).slots.filter(Boolean).length;
    let picked = false;
    for (const p of pickups) {
      for (const [dx, dz] of [[0, -0.9], [0.9, 0], [0, 0.9], [-0.9, 0]] as const) {
        await stand(page, p.x, p.z, dx, dz);
        const focus = await page.evaluate(() => window.__layjou!.focus!());
        if (focus?.id !== p.id) continue;
        await expect(page.locator('.lw-prompt')).toBeVisible();
        // The toast fades after 2.6 s: start watching before the key press (slow software rendering).
        const toast = page.locator('.lw-toast').first().waitFor({ state: 'attached', timeout: 10_000 });
        await page.keyboard.press('KeyE');
        await page.waitForFunction((id) => !window.__layjou!.targets!().find((t) => t.id === id)!.enabled, p.id);
        await toast;
        picked = true;
        break;
      }
      if (picked) break;
    }
    expect(picked).toBe(true);
    expect((await inv(page)).slots.filter(Boolean).length).toBe(before + 1);
    expect((await L(page)).events.some((e) => e.startsWith('collected:'))).toBe(true);
    expect(errors).toEqual([]);
  });

  test('collecting a scattered shell removes its rendered instance and survives reload', async ({ page }) => {
    await boot(page);
    const shell = await page.evaluate(() => window.__layjou!.targets!().find(t => t.id.includes(':scatter:model.shell:'))!);
    expect(shell).toBeTruthy();
    await stand(page, shell.x, shell.z, 0, -.2);
    await expect.poll(() => page.evaluate(() => window.__layjou!.focus!()?.id)).toBe(shell.id);
    const visible = () => page.evaluate(({ x, z }) =>
      window.__layjou!.renderedOrigins!('model.shell').some(([px, pz]) => Math.hypot(px - x, pz - z) < .02), shell);
    await expect.poll(visible).toBe(true);
    const quantity = await count(page, 'shell');
    await page.keyboard.press('KeyE');
    await expect.poll(() => count(page, 'shell')).toBe(quantity + 1);
    await expect.poll(visible).toBe(false);
    await page.evaluate(() => window.__layjou!.save!());
    await page.reload();
    await page.waitForFunction(() => window.__layjou?.ready);
    expect(await page.evaluate(id => window.__layjou!.targets!().find(t => t.id === id)?.enabled, shell.id)).toBe(false);
  });

  test('dig with the shovel and shake a palm with the hatchet', async ({ page }) => {
    await boot(page);
    await page.locator('canvas').click();
    await page.evaluate(() => window.__layjou!.equip!('tool-shovel'));
    await expect(page.locator('.lw-slot[data-tool="tool-shovel"]')).toHaveAttribute('aria-pressed', 'true');
    // The leaf glider works by itself (jump twice): it is in the bag but has no button in the toolbar.
    expect((await page.evaluate(() => window.__layjou!.inventory!())).slots.some((s) => s?.item === 'tool-leaf-glider')).toBe(true);
    await expect(page.locator('.lw-hotbar [data-tool="tool-leaf-glider"]')).toHaveCount(0);
    // The equipped tool is carried in the hand.
    await expect.poll(() => page.evaluate(() => window.__layjou!.heldTool!()), { timeout: 40_000 }).toEqual({ item: 'tool-shovel', visible: true });
    const start = (await inv(page)).slots.filter(Boolean).length;
    await page.keyboard.press('KeyF');
    await page.waitForFunction(() => window.__layjou!.events.some((e) => e.startsWith('collected:')));
    expect((await inv(page)).slots.filter(Boolean).length).toBeGreaterThan(start);
    // Same spot again: already dug.
    await page.waitForTimeout(700);
    await page.keyboard.press('KeyF');
    await expect(page.locator('.lw-toast').last()).toContainText(/déjà|already/i);

    // Hatchet on a palm drops fruit.
    await page.keyboard.press('KeyR'); // next tool
    await page.evaluate(() => window.__layjou!.equip!('tool-axe'));
    const tree = (await page.evaluate(() => window.__layjou!.trees!()))[0]!;
    await stand(page, tree.x, tree.z, 0, -1.2);
    const n = (await L(page)).events.filter((e) => e.startsWith('collected:')).length;
    await page.keyboard.press('KeyF');
    await page.waitForFunction((n) => window.__layjou!.events.filter((e) => e.startsWith('collected:')).length > n, n);
  });

  test('craft a lantern at the workshop, then open the bag', async ({ page }) => {
    await boot(page);
    await page.locator('canvas').click();
    await page.evaluate(() => {
      window.__layjou!.give!('shell', 3);
      window.__layjou!.give!('pebbles', 1);
    });
    const box = (await page.evaluate(() => window.__layjou!.boxes!())).find((b) => b.id === 'workshop')!;
    const cx = (box.minX + box.maxX) / 2;
    await stand(page, cx, (box.minZ + box.maxZ) / 2, 0, (box.maxZ - box.minZ) / 2 + 0.8);
    expect((await page.evaluate(() => window.__layjou!.focus!()))?.kind).toBe('station');
    await page.keyboard.press('KeyE');
    const craftBtn = page.locator('.lw-craft [data-recipe="shell-lantern"]');
    await expect(craftBtn).toBeEnabled();
    const lanterns = await count(page, 'lantern');
    await craftBtn.click();
    await expect.poll(() => count(page, 'lantern')).toBe(lanterns + 1);
    expect(await count(page, 'shell')).toBe(0);
    await expect(page.locator('.lw-craft [data-recipe="shell-lantern"]')).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(page.locator('.lw-craft')).toBeHidden();

    await page.keyboard.press('KeyI');
    await expect(page.locator('.lw-inventory')).toBeVisible();
    await expect(page.locator('.lw-inventory [data-item="lantern"]')).toBeVisible();
    await page.locator('.lw-inventory [data-item="tool-net"]').click();
    expect((await inv(page)).equipped).toBe('tool-net');
    await page.keyboard.press('Escape');
    await expect(page.locator('.lw-inventory')).toBeHidden();
  });

  test('forest vegetable plot: the prompt names its crop and the shovel digs it up', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/?zone=forest');
    await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
    const gardens = await page.evaluate(() => window.__layjou!.gardens!());
    expect(gardens.length).toBeGreaterThanOrEqual(5);
    const g = gardens[0]!;
    await page.locator('canvas').click();
    await page.evaluate(() => window.__layjou!.equip!('tool-shovel'));
    await stand(page, g.x, g.z, -(g.radius - 0.3), 0);
    await expect(page.locator('.lw-prompt')).toContainText(/Creuser|Dig/);
    await page.keyboard.press('KeyF');
    await page.waitForFunction(() => window.__layjou!.events.some((e) => e.startsWith('collected:')));
    // A vegetable (mostly the plot's own crop), never a beach shell.
    const got = (await L(page)).events.find((e) => e.startsWith('collected:'))!.slice('collected:'.length);
    expect(crops).toContain(got);
    expect(await count(page, got)).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });
});
