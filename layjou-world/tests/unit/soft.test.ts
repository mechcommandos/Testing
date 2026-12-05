import { describe, expect, it } from 'vitest';
import { SOFT_GLSL, SOFT_UNIFORMS, bandBlend, softUniforms, tintOf } from '../../src/shaders/soft';
import { ADAPTED_UNIFORMS, adaptSource } from '../../src/shaders/pipelineAdapt';
import { shaderSource } from '../../src/shaders/materials.js';
import { terrainFragment } from '../../src/shaders/terrain';
import { loadGameData } from '../../src/data';
import { SkyWeather } from '../../src/game/world/sky';

describe('soft look (1.5)', () => {
  it('ramp bands melt over a narrow edge and are untouched in their middle', () => {
    // Middle of band 1 (l = 0.375): exactly that band.
    expect(bandBlend(0.375, 0.22)).toEqual({ band: 1, t: 0 });
    // The old hard step between bands 1 and 2 (l = 0.5): half of each.
    expect(bandBlend(0.5, 0.22).t).toBeCloseTo(0.5);
    // With no softness the step is hard again.
    expect(bandBlend(0.49, 0).t).toBe(0);
    expect(bandBlend(0.51, 0).t).toBe(1);
  });

  it('tints shift the hue without changing the brightness', () => {
    const [r, g, b] = tintOf('#b4deef');
    expect(0.299 * r + 0.587 * g + 0.114 * b).toBeCloseTo(1);
    expect(b).toBeGreaterThan(r);
  });

  it('the low preset drops the rim light and the haze on props, nothing else', async () => {
    const data = await loadGameData();
    const rules = data.engine.render.soft;
    const color = (k: string) => data.palette[k]!;
    const full = softUniforms(rules, color, 0.006, true);
    const low = softUniforms(rules, color, 0.006, false);
    expect(full.a[2]).toBe(rules.rim);
    expect(full.a[3]).toBeCloseTo(0.006 * rules.haze);
    expect(low.a.slice(2)).toEqual([0, 0]);
    expect(low.a.slice(0, 2)).toEqual(full.a.slice(0, 2));
    expect(data.engine.render.quality.presets.low!.softDetail).toBe(false);
    // Every colour of the look is a palette colour: nothing new is introduced.
    for (const key of Object.values(rules.colors)) expect(data.palette[key], key).toBeTruthy();
  });

  it('every lit shader uses the soft look; water, sky, clouds and mist are left alone', () => {
    const toon = adaptSource(shaderSource('toon'));
    expect(toon.fragmentSource).toContain('softTone(ramp,l)');
    expect(toon.fragmentSource).toContain('softShade(');
    expect(toon.fragmentSource).not.toContain('floor(l*4.0)');
    expect(toon.vertexSource).toContain('vFoot=position.y;');
    expect(terrainFragment).toContain('softTone(ramp, l)');
    for (const u of SOFT_UNIFORMS) expect(ADAPTED_UNIFORMS).toContain(u);
    // One texture fetch for the tone, as before.
    expect(SOFT_GLSL.match(/texture2D\(/g)).toHaveLength(1);
  });

  it('step 3: the sea mirrors the sky and glints, swaying plants are lighter at the tip', async () => {
    const data = await loadGameData();
    const rules = data.engine.render.soft;
    const water = adaptSource(shaderSource('water')).fragmentSource;
    expect(water).toContain('softWater(c,horizonColor,foam*lit,eye-vWorld,w,daylight)');
    expect(adaptSource(shaderSource('grass')).fragmentSource).toContain('softTip(vFoot)');
    const color = (k: string) => data.palette[k]!;
    expect(softUniforms(rules, color, 0.006, true).c.slice(0, 3)).toEqual([rules.water.reflection, rules.water.sparkle, rules.grassTip]);
    // The low preset keeps the reflection (free) and drops the glints.
    expect(softUniforms(rules, color, 0.006, false).c[1]).toBe(0);
  });

  it('fireflies come out on clear nights only', () => {
    expect(SkyWeather.fireflyRate(36, 1, 0, true)).toBe(0);
    expect(SkyWeather.fireflyRate(36, 0.3, 0, true)).toBe(0);
    expect(SkyWeather.fireflyRate(36, 0.05, 0, true)).toBeGreaterThan(5);
    expect(SkyWeather.fireflyRate(36, 0.05, 1, true)).toBe(0);
    expect(SkyWeather.fireflyRate(36, 0.05, 0, false)).toBe(0);
  });
});
