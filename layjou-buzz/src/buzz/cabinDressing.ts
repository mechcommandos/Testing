import { scatter } from './dressing';

/**
 * The room of the ship (D31), engine-agnostic. The pipeline cabin is a bare floor between two low walls,
 * open on the dark: this builds the room around it, from flat coloured shapes only (no new asset):
 * four walls and a ceiling, a wide windshield on space above the console, a porthole on each side, a line
 * of bunting at the back, a ceiling lamp, floor boards and a round rug.
 * Everything faces inwards: seen from outside (the high decoration view, a camera pushed past a wall) the
 * walls are not drawn, so the room is never hidden. One mesh, one draw call, about 700 triangles.
 */
export type Rgb = readonly [number, number, number];

export interface CabinColors {
  wall: Rgb;
  wallTop: Rgb;
  trim: Rgb;
  ceiling: Rgb;
  lamp: Rgb;
  glow: Rgb;
  frame: Rgb;
  space: Rgb;
  spaceLow: Rgb;
  star: Rgb;
  moon: Rgb;
  board: Rgb;
  rug: Rgb;
  rugEdge: Rgb;
  rugRing: Rgb;
  flags: readonly Rgb[];
}

export interface CabinShell {
  positions: number[];
  normals: number[];
  colors: number[];
  indices: number[];
}

type V3 = readonly [number, number, number];
type Paint = Rgb | ((a: number, b: number) => Rgb);
const add = (p: V3, q: V3, k = 1): V3 => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k];
const cross = (p: V3, q: V3): V3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const mix = (p: Rgb, q: Rgb, t: number): Rgb => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];

/** Half the room (m) beyond which the walls stand, the ceiling height, and the windshield's place on the front wall. */
export const CABIN = { wall: 2.12, height: 2.7, shield: { y: 1.72, rx: 1.42, ry: 0.6 } } as const;

/** A closed rounded outline (superellipse) around a centre. */
function outline(cx: number, cy: number, rx: number, ry: number, power: number, n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    out.push([cx + Math.sign(c) * Math.abs(c) ** (2 / power) * rx, cy + Math.sign(s) * Math.abs(s) ** (2 / power) * ry]);
  }
  return out;
}

/**
 * Pure: the room's geometry around a floor at `floorY`, for a cabin of `half` metres from its centre to its
 * low walls. The console side is +z.
 */
