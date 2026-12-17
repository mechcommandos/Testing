import { expect, test, type Page } from '@playwright/test';
import { boot } from './helpers';

const L = <T>(page: Page, fn: () => T) => page.evaluate(fn);
/** The last line given to the narrator's voice (the first one waits for the speech engine to answer). */
const said = (page: Page) => expect.poll(() => page.evaluate(() => window.__layjou!.narration!()), { timeout: 10_000 });

/** Visible things a finger can touch that are smaller than `min` px, as "WxH name". */
const small = (page: Page, min: number, skip: string) =>
  page.evaluate(
    ([min, skip]) => {
      const out: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>('button,[role="button"],input,select,summary,a[href],.lw-dye,.lw-acc,.lw-outfit')) {
        const r = el.getBoundingClientRect();
        const st = getComputedStyle(el);
        if (r.width === 0 || r.height === 0 || st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) === 0) continue;
        if (el.closest('[hidden]') || (skip && el.matches(skip))) continue;
        if (r.width < min - 0.5 || r.height < min - 0.5) out.push(`${Math.round(r.width)}x${Math.round(r.height)} ${el.className || el.tagName}`);
      }
      return [...new Set(out)];
    },
    [min, skip] as const,
  );

/** Puts the player next to (x, z), facing it. */
async function stand(page: Page, x: number, z: number, dx: number, dz: number) {
  await page.evaluate(([x, z, dx, dz]) => {
    const l = window.__layjou!;
    l.teleport!(x + dx, z + dz);
    l.face!(x, z);
  }, [x, z, dx, dz] as const);
  await page.waitForTimeout(150);
}

