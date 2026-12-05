import { expect, type Page } from '@playwright/test';

/** Boots the game. Encounter triggers (step 5) are skipped unless asked, so movement tests are not interrupted; the lesson is always skipped. */
export async function boot(page: Page, opts: { encounters?: boolean } = {}): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/');
  await page.waitForFunction(() => window.__layjou?.ready || window.__layjou?.error, null, { timeout: 80_000 });
  expect(await page.evaluate(() => window.__layjou?.error)).toBeUndefined();
  if (!opts.encounters) await page.evaluate(() => window.__layjou!.skipEncounters!());
  // The first-minute lesson holds the encounters back; it has its own spec (firstminute.spec.ts).
  else await page.evaluate(() => window.__layjou!.endTutorial!());
  return errors;
}

export const player = (page: Page) => page.evaluate(() => window.__layjou!.player!());
export const events = (page: Page) => page.evaluate(() => window.__layjou!.events.slice());

/** Waits (polling) until the predicate on the player state holds. */
export async function waitPlayer(page: Page, fn: string, timeout = 15_000): Promise<void> {
  await page.waitForFunction(`(() => { const p = window.__layjou.player(); return ${fn}; })()`, null, { timeout });
}
