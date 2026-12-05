/**
 * Soft shapes from faceted models (D30). The pipeline models are flat-shaded: every face has its own
 * vertices and normal, so round things (heads, caps, pebbles) show their facets. At load time each vertex
 * normal becomes the mean of the faces that meet at its position, but only of those within `creaseDeg`
 * of its own face: gentle folds turn round, sharp edges (crystals, crates, steps) stay crisp.
 * No vertex is added or moved: same triangles, same draw calls, a softer light.
 */
export function smoothNormals(positions: ArrayLike<number>, normals: ArrayLike<number>, indices: ArrayLike<number> | null, creaseDeg = 50): Float32Array {
  const count = positions.length / 3;
  const out = new Float32Array(count * 3);
  const tri = indices ? indices.length / 3 : count / 3;
  const at = (t: number, k: number) => (indices ? indices[t * 3 + k]! : t * 3 + k);
  // Faces around each position (welded to a tenth of a millimetre), with their area-weighted normals.
  const faces = new Map<string, number[]>();
  const face = new Float32Array(tri * 3);
  const key = (v: number) => `${Math.round(positions[v * 3]! * 1e4)},${Math.round(positions[v * 3 + 1]! * 1e4)},${Math.round(positions[v * 3 + 2]! * 1e4)}`;
  const keys: string[] = new Array<string>(count);
  for (let v = 0; v < count; v++) keys[v] = key(v);
  for (let t = 0; t < tri; t++) {
    const a = at(t, 0) * 3;
    const b = at(t, 1) * 3;
    const c = at(t, 2) * 3;
    const ux = positions[b]! - positions[a]!;
    const uy = positions[b + 1]! - positions[a + 1]!;
    const uz = positions[b + 2]! - positions[a + 2]!;
    const vx = positions[c]! - positions[a]!;
    const vy = positions[c + 1]! - positions[a + 1]!;
    const vz = positions[c + 2]! - positions[a + 2]!;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    // Keep the side the model's own normals point to (winding differs between exporters).
    if (nx * normals[a]! + ny * normals[a + 1]! + nz * normals[a + 2]! < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    face.set([nx, ny, nz], t * 3);
    for (let k = 0; k < 3; k++) {
      const id = keys[at(t, k)]!;
      const list = faces.get(id);
      if (list) {
        if (list[list.length - 1] !== t) list.push(t);
      } else faces.set(id, [t]);
    }
  }
  const limit = Math.cos((creaseDeg * Math.PI) / 180);
  for (let v = 0; v < count; v++) {
    const rx = normals[v * 3]!;
    const ry = normals[v * 3 + 1]!;
    const rz = normals[v * 3 + 2]!;
    let sx = 0;
    let sy = 0;
    let sz = 0;
    for (const t of faces.get(keys[v]!) ?? []) {
      const fx = face[t * 3]!;
      const fy = face[t * 3 + 1]!;
      const fz = face[t * 3 + 2]!;
      const l = Math.hypot(fx, fy, fz);
      if (l < 1e-12 || (fx * rx + fy * ry + fz * rz) / l < limit) continue;
      sx += fx;
      sy += fy;
      sz += fz;
    }
    const l = Math.hypot(sx, sy, sz);
    if (l < 1e-12) out.set([rx, ry, rz], v * 3);
    else out.set([sx / l, sy / l, sz / l], v * 3);
  }
  return out;
}
