import type { Cabin } from '../../data/schemas';

export type Rot = 0 | 1 | 2 | 3;

export interface PlacedFurniture {
  uid: number;
  furniture: string;
  variant: number;
  /** Centre of the footprint, in cabin space (meters). */
  x: number;
  z: number;
  rot: Rot;
}

/** Plain JSON, saved as-is (step 8). */
export interface LayoutState {
  cabin: string;
  items: PlacedFurniture[];
  nextUid: number;
}

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Interior of a cabin from its floor parts (each floor tile is gridMeters wide), shrunk by the wall margin. */
export function interiorOf(cabin: Cabin, wallMargin: number): Rect {
  const floors = cabin.parts.filter((p) => p.model.endsWith('cabin-floor'));
  const h = cabin.gridMeters / 2;
  return {
    minX: Math.min(...floors.map((f) => f.position[0])) - h + wallMargin,
    maxX: Math.max(...floors.map((f) => f.position[0])) + h - wallMargin,
    minZ: Math.min(...floors.map((f) => f.position[2])) - h + wallMargin,
    maxZ: Math.max(...floors.map((f) => f.position[2])) + h - wallMargin,
  };
}

/**
 * Furniture layout on a snapping grid inside the cabin. Footprints are axis-aligned (rotations are
 * quarter turns), may not overlap and must stay inside the walls. All edits are validated first.
 */
export class CabinLayout {
  readonly state: LayoutState;

  constructor(
    readonly interior: Rect,
    private readonly step: number,
    /** Width (x) and depth (z) of a furniture at rot 0, in meters. */
    private readonly size: (furniture: string) => { w: number; d: number },
    state: LayoutState,
    /** Fixed furniture of the room (Buzz cabin stations) that placed pieces may not overlap. */
    private readonly obstacles: readonly Rect[] = [],
  ) {
    this.state = state;
  }

  rect(f: Pick<PlacedFurniture, 'furniture' | 'x' | 'z' | 'rot'>): Rect {
    const s = this.size(f.furniture);
    const [w, d] = f.rot % 2 === 0 ? [s.w, s.d] : [s.d, s.w];
    return { minX: f.x - w / 2, maxX: f.x + w / 2, minZ: f.z - d / 2, maxZ: f.z + d / 2 };
  }

  /** Snaps so that the footprint's edges sit on the grid. */
  snap(furniture: string, rot: Rot, x: number, z: number): { x: number; z: number } {
    const s = this.size(furniture);
    const [w, d] = rot % 2 === 0 ? [s.w, s.d] : [s.d, s.w];
    const g = this.step;
    const sx = Math.round((x - w / 2 - this.interior.minX) / g) * g + this.interior.minX + w / 2;
    const sz = Math.round((z - d / 2 - this.interior.minZ) / g) * g + this.interior.minZ + d / 2;
    return { x: sx, z: sz };
  }

  canPlace(f: Pick<PlacedFurniture, 'furniture' | 'x' | 'z' | 'rot'>, ignoreUid = -1): boolean {
    const r = this.rect(f);
    const i = this.interior;
    const eps = 1e-6;
    if (r.minX < i.minX - eps || r.maxX > i.maxX + eps || r.minZ < i.minZ - eps || r.maxZ > i.maxZ + eps) return false;
    if (this.obstacles.some((q) => !(r.maxX <= q.minX + eps || r.minX >= q.maxX - eps || r.maxZ <= q.minZ + eps || r.minZ >= q.maxZ - eps))) return false;
    return this.state.items.every((o) => {
      if (o.uid === ignoreUid) return true;
      const q = this.rect(o);
      return r.maxX <= q.minX + eps || r.minX >= q.maxX - eps || r.maxZ <= q.minZ + eps || r.minZ >= q.maxZ - eps;
    });
  }

  /**
   * Free grid position closest to (x, z) for this footprint (kid-friendly: tapping near a wall or
   * on another piece still places it), or null when the room has no space left.
   */
  nearest(furniture: string, rot: Rot, x: number, z: number, ignoreUid = -1): { x: number; z: number } | null {
    const first = this.snap(furniture, rot, x, z);
    if (this.canPlace({ furniture, rot, ...first }, ignoreUid)) return first;
    const i = this.interior;
    const g = this.step;
    const candidates: Array<{ x: number; z: number; d: number }> = [];
    for (let cx = i.minX; cx <= i.maxX + 1e-6; cx += g)
      for (let cz = i.minZ; cz <= i.maxZ + 1e-6; cz += g) {
        const p = this.snap(furniture, rot, cx, cz);
        candidates.push({ ...p, d: Math.hypot(p.x - x, p.z - z) });
      }
    candidates.sort((a, b) => a.d - b.d);
    const ok = candidates.find((c) => this.canPlace({ furniture, rot, x: c.x, z: c.z }, ignoreUid));
    return ok ? { x: ok.x, z: ok.z } : null;
  }

  /** Places at the free point closest to (x, z); returns the new item or null when there is no room. */
  place(furniture: string, variant: number, x: number, z: number, rot: Rot = 0): PlacedFurniture | null {
    const p = this.nearest(furniture, rot, x, z);
    if (!p) return null;
    const item: PlacedFurniture = { uid: this.state.nextUid, furniture, variant, x: p.x, z: p.z, rot };
    this.state.nextUid++;
    this.state.items.push(item);
    return item;
  }

  get(uid: number): PlacedFurniture | undefined {
    return this.state.items.find((i) => i.uid === uid);
  }

  move(uid: number, x: number, z: number): boolean {
    const it = this.get(uid);
    if (!it) return false;
    const p = this.nearest(it.furniture, it.rot, x, z, uid);
    if (!p) return false;
    it.x = p.x;
    it.z = p.z;
    return true;
  }

  rotate(uid: number): boolean {
    const it = this.get(uid);
    if (!it) return false;
    const rot = ((it.rot + 1) % 4) as Rot;
    const p = this.nearest(it.furniture, rot, it.x, it.z, uid);
    if (!p) return false;
    Object.assign(it, p, { rot });
    return true;
  }

  remove(uid: number): boolean {
    const n = this.state.items.length;
    this.state.items = this.state.items.filter((i) => i.uid !== uid);
    return this.state.items.length < n;
  }

  /** Item whose footprint contains (x, z). */
  at(x: number, z: number): PlacedFurniture | undefined {
    return this.state.items.find((i) => {
      const r = this.rect(i);
      return x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
    });
  }
}
