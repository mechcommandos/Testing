import { expect, test } from '@playwright/test';
import { boot, events, player } from './helpers';

const L = <T>(page: import('@playwright/test').Page, fn: () => T) => page.evaluate(fn);

test.describe('sound and haptics (1.7)', () => {
  test('every effect, tune and ambience is generated, audible, and never clips', async ({ page }) => {
    test.setTimeout(240_000);
    await boot(page);
    const names = await L(page, () => window.__layjou!.sound!.names());
    expect(names.cues.length).toBeGreaterThanOrEqual(50);
    expect(names.scores.length).toBe(8);
    expect(names.beds.length).toBe(5);
    // The game's own ids now lead to generated sound, not to the pipeline files.
    expect(await L(page, () => window.__layjou!.sound!.source('audio.collect.ogg'))).toBe('cue');
    expect(await L(page, () => window.__layjou!.sound!.source('audio.tide-melody.ogg'))).toBe('score');
    expect(await L(page, () => window.__layjou!.sound!.source('audio.waves.ogg'))).toBe('bed');

    // The renders below are offline and need no picture: the game is put in the background, so that
    // this test does not take the processor away from the tests running beside it.
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect.poll(() => L(page, () => window.__layjou!.lifecycle!().paused)).toBe(true);

    const measure = (kind: 'cue' | 'score' | 'bed', ids: string[], seconds: number) =>
      page.evaluate(
        async ([k, list, s]) => {
          const out: Record<string, { peak: number; rms: number }> = {};
          for (const id of list as string[]) {
            const r = await window.__layjou!.sound!.render(k as 'cue' | 'score' | 'bed', id, s as number);
            out[id] = { peak: r.peak, rms: r.rms };
          }
          return out;
        },
        [kind, ids, seconds] as const,
      );
    const all = { ...(await measure('cue', names.cues, 1.5)), ...(await measure('score', names.scores, 10)), ...(await measure('bed', names.beds, 10)) };
    for (const [id, m] of Object.entries(all)) {
      expect(m.peak, `${id} clips`).toBeLessThan(0.9);
      expect(m.peak, `${id} is silent`).toBeGreaterThan(0.02);
      expect(m.rms, `${id} is silent`).toBeGreaterThan(0.0005);
    }
    // Music leaves room: alone, a tune stays well under full scale.
    for (const id of names.scores) expect(all[id]!.peak, id).toBeLessThan(0.7);

    // A whole moment of the game at the default volumes: music, waves, steps, five pickups in a row, a reward.
    const scene = await page.evaluate(() =>
      window.__layjou!.sound!.scene(
        {
          score: 'audio.tide-melody.ogg',
          bed: 'audio.waves.ogg',
          events: [
            ...Array.from({ length: 10 }, (_, i) => ({ at: 1 + i * 0.42, cue: 'step-sand' })),
            ...Array.from({ length: 5 }, (_, i) => ({ at: 6 + i * 0.5, cue: 'collect' })),
            { at: 9, cue: 'success' },
            { at: 9.4, cue: 'fanfare' },
          ],
        },
        12,
      ),
    );
    expect(scene.peak, 'the full mix clips').toBeLessThan(0.9);
    expect(scene.rms, 'the full mix is silent').toBeGreaterThan(0.01);
  });

  test('walking, jumping and landing are heard, and felt without buzzing on every step', async ({ page }) => {
    const errors = await boot(page);
    const start = await player(page);
    // Dry land near the start: a few meters of walking.
    const spot = await page.evaluate(
      ([px, pz]) => {
        const L = window.__layjou!;
        for (let r = 4; r <= 8; r++)
          for (let a = 0; a < 16; a++) {
            const x = px! + Math.cos((a / 16) * Math.PI * 2) * r;
            const z = pz! + Math.sin((a / 16) * Math.PI * 2) * r;
            if (L.ground!(x, z) > L.waterLevel! + 0.3) return { x, z };
          }
        return null;
      },
      [start.x, start.z],
    );
    expect(spot).not.toBeNull();
    const hapticsBefore = (await L(page, () => window.__layjou!.haptics!())).length;
    await page.evaluate(([x, z]) => window.__layjou!.tapGoal!(x!, z!, true), [spot!.x, spot!.z]);
    await expect.poll(async () => (await L(page, () => window.__layjou!.sounds!())).filter((s) => s.startsWith('cue.step-')).length, { timeout: 20_000 }).toBeGreaterThanOrEqual(3);
    // The tap itself pulses once; the steps that follow never do.
    expect((await L(page, () => window.__layjou!.haptics!())).length - hapticsBefore).toBeLessThanOrEqual(1);

    await expect.poll(() => L(page, () => window.__layjou!.goal!()), { timeout: 20_000 }).toBeNull();
    await page.keyboard.press('Space');
    await expect.poll(() => events(page), { timeout: 10_000 }).toContain('jump');
    await expect.poll(() => events(page), { timeout: 10_000 }).toContain('land');
    const sounds = await L(page, () => window.__layjou!.sounds!());
    expect(sounds).toContain('cue.jump');
    expect(sounds).toContain('cue.land');
    expect(await L(page, () => window.__layjou!.haptics!())).toContain('light');
    expect(errors).toEqual([]);
  });

  test('every button answers: a tick when its action is silent, never two sounds at once', async ({ page }) => {
    await boot(page);
    await page.keyboard.press('Escape');
    const sheet = page.locator('.lw-sheet');
    const count = () => L(page, () => window.__layjou!.sound!.count());
    const last = async () => (await L(page, () => window.__layjou!.sounds!())).at(-1);

    let before = await count();
    await sheet.getByRole('switch', { name: /Mode gaucher|Left-handed/ }).check();
    await expect.poll(count).toBe(before + 1);
    expect(await last()).toBe('cue.tick');
    expect((await L(page, () => window.__layjou!.haptics!())).at(-1)).toBe('tick');

    // Vibrations off: the tick is still heard, nothing is felt. Back on: a sample pulse says so.
    const vib = sheet.getByRole('switch', { name: /Vibrations|Vibration/ });
    await vib.uncheck();
    const felt = (await L(page, () => window.__layjou!.haptics!())).length;
    before = await count();
    await sheet.getByRole('switch', { name: /Mode gaucher|Left-handed/ }).uncheck();
    await expect.poll(count).toBe(before + 1);
    expect((await L(page, () => window.__layjou!.haptics!())).length).toBe(felt);
    await vib.check();
    await expect.poll(async () => (await L(page, () => window.__layjou!.haptics!())).at(-1)).toBe('success');
  });
});
