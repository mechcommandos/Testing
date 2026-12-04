import { test, type Page } from '@playwright/test';

const lang = process.env.STORE_LANG ?? 'fr';
const out = (page: Page, project: string, name: string) =>
  page.screenshot({ path: `release/store/${lang}/${project}/${name}.jpg`, type: 'jpeg', quality: 88 });

/** Store pictures show the game, not the control hints. */
const clean = (page: Page) => page.addStyleTag({ content: '.lw-hint,.lw-prompt{display:none!important}' });

async function open(page: Page, query = '') {
  await page.goto(`/${query}`);
  await page.waitForFunction(() => window.__buzz?.ready || window.__buzz?.error, null, { timeout: 200_000 });
  await clean(page);
}
async function land(page: Page, planet: string, hour = 10.5) {
  await page.evaluate((p) => window.__buzz!.travel!(p), planet);
  await page.waitForFunction((p) => window.__buzz!.planet!() === p, planet, { timeout: 120_000 });
  await page.evaluate((h) => window.__buzz!.setHour!(h), hour);
}
/** Lets the streaming, the fade-ins and the particles settle. */
const settle = (page: Page, ms = 5000) => page.waitForTimeout(ms);

test('store screenshots', async ({ page }, info) => {
  const p = info.project.name;
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());

  // 1. Pastelia, the little ship and the meadow.
  await open(page);
  await page.evaluate(() => window.__buzz!.setHour!(10.5));
  await settle(page);
  await out(page, p, '1-pastelia');

  // 2. Talking with Bulbine.
  const b = (await page.evaluate(() => window.__buzz!.alien!('npc_bulbine')))!;
  await page.evaluate(({ x, z }) => {
    window.__buzz!.teleport!(x, z + 1.2);
    window.__buzz!.face!(x, z);
  }, b);
  await page.waitForFunction(() => window.__buzz!.target!() === 'npc:npc_bulbine', null, { timeout: 20_000 });
  await settle(page, 2000);
  await page.keyboard.press('KeyE');
  await page.locator('.lw-dialogue').waitFor();
  await settle(page, 1500);
  await out(page, p, '2-amis');
  await page.keyboard.press('Escape');

  // 3. The crystal caves of Cristallis.
  await land(page, 'planet_cristallis');
  await settle(page, 6000);
  await out(page, p, '3-cristallis');

  // 4. The bubble garden of Aquarion.
  await land(page, 'planet_aquarion');
  await settle(page, 6000);
  await out(page, p, '4-aquarion');

  // 5. Playora's amusement park.
  await land(page, 'planet_playora', 16);
  await settle(page, 6000);
  await out(page, p, '5-playora');

  // 6. Dressing up: space suit and accessories (an account that owns the Star collection).
  await open(page, '?owned=pack_star');
  await page.locator('.lw-hanger').click();
  await page.locator('.lw-wardrobe [data-tab="accessories"]').click();
  await page.locator('.lw-wardrobe [data-slot="head"]').click();
  await page.locator('.lw-wardrobe [data-garment="bow-5"]').click();
  await page.locator('.lw-wardrobe [data-slot="feet"]').click();
  await page.locator('.lw-wardrobe [data-garment="slipper-5"]').click();
  await page.keyboard.press('Escape');
  await settle(page, 2500);
  await out(page, p, '6-garde-robe');
});
