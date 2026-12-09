import { describe, expect, it } from 'vitest';
import { faceDetails } from '../../src/core/faceDetails';
import { smoothNormals } from '../../src/core/smoothNormals';
import { CABIN, cabinShell, type CabinColors, type Rgb } from '../../src/buzz/cabinDressing';

/** A flat-shaded fan (own geometry piece) facing +z. */
function disc(cx: number, cy: number, z: number, r: number, n = 8): { positions: number[]; indices: number[] } {
  const positions = [cx, cy, z];
  const indices: number[] = [];
  for (let i = 0; i < n; i++) positions.push(cx + Math.cos((i / n) * Math.PI * 2) * r, cy + Math.sin((i / n) * Math.PI * 2) * r, z);
  for (let i = 0; i < n; i++) indices.push(0, 1 + i, 1 + ((i + 1) % n));
  return { positions, indices };
}

function head(pieces: { positions: number[]; indices: number[] }[]) {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const p of pieces) {
    const base = positions.length / 3;
    positions.push(...p.positions);
    indices.push(...p.indices.map((i) => i + base));
  }
  const normals = positions.map((_v, i) => (i % 3 === 2 ? 1 : 0));
  const uvs = new Array<number>((positions.length / 3) * 2).fill(0.5);
  return { positions, normals, uvs, indices };
}

const visor = { positions: [-0.4, 0, 0.35, 0.4, 0, 0.35, 0.4, 0.6, 0.35, -0.4, 0.6, 0.35], indices: [0, 1, 2, 0, 2, 3] };
const OPTIONS = { cheekUv: [0.9, 0.1] as [number, number], glintUv: [0.1, 0.1] as [number, number] };

describe('faces (D31): cheeks and glints added to a head', () => {
  it('finds the two eyes and adds a glint on each and a cheek under each, on the head surface', () => {
    const h = head([visor, disc(0.13, 0.35, 0.36, 0.08), disc(-0.13, 0.35, 0.36, 0.08), disc(0.15, 0.38, 0.37, 0.02), disc(-0.11, 0.38, 0.37, 0.02), disc(0, 0.2, 0.36, 0.04)]);
    const out = faceDetails(h.positions, h.normals, h.uvs, h.indices, OPTIONS)!;
    expect(out).not.toBeNull();
    const added = (out.positions.length - h.positions.length) / 3;
    // Four fans (two glints, two cheeks) of a centre and 12 points.
    expect(added).toBe(4 * 13);
    expect(out.indices.length - h.indices.length).toBe(4 * 12 * 3);
    expect(Math.max(...out.indices)).toBe(out.positions.length / 3 - 1);
    const first = h.positions.length / 3;
    const centres = [0, 1, 2, 3].map((k) => {
      const v = first + k * 13;
      return { x: out.positions[v * 3]!, y: out.positions[v * 3 + 1]!, z: out.positions[v * 3 + 2]!, u: out.uvs[v * 2]! };
    });
    const glints = centres.filter((c) => Math.abs(c.u - OPTIONS.glintUv[0]) < 1e-6);
    const cheeks = centres.filter((c) => Math.abs(c.u - OPTIONS.cheekUv[0]) < 1e-6);
    expect(glints).toHaveLength(2);
    expect(cheeks).toHaveLength(2);
    for (const g of glints) {
      // In the eye, above everything stacked on it, opposite the glint the model already has.
      expect(Math.abs(Math.abs(g.x) - 0.13)).toBeLessThan(0.08);
      expect(g.y).toBeLessThan(0.35);
      expect(g.z).toBeGreaterThan(0.37);
    }
    for (const c of cheeks) {
      // Under and outside the eye, just above the visor.
      expect(Math.abs(c.x)).toBeGreaterThan(0.13);
      expect(c.y).toBeLessThan(0.27);
      expect(c.z).toBeGreaterThan(0.35);
      expect(c.z).toBeLessThan(0.37);
    }
    expect(cheeks[0]!.x).toBeCloseTo(-cheeks[1]!.x, 5);
    // The head itself is untouched.
    expect(Array.from(out.positions.slice(0, h.positions.length))).toEqual(Array.from(new Float32Array(h.positions)));
  });

  it('without a cheek colour only the glints are added (D37)', () => {
    const h = head([visor, disc(0.13, 0.35, 0.36, 0.08), disc(-0.13, 0.35, 0.36, 0.08), disc(0.15, 0.38, 0.37, 0.02), disc(-0.11, 0.38, 0.37, 0.02), disc(0, 0.2, 0.36, 0.04)]);
    const out = faceDetails(h.positions, h.normals, h.uvs, h.indices, { glintUv: OPTIONS.glintUv })!;
    expect((out.positions.length - h.positions.length) / 3).toBe(2 * 13);
    expect(out.indices.length - h.indices.length).toBe(2 * 12 * 3);
  });

  it('draws a readable smile over a hairline mouth, and leaves a full mouth alone', () => {
    const eyes = [disc(0.13, 0.35, 0.36, 0.08), disc(-0.13, 0.35, 0.36, 0.08)];
    const smile = { ...OPTIONS, mouthUv: [0.8, 0.3] as [number, number] };
    // A thin flat line under the eyes: 0.12 m wide, 4 mm thick, in a 0.12 × 0.05 outline (two slanted strokes).
    const line = {
      positions: [-0.06, 0.24, 0.36, 0, 0.19, 0.36, 0, 0.194, 0.36, -0.06, 0.244, 0.36, 0.06, 0.24, 0.36, 0.06, 0.244, 0.36],
      indices: [0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2],
    };
    const thin = head([visor, ...eyes, line]);
    const out = faceDetails(thin.positions, thin.normals, thin.uvs, thin.indices, smile)!;
    const mouth: number[] = [];
    for (let v = thin.positions.length / 3; v < out.positions.length / 3; v++) if (Math.abs(out.uvs[v * 2]! - 0.8) < 1e-6) mouth.push(v);
    expect(mouth.length).toBe(12);
    for (const v of mouth) {
      // Over the line (same place, at least as wide), in front of it.
      expect(Math.abs(out.positions[v * 3]!)).toBeLessThanOrEqual(0.06);
      expect(out.positions[v * 3 + 1]!).toBeLessThanOrEqual(0.244 + 1e-6);
      expect(out.positions[v * 3 + 1]!).toBeGreaterThan(0.18);
      expect(out.positions[v * 3 + 2]!).toBeGreaterThan(0.36);
    }
    // A full mouth (a filled shape) is kept as the model made it; no option, no smile.
    const full = head([visor, ...eyes, disc(0, 0.2, 0.36, 0.05)]);
    const kept = faceDetails(full.positions, full.normals, full.uvs, full.indices, smile)!;
    expect((kept.positions.length - full.positions.length) / 3).toBe(4 * 13);
    expect((faceDetails(thin.positions, thin.normals, thin.uvs, thin.indices, OPTIONS)!.positions.length - thin.positions.length) / 3).toBe(4 * 13);
  });

  it('leaves a head without a pair of eyes alone', () => {
    const one = head([visor, disc(0.13, 0.35, 0.36, 0.08), disc(0, 0.2, 0.36, 0.04)]);
    expect(faceDetails(one.positions, one.normals, one.uvs, one.indices, OPTIONS)).toBeNull();
    const none = head([visor]);
    expect(faceDetails(none.positions, none.normals, none.uvs, none.indices, OPTIONS)).toBeNull();
  });
});

