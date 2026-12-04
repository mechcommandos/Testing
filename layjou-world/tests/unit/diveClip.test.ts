import { describe, expect, it } from 'vitest';
import { Quaternion } from '@babylonjs/core/Maths/math.vector';
import { quat, sample, track } from '../../tools/assets/dive';
import { readFileSync } from 'node:fs';

describe('dive clip (asset pipeline)', () => {
  it('uses the same Euler convention as the game (Babylon FromEulerAngles)', () => {
    for (const e of [[2.9, 0.2, -0.5], [1.6, 0.45, -1.1], [0.3, -0.1, 0.7]] as const) {
      const b = Quaternion.FromEulerAngles(e[0], e[1], e[2]);
      const q = quat([e[0], e[1], e[2]]);
      expect(q[0]).toBeCloseTo(b.x, 6);
      expect(q[1]).toBeCloseTo(b.y, 6);
      expect(q[2]).toBeCloseTo(b.z, 6);
      expect(q[3]).toBeCloseTo(b.w, 6);
    }
  });

  it('is a seamless, smooth loop (no jump between samples)', () => {
    const keys: [number, [number, number, number]][] = [[0, [0, 0, 0]], [0.5, [1, 0, 0]]];
    expect(sample(keys, 0)[0]).toBeCloseTo(0);
    expect(sample(keys, 0.5)[0]).toBeCloseTo(1);
    expect(sample(keys, 0.9999)[0]).toBeCloseTo(sample(keys, 0)[0], 2);
    const t = track(keys, false);
    let worst = 0;
    for (let i = 4; i < t.length; i += 4) worst = Math.max(worst, Math.abs(t[i]! - t[i - 4]!) + Math.abs(t[i + 3]! - t[i - 1]!));
    expect(worst).toBeLessThan(0.15);
    expect(t[0]).toBeCloseTo(t[t.length - 4]!);
  });

  it('is in every player outfit', () => {
    const skins = JSON.parse(readFileSync('src/data/player-skins.json', 'utf8')) as { model: string }[];
    for (const s of skins) {
      const b = readFileSync(`public/assets/models/${s.model.replace('model.', '')}.glb`);
      const doc = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) as { animations: { name: string }[] };
      expect(doc.animations.map((a) => a.name), s.model).toContain('dive');
    }
  });
});
