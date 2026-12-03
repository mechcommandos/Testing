import { describe, expect, it } from 'vitest';
import { AdaptiveResolution, autoLevel, resolveLevel } from '../../src/core/quality';
import engine from '../../src/data/engine.json';

const rules = { targetFps: 30, lowerAfter: 3, raiseAfter: 12, headroom: 18, step: 0.25, minRatio: 0.6 };
const run = (a: AdaptiveResolution, fps: number, seconds: number) => {
  const changes: number[] = [];
  for (let t = 0; t < seconds; t += 0.1) {
    const r = a.sample(fps, 0.1);
    if (r !== null) changes.push(r);
  }
  return changes;
};

describe('quality presets', () => {
  it('picks a level from the device', () => {
    expect(autoLevel({ coarse: false, memoryGb: 8, cores: 8 })).toBe('high');
    expect(autoLevel({ coarse: true, memoryGb: 8, cores: 8 })).toBe('medium');
    expect(autoLevel({ coarse: true, memoryGb: 3, cores: 8 })).toBe('low');
    expect(autoLevel({ coarse: false, memoryGb: 2 })).toBe('low');
    expect(resolveLevel('high', { coarse: true, memoryGb: 1 })).toBe('high');
  });
  it('ships ordered presets (low is the cheapest)', () => {
    const p = engine.render.quality.presets;
    expect(p.low.pixelRatio).toBeLessThan(p.medium.pixelRatio);
    expect(p.medium.pixelRatio).toBeLessThanOrEqual(p.high.pixelRatio);
    expect(p.low.vegetationDistance).toBeLessThan(p.high.vegetationDistance);
    expect(p.low.fishSchools).toBeLessThanOrEqual(p.high.fishSchools);
  });
});

describe('adaptive resolution', () => {
  it('steps down while the game is slow, never below the minimum', () => {
    const a = new AdaptiveResolution(rules, 2);
    expect(run(a, 20, 3.05)).toEqual([1.75]);
    run(a, 10, 60);
    expect(a.ratio).toBe(0.6);
  });
  it('steps back up after a long comfortable stretch, never above the ceiling', () => {
    const a = new AdaptiveResolution(rules, 1.5);
    run(a, 20, 7);
    expect(a.ratio).toBe(1);
    expect(run(a, 60, 11)).toEqual([]);
    run(a, 60, 40);
    expect(a.ratio).toBe(1.5);
  });
  it('holds steady around the target (no flicker)', () => {
    const a = new AdaptiveResolution(rules, 2);
    expect(run(a, 40, 60)).toEqual([]);
    a.reset(1);
    expect(a.ratio).toBe(1);
  });
});
