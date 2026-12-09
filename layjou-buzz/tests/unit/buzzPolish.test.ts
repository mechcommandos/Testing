import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ManifestIndex, type PackAssetEntry } from '../../src/core/manifest';
import { Manifest } from '../../src/data/schemas';
import { loadGameData } from '../../src/data/index';
import { RIM_START, bodyHeight, scatter, skyBodies } from '../../src/buzz/dressing';
import { confetti } from '../../src/buzz/celebrate';
import { dayIndex, localDay } from '../../src/buzz/daily';
import { edgeWeights } from '../../src/buzz/planetGround';

describe('planet dressing (D25)', () => {
  it('the body is flat up to the rim, then curves down further and further', () => {
    expect(bodyHeight(0.3, 0)).toBe(0.3);
    expect(bodyHeight(0.3, RIM_START)).toBe(0.3);
    const a = bodyHeight(0, RIM_START + 10);
    const b = bodyHeight(0, RIM_START + 40);
    expect(a).toBeLessThan(0);
    expect(b).toBeLessThan(a * 4);
  });

  it('the sky shows every other planet, never the one you stand on, around and above the horizon', () => {
    const planets = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, color: '#ffffff', band: '#000000' }));
    for (const current of ['a', 'd', 'f']) {
      const bodies = skyBodies(planets, current);
      expect(bodies).toHaveLength(5);
      for (const body of bodies) {
        expect(body.dir[1]).toBeGreaterThan(-0.06);
        expect(Math.hypot(...body.dir)).toBeCloseTo(1, 5);
        expect(body.size).toBeGreaterThanOrEqual(0.04);
        expect(body.size).toBeLessThanOrEqual(0.12);
      }
      // Three of them sit in the thin band of sky the play camera shows, just over the horizon (D36).
      expect(bodies.filter((body) => body.dir[1] < 0.02)).toHaveLength(3);
    }
    expect(skyBodies(planets.slice(0, 1), 'a')).toEqual([]);
    expect(skyBodies(planets, 'a')).toEqual(skyBodies(planets, 'a'));
  });

  it('scatter is deterministic and stays in [0, 1)', () => {
    for (let i = 0; i < 50; i++) {
      const v = scatter(i, 3);
      expect(v).toBe(scatter(i, 3));
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('the body takes the colours found along the border of the splat map', () => {
    // 4 × 4 map: border pixels are channel 0, the middle is channel 2.
    const px: number[] = [];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) px.push(...(x > 0 && x < 3 && y > 0 && y < 3 ? [0, 0, 255, 0] : [255, 0, 0, 0]));
    expect(edgeWeights(px, 4, 4)).toEqual([1, 0, 0, 0]);
    expect(edgeWeights(new Array(64).fill(0), 4, 4)).toEqual([0, 0, 0, 0]);
  });
});

describe('rewards and daily present (D25)', () => {
  it('confetti flies out in every direction, the same for a given seed', () => {
    const c = confetti(36, 2);
    expect(c).toHaveLength(36);
    expect(c).toEqual(confetti(36, 2));
    expect(c.some((p) => p.x > 10)).toBe(true);
    expect(c.some((p) => p.x < -10)).toBe(true);
    expect(new Set(c.map((p) => p.shape)).size).toBe(3);
  });

  it('one present per local day, changing from day to day', () => {
    expect(localDay(new Date(2026, 11, 4, 23, 59))).toBe('2026-12-04');
    expect(localDay(new Date(2027, 0, 5, 0, 1))).toBe('2027-01-05');
    const picks = new Set(['2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09'].map((d) => dayIndex(d, 4)));
    expect(picks.size).toBeGreaterThan(1);
    for (const p of picks) expect(p).toBeLessThan(4);
    expect(dayIndex('2026-12-04', 0)).toBe(0);
  });
});

describe('AAC twins of the Buzz sounds (M-01)', () => {
  const index = new ManifestIndex(Manifest.parse(JSON.parse(readFileSync('public/assets/manifest.json', 'utf8'))), 'https://app.local/assets/');
  const pack = JSON.parse(readFileSync('public/assets/buzz/manifest.json', 'utf8')) as { assets: PackAssetEntry[] };
  index.addPack('buzz', pack.assets);

  it('a platform without Ogg gets the .aac next to a Buzz sound; the others keep the .ogg', () => {
    expect(index.playableAudio('audio_space_collect', () => false).url).toMatch(/buzz\/audio\/collect\.aac$/);
    expect(index.playableAudio('audio_space_collect', () => true).url).toMatch(/buzz\/audio\/collect\.ogg$/);
  });
});

describe('shop packs (D22, D25)', () => {
  it('each pack sells six accessories that no other pack sells, and three of each kind stay free', () => {
    const { store, clothes } = loadGameData();
    const sold = store.products.flatMap((p) => p.unlocks.clothes ?? []);
    expect(new Set(sold).size).toBe(sold.length);
    for (const p of store.products) expect(p.unlocks.clothes).toHaveLength(6);
    for (const kind of ['cap', 'bow', 'bag', 'apron', 'scarf', 'slipper']) {
      expect(clothes.filter((c) => c.id.startsWith(`${kind}-`) && !sold.includes(c.id)).length).toBe(3);
    }
  });
});
