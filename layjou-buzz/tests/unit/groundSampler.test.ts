import { describe, expect, it } from 'vitest';
import { GroundSampler } from '../../src/buzz/groundSampler';

/** Flat-shaded grid like the pipeline terrains: 4 vertices per cell, height = x + 2z. */
function grid(n: number, size: number): number[] {
  const out: number[] = [];
  const step = size / n;
  const h = (x: number, z: number) => x + 2 * z;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x0 = -size / 2 + i * step;
      const z0 = -size / 2 + j * step;
      for (const [x, z] of [[x0, z0], [x0 + step, z0], [x0, z0 + step], [x0 + step, z0 + step]] as const) out.push(x, h(x, z), z);
    }
  }
  return out;
}

describe('GroundSampler', () => {
  const g = GroundSampler.fromPositions(grid(20, 24));
  it('interpolates heights bilinearly between grid corners', () => {
    expect(g.heightAt(0, 0)).toBeCloseTo(0);
    expect(g.heightAt(1.7, -3.1)).toBeCloseTo(1.7 - 6.2);
  });
  it('clamps outside the terrain and reports its bounds', () => {
    expect(g.bounds).toEqual({ minX: -12, maxX: 12, minZ: -12, maxZ: 12 });
    expect(g.heightAt(50, 0)).toBeCloseTo(12);
    expect(g.inside(11.5, 0, 1)).toBe(false);
    expect(g.inside(10, 0, 1)).toBe(true);
  });
  it('rejects a mesh that is not a grid', () => {
    expect(() => GroundSampler.fromPositions([0, 0, 0, 1, 0, 0, 0, 0, 1])).toThrow(/grid/);
  });
});
