import { expect, test } from '@playwright/test';
import { boot } from './helpers';

test('meet LayJou, finish "first tide", give a present, friendship grows', async ({ page }) => {
  const errors = await boot(page, { encounters: true });
  await page.locator('canvas').click();
  const melo = (await page.evaluate(() => window.__layjou!.npcs!())).find((n) => n.id === 'melo')!;

  // Walking into the encounter trigger opens the welcome dialogue and starts the quest.
  await page.evaluate(([x, z]) => window.__layjou!.teleport!(x + 1, z + 1), [melo.x, melo.z] as const);
  const box = page.locator('.lw-dialogue');
  await expect(box).toBeVisible();
  await expect(box).toContainText('LayJou');
  await expect(box).toContainText(/coquillages|shells/);
  // The line is read aloud with LayJou's own voice profile (platform text-to-speech).
  await expect.poll(() => page.evaluate(() => window.__layjou!.voice!()?.npc), { timeout: 5000 }).toBe('melo');
  const spoken = await page.evaluate(() => window.__layjou!.voice!());
  expect(spoken?.text).toMatch(/coquillages|shells/);
  expect(spoken?.pitch).toBeGreaterThan(1);
  expect((await page.evaluate(() => window.__layjou!.quests!())).active).toEqual(['first-tide']);
  await expect(page.locator('.lw-quests [data-quest="first-tide"]')).toContainText('0/3');
  await box.locator('[data-choice="bye"]').click();
  await expect(box).toBeHidden();

  // The list is folded into one small button so it never covers the screen; a touch unfolds it, a second folds it.
  const fold = page.locator('.lw-quests .toggle');
  const questRow = page.locator('.lw-quests [data-quest="first-tide"]');
  await expect(fold).toBeVisible();
  expect(Number(await fold.textContent())).toBe(await page.locator('.lw-quests .list > div').count());
  await expect(questRow).toBeHidden();
  await fold.click();
  await expect(questRow).toBeVisible();
  await expect(fold).toHaveAttribute('aria-expanded', 'true');
  await fold.click();
  await expect(questRow).toBeHidden();

  // Bring 3 shells: the tracker turns ready, talking offers to hand them in.
  await page.evaluate(() => window.__layjou!.give!('shell', 3));
  await expect(page.locator('.lw-quests [data-quest="first-tide"]')).toHaveClass(/ready/);
  await page.evaluate(([x, z]) => {
    window.__layjou!.teleport!(x, z - 1);
    window.__layjou!.face!(x, z);
  }, [melo.x, melo.z] as const);
  await page.waitForFunction(() => window.__layjou!.focus!()?.kind === 'npc');
  await page.keyboard.press('KeyE');
  await box.locator('[data-choice="give"]').click();
  await expect(box).toContainText(/Merci|Thank you/);
  const q = await page.evaluate(() => window.__layjou!.quests!());
  expect(q.done).toEqual(['first-tide']);
  const items = await page.evaluate(() => window.__layjou!.inventory!());
  expect(items.slots.some((s) => s?.item === 'lantern')).toBe(true);
  expect(items.slots.some((s) => s?.item === 'shell')).toBe(false);
  await expect(page.locator('.lw-quests [data-quest="first-tide"]')).toHaveCount(0);

  // A present: shell is LayJou's favorite; only one present per day.
  await box.locator('[data-choice="next"]').click();
  await page.evaluate(() => window.__layjou!.give!('shell', 2));
  const before = await page.evaluate(() => window.__layjou!.friendship!('melo'));
  await box.locator('[data-choice="gift"]').click();
  await box.locator('[data-gift="shell"]').click();
  await expect(box).toContainText(/préféré|favorite/);
  const after = await page.evaluate(() => window.__layjou!.friendship!('melo'));
  expect(after.points).toBeGreaterThan(before.points);
  await box.locator('[data-choice="next"]').click();
  await box.locator('[data-choice="gift"]').click();
  await box.locator('[data-gift="shell"]').click();
  await expect(box).toContainText(/déjà|already/);
  await page.keyboard.press('Escape');
  await expect(box).toBeHidden();
  expect(errors).toEqual([]);
});