test.describe('1.8: for children who cannot read yet', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, locale: 'fr-FR' });

  test('what a finger touches is at least 56 px, on every screen a child opens', async ({ page }) => {
    const errors = await boot(page);
    await expect(page.locator('.lw-touch')).toBeVisible();
    // The five tools of the toolbar stay at 52 px (their size was chosen in 1.6.1); nothing is under that.
    const tools = '.lw-hotbar .lw-slot';
    expect(await small(page, 56, tools), 'game screen').toEqual([]);
    expect(await small(page, 52, ''), 'toolbar').toEqual([]);
    // The small "next tool" bubble no longer sits on its neighbours.
    const boxes = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.lw-bubble')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => ({ a: b.dataset.action!, r: b.getBoundingClientRect().toJSON() as DOMRect })));
    const next = boxes.find((b) => b.a === 'nextTool')!;
    for (const other of boxes.filter((b) => b !== next)) {
      const gap = Math.hypot(next.r.x + next.r.width / 2 - (other.r.x + other.r.width / 2), next.r.y + next.r.height / 2 - (other.r.y + other.r.height / 2)) - next.r.width / 2 - other.r.width / 2;
      expect(gap, `next tool / ${other.a}`).toBeGreaterThanOrEqual(0);
    }
    await page.locator('.lw-bag').tap();
    await expect(page.locator('.lw-inventory')).toBeVisible();
    expect(await small(page, 56, tools), 'bag').toEqual([]);
    await page.locator('.lw-inventory .lw-close').tap();
    await page.locator('.lw-album-btn').tap();
    await expect(page.locator('.lw-album')).toBeVisible();
    expect(await small(page, 56, tools), 'album').toEqual([]);
    await page.locator('.lw-album .lw-close').tap();
    await page.locator('.lw-top .lw-hanger').tap();
    await expect(page.locator('.lw-wardrobe')).toBeVisible();
    expect(await small(page, 56, tools), 'wardrobe').toEqual([]);
    // Accessories: the colour swatches were 34 px.
    await page.locator('.lw-wardrobe-tabs button').nth(1).tap();
    const acc = page.locator('.lw-acc:not([data-locked=true])').first();
    if (await acc.count()) await acc.tap();
    await page.waitForTimeout(200);
    expect(await small(page, 56, tools), 'accessories').toEqual([]);
    expect(errors).toEqual([]);
  });

  test('party games: the buttons over the game are 56 px too', async ({ page }) => {
    await page.goto('/?zone=festival&hour=11&weather=clear');
    await page.waitForFunction(() => window.__layjou?.ready || window.__layjou?.error, null, { timeout: 80_000 });
    await L(page, () => window.__layjou!.skipEncounters!());
    await L(page, () => window.__layjou!.partyStart!('drinks'));
    await expect(page.locator('.lw-partyhud button').first()).toBeVisible();
    expect(await small(page, 56, '.lw-hotbar .lw-slot')).toEqual([]);
    // The rule of the game: said by a message with the game's picture, and read aloud.
    expect((await L(page, () => window.__layjou!.notices!())).kinds).toContain('party');
    await said(page).toMatch(/invité|couleur/i);
  });

  test('the action is a picture before it is a word', async ({ page }) => {
    const errors = await boot(page);
    // Nothing to do: the round button shows an open hand (it used to look like a clock).
    await L(page, () => window.__layjou!.teleport!(0, 12));
    const idle = await page.locator('.lw-bubble[data-action=interact] svg').innerHTML();
    const pickups = (await L(page, () => window.__layjou!.targets!())).filter((t) => t.kind === 'pickup' && t.enabled);
    let seen = false;
    for (const p of pickups.slice(0, 6)) {
      for (const [dx, dz] of [[0, -0.9], [0.9, 0], [0, 0.9], [-0.9, 0]] as const) {
        await stand(page, p.x, p.z, dx, dz);
        if ((await L(page, () => window.__layjou!.focus!()))?.id !== p.id) continue;
        seen = true;
        break;
      }
      if (seen) break;
    }
    expect(seen).toBe(true);
    const prompt = page.locator('.lw-prompt');
    await expect(prompt).toBeVisible();
    // A round badge with the gesture, then the thing itself, then the words.
    await expect(prompt.locator('.g')).toHaveAttribute('data-glyph', 'pickup');
    await expect(prompt.locator('.g svg')).toBeVisible();
    await expect(prompt.locator('img')).toBeVisible();
    await expect(prompt).toContainText(/Ramasser/);
    // No keyboard key on a touch screen.
    await expect(prompt.locator('kbd')).toHaveCount(0);
    // The button under the thumb shows the same picture.
    expect(await page.locator('.lw-bubble[data-action=interact] svg').innerHTML()).toBe(await prompt.locator('.g svg').innerHTML());
    expect(idle).toBe(await prompt.locator('.g svg').innerHTML());
    // A friend: a speech bubble.
    const npc = (await L(page, () => window.__layjou!.npcs!()))[0]!;
    await stand(page, npc.x, npc.z, 0.9, 0.9);
    await expect(prompt.locator('.g')).toHaveAttribute('data-glyph', 'talk');
    expect(await page.locator('.lw-bubble[data-action=interact] svg').innerHTML()).not.toBe(idle);
    expect(errors).toEqual([]);
  });

  test('a message is a picture, a voice and a small sound', async ({ page }) => {
    const errors = await boot(page);
    await page.waitForTimeout(600);
    const before = await L(page, () => window.__layjou!.notices!());
    // The watering can on dry sand: nothing happens, and the game says so without a word to read.
    await L(page, () => {
      window.__layjou!.teleport!(0, 12);
      window.__layjou!.equip!('tool-watering-can');
    });
    await page.locator('.lw-bubble[data-action=useTool]').tap();
    const toast = page.locator('.lw-toast').last();
    await expect(toast).toBeVisible({ timeout: 15_000 });
    await expect(toast.locator('.pic')).toHaveText('🔍');
    await expect(toast).toContainText('Rien ici');
    const after = await L(page, () => window.__layjou!.notices!());
    expect(after.kinds.at(-1)).toBe('empty');
    await said(page).toBe('Rien ici…');
    await expect.poll(async () => (await L(page, () => window.__layjou!.notices!())).sounds).toBe(before.sounds + 1);
    // Again at once: the picture comes back, the voice does not repeat itself.
    await page.locator('.lw-bubble[data-action=useTool]').tap();
    await expect.poll(async () => (await L(page, () => window.__layjou!.notices!())).kinds.length).toBe(after.kinds.length + 1);
    const again = await L(page, () => window.__layjou!.notices!());
    expect(again.waiting).toEqual([]);
    expect(again.reading).toBeNull();
    expect(errors).toEqual([]);
  });

  test('first-time help: a hand shows the button, a star says well done, and it never comes back', async ({ page }) => {
    const errors = await boot(page);
    const hints = () => L(page, () => window.__layjou!.hints!.state());
    // boot() ends the lesson and its hints; start them again as on a first day.
    expect((await hints()).done).toHaveLength(6);
    await L(page, () => window.__layjou!.hints!.restart());
    await page.waitForFunction(() => window.__layjou!.hints!.state().current === 'jump', null, { timeout: 30_000 });
    expect((await hints()).hand).toBe(true);
    // The hand is on the jump button.
    const hand = (await page.locator('.lw-tuto-ring').boundingBox())!;
    const jump = (await page.locator('.lw-bubble[data-action=jump]').boundingBox())!;
    expect(Math.abs(hand.x + hand.width / 2 - (jump.x + jump.width / 2))).toBeLessThan(6);
    expect(Math.abs(hand.y + hand.height / 2 - (jump.y + jump.height / 2))).toBeLessThan(6);
    // Said with a picture and aloud.
    await expect(page.locator('.lw-toast', { hasText: 'Touche le gros bouton pour sauter' }).locator('.pic')).toHaveText('👆');
    await said(page).toBe('Touche le gros bouton pour sauter !');
    // The hand never blocks a touch: the button under it works.
    await page.touchscreen.tap(jump.x + jump.width / 2, jump.y + jump.height / 2);
    await page.waitForFunction(() => window.__layjou!.hints!.state().done.includes('jump'), null, { timeout: 30_000 });
    expect(await L(page, () => window.__layjou!.events.slice())).toContain('hint:jump:done');
    expect((await hints()).hand).toBe(false);
    await said(page).toBe('Bravo !');
    // Done for good: it is kept in the save.
    expect((await L(page, () => window.__layjou!.quests!())).seen).toContain('hint:jump');
    // Taking a tool without waiting for its hint counts too: that hint is never shown.
    await page.locator('.lw-hotbar .lw-slot').first().tap();
    await page.waitForFunction(() => window.__layjou!.hints!.state().done.includes('tool'), null, { timeout: 15_000 });
    expect(errors).toEqual([]);
  });
});

test('first-time help is for touch screens: nothing is shown with a keyboard', async ({ page }) => {
  await boot(page);
  await L(page, () => window.__layjou!.hints!.restart());
  await page.waitForTimeout(2500);
  expect((await L(page, () => window.__layjou!.hints!.state())).current).toBeNull();
  await expect(page.locator('.lw-tuto-hand')).toBeHidden();
});