export function cabinShell(c: CabinColors, floorY: number, half = 2): CabinShell {
  const g: CabinShell = { positions: [], normals: [], colors: [], indices: [] };
  /** A drawing plane: origin, right and up; its front is right × up. `lift` stacks shapes above one another. */
  const plane = (o: V3, u: V3, v: V3) => {
    const n = cross(u, v);
    // Walls take most of their light from above, like the floor: no wall of the room falls in the dark.
    const l = Math.hypot(n[0], n[1] + (n[1] === 0 ? 0.9 : 0), n[2]);
    const lit: V3 = [n[0] / l, (n[1] + (n[1] === 0 ? 0.9 : 0)) / l, n[2] / l];
    const vertex = (a: number, b: number, lift: number, paint: Paint): number => {
      const p = add(add(add(o, u, a), v, b), n, lift);
      const col = typeof paint === 'function' ? paint(a, b) : paint;
      g.positions.push(p[0], p[1], p[2]);
      g.normals.push(lit[0], lit[1], lit[2]);
      g.colors.push(col[0], col[1], col[2], 1);
      return g.positions.length / 3 - 1;
    };
    const api = {
      rect(a0: number, b0: number, a1: number, b1: number, paint: Paint, lift = 0): void {
        const i = [vertex(a0, b0, lift, paint), vertex(a1, b0, lift, paint), vertex(a1, b1, lift, paint), vertex(a0, b1, lift, paint)];
        g.indices.push(i[0]!, i[1]!, i[2]!, i[0]!, i[2]!, i[3]!);
      },
      /** A filled outline (fan around its centre). */
      fill(points: readonly [number, number][], paint: Paint, lift = 0): void {
        const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
        const cy = points.reduce((s, p) => s + p[1], 0) / points.length;
        const centre = vertex(cx, cy, lift, paint);
        const ids = points.map((p) => vertex(p[0], p[1], lift, paint));
        for (let k = 0; k < ids.length; k++) g.indices.push(centre, ids[k]!, ids[(k + 1) % ids.length]!);
      },
      /** A band between two outlines with as many points. */
      band(inner: readonly [number, number][], outer: readonly [number, number][], paint: Paint, lift = 0): void {
        const a = inner.map((p) => vertex(p[0], p[1], lift, paint));
        const b = outer.map((p) => vertex(p[0], p[1], lift, paint));
        for (let k = 0; k < a.length; k++) {
          const j = (k + 1) % a.length;
          g.indices.push(a[k]!, b[k]!, b[j]!, a[k]!, b[j]!, a[j]!);
        }
      },
      disc(cx: number, cy: number, r: number, paint: Paint, lift = 0, n = 16): void {
        api.fill(outline(cx, cy, r, r, 2, n), paint, lift);
      },
      /** A window on space: glass from deep to soft, its frame, a few stars and a little moon. */
      window(cx: number, cy: number, rx: number, ry: number, power: number, seed: number, stars: number): void {
        const n = 28;
        const glass = (_a: number, b: number) => mix(c.spaceLow, c.space, Math.min(1, Math.max(0, (b - (cy - ry)) / (2 * ry))));
        api.fill(outline(cx, cy, rx, ry, power, n), glass, 0.004);
        const f = Math.min(0.09, rx * 0.2);
        api.band(outline(cx, cy, rx - f * 0.15, ry - f * 0.15, power, n), outline(cx, cy, rx + f, ry + f, power, n), c.frame, 0.012);
        for (let k = 0; k < stars; k++) {
          const a = cx + (scatter(k, seed) * 2 - 1) * rx * 0.78;
          const b = cy + (scatter(k, seed + 3) * 2 - 1) * ry * 0.7;
          const r = 0.014 + scatter(k, seed + 5) * 0.018;
          api.fill([[a + r, b], [a, b + r], [a - r, b], [a, b - r]], c.star, 0.008);
        }
        if (stars >= 6) {
          const r = Math.min(rx, ry) * 0.3;
          api.disc(cx + rx * 0.55, cy + ry * 0.2, r, c.moon, 0.008, 14);
          api.disc(cx + rx * 0.55 + r * 0.32, cy + ry * 0.2 + r * 0.22, r * 0.86, glass, 0.01, 14);
        }
      },
    };
    return api;
  };

  const W = CABIN.wall;
  const H = CABIN.height;
  const wallPaint: Paint = (_a, b) => mix(c.wall, c.wallTop, Math.min(1, Math.max(0, b / H)));
  const front = plane([W, 0, W], [-1, 0, 0], [0, 1, 0]);
  const back = plane([-W, 0, -W], [1, 0, 0], [0, 1, 0]);
  const left = plane([-W, 0, W], [0, 0, -1], [0, 1, 0]);
  const right = plane([W, 0, -W], [0, 0, 1], [0, 1, 0]);
  for (const wall of [front, back, left, right]) {
    wall.rect(0, 0, 2 * W, H, wallPaint);
    // A coloured line under the ceiling, all the way round.
    wall.rect(0, H - 0.34, 2 * W, H - 0.27, c.trim, 0.004);
  }
  // Windshield above the console; a porthole on each side wall.
  front.window(W, CABIN.shield.y, CABIN.shield.rx, CABIN.shield.ry, 3.2, 11, 16);
  left.window(W + 0.25, 2.02, 0.34, 0.34, 2, 23, 4);
  right.window(W - 0.25, 2.02, 0.34, 0.34, 2, 37, 4);
  // Back wall (the cabin's own panel and portholes stand in front of it): a line of bunting above them.
  const flags = 11;
  for (let k = 0; k < flags; k++) {
    const a0 = 0.5 + ((2 * W - 1) * k) / flags;
    const a1 = 0.5 + ((2 * W - 1) * (k + 1)) / flags;
    // The line sags a little between its two ends.
    const sag = (a: number) => 2.28 - 0.16 * Math.sin(((a - 0.5) / (2 * W - 1)) * Math.PI);
    const m = (a0 + a1) / 2;
    back.fill([[a0 + 0.03, sag(a0 + 0.03)], [m, sag(m) - 0.24], [a1 - 0.03, sag(a1 - 0.03)]], c.flags[k % c.flags.length]!, 0.02);
    back.rect(a0, sag(m) - 0.005, a1, sag(m) + 0.012, c.frame, 0.018);
  }

  // Ceiling with its lamp.
  const ceiling = plane([-W, H, -W], [1, 0, 0], [0, 0, 1]);
  ceiling.rect(0, 0, 2 * W, 2 * W, (a, b) => mix(c.glow, c.ceiling, Math.min(1, Math.hypot(a - W, b - W) / 2.2)));
  ceiling.disc(W, W, 0.5, c.lamp, 0.02, 20);
  ceiling.disc(W, W, 0.34, c.glow, 0.03, 20);

  // Floor: the gap between the cabin's floor and the walls, boards, and the rug in the middle.
  const floor = plane([-W, floorY, W], [1, 0, 0], [0, 0, -1]);
  const edge = W - half;
  floor.rect(0, 0, 2 * W, edge + 0.02, c.board, -0.004);
  floor.rect(0, 2 * W - edge - 0.02, 2 * W, 2 * W, c.board, -0.004);
  floor.rect(0, 0, edge + 0.02, 2 * W, c.board, -0.004);
  floor.rect(2 * W - edge - 0.02, 0, 2 * W, 2 * W, c.board, -0.004);
  for (let k = 1; k < 8; k++) {
    const a = edge + (2 * half * k) / 8;
    floor.rect(a - 0.012, edge + 0.2, a + 0.012, 2 * W - edge - 0.2, c.board, 0.004);
  }
  const scallops = 18;
  const rugEdge = outline(W, W, 1.22, 1.22, 2, scallops * 4).map(([a, b], k): [number, number] => {
    const r = 1 + 0.035 * Math.cos((k / 4) * Math.PI * 2);
    return [W + (a - W) * r, W + (b - W) * r];
  });
  floor.fill(rugEdge, c.rugEdge, 0.008);
  floor.disc(W, W, 1.06, c.rug, 0.011, 36);
  floor.band(outline(W, W, 0.66, 0.66, 2, 36), outline(W, W, 0.74, 0.74, 2, 36), c.rugRing, 0.014);
  floor.disc(W, W, 0.2, c.rugRing, 0.014, 14);
  // The engine draws the other winding as the front.
  for (let i = 0; i < g.indices.length; i += 3) [g.indices[i + 1], g.indices[i + 2]] = [g.indices[i + 2]!, g.indices[i + 1]!];
  return g;
}
