import { describe, expect, it } from 'vitest';
import { mouthAnchor, mouthShape } from '../../src/game/player/face';
import { loadGameData } from '../../src/data';

describe("the player's mouth (1.5.2)", () => {
  it('is laid on the front of the head, at the height of the smile', () => {
    // A box head: front at z = 0.3 around the mouth, a hat brim further forward but higher up.
    const head = [-0.3, 0, 0.3, 0.3, 0, 0.3, 0, 0.2, 0.3, 0, 0.9, 0.5, 0.4, 0.2, 0.45];
    expect(mouthAnchor(head, { width: 0.19, height: 0.085, y: 0.235 })).toEqual({ y: 0.235 - 0.0425, z: 0.3 });
    expect(mouthAnchor([], { width: 0.19, height: 0.085, y: 0.235 })).toBeNull();
  });

  it('the "oh!" is narrower and taller than the smile', () => {
    expect(mouthShape('smile')).toEqual({ x: 1, y: 1 });
    const wow = mouthShape('wow');
    expect(wow.x).toBeLessThan(1);
    expect(wow.y).toBeGreaterThan(1);
  });

  it('uses palette colours that stand out on the dark visor', async () => {
    const data = await loadGameData();
    const f = data.engine.player.face;
    const lum = (hex: string) => {
      const n = parseInt(hex.slice(1), 16);
      return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    };
    expect(lum(data.palette[f.colors.mouth]!) - lum(data.palette['ink']!)).toBeGreaterThan(0.3);
    expect(data.palette[f.colors.tongue]).toBeTruthy();
  });
});
