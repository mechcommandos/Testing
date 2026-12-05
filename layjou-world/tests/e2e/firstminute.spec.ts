import { expect, test } from '@playwright/test';
import { waitPlayer } from './helpers';

const ready = async (page: import('@playwright/test').Page, url: string) => {
  await page.goto(url);
  await page.waitForFunction(() => window.__layjou?.ready || window.__layjou?.error, null, { timeout: 80_000 });
  expect(await page.evaluate(() => window.__layjou?.error)).toBeUndefined();
};

test('launch screen: one big button, nothing else, then the game', async ({ page }) => {
  await ready(page, '/?title');
  const play = page.locator('.lw-title [data-play]');
  await expect(play).toBeVisible();
  // Only the button: no title text above it.
  await expect(page.locator('.lw-title h1')).toHaveCount(0);
  expect((await page.locator('.lw-title').innerText()).trim()).toBe('');
  // A game, not a page: text cannot be selected and a long press opens no browser menu (Copy…).
  expect(await page.evaluate(() => getComputedStyle(document.body).userSelect)).toBe('none');
  expect(await page.evaluate(() => !document.body.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })))).toBe(true);
  // The rest of the interface waits behind the title.
  await expect(page.locator('.lw-hotbar')).toBeHidden();
  const before = await page.evaluate(() => window.__layjou!.player!());
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyW');
  const still = await page.evaluate(() => window.__layjou!.player!());
  expect(Math.hypot(still.x - before.x, still.z - before.z)).toBeLessThan(0.05);
  await play.click({ force: true }); // the button pulses: never "stable" for the test runner
  await expect(page.locator('.lw-title')).toBeHidden();
  await expect(page.locator('.lw-hotbar')).toBeVisible();
});

test('lesson: walk to the spot, pick something up, say hello', async ({ page }) => {
  await ready(page, '/');
  await page.waitForFunction(() => window.__layjou!.tutorial!().step === 'move' && !!window.__layjou!.tutorial!().spot);
  await expect(page.locator('.lw-tuto-steps')).toHaveAttribute('data-tutorial', 'move');
  await expect(page.locator('.lw-tuto-hand')).toBeVisible();
  expect(await page.evaluate(() => window.__layjou!.guide!())).not.toBeNull();
  // The step is also said aloud (the speech engine loads on first use).
  await expect.poll(() => page.evaluate(() => window.__layjou!.narration!()), { timeout: 8000 }).toBeTruthy();
  // One finger is enough: touching the spot walks there.
  const spot = (await page.evaluate(() => window.__layjou!.tutorial!().spot))!;
  await page.evaluate(([x, z]) => window.__layjou!.tapGoal!(x!, z!), [spot.x, spot.z]);
  await page.waitForFunction(() => window.__layjou!.events.includes('tutorial:move:done'), null, { timeout: 20_000 });
  await expect(page.locator('.lw-bravo')).toHaveCount(1);
  await page.waitForFunction(() => window.__layjou!.tutorial!().step === 'pick', null, { timeout: 10_000 });
  // The arrow is over something to pick up: touching it walks there and takes it.
  await page.waitForFunction(() => !!window.__layjou!.guide!());
  const thing = (await page.evaluate(() => window.__layjou!.guide!()))!;
  await page.evaluate(([x, z]) => window.__layjou!.tapGoal!(x!, z!), [thing.x, thing.z]);
  await page.waitForFunction(() => window.__layjou!.events.includes('tutorial:pick:done'), null, { timeout: 30_000 });
  await page.waitForFunction(() => window.__layjou!.tutorial!().step === 'talk', null, { timeout: 10_000 });
  await page.waitForFunction(() => !!window.__layjou!.guide!());
  const friend = (await page.evaluate(() => window.__layjou!.guide!()))!;
  await page.evaluate(([x, z]) => window.__layjou!.tapGoal!(x!, z!), [friend.x, friend.z]);
  await page.waitForFunction(() => window.__layjou!.events.includes('tutorial:talk:done'), null, { timeout: 40_000 });
  await page.waitForFunction(() => !window.__layjou!.tutorial!().on, null, { timeout: 10_000 });
  await expect(page.locator('.lw-tuto-steps')).toBeHidden();
  await waitPlayer(page, 'p.mode === "ground"');
});
