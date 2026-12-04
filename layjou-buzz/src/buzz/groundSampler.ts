/**
 * Ground height from the pipeline's terrain mesh. Buzz terrains are 24 x 24 m grids exported as flat-shaded
 * quads (4 vertices per cell), so the corner heights are recovered by deduplicating positions on a grid
 * and sampled bilinearly. Engine-agnostic (plain arrays) so it is unit-tested without WebGL.
 */
export class GroundSampler {
  private constructor(
    private readonly xs: Float64Array,
    private readonly zs: Float64Array,
    private readonly heights: Float64Array,
  ) {}

  static fromPositions(positions: ArrayLike<number>, precision = 1000): GroundSampler {
    const key = (v: number) => Math.round(v * precision) / precision;
    const xs = new Set<number>();
    const zs = new Set<number>();
    const ys = new Map<string, number>();
    for (let i = 0; i + 2 < positions.length; i += 3) {
      const x = key(positions[i]!);
      const z = key(positions[i + 2]!);
      xs.add(x);
      zs.add(z);
      const k = `${x}|${z}`;
      ys.set(k, Math.max(ys.get(k) ?? -Infinity, positions[i + 1]!));
    }
    const sx = Float64Array.from([...xs].sort((a, b) => a - b));
    const sz = Float64Array.from([...zs].sort((a, b) => a - b));
    const heights = new Float64Array(sx.length * sz.length);
    for (let j = 0; j < sz.length; j++) {
      for (let i = 0; i < sx.length; i++) {
        const y = ys.get(`${sx[i]}|${sz[j]}`);
        if (y === undefined) throw new Error('terrain mesh is not a regular grid');
        heights[j * sx.length + i] = y;
      }
    }
    return new GroundSampler(sx, sz, heights);
  }

  get bounds(): { minX: number; maxX: number; minZ: number; maxZ: number } {
    return { minX: this.xs[0]!, maxX: this.xs[this.xs.length - 1]!, minZ: this.zs[0]!, maxZ: this.zs[this.zs.length - 1]! };
  }

  private static locate(axis: Float64Array, v: number): [number, number] {
    const n = axis.length;
    if (v <= axis[0]!) return [0, 0];
    if (v >= axis[n - 1]!) return [n - 2, 1];
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (axis[mid]! <= v) lo = mid;
      else hi = mid;
    }
    return [lo, (v - axis[lo]!) / (axis[lo + 1]! - axis[lo]!)];
  }

  heightAt(x: number, z: number): number {
    const [i, fx] = GroundSampler.locate(this.xs, x);
    const [j, fz] = GroundSampler.locate(this.zs, z);
    const w = this.xs.length;
    const h = (a: number, b: number) => this.heights[b * w + a]!;
    const top = h(i, j) * (1 - fx) + h(i + 1, j) * fx;
    const bottom = h(i, j + 1) * (1 - fx) + h(i + 1, j + 1) * fx;
    return top * (1 - fz) + bottom * fz;
  }

  /** True inside the walkable square, `margin` meters from the edge. */
  inside(x: number, z: number, margin = 0): boolean {
    const b = this.bounds;
    return x >= b.minX + margin && x <= b.maxX - margin && z >= b.minZ + margin && z <= b.maxZ - margin;
  }
}
