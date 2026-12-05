import { describe, expect, it } from 'vitest';
import { LAMP_COUNT, LAMP_GLSL, packLamps, poolLight, type LampPool } from '../../src/shaders/lamps';
import { adaptSource } from '../../src/shaders/pipelineAdapt';
import { shaderSource } from '../../src/shaders/materials.js';
import { floodPower } from '../../src/game/world/floodlights';
import { loadGameData } from '../../src/data';

const pool = (x: number, z: number, strength = 1): LampPool => ({ x, y: 0, z, radius: 9, color: { r: 1, g: 0.9, b: 0.8 }, strength });

describe('festival floodlights (1.4)', () => {
  it('switch on one after the other, then stay on', () => {
    expect(floodPower(0, 0, 0.45, 0.6)).toBe(0);
    expect(floodPower(0.3, 0, 0.45, 0.6)).toBeCloseTo(0.5);
    // The second light waits for its turn.
    expect(floodPower(0.3, 1, 0.45, 0.6)).toBe(0);
    expect(floodPower(10, 3, 0.45, 0.6)).toBe(1);
  });

  it('a pool is brightest in its middle and gone past its radius', () => {
    const p = pool(4, 6);
    expect(poolLight(p, 4, 6)).toBe(1);
    expect(poolLight(p, 8, 6)).toBeGreaterThan(0);
    expect(poolLight(p, 4, 6 + 9.01)).toBe(0);
    expect(poolLight({ ...p, strength: 0 }, 4, 6)).toBe(0);
  });

  it('packs four pools for the shaders; missing ones are dark', () => {
    const { pool: pos, tint } = packLamps([pool(1, 2, 0.5)]);
    expect(pos).toHaveLength(LAMP_COUNT * 4);
    expect(tint).toHaveLength(LAMP_COUNT * 4);
    expect(pos.slice(0, 4)).toEqual([1, 0, 2, 9]);
    expect(tint[3]).toBe(0.5);
    expect(tint.slice(4).every((v) => v === 0)).toBe(true);
  });

  it('every lit shader adds the lamps to its night tint (the sky does not)', () => {
    const toon = adaptSource(shaderSource('toon')).fragmentSource;
    expect(toon).toContain('uniform vec4 lampPool[4]');
    expect(toon).toContain('withLamps(mix(nightTint,vec3(1.0),daylight),vWorld)');
    expect(LAMP_GLSL).toContain('max(lit, vec3(1.0))');
  });

  it('the data: four lights around the party field, together lighting the dance floor and every guest', async () => {
    const data = await loadGameData();
    const f = data.story.party.floodlights;
    expect(f.spots).toHaveLength(4);
    const pools = f.aims.map(([x, z]) => ({ ...pool(x, z, f.strength), radius: f.radius }));
    const lightAt = (x: number, z: number) => pools.reduce((s, p) => s + poolLight(p, x, z), 0);
    const [fx, fz] = data.story.party.conga.floor;
    expect(lightAt(fx, fz)).toBeGreaterThan(0.6);
    const zone = data.zones.festival!;
    for (const g of zone.pointsOfInterest.filter((p) => p.id.startsWith('guest-') || p.id === 'festival-kiosk')) {
      expect(lightAt(g.position[0], g.position[2]), g.id).toBeGreaterThan(0.4);
    }
    // Masts stand away from the guests, the stand and the crates.
    for (const [x, z] of f.spots) {
      for (const p of zone.pointsOfInterest) expect(Math.hypot(p.position[0] - x, p.position[2] - z), p.id).toBeGreaterThan(3);
    }
  });
});
