import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { GameClock } from '../../src/game/world/clock';
import { WeatherSystem, rng } from '../../src/game/world/weather';
import { scatter, chunkKey, type ScatterInput } from '../../src/game/world/scatter';
import { SplatMap } from '../../src/game/world/splat';
import { adaptSource } from '../../src/shaders/pipelineAdapt';
import { effects, shaderSource } from '../../src/shaders/materials.js';

const engine = loadGameData().engine;

describe('GameClock', () => {
  it('starts at the configured hour and wraps to the next day', () => {
    const c = new GameClock(engine.time);
    expect(c.hour).toBe(engine.time.startHour);
    const dayLengthSeconds = engine.time.dayLengthMinutes * 60;
    c.advance(dayLengthSeconds);
    expect(c.day).toBe(2);
    expect(c.hour).toBeCloseTo(engine.time.startHour, 5);
  });

  it('is full day at noon, full night at midnight, ramps at dawn', () => {
    expect(new GameClock(engine.time, 12).daylight).toBe(1);
    expect(new GameClock(engine.time, 0).daylight).toBe(0);
    const dawn = new GameClock(engine.time, engine.time.dawnHour).daylight;
    expect(dawn).toBeGreaterThan(0.3);
    expect(dawn).toBeLessThan(0.7);
  });

  it('reports the period change once at dusk', () => {
    const c = new GameClock(engine.time, engine.time.duskHour - 0.01);
    const hourSeconds = (engine.time.dayLengthMinutes * 60) / 24;
    expect(c.advance(hourSeconds * 0.005)).toBeNull();
    expect(c.advance(hourSeconds * 0.01)).toBe('night');
    expect(c.advance(hourSeconds * 0.01)).toBeNull();
  });

  it('keeps the sun above the horizon and normalized', () => {
    for (let h = 0; h < 24; h += 0.5) {
      const s = new GameClock(engine.time, h).sunDirection;
      expect(Math.hypot(s.x, s.y, s.z)).toBeCloseTo(1, 5);
      expect(s.y).toBeGreaterThan(0.2);
    }
  });

  it('formats HH:MM', () => {
    expect(new GameClock(engine.time, 7.5).label).toBe('07:30');
  });
});

