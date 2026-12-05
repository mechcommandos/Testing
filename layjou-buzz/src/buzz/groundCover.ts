/**
 * Ground cover (D30), engine-agnostic: one small clump of blades, two flowers and a pebble, in the planet's
 * own colours. The planet draws it hundreds of times with thin instances (one draw call), turned and scaled
 * at random, so the generated ground is never bare. About 30 triangles.
 */
export type Rgb = readonly [number, number, number];

export interface CoverColors {
  blade: Rgb;
  flower: Rgb;
  heart: Rgb;
  pebble: Rgb;
}

export interface CoverGeometry {
  positions: number[];
  normals: number[];
  colors: number[];
  indices: number[];
}

const shade = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];

export function coverGeometry(c: CoverColors): CoverGeometry {
  const g: CoverGeometry = { positions: [], normals: [], colors: [], indices: [] };
  const vertex = (p: readonly [number, number, number], n: readonly [number, number, number], col: Rgb): number => {
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    g.positions.push(p[0], p[1], p[2]);
    g.normals.push(n[0] / l, n[1] / l, n[2] / l);
    g.colors.push(col[0], col[1], col[2], 1);
    return g.positions.length / 3 - 1;
  };
  // Blades: thin triangles leaning outwards, darker at the foot. Normals point mostly up: lit like the ground.
  const BLADES = 5;
  for (let i = 0; i < BLADES; i++) {
    const a = (i / BLADES) * Math.PI * 2 + 0.3;
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    const h = 0.16 + 0.1 * ((i * 37) % 5) / 4;
    const n = [dx * 0.35, 1, dz * 0.35] as const;
    const b0 = vertex([dx * 0.04 - dz * 0.022, 0, dz * 0.04 + dx * 0.022], n, shade(c.blade, 0.8));
    const b1 = vertex([dx * 0.04 + dz * 0.022, 0, dz * 0.04 - dx * 0.022], n, shade(c.blade, 0.8));
    const tip = vertex([dx * 0.13, h, dz * 0.13], n, shade(c.blade, 1.12));
    g.indices.push(b0, b1, tip);
  }
  // Flowers: a stem and five petals around a warm heart, slightly cupped.
  for (const [fx, fz, fh] of [[0.2, 0.06, 0.15], [-0.13, 0.17, 0.11]] as const) {
    const up = [0, 1, 0] as const;
    const s0 = vertex([fx - 0.012, 0, fz], up, shade(c.blade, 0.85));
    const s1 = vertex([fx + 0.012, 0, fz], up, shade(c.blade, 0.85));
    const s2 = vertex([fx, fh, fz], up, c.blade);
    g.indices.push(s0, s1, s2);
    const heart = vertex([fx, fh, fz], up, c.heart);
    const ring: number[] = [];
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ring.push(vertex([fx + Math.cos(a) * 0.075, fh + 0.035, fz + Math.sin(a) * 0.075], [Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3], c.flower));
    }
    for (let k = 0; k < 5; k++) g.indices.push(heart, ring[(k + 1) % 5]!, ring[k]!);
  }
  // Pebble: a squashed, rounded diamond.
  const [px, pz, pr, ph] = [-0.2, -0.12, 0.07, 0.045];
  const top = vertex([px, ph, pz], [0, 1, 0], shade(c.pebble, 1.06));
  const rim: number[] = [];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    rim.push(vertex([px + Math.cos(a) * pr, ph * 0.35, pz + Math.sin(a) * pr * 0.8], [Math.cos(a), 0.6, Math.sin(a)], shade(c.pebble, 0.9)));
  }
  for (let k = 0; k < 6; k++) g.indices.push(top, rim[(k + 1) % 6]!, rim[k]!);
  return g;
}
