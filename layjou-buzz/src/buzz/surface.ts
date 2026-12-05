import type { GroundSampler } from './groundSampler';

/**
 * The whole planet's ground (D28), engine-agnostic. The planet is a closed world: its ground repeats every
 * `period` metres along x and z, so walking straight ahead brings the player back where they started (the
 * renderer bends it into a sphere, see curve.ts). Inside the modelled square (the hub) the height is the
 * pipeline terrain's; outside, gentle hills from a seeded, periodic noise take over across a blend band.
 */
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Pure: a stable 32-bit seed from a text (planet id). */
export function seedOf(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

/** Pure: a hash of a lattice point in [0, 1). */
export function hash2(ix: number, iz: number, seed: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(seed, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Pure: `v` brought into [-period/2, period/2). */
export function wrap(v: number, period: number): number {
  return v - period * Math.floor(v / period + 0.5);
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

/**
 * Pure: smooth value noise in [0, 1], one lattice point every unit of (x, z); with `n` > 0 the lattice
 * repeats every `n` units (a tileable noise).
 */
export function valueNoise(x: number, z: number, seed: number, n = 0): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const h = n > 0 ? (i: number, j: number) => hash2(mod(i, n), mod(j, n), seed) : (i: number, j: number) => hash2(i, j, seed);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = h(ix, iz);
  const b = h(ix + 1, iz);
  const c = h(ix, iz + 1);
  const d = h(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/**
 * Pure: three octaves of noise (wavelengths about 22, 9 and 4 m), in [0, 1]. With a `period` the noise
 * repeats every `period` metres (each octave fits a whole number of waves in it).
 */
export function hills(x: number, z: number, seed: number, period = 0): number {
  const octave = (wave: number, s: number) => {
    const n = period > 0 ? Math.max(1, Math.round(period / wave)) : 0;
    const w = n > 0 ? period / n : wave;
    return valueNoise(x / w, z / w, s, n);
  };
  return 0.6 * octave(22, seed) + 0.3 * octave(9, seed + 17) + 0.1 * octave(4, seed + 31);
}

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export class PlanetSurface {
  /** The modelled square at the centre. */
  readonly hub: Rect;
  /** Mean height of the hub's border: the mean level of the generated ground. */
  readonly base: number;

  constructor(
    readonly sampler: GroundSampler,
    /** The ground repeats every `period` metres along x and z. */
    readonly period: number,
    private readonly amplitude: number,
    private readonly band: number,
    readonly seed: number,
    /** The generated ground stays above this height (a planet with water: no unseen pools). */
    private readonly floor = -Infinity,
  ) {
    this.hub = sampler.bounds;
    const b = this.hub;
    let sum = 0;
    const N = 32;
    for (let i = 0; i < N; i++) {
      const t = i / N;
      sum += sampler.heightAt(b.minX + (b.maxX - b.minX) * t, b.minZ) + sampler.heightAt(b.maxX, b.minZ + (b.maxZ - b.minZ) * t);
      sum += sampler.heightAt(b.maxX - (b.maxX - b.minX) * t, b.maxZ) + sampler.heightAt(b.minX, b.maxZ - (b.maxZ - b.minZ) * t);
    }
    this.base = sum / (4 * N);
  }

  /** One period of the planet, centred on the hub (positions are brought back into it as the player loops). */
  get bounds(): Rect {
    const h = this.period / 2;
    return { minX: -h, maxX: h, minZ: -h, maxZ: h };
  }

  /** `v` brought into the period around the hub. */
  wrap(v: number): number {
    return wrap(v, this.period);
  }

  /** True inside the modelled square (grown by `margin`). */
  inHub(x: number, z: number, margin = 0): boolean {
    x = this.wrap(x);
    z = this.wrap(z);
    const b = this.hub;
    return x >= b.minX - margin && x <= b.maxX + margin && z >= b.minZ - margin && z <= b.maxZ + margin;
  }

  /** Distance from the hub square (0 inside). */
  hubDistance(x: number, z: number): number {
    x = this.wrap(x);
    z = this.wrap(z);
    const b = this.hub;
    const dx = Math.max(b.minX - x, 0, x - b.maxX);
    const dz = Math.max(b.minZ - z, 0, z - b.maxZ);
    return Math.hypot(dx, dz);
  }

  heightAt(x: number, z: number): number {
    x = this.wrap(x);
    z = this.wrap(z);
    const d = this.hubDistance(x, z);
    if (d === 0) return this.sampler.heightAt(x, z);
    const b = this.hub;
    // The sampler clamps to its border: the hub's edge height straight across from this point.
    const edge = this.sampler.heightAt(Math.min(b.maxX, Math.max(b.minX, x)), Math.min(b.maxZ, Math.max(b.minZ, z)));
    const generated = Math.max(this.floor, this.base + (hills(x, z, this.seed, this.period) - 0.5) * 2 * this.amplitude);
    const w = smooth(0, this.band, d);
    return edge + (generated - edge) * w;
  }

  /** Ground normal from the heights around (for the generated meshes: seamless across zones). */
  normalAt(x: number, z: number, e = 0.5): [number, number, number] {
    const dx = this.heightAt(x + e, z) - this.heightAt(x - e, z);
    const dz = this.heightAt(x, z + e) - this.heightAt(x, z - e);
    const nx = -dx;
    const ny = 2 * e;
    const nz = -dz;
    const l = Math.hypot(nx, ny, nz) || 1;
    return [nx / l, ny / l, nz / l];
  }
}
