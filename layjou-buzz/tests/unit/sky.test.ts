import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { hexRgb, moonDirection, skyColors } from '../../src/game/world/skyDome';
import { adaptSource } from '../../src/shaders/pipelineAdapt';
import { shaderSource } from '../../src/shaders/materials.js';

const sky = loadGameData().engine.sky;
const lum = (c: number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

describe('painted sky', () => {
  it('is bright by day, dark by night, the zenith deeper than the horizon', () => {
    const day = skyColors(sky, 1, 0.9, 0);
    const night = skyColors(sky, 0, -0.4, 0);
    expect(lum(day.horizon)).toBeGreaterThan(lum(night.horizon) + 0.3);
    expect(lum(day.zenith)).toBeLessThan(lum(day.horizon));
    day.horizon.forEach((v, i) => expect(v).toBeCloseTo(hexRgb(sky.dayHorizon)[i]!, 5));
  });

  it('warms the horizon when the sun is low (dawn, dusk), not at noon', () => {
    expect(skyColors(sky, 1, 0.9, 0).glow).toBe(0);
    const dusk = skyColors(sky, 0.8, 0.05, 0);
    expect(dusk.glow).toBeGreaterThan(0.7);
    expect(dusk.horizon[0]).toBeGreaterThan(dusk.horizon[2]); // warmer than blue
  });

  it('greys under a full cloud cover (rain)', () => {
    const clear = skyColors(sky, 1, 0.9, 0.15);
    const rain = skyColors(sky, 1, 0.9, 0.9);
    const sat = (c: number[]) => Math.max(...c) - Math.min(...c);
    expect(sat(rain.zenith)).toBeLessThan(sat(clear.zenith));
  });

  it('hangs the moon opposite the sun, above the horizon', () => {
    const m = moonDirection({ x: 0.8, z: 0.3 });
    expect(m.y).toBeGreaterThan(0.1);
    expect(m.x).toBeLessThan(0);
    expect(m.z).toBeLessThan(0);
    expect(Math.hypot(m.x, m.y, m.z)).toBeCloseTo(1);
  });

  it('melts the far sea into the horizon color (round sea edge)', () => {
    const water = adaptSource(shaderSource('water'));
    expect(water.fragmentSource).toContain('mix(c,horizonColor,smoothstep(seaFade.x,seaFade.y,length(vWorld.xz)))');
    expect(sky.seaFade[1]).toBeLessThan(sky.seaRadius);
    expect(sky.seaRadius).toBeLessThan(sky.skyRadius);
  });
});
