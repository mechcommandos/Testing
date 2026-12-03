import { expect, type Page } from '@playwright/test';

export async function boot(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/');
  await page.waitForFunction(() => window.__layjou?.ready || window.__layjou?.error, null, { timeout: 80_000 });
  expect(await page.evaluate(() => window.__layjou?.error)).toBeUndefined();
  return errors;
}

export const player = (page: Page) => page.evaluate(() => window.__layjou!.player!());
export const events = (page: Page) => page.evaluate(() => window.__layjou!.events.slice());

/** Waits (polling) until the predicate on the player state holds. */
export async function waitPlayer(page: Page, fn: string, timeout = 15_000): Promise<void> {
  await page.waitForFunction(`(() => { const p = window.__layjou.player(); return ${fn}; })()`, null, { timeout });
}
