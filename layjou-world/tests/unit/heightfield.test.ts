import { readFileSync } from 'node:fs';
import { decode } from 'fast-png';
import { describe, expect, it } from 'vitest';
import { HeightField, gridNormals } from '../../src/game/world/heightfield';

const spec = { width: 10, depth: 10, height: 4 };

describe('HeightField', () => {
  it('interpolates bilinearly between samples', () => {
    const f = new HeightField([0, 65535, 0, 65535], 2, 2, spec);
    expect(f.heightAt(-5, 0)).toBeCloseTo(0);
    expect(f.heightAt(5, 0)).toBeCloseTo(4);
    expect(f.heightAt(0, 0)).toBeCloseTo(2);
  });

  it('clamps outside the map', () => {
    const f = new HeightField([0, 65535, 0, 65535], 2, 2, spec);
    expect(f.heightAt(50, 0)).toBeCloseTo(4);
  });

  it('builds a grid with up-facing normals on flat ground', () => {
    const f = new HeightField(new Array(16).fill(1000), 4, 4, spec);
    const g = f.buildGrid(8);
    expect(g.positions.length).toBe(81 * 3);
    expect(g.indices.length).toBe(64 * 6);
    const n = gridNormals(f, g.positions);
    expect(n[1]).toBeCloseTo(1);
  });

  it('keeps 16-bit precision from the real beach heightmap', () => {
    const png = decode(readFileSync('public/assets/textures/beach-height.png'));
    expect(png.depth).toBe(16);
    const f = new HeightField(png.data, png.width, png.height, { width: 64, depth: 64, height: 2 });
    expect(f.minHeight).toBeGreaterThanOrEqual(0);
    expect(f.heightAt(0, 0)).toBeLessThanOrEqual(2);
  });
});
