/**
 * Engine-agnostic height field built from a 16-bit grayscale heightmap.
 * Convention (to be confirmed by the asset pipeline): image column -> +X, image row -> +Z,
 * the map covers [-width/2, width/2] x [-depth/2, depth/2], value 0 = 0 m, 65535 = height m.
 */
export interface HeightFieldSpec {
  width: number;
  depth: number;
  height: number;
}

export class HeightField {
  constructor(
    readonly samples: ArrayLike<number>,
    readonly cols: number,
    readonly rows: number,
    readonly spec: HeightFieldSpec,
    readonly maxValue = 65535,
  ) {
    if (samples.length < cols * rows) throw new Error('Height field: not enough samples');
  }

  private at(c: number, r: number): number {
    const cc = Math.min(this.cols - 1, Math.max(0, c));
    const rr = Math.min(this.rows - 1, Math.max(0, r));
    return ((this.samples[rr * this.cols + cc] ?? 0) / this.maxValue) * this.spec.height;
  }

  /** Bilinear height in meters at world (x, z). Outside the map, the edge value is used. */
  heightAt(x: number, z: number): number {
    const fx = ((x / this.spec.width + 0.5) * (this.cols - 1));
    const fz = ((z / this.spec.depth + 0.5) * (this.rows - 1));
    const c = Math.floor(fx);
    const r = Math.floor(fz);
    const tx = fx - c;
    const tz = fz - r;
    const top = this.at(c, r) * (1 - tx) + this.at(c + 1, r) * tx;
    const bottom = this.at(c, r + 1) * (1 - tx) + this.at(c + 1, r + 1) * tx;
    return top * (1 - tz) + bottom * tz;
  }

  /** Regular grid mesh data: (subdivisions + 1)^2 vertices, uv (0,0) = first image pixel. */
  buildGrid(subdivisions: number): { positions: Float32Array; uvs: Float32Array; indices: Uint32Array } {
    const n = subdivisions + 1;
    const positions = new Float32Array(n * n * 3);
    const uvs = new Float32Array(n * n * 2);
    const indices = new Uint32Array(subdivisions * subdivisions * 6);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const u = c / subdivisions;
        const v = r / subdivisions;
        const x = (u - 0.5) * this.spec.width;
        const z = (v - 0.5) * this.spec.depth;
        const i = r * n + c;
        positions.set([x, this.heightAt(x, z), z], i * 3);
        uvs.set([u, v], i * 2);
      }
    }
    let k = 0;
    for (let r = 0; r < subdivisions; r++) {
      for (let c = 0; c < subdivisions; c++) {
        const a = r * n + c;
        const b = a + 1;
        const d = a + n;
        const e = d + 1;
        // Counter-clockwise seen from +Y in a right-handed system.
        indices.set([a, d, b, b, d, e], k);
        k += 6;
      }
    }
    return { positions, uvs, indices };
  }

  get minHeight(): number {
    let m = Infinity;
    for (let i = 0; i < this.cols * this.rows; i++) m = Math.min(m, this.samples[i] ?? 0);
    return (m / this.maxValue) * this.spec.height;
  }
}

/** Analytic normals (central differences), independent of triangle winding conventions. */
export function gridNormals(field: HeightField, positions: Float32Array, eps = 0.25): Float32Array {
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i] ?? 0;
    const z = positions[i + 2] ?? 0;
    const dx = (field.heightAt(x + eps, z) - field.heightAt(x - eps, z)) / (2 * eps);
    const dz = (field.heightAt(x, z + eps) - field.heightAt(x, z - eps)) / (2 * eps);
    const len = Math.hypot(dx, 1, dz);
    normals[i] = -dx / len;
    normals[i + 1] = 1 / len;
    normals[i + 2] = -dz / len;
  }
  return normals;
}

/**
 * Gameplay ground height including a sea floor outside the terrain square: it starts at the
 * edge height and slopes down to -depth. Inside the square this is exactly the height field.
 */
export function withSeabed(field: HeightField, slope: number, depth: number): (x: number, z: number) => number {
  const hw = field.spec.width / 2;
  const hd = field.spec.depth / 2;
  return (x, z) => {
    const h = field.heightAt(x, z);
    const out = Math.hypot(Math.max(0, Math.abs(x) - hw), Math.max(0, Math.abs(z) - hd));
    return out > 0 ? h - Math.min(depth, out * slope) : h;
  };
}
