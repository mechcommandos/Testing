import { expect, test, type Page } from '@playwright/test';
import { boot, player } from './helpers';

const ready = async (page: Page) => {
  await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
  await page.evaluate(() => window.__layjou!.skipEncounters!());
};
/** Waits for the reload that follows a trip, until the new island is ready. */
async function arrive(page: Page, zone: string) {
  await expect
    .poll(() => page.evaluate(() => (window.__layjou?.ready ? window.__layjou.world!().zone : null)).catch(() => null), { timeout: 80_000 })
    .toBe(zone);
  await page.evaluate(() => window.__layjou!.skipEncounters!());
}
const store = (page: Page) => page.evaluate(() => window.__layjou!.store!());

async function approach(page: Page, id: string) {
  const t = (await page.evaluate(() => window.__layjou!.targets!())).find((x) => x.id === id)!;
  expect(t, id).toBeDefined();
  await page.evaluate(([x, z]) => {
    const l = window.__layjou!;
    l.teleport!(x, z - 1.4);
    l.face!(x, z);
  }, [t.x, t.z] as const);
  await page.waitForFunction((tid) => window.__layjou!.focus!()?.id === tid, id, { timeout: 15_000 });
}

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

test.describe('v2 step 9: demo, shop and parental gate', () => {
  test('demo: a locked island leads to the shop; the gate, then the purchase, opens it', async ({ page }) => {
    const errors = await boot(page, { demo: true });
    expect(await store(page)).toMatchObject({ kind: 'mock', active: [], unlocked: { beach: true, forest: false, mountain: false, park: false } });
    await page.locator('canvas').click();
    await approach(page, 'travel');
    await page.keyboard.press('KeyE');
    await expect(page.locator('.lw-travel [data-zone="forest"]')).toHaveAttribute('data-locked', 'true');
    await page.locator('.lw-travel [data-zone="forest"]').click();
    // No travel: the shop opens with a soft word about the forest.
    const shop = page.locator('.lw-store');
    await expect(shop).toBeVisible();
    await expect(shop.locator('.lw-store-note.lw-test')).toBeVisible();
    expect(await page.evaluate(() => window.__layjou!.events.includes('locked:forest'))).toBe(true);
    const buy = shop.locator('[data-buy="full_game"]');
    // Localized price from the (test) store, never a hard-coded label.
    await expect(buy).toContainText(/6[.,]99/);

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
    await expect.poll(async () => (await store(page)).unlocked.forest).toBe(true);
    await expect(shop.locator('[data-buy="full_game"]')).toBeDisabled();
    await expect(page.locator('.lw-toast').last()).toBeVisible();
    await shop.locator('h2 .lw-btn').click();
    await expect(shop).toBeHidden();

    // Now the forest is open, with its friends.
    await approach(page, 'travel');
    await page.keyboard.press('KeyE');
    await expect(page.locator('.lw-travel')).toBeVisible();
    await expect(page.locator('.lw-travel [data-zone="forest"]')).not.toHaveAttribute('data-locked', 'true');
    await page.locator('.lw-travel [data-zone="forest"]').click();
    await arrive(page, 'forest');
    expect((await page.evaluate(() => window.__layjou!.npcs!())).map((n) => n.id).sort()).toEqual(['orlune', 'sivelle']);
    expect(errors).toEqual([]);
  });

  test('Ask to Buy: pending unlocks nothing until a parent approves', async ({ page }) => {
    await page.goto('/?store=pending');
    await ready(page);
    await page.evaluate(() => window.__layjou!.storeOpen!());
    await page.locator('.lw-store [data-buy="full_game"]').click();
    await answerGate(page);
    await expect(page.locator('.lw-store [data-buy="full_game"]')).toContainText('⏳');
    expect(await store(page)).toMatchObject({ pending: ['full_game'], unlocked: { forest: false } });
    await page.evaluate(() => window.__layjou!.approvePending!());
    await expect.poll(async () => (await store(page)).unlocked.forest).toBe(true);
    await expect(page.locator('.lw-store [data-buy="full_game"]')).toContainText('✓');
  });

  test('a refund locks the island again: the next start is on the beach, progress kept', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => window.__layjou!.give!('pebbles', 3));
    await page.locator('canvas').click();
    await approach(page, 'travel');
    await page.keyboard.press('KeyE');
    await page.locator('.lw-travel [data-zone="mountain"]').click();
    await arrive(page, 'mountain');
    await page.evaluate(() => window.__layjou!.refund!('full_game'));
    await page.evaluate(() => window.__layjou!.save!());
    await page.reload();
    await ready(page);
    expect((await page.evaluate(() => window.__layjou!.world!())).zone).toBe('beach');
    await expect(page.locator('.lw-hint')).toBeVisible();
    const inv = await page.evaluate(() => window.__layjou!.inventory!());
    expect(inv.slots.some((s) => s?.item === 'pebbles')).toBe(true);
    // Restore (behind the gate) asks the store: nothing owned any more.
    await page.evaluate(() => window.__layjou!.storeOpen!());
    await page.locator('.lw-store [data-store="restore"]').click();
    await answerGate(page);
    await expect(page.locator('.lw-toast').last()).toBeVisible();
    expect((await store(page)).unlocked.mountain).toBe(false);
  });

  test('data settings (export, import, new game) wait for the parental gate', async ({ page }) => {
    await boot(page, { demo: true });
    await page.keyboard.press('Escape');
    const download = page.waitForEvent('download', { timeout: 3000 }).catch(() => null);
    await page.getByRole('button', { name: /Exporter|Export/ }).click();
    await expect(page.locator('.lw-gate')).toBeVisible();
    await page.locator('[data-gate="cancel"]').click();
    expect(await download).toBeNull();
  });

  test('demo: the bridge to a locked island stops the player gently, with a word', async ({ page }) => {
    const errors = await boot(page, { demo: true });
    const toPark = (await page.evaluate(() => window.__layjou!.bridges!())).find((b) => b.walkable && [b.a, b.b].includes('park'))!;
    // D = +X with the starting camera (no click: it would turn the camera).
    await page.evaluate((b) => window.__layjou!.teleport!(38.5, b.lateral), toPark);
    await page.keyboard.down('KeyD');
    await expect.poll(() => page.evaluate(() => window.__layjou!.events.includes('locked:park')), { timeout: 15_000 }).toBe(true);
    await expect(page.locator('.lw-toast').last()).toContainText(/Park|parc/i);
    await page.waitForTimeout(1500);
    await page.keyboard.up('KeyD');
    expect(await page.evaluate(() => window.__layjou!.world!().zone)).toBe('beach');
    expect(await page.evaluate(() => window.__layjou!.events.some((e) => e.startsWith('travel:')))).toBe(false);
    // Still on the beach side of the channel, on the deck.
    expect((await player(page)).x).toBeLessThan(45);
    expect(errors).toEqual([]);
  });
});
