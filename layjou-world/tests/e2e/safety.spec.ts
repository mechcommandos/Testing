import { expect, test, type Page } from '@playwright/test';
import { boot } from './helpers';

const L = <T>(page: Page, fn: () => T) => page.evaluate(fn);

/** Reads the question in words, as an adult would, and answers it in digits (see store.spec.ts). */
const WORDS: Record<string, number> = {
  three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  trois: 3, quatre: 4, cinq: 5, sept: 7, huit: 8, neuf: 9,
};
async function answerGate(page: Page) {
  const gate = page.locator('.lw-gate');
  await expect(gate).toBeVisible();
  const q = (await gate.locator('.lw-gate-q').textContent())!.toLowerCase();
  const [a, b] = q.split(/[^a-zé]+/).filter((w) => w in WORDS).map((w) => WORDS[w]!);
  expect(a && b, q).toBeTruthy();
  await gate.locator('input').fill(String(a! * b!));
  await gate.locator('[data-gate="ok"]').click();
}

test.describe('1.9: back button, calm animations, break reminder, errors', () => {
  test.use({ locale: 'en-US' });

  test('the Android back button closes the panel on top, one at a time, then lets the app leave', async ({ page }) => {
    const errors = await boot(page);
    // Nothing open: the app may leave (the plugin minimises it).
    expect(await L(page, () => window.__layjou!.back!())).toBe(false);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await L(page, () => window.__layjou!.back!())).toBe(true);
    await expect(page.getByRole('dialog')).toBeHidden();
    // A panel open: back closes it and says so; with nothing left open, the app may leave.
    await page.locator('.lw-bag').click();
    await expect(page.locator('.lw-inventory')).toBeVisible();
    expect(await L(page, () => window.__layjou!.back!())).toBe(true);
    await expect(page.locator('.lw-inventory')).toBeHidden();
    expect(await L(page, () => window.__layjou!.back!())).toBe(false);
    expect(errors).toEqual([]);
  });

  test('"Reduce animations": the setting and the device both calm the page; messages still fade', async ({ page }) => {
    await boot(page);
    expect(await L(page, () => window.__layjou!.calm!())).toBe(false);
    await page.keyboard.press('Escape');
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('switch', { name: 'Reduce animations' }).check();
    await expect.poll(() => L(page, () => window.__layjou!.calm!())).toBe(true);
    await expect(page.locator('html')).toHaveClass(/lw-calm/);
    await expect.poll(() => page.evaluate(() => localStorage.getItem('CapacitorStorage.layjou.settings') ?? '')).toContain('"reduceMotion":true');
    await dialog.getByRole('switch', { name: 'Reduce animations' }).uncheck();
    await expect.poll(() => L(page, () => window.__layjou!.calm!())).toBe(false);
    await page.keyboard.press('Escape');
    // The device's own choice counts too, with no setting touched.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(() => L(page, () => window.__layjou!.calm!())).toBe(true);
    // A message is still shown (a fade, no slide), for as long as before.
    const style = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.className = 'lw-toast';
      (document.querySelector('.lw-toasts') ?? document.body).append(probe);
      const s = getComputedStyle(probe);
      const out = { name: s.animationName, duration: s.animationDuration };
      probe.remove();
      return out;
    });
    expect(style.name).toBe('lw-calm-fade');
    expect(parseFloat(style.duration)).toBeGreaterThan(2);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect.poll(() => L(page, () => window.__layjou!.calm!())).toBe(false);
  });

  test('break reminder: the adult sets it behind the gate; a warning, then a card that only the gate closes', async ({ page }) => {
    const errors = await boot(page);
    await page.keyboard.press('Escape');
    const dialog = page.getByRole('dialog');
    const group = dialog.getByRole('radiogroup', { name: /Break reminder/ });
    // A wrong or cancelled gate changes nothing.
    await group.getByRole('radio', { name: '15 min' }).click();
    await expect(page.locator('.lw-gate')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.lw-gate')).toBeHidden();
    await expect(group.getByRole('radio', { name: 'None' })).toHaveAttribute('aria-checked', 'true');
    await group.getByRole('radio', { name: '15 min' }).click();
    await answerGate(page);
    await expect(group.getByRole('radio', { name: '15 min' })).toHaveAttribute('aria-checked', 'true');
    await expect.poll(() => page.evaluate(() => localStorage.getItem('CapacitorStorage.layjou.settings') ?? '')).toContain('"playBreak":15');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // 13 minutes played: the child is told, softly, and goes on playing.
    await page.evaluate(() => window.__layjou!.rest!.play(13 * 60));
    await expect(page.locator('.lw-toast', { hasText: /break|pause/i })).toBeVisible();
    await expect(page.locator('.lw-rest')).toBeHidden();
    // 15 minutes: the card, every panel closed, nothing moves.
    await page.evaluate(() => window.__layjou!.rest!.play(2 * 60));
    const card = page.locator('.lw-rest');
    await expect(card).toBeVisible();
    await expect(card.locator('[data-rest="continue"]')).toBeVisible();
    expect(await L(page, () => window.__layjou!.rest!.card())).toBe(true);
    // The child cannot dismiss it: Escape and the back button leave it there; the settings do not open over it.
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.__layjou!.back!());
    await expect(card).toBeVisible();
    await expect(page.getByRole('dialog')).toBeHidden();
    // The adult: gate, then the game goes on and a new period starts.
    await card.locator('[data-rest="continue"]').click();
    await answerGate(page);
    await expect(card).toBeHidden();
    expect(await L(page, () => window.__layjou!.rest!.seconds())).toBeLessThan(5);
    expect(await L(page, () => window.__layjou!.events.includes('rest:over'))).toBe(true);
    expect(errors).toEqual([]);
  });

  test('the game cannot start: a cloud and "Try again", not a technical message; it starts once the files are back', async ({ page }) => {
    let broken = true;
    await page.route('**/assets/manifest.json', (route) => (broken ? route.fulfill({ status: 500, body: 'boom' }) : route.continue()));
    await page.goto('/');
    const card = page.locator('#launch-screen .lw-errorcard');
    await expect(card).toBeVisible({ timeout: 60_000 });
    await expect(card.locator('[data-retry]')).toHaveText(/Try again|Réessayer/);
    // The child reads nothing technical; the adult finds it in small letters.
    await expect(card.locator('p')).not.toContainText(/HTTP|manifest|500/i);
    await expect(card.locator('[data-details]')).toContainText(/manifest/i);
    await expect(page.locator('#launch-screen .lw-spinner')).toHaveCount(0);
    // At least 56 px to touch.
    const box = (await card.locator('[data-retry]').boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(55.5);
    broken = false;
    await card.locator('[data-retry]').click();
    await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
    expect(await page.evaluate(() => window.__layjou?.error)).toBeUndefined();
  });

  test('the game file itself does not arrive: one "Try again" button, not a spinner for ever', async ({ page }) => {
    let broken = true;
    await page.route('**/assets/index-*.js', (route) => (broken ? route.abort() : route.continue()));
    await page.goto('/');
    const retry = page.locator('#launch-screen [data-retry]');
    await expect(retry).toBeVisible({ timeout: 30_000 });
    await expect(retry).toHaveText(/Try again|Réessayer/);
    await expect(page.locator('#launch-screen .lw-spinner')).toHaveCount(0);
    broken = false;
    await retry.click();
    await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 80_000 });
  });

  test('a game whose frames keep failing shows a card instead of a frozen picture; the button restarts it', async ({ page }) => {
    const errors = await boot(page);
    // A few bad frames are absorbed: no card.
    await page.evaluate(() => window.__layjou!.safety!.failFrames(3));
    await page.waitForTimeout(1500);
    expect(await L(page, () => window.__layjou!.safety!.stuck())).toBe(false);
    await expect(page.locator('.lw-stuck')).toHaveCount(0);
    // Frames that never work again: after a few seconds, a card with one big button.
    await page.evaluate(() => window.__layjou!.safety!.failFrames(1_000_000));
    const card = page.locator('.lw-stuck .lw-errorcard');
    await expect(card).toBeVisible({ timeout: 40_000 });
    expect(await L(page, () => window.__layjou!.safety!.stuck())).toBe(true);
    await expect(card.locator('[data-retry]')).toHaveText(/Go on|Reprendre/);
    await card.locator('[data-retry]').click();
    await page.waitForFunction(() => window.__layjou?.ready && !window.__layjou.safety!.stuck(), null, { timeout: 80_000 });
    await expect(page.locator('.lw-stuck')).toHaveCount(0);
    // The one error was reported once, not once per frame.
    expect(errors.filter((e) => e.includes('simulated failure')).length).toBeLessThanOrEqual(2);
  });
});