describe('WeatherSystem', () => {
  it('is deterministic for a seed', () => {
    const run = () => {
      const w = new WeatherSystem(engine.weather);
      const seen: string[] = [w.state];
      for (let i = 0; i < 2000; i++) {
        const c = w.update(1);
        if (c) seen.push(c);
      }
      return seen;
    };
    const a = run();
    expect(a).toEqual(run());
    expect(new Set(a).size).toBeGreaterThan(1);
  });

  it('never repeats a state and keeps durations within bounds', () => {
    const w = new WeatherSystem(engine.weather, 'clear');
    let prev = w.state;
    let since = 0;
    for (let i = 0; i < 5000; i++) {
      since += 1;
      const c = w.update(1);
      if (c) {
        expect(c).not.toBe(prev);
        expect(since).toBeGreaterThanOrEqual(engine.weather.minMinutes * 60 - 1);
        expect(since).toBeLessThanOrEqual(engine.weather.maxMinutes * 60 + 1);
        prev = c;
        since = 0;
      }
    }
  });

  it('blends smoothly toward the target state', () => {
    const w = new WeatherSystem(engine.weather, 'clear');
    w.set('rain');
    w.update(0.1);
    expect(w.mix.rain).toBeGreaterThan(0);
    expect(w.mix.rain).toBeLessThan(0.1);
    for (let i = 0; i < 600; i++) w.update(0.1);
    expect(w.mix.rain).toBeCloseTo(engine.weather.states.rain!.rain, 2);
  });

  it('rng is in [0, 1)', () => {
    const r = rng(3);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('scatter', () => {
  const base: ScatterInput = {
    width: 40,
    depth: 40,
    heightAt: () => 2,
    channelWeight: (ch, x) => (ch === 'grass' && x > 0 ? 1 : 0),
    waterLevel: 0,
    circles: [],
    boxes: [{ id: 'hut', minX: 5, maxX: 10, minZ: -5, maxZ: 5, minY: 0, maxY: 3, climbable: false }],
    keepClear: [{ x: 15, z: 15, radius: 3 }],
  };
  const rule = { models: ['model.a', 'model.b'], channel: 'grass', minWeight: 0.3, density: 0.5, scale: [0.8, 1.2] as [number, number], aboveWater: 0.5, wind: true };

  it('places only on the requested channel, outside obstacles, deterministically', () => {
    const a = scatter([rule], base, 1);
    expect(a.length).toBeGreaterThan(100);
    expect(a).toEqual(scatter([rule], base, 1));
    expect(scatter([rule], base, 2)).not.toEqual(a);
    for (const p of a) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x > 4.7 && p.x < 10.3 && p.z > -5.3 && p.z < 5.3).toBe(false);
      expect(Math.hypot(p.x - 15, p.z - 15)).toBeGreaterThanOrEqual(3);
      expect(p.scale).toBeGreaterThanOrEqual(0.8);
      expect(p.scale).toBeLessThanOrEqual(1.2);
      expect(['model.a', 'model.b']).toContain(p.model);
    }
  });

  it('respects the water margin and per-rule clearance', () => {
    expect(scatter([rule], { ...base, heightAt: () => 0.2 }, 1)).toHaveLength(0);
    const trees = scatter([{ ...rule, density: 0.5, clearance: 2 }], base, 1);
    for (let i = 0; i < trees.length; i++)
      for (let j = i + 1; j < trees.length; j++) expect(Math.hypot(trees[i]!.x - trees[j]!.x, trees[i]!.z - trees[j]!.z)).toBeGreaterThanOrEqual(4);
  });

  it('beach rules produce vegetation on the real data shape', () => {
    expect(engine.vegetation.zones.beach!.length).toBeGreaterThan(0);
    expect(chunkKey(-0.5, 17, 16)).toBe('-1,1');
  });
});

describe('SplatMap', () => {
  it('samples with the terrain mesh mapping and normalizes weights', () => {
    // 2x2 map: first pixel (world -x,-z corner) is pure channel 0, last pixel half/half 2-3.
    const data = new Uint8Array([255, 0, 0, 0, 0, 255, 0, 0, 0, 0, 255, 0, 0, 0, 128, 128]);
    const map = new SplatMap(data, 2, 2, { terrainMeters: { width: 10, depth: 10, height: 1 }, splatChannels: ['a', 'b', 'c', 'd'] });
    expect(map.weight('a', -5, -5)).toBe(1);
    expect(map.weight('b', 5, -5)).toBe(1);
    expect(map.weight('c', -5, 5)).toBe(1);
    expect(map.weight('d', 5, 5)).toBeCloseTo(0.5, 2);
    expect(map.weight('nope', 0, 0)).toBe(0);
  });
});

describe('pipeline shader adaptation', () => {
  it('patches every pipeline effect exactly once', () => {
    for (const e of effects) {
      const out = adaptSource(shaderSource(e));
      expect(out.vertexSource).toContain('#include<instancesDeclaration>');
      expect(out.vertexSource).toContain('#include<instancesVertex>');
      expect(out.vertexSource).not.toContain('worldViewProjection');
      expect(out.vertexSource).not.toMatch(/[^l]world\[3\]/);
      expect(out.fragmentSource).toContain('normalize(sunDir)');
      expect(out.fragmentSource).toContain('weatherLight');
    }
    expect(adaptSource(shaderSource('grass')).vertexSource).toContain('*wind;');
  });

  it('fails loudly when the pipeline source changes', () => {
    expect(() => adaptSource({ vertexSource: 'void main(){}', fragmentSource: '' })).toThrow(/Pipeline shader changed/);
  });
});
