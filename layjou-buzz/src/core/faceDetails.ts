/**
 * Little touches on a character's face (D31): a rosy cheek under each eye, a second glint in each eye, and
 * a readable smile where the model only has a hairline for a mouth.
 * The pipeline heads are one mesh made of separate pieces (helmet, visor, eye discs, mouth...). The eyes are
 * found by their shape: the largest pair of small flat round pieces on the front of the head, mirrored
 * left and right. The new pieces are added to the head's own geometry (about 50 triangles), coloured by
 * the atlas like the rest: no new mesh, no new draw call, no new asset.
 * Pure: arrays in, arrays out (null when no pair of eyes is found, the head is then left as it is).
 */
export interface FaceGeometry {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
}

export interface FaceOptions {
  /** Atlas coordinates of the cheek colour and of the glint colour (tile centres). */
  cheekUv?: [number, number];
  glintUv: [number, number];
  /** Colour of the smile drawn when the head's own mouth is missing or too thin to read (omitted: none). */
  mouthUv?: [number, number];
}

interface Piece {
  min: [number, number, number];
  max: [number, number, number];
  cx: number;
  cy: number;
  r: number;
}

const SEGMENTS = 12;

export function faceDetails(positions: ArrayLike<number>, normals: ArrayLike<number>, uvs: ArrayLike<number>, indices: ArrayLike<number> | null, o: FaceOptions): FaceGeometry | null {
  const count = positions.length / 3;
  const tri = indices ? indices.length / 3 : count / 3;
  const at = (t: number, k: number) => (indices ? indices[t * 3 + k]! : t * 3 + k);
  // Pieces: triangles joined by a shared position.
  const parent = new Int32Array(count);
  const first = new Map<string, number>();
  for (let v = 0; v < count; v++) {
    const key = `${Math.round(positions[v * 3]! * 1e4)},${Math.round(positions[v * 3 + 1]! * 1e4)},${Math.round(positions[v * 3 + 2]! * 1e4)}`;
    const w = first.get(key);
    if (w === undefined) first.set(key, v);
    parent[v] = w ?? v;
  }
  const find = (v: number): number => {
    let r = v;
    while (parent[r] !== r) r = parent[r]!;
    while (parent[v] !== r) {
      const n = parent[v]!;
      parent[v] = r;
      v = n;
    }
    return r;
  };
  for (let t = 0; t < tri; t++) {
    const a = find(at(t, 0));
    parent[find(at(t, 1))] = a;
    parent[find(at(t, 2))] = a;
  }
  const pieces = new Map<number, Piece>();
  let front = -Infinity;
  for (let v = 0; v < count; v++) {
    const id = find(v);
    let p = pieces.get(id);
    if (!p) pieces.set(id, (p = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], cx: 0, cy: 0, r: 0 }));
    for (let c = 0; c < 3; c++) {
      const x = positions[v * 3 + c]!;
      if (x < p.min[c]!) p.min[c] = x;
      if (x > p.max[c]!) p.max[c] = x;
    }
    front = Math.max(front, positions[v * 3 + 2]!);
  }
  // Small flat round pieces on the front of the head.
  const round: Piece[] = [];
  for (const p of pieces.values()) {
    const w = p.max[0] - p.min[0];
    const h = p.max[1] - p.min[1];
    p.cx = (p.min[0] + p.max[0]) / 2;
    p.cy = (p.min[1] + p.max[1]) / 2;
    p.r = Math.max(w, h) / 2;
    if (p.max[2] < front - 0.14 || p.max[2] - p.min[2] > 0.12) continue;
    if (p.r < 0.012 || p.r > 0.2 || Math.min(w, h) < Math.max(w, h) * 0.6) continue;
    round.push(p);
  }
  // The eyes: the largest mirrored pair.
  let eyes: [Piece, Piece] | null = null;
  for (const a of round) {
    if (a.cx < 0.05 || a.cx > 0.3 || a.r < 0.03) continue;
    for (const b of round) {
      if (Math.abs(a.cx + b.cx) > 0.02 || Math.abs(a.cy - b.cy) > 0.02 || Math.abs(a.r - b.r) > a.r * 0.15) continue;
      if (!eyes || a.r > eyes[0].r) eyes = [a, b];
    }
  }
  if (!eyes) return null;

  // Front faces of the head, for laying the cheeks on its surface.
  const surfaceAt = (x: number, y: number): number | null => {
    let best: number | null = null;
    for (let t = 0; t < tri; t++) {
      const a = at(t, 0) * 3;
      const b = at(t, 1) * 3;
      const c = at(t, 2) * 3;
      const ax = positions[a]!;
      const ay = positions[a + 1]!;
      const bx = positions[b]!;
      const by = positions[b + 1]!;
      const cx = positions[c]!;
      const cy = positions[c + 1]!;
      const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d;
      const v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const z = u * positions[a + 2]! + v * positions[b + 2]! + (1 - u - v) * positions[c + 2]!;
      if (best === null || z > best) best = z;
    }
    return best;
  };

  const P: number[] = [];
  const N: number[] = [];
  const U: number[] = [];
  const I: number[] = [];
  /** A fan facing the front; `z` gives the depth of each of its points. */
  const ellipse = (cx: number, cy: number, rx: number, ry: number, z: (x: number, y: number) => number, uv: [number, number]) => {
    const base = count + P.length / 3;
    P.push(cx, cy, z(cx, cy));
    for (let i = 0; i < SEGMENTS; i++) {
      const a = (i / SEGMENTS) * Math.PI * 2;
      const x = cx + Math.cos(a) * rx;
      const y = cy + Math.sin(a) * ry;
      P.push(x, y, z(x, y));
    }
    for (let i = 0; i <= SEGMENTS; i++) {
      N.push(0, 0, 1);
      U.push(uv[0], uv[1]);
    }
    for (let i = 0; i < SEGMENTS; i++) I.push(base, base + 1 + i, base + 1 + ((i + 1) % SEGMENTS));
  };

  for (const eye of eyes) {
    const side = Math.sign(eye.cx);
    // Everything stacked on this eye (iris, pupil, glint): the new glint goes on top, opposite the old one.
    const stack = round.filter((p) => Math.hypot(p.cx - eye.cx, p.cy - eye.cy) < eye.r * 0.75 && p.r <= eye.r * 1.001);
    const top = Math.max(...stack.map((p) => p.max[2]));
    const old = stack.filter((p) => p.r < eye.r * 0.4 && Math.hypot(p.cx - eye.cx, p.cy - eye.cy) > eye.r * 0.12).sort((a, b) => a.r - b.r)[0];
    const dx = old ? -(old.cx - eye.cx) * 0.9 : -eye.r * 0.3;
    const dy = old ? -(old.cy - eye.cy) * 0.9 : -eye.r * 0.3;
    const g = eye.r * 0.13;
    ellipse(eye.cx + dx, eye.cy + dy, g, g, () => top + 0.004, o.glintUv);
    // The cheek (off since D37, when no colour is given): under the eye, a little to the outside, on the head's surface.
    if (!o.cheekUv) continue;
    const kx = eye.cx + side * eye.r * 0.55;
    const ky = eye.cy - eye.r * 1.5;
    const centre = surfaceAt(kx, ky);
    if (centre === null || centre < front - 0.2) continue;
    ellipse(kx, ky, eye.r * 0.5, eye.r * 0.32, (x, y) => Math.max(surfaceAt(x, y) ?? centre, centre - 0.03) + 0.007, o.cheekUv);
  }

  // The mouth: when the head has none, or only a thin line that vanishes from a few steps away, a small
  // open smile is drawn over it, between and under the eyes.
  const R = eyes[0].r;
  const eyeY = eyes[0].cy;
  let mouth: Piece | null = null;
  for (const p of pieces.values()) {
    if (Math.abs(p.cx) > 0.03 || p.cy > eyeY - R * 0.5 || p.max[2] < front - 0.14 || p.max[0] - p.min[0] > R * 3) continue;
    if (!mouth || p.max[1] - p.min[1] > mouth.max[1] - mouth.min[1]) mouth = p;
  }
  // How much of its own outline the mouth fills: a thin curved line fills little of it.
  let inked = 0;
  let back = 0;
  if (mouth) {
    for (let t = 0; t < tri; t++) {
      if (pieces.get(find(at(t, 0))) !== mouth) continue;
      const a = at(t, 0) * 3;
      const b = at(t, 1) * 3;
      const c = at(t, 2) * 3;
      const area = ((positions[b]! - positions[a]!) * (positions[c + 1]! - positions[a + 1]!) - (positions[c]! - positions[a]!) * (positions[b + 1]! - positions[a + 1]!)) / 2;
      // A solid piece has a front and a back: each side is counted apart, the larger is its outline.
      if (area > 0) inked += area;
      else back -= area;
    }
    inked = Math.max(inked, back) / Math.max(1e-9, (mouth.max[0] - mouth.min[0]) * (mouth.max[1] - mouth.min[1]));
  }
  if (o.mouthUv && (!mouth || inked < 0.55)) {
    const top = mouth ? mouth.max[1] : eyeY - R * 1.2;
    const rx = mouth ? Math.max(R * 0.44, ((mouth.max[0] - mouth.min[0]) / 2) * 0.92) : R * 0.44;
    const ry = mouth ? mouth.max[1] - mouth.min[1] + R * 0.06 : R * 0.4;
    const base = surfaceAt(0, top - ry * 0.4);
    if (base !== null && base > front - 0.2) {
      // Above the head's surface and above the line it covers.
      const over = mouth ? mouth.max[2] : -Infinity;
      const z = (x: number, y: number) => Math.max(surfaceAt(x, y) ?? base, base - 0.02, over) + 0.006;
      const first = count + P.length / 3;
      const n = 10;
      P.push(0, top - ry * 0.35, z(0, top - ry * 0.35));
      for (let i = 0; i <= n; i++) {
        const a = Math.PI + (i / n) * Math.PI;
        const x = Math.cos(a) * rx;
        const y = top + Math.sin(a) * ry;
        P.push(x, y, z(x, y));
      }
      for (let i = 0; i <= n + 1; i++) {
        N.push(0, 0, 1);
        U.push(o.mouthUv[0], o.mouthUv[1]);
      }
      for (let i = 0; i < n; i++) I.push(first, first + 1 + i, first + 2 + i);
      I.push(first, first + 1 + n, first + 1);
    }
  }

  const positionsOut = new Float32Array(positions.length + P.length);
  positionsOut.set(positions as ArrayLike<number>);
  positionsOut.set(P, positions.length);
  const normalsOut = new Float32Array(normals.length + N.length);
  normalsOut.set(normals as ArrayLike<number>);
  normalsOut.set(N, normals.length);
  const uvsOut = new Float32Array(uvs.length + U.length);
  uvsOut.set(uvs as ArrayLike<number>);
  uvsOut.set(U, uvs.length);
  const indicesOut = new Uint32Array(tri * 3 + I.length);
  for (let i = 0; i < tri * 3; i++) indicesOut[i] = indices ? indices[i]! : i;
  indicesOut.set(I, tri * 3);
  return { positions: positionsOut, normals: normalsOut, uvs: uvsOut, indices: indicesOut };
}
