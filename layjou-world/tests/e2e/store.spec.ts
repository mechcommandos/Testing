import { expect, test, type Page } from '@playwright/test';
import { boot } from './helpers';

const ready = async (page: Page) => {
  await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
  await page.evaluate(() => window.__layjou!.skipEncounters!());
};
const store = (page: Page) => page.evaluate(() => window.__layjou!.store!());

/** Reads the question in words, as an adult would, and answers it in digits. */
const WORDS: Record<string, number> = {
  three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  trois: 3, quatre: 4, cinq: 5, sept: 7, huit: 8, neuf: 9,
};
async function answerGate(page: Page, right = true) {
  const gate = page.locator('.lw-gate');
  await expect(gate).toBeVisible();
  const q = (await gate.locator('.lw-gate-q').textContent())!.toLowerCase();
  const [a, b] = q.split(/[^a-zé]+/).filter((w) => w in WORDS).map((w) => WORDS[w]!);
  expect(a && b, q).toBeTruthy();
  // The question really is in words: no digit a child could copy.
  expect(q).not.toMatch(/\d/);
  await gate.locator('input').fill(String(right ? a! * b! : a! * b! + 1));
  await gate.locator('[data-gate="ok"]').click();
}

const acc = (page: Page) => page.evaluate(() => window.__layjou!.accessories!());

async function openAccessories(page: Page, slot: 'head' | 'body' | 'feet') {
  await page.locator('.lw-hanger').click();
  await page.locator('.lw-wardrobe [data-tab="accessories"]').click();
  await page.locator(`.lw-wardrobe [data-slot="${slot}"]`).click();
}

test.describe('v2 step 9: free game, accessory shop and parental gate', () => {
  test('a pack accessory leads to the shop; the gate, then the purchase, makes it wearable', async ({ page }) => {
    const errors = await boot(page);
    expect(await store(page)).toMatchObject({ kind: 'mock', active: [] });
    await openAccessories(page, 'head');
    const star = page.locator('.lw-wardrobe [data-garment="cap-5"]');
    await expect(star).toHaveAttribute('data-locked', 'true');
    // A free accessory is worn at once.
    await page.locator('.lw-wardrobe [data-garment="cap-1"]').click();
    await expect.poll(async () => (await acc(page)).outfit.head?.id).toBe('cap-1');
    await star.click();
    const shop = page.locator('.lw-store');
    await expect(shop).toBeVisible();
    await expect(shop.locator('.lw-store-note.lw-test')).toBeVisible();
    await expect(shop.locator('.lw-offer-items img')).toHaveCount(6);
    const buy = shop.locator('[data-buy="pack_star"]');
    // Localized price from the (test) store, never a hard-coded label.
    await expect(buy).toContainText(/1[.,]99/);

    // A wrong answer: nothing is bought, a new question is asked.
    await buy.click();
    const first = await page.locator('.lw-gate-q').textContent();
    await answerGate(page, false);
    await expect(page.locator('.lw-gate-msg')).not.toBeEmpty();
    expect(await page.locator('.lw-gate-q').textContent()).not.toBe(first);
    expect((await store(page)).active).toEqual([]);
    await page.locator('[data-gate="cancel"]').click();
    await expect(page.locator('.lw-gate')).toBeHidden();

    await buy.click();
    await answerGate(page);
    await expect.poll(async () => (await store(page)).active).toEqual(['pack_star']);
    await expect(shop.locator('[data-buy="pack_star"]')).toBeDisabled();
    await expect(page.locator('.lw-toast').last()).toBeVisible();
    await shop.locator('h2 .lw-close').click();

    await openAccessories(page, 'head');
    await expect(star).not.toHaveAttribute('data-locked', 'true');
    await star.click();
    await page.locator('.lw-wardrobe [data-dye="#7fb5ff"]').click();
    await expect.poll(async () => (await acc(page)).outfit.head).toEqual({ id: 'cap-5', dye: '#7fb5ff' });
    expect((await acc(page)).meshes).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('accessories and their colours are saved; slippers go on both feet', async ({ page }) => {
    await boot(page);
    await openAccessories(page, 'feet');
    await page.locator('.lw-wardrobe [data-garment="slipper-2"]').click();
    await page.locator('.lw-wardrobe [data-dye="#9bd77f"]').click();
    await expect.poll(async () => (await acc(page)).meshes).toBe(4);
    await expect.poll(() => page.evaluate(() => window.__layjou!.events.some((e) => e.startsWith('save:wardrobe')))).toBe(true);
    // The dye is written by a later save than the garment: wait for it before reloading.
    await expect.poll(() => page.evaluate(() => localStorage.getItem('CapacitorStorage.layjou.save') ?? '')).toContain('#9bd77f');
    await page.reload();
    await ready(page);
    await expect.poll(async () => (await acc(page)).outfit.feet).toEqual({ id: 'slipper-2', dye: '#9bd77f' });
    await expect.poll(async () => (await acc(page)).meshes).toBe(4);
  });

  test('Ask to Buy: pending unlocks nothing until a parent approves', async ({ page }) => {
    await page.goto('/?store=pending');
    await ready(page);
    await page.evaluate(() => window.__layjou!.storeOpen!());
    await page.locator('.lw-store [data-buy="pack_star"]').click();
    await answerGate(page);
    await expect(page.locator('.lw-store [data-buy="pack_star"]')).toContainText('⏳');
    expect(await store(page)).toMatchObject({ pending: ['pack_star'], active: [] });
    await page.evaluate(() => window.__layjou!.approvePending!());
    await expect.poll(async () => (await store(page)).active).toEqual(['pack_star']);
    await expect(page.locator('.lw-store [data-buy="pack_star"]')).toContainText('✓');
  });

  test('a refund takes the pack accessory off; free ones and progress stay', async ({ page }) => {
    await page.goto('/?owned=pack_star');
    await ready(page);
    await openAccessories(page, 'head');
    await page.locator('.lw-wardrobe [data-garment="bow-5"]').click();
    await page.locator('.lw-wardrobe [data-slot="feet"]').click();
    await page.locator('.lw-wardrobe [data-garment="slipper-1"]').click();
    await expect.poll(async () => (await acc(page)).outfit.head?.id).toBe('bow-5');
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.__layjou!.give!('pebbles', 3));
    await page.evaluate(() => window.__layjou!.refund!('pack_star'));
    await expect.poll(async () => (await acc(page)).outfit.head).toBeNull();
    expect((await acc(page)).outfit.feet?.id).toBe('slipper-1');
    await page.evaluate(() => window.__layjou!.save!());
    // Next start without the test grant (`?owned` would buy it again).
    await page.goto('/');
    await ready(page);
    expect((await acc(page)).outfit).toMatchObject({ head: null, feet: { id: 'slipper-1' } });
    const inv = await page.evaluate(() => window.__layjou!.inventory!());
    expect(inv.slots.some((s) => s?.item === 'pebbles')).toBe(true);
    // Restore (behind the gate) asks the store: nothing owned any more.
    await page.evaluate(() => window.__layjou!.storeOpen!());
    await page.locator('.lw-store [data-store="restore"]').click();
    await answerGate(page);
    await expect(page.locator('.lw-toast').last()).toBeVisible();
    expect((await store(page)).active).toEqual([]);
  });

  test('the technical report waits for the parental gate', async ({ page }) => {
    await boot(page);
    await page.keyboard.press('Escape');
    await page.locator('[data-save="perf"]').click();
    await expect(page.locator('.lw-gate')).toBeVisible();
    await page.locator('[data-gate="cancel"]').click();
    await expect(page.locator('.lw-gate')).toBeHidden();
  });
});
