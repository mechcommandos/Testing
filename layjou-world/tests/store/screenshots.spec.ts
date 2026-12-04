import { test, type Page } from '@playwright/test';

const lang = process.env.STORE_LANG ?? 'fr';
const out = (page: Page, project: string, name: string) =>
  page.screenshot({ path: `release/store/${lang}/${project}/${name}.jpg`, type: 'jpeg', quality: 88 });

/** Store pictures show the game, not the control hints. */
const clean = (page: Page) => page.addStyleTag({ content: '.lw-hint,.lw-prompt{display:none!important}' });

async function open(page: Page, query: string) {
  await page.goto(`/${query}`);
  await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 200_000 });
  await page.evaluate(() => window.__layjou!.skipEncounters!());
  await clean(page);
}

/** A close camera in front of the player (accessories, faces). */
async function portrait(page: Page, distance = 2.4) {
  await page.evaluate((d) => {
    const p = window.__layjou!.player!();
    const fx = Math.sin(p.yaw);
    const fz = Math.cos(p.yaw);
    window.__layjou!.freeCam!([p.x + fx * d + fz * 0.6, p.y + 1.3, p.z + fz * d - fx * 0.6, p.x, p.y + 0.75, p.z]);
  }, distance);
}
/** Lets the streaming, the fade-ins and the particles settle. */
const settle = (page: Page, ms = 5000) => page.waitForTimeout(ms);

test('store screenshots', async ({ page }, info) => {
  const p = info.project.name;
  // Every test starts from a fresh save.
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());

  // 1. The beach: LayJou, the cabin, the sea.
  await open(page, '?hour=10&weather=clear&season=summer');
  await settle(page);
  await out(page, p, '1-plage');

  // Feature graphic source (Google Play, 1024×500): no interface, the characters on the right half.
  if (p === 'play') {
    await page.addStyleTag({ content: 'body *:not(canvas){visibility:hidden!important}' });
    await page.evaluate(() => {
      const q = window.__layjou!.player!();
      const fx = Math.sin(q.yaw);
      const fz = Math.cos(q.yaw);
      // Off-centre framing (the player on one side); feature-graphic.py mirrors it so the title has room.
      const tx = q.x + fz * 2.2;
      const tz = q.z - fx * 2.2;
      window.__layjou!.freeCam!([q.x + fx * 6 + fz * 2.2, q.y + 2.6, q.z + fz * 6 - fx * 2.2, tx, q.y + 1.1, tz]);
    });
    await settle(page, 3000);
    await page.screenshot({ path: 'release/store/feature-source.jpg', type: 'jpeg', quality: 92 });
    await page.evaluate(() => window.__layjou!.freeCam!(null));
  }

  // 2. Talking with a friend in the forest.
  await open(page, '?zone=forest&hour=11&weather=clear&season=spring');
  const npc = (await page.evaluate(() => window.__layjou!.targets!())).find((t) => t.id === 'npc:sivelle')!;
  await page.evaluate(([x, z]) => {
    window.__layjou!.teleport!(x - 1.0, z - 1.6);
    window.__layjou!.face!(x, z);
  }, [npc.x, npc.z] as const);
  await page.waitForFunction(() => window.__layjou!.focus!()?.id === 'npc:sivelle', null, { timeout: 20_000 });
  await settle(page, 2500);
  await page.keyboard.press('KeyE');
  await page.locator('.lw-dialogue').waitFor();
  await settle(page, 1500);
  await out(page, p, '2-amis');

  // 3. Accessories and colours in the wardrobe.
  await open(page, '?owned=pack_star&hour=10&weather=clear&season=summer');
  await page.locator('.lw-hanger').click();
  await page.locator('.lw-wardrobe [data-tab="accessories"]').click();
  await page.locator('.lw-wardrobe [data-slot="head"]').click();
  await page.locator('.lw-wardrobe [data-garment="bow-5"]').click();
  await page.locator('.lw-wardrobe [data-dye="#f7a3c6"]').click();
  await page.locator('.lw-wardrobe [data-slot="body"]').click();
  await page.locator('.lw-wardrobe [data-garment="scarf-2"]').click();
  await page.locator('.lw-wardrobe [data-dye="#8fe3dd"]').click();
  await page.locator('.lw-wardrobe [data-slot="feet"]').click();
  await page.locator('.lw-wardrobe [data-garment="slipper-3"]').click();
  await page.locator('.lw-wardrobe [data-dye="#ffd36e"]').click();
  await page.keyboard.press('Escape');
  await portrait(page);
  await settle(page, 3000);
  await out(page, p, '3-accessoires');
  await page.evaluate(() => window.__layjou!.freeCam!(null));

  // 4. Decorating the cabin, with a visitor.
  const save = await page.evaluate(() => window.__layjou!.snapshot!());
  save.friendship.points = { orlune: 25 };
  save.clock = { day: 2, hour: 11 };
  save.layout = {
    cabin: save.layout?.cabin ?? 'layjou-home',
    items: [
      // Inside the cabin floor (x and z from -0.88 to 4.88).
      { uid: 1, furniture: 'tea-table', variant: 0, x: 2, z: 2.5, rot: 0 },
      { uid: 2, furniture: 'daybed', variant: 1, x: 0.6, z: 0.8, rot: 0 },
      { uid: 3, furniture: 'cot', variant: 2, x: 3.6, z: 0.8, rot: 0 },
      { uid: 4, furniture: 'writing-table', variant: 0, x: 3.8, z: 4.2, rot: 2 },
    ],
    nextUid: 5,
  };
  await page.evaluate((s) => window.__layjou!.importSave!(JSON.stringify(s)), save);
  await page.waitForFunction(() => window.__layjou?.ready, null, { timeout: 200_000 });
  await page.evaluate(() => window.__layjou!.skipEncounters!());
  await clean(page);
  await page.evaluate(() => window.__layjou!.enterDecor!());
  await settle(page, 4000);
  await out(page, p, '4-cabane');

  // 5. Autumn evening on the beach.
  await page.evaluate(() => localStorage.clear());
  await open(page, '?hour=17.5&weather=clear&season=autumn');
  await settle(page, 7000);
  await out(page, p, '5-automne');

  // 6. Snow on the mountain.
  await open(page, '?zone=mountain&hour=12&weather=rain&season=winter');
  await settle(page, 7000);
  await out(page, p, '6-hiver');
});