describe('soft edges (D31)', () => {
  /** Two quads folded at a right angle on the edge x = 0. */
  const positions = [-1, 0, 0, 0, 0, 0, 0, 0, 1, -1, 0, 1, 0, 0, 0, 0, -1, 0, 0, -1, 1, 0, 0, 1];
  const normals = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0];
  const indices = [0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6];

  it('a sharp edge leans a little toward its neighbour face, and stays an edge', () => {
    const hard = smoothNormals(positions, normals, indices, 50, 0);
    expect(Array.from(hard.slice(3, 6))).toEqual([0, 1, 0]);
    const soft = smoothNormals(positions, normals, indices, 50, 0.3);
    // Vertex 1 (top face, on the edge) now catches some of the side face's light.
    expect(soft[3]!).toBeGreaterThan(0.1);
    expect(soft[4]!).toBeGreaterThan(soft[3]!);
    // Both sides of the edge keep different normals: the edge is softened, not erased.
    expect(soft[4 * 3]!).toBeGreaterThan(soft[4 * 3 + 1]!);
    // Away from the edge nothing changes.
    expect(Array.from(soft.slice(0, 3))).toEqual([0, 1, 0]);
    for (let v = 0; v < 8; v++) expect(Math.hypot(soft[v * 3]!, soft[v * 3 + 1]!, soft[v * 3 + 2]!)).toBeCloseTo(1, 5);
  });
});

describe('the room of the ship (D31)', () => {
  const grey: Rgb = [0.5, 0.5, 0.5];
  const colors: CabinColors = {
    wall: grey, wallTop: grey, trim: grey, ceiling: grey, lamp: grey, glow: grey, frame: grey, space: grey, spaceLow: grey,
    star: grey, moon: grey, board: grey, rug: grey, rugEdge: grey, rugRing: grey, flags: [grey, grey],
  };
  const g = cabinShell(colors, 0.16, 2);

  it('is one light mesh that stays inside its walls', () => {
    expect(g.indices.length / 3).toBeLessThan(1200);
    expect(g.positions.length / 3).toBe(g.normals.length / 3);
    expect(g.colors.length / 4).toBe(g.positions.length / 3);
    expect(Math.max(...g.indices)).toBeLessThan(g.positions.length / 3);
    for (let v = 0; v < g.positions.length / 3; v++) {
      expect(Math.abs(g.positions[v * 3]!)).toBeLessThanOrEqual(CABIN.wall + 1e-6);
      expect(Math.abs(g.positions[v * 3 + 2]!)).toBeLessThanOrEqual(CABIN.wall + 1e-6);
      expect(g.positions[v * 3 + 1]!).toBeGreaterThanOrEqual(-1e-6);
      expect(g.positions[v * 3 + 1]!).toBeLessThanOrEqual(CABIN.height + 1e-6);
    }
  });

  it('faces inwards everywhere: seen from outside, nothing hides the room', () => {
    const centre = [0, 1.2, 0];
    for (let t = 0; t < g.indices.length; t += 3) {
      const [a, b, c] = [g.indices[t]! * 3, g.indices[t + 1]! * 3, g.indices[t + 2]! * 3];
      const p = (i: number) => [g.positions[i]!, g.positions[i + 1]!, g.positions[i + 2]!];
      const [pa, pb, pc] = [p(a), p(b), p(c)];
      const u = pb.map((x, k) => x - pa[k]!);
      const w = pc.map((x, k) => x - pa[k]!);
      // The engine's front is the clockwise side: its normal is w × u.
      const n = [w[1]! * u[2]! - w[2]! * u[1]!, w[2]! * u[0]! - w[0]! * u[2]!, w[0]! * u[1]! - w[1]! * u[0]!];
      const toCentre = centre.map((x, k) => x - (pa[k]! + pb[k]! + pc[k]!) / 3);
      expect(n[0]! * toCentre[0]! + n[1]! * toCentre[1]! + n[2]! * toCentre[2]!).toBeGreaterThanOrEqual(0);
    }
  });
});
