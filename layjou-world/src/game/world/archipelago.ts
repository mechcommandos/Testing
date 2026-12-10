/**
 * The four biomes form an archipelago: each island sits on a grid cell, `spacing` meters apart,
 * and linked neighbours are joined by a wooden bridge across the channel. Only the island the
 * player is on is fully loaded; the others are drawn as cheap impostors on the horizon.
 *
 * Every function here is pure and works in the current island's local frame (its center = 0, 0).
 * A bridge is planned identically from both of its ends, so it lines up when the player crosses.
 */

export type Axis = 'x' | 'z';

export interface WorldLayout {
  spacing: number;
  /** Grid cell [column, row] of each island; +column = +x (east), +row = +z (north). */
  cells: Record<string, readonly [number, number]>;
  /** Islands joined by a bridge (must be side by side on the grid). */
  links: ReadonlyArray<readonly [string, string]>;
}

export interface OtherIsland {
  zone: string;
  /** Center of that island in the current island's frame. */
  offset: { x: number; z: number };
  /** Linked by a bridge (and therefore reachable by crossing the channel). */
  linked: boolean;
  axis: Axis | null;
}

/** Every other island of the layout, with its offset; linked ones are side by side. */
export function otherIslands(layout: WorldLayout, zone: string): OtherIsland[] {
  const here = layout.cells[zone];
  if (!here) return [];
  const out: OtherIsland[] = [];
  for (const [other, cell] of Object.entries(layout.cells)) {
    if (other === zone) continue;
    const dc = cell[0] - here[0];
    const dr = cell[1] - here[1];
    const adjacent = Math.abs(dc) + Math.abs(dr) === 1;
    const linked = adjacent && layout.links.some(([a, b]) => (a === zone && b === other) || (b === zone && a === other));
    out.push({ zone: other, offset: { x: dc * layout.spacing, z: dr * layout.spacing }, linked, axis: adjacent ? (dc !== 0 ? 'x' : 'z') : null });
  }
  return out;
}

export interface Island {
  /** Ground height in the island's own frame. */
  heightAt(x: number, z: number): number;
  waterLevel: number;
  half: number;
}

export interface BridgePlan {
  axis: Axis;
  /** Coordinate across the bridge (x for a north-south bridge). */
  lateral: number;
  /** Along the axis, in the frame of the lower island (the one with the smaller grid coordinate). */
  from: number;
  to: number;
}

const point = (axis: Axis, along: number, lateral: number) => (axis === 'z' ? { x: lateral, z: along } : { x: along, z: lateral });

/**
 * Picks where the bridge lands: for each lateral position, the farthest dry point of each island
 * facing the other one; the shortest crossing wins (ties go to the most central one).
 */
export function planBridge(low: Island, high: Island, axis: Axis, spacing: number, opts: { lateralRange: number; step: number; margin: number }): BridgePlan | null {
  let best: BridgePlan | null = null;
  let bestGap = Infinity;
  const reach = (island: Island, lateral: number, dir: 1 | -1): number | null => {
    for (let t = island.half - 0.25; t >= 0; t -= 0.25) {
      const p = point(axis, t * dir, lateral);
      if (island.heightAt(p.x, p.z) >= island.waterLevel + opts.margin) return t * dir;
    }
    return null;
  };
  for (let i = 0; i * opts.step <= opts.lateralRange; i++) {
    for (const lateral of i === 0 ? [0] : [i * opts.step, -i * opts.step]) {
      const a = reach(low, lateral, 1);
      const b = reach(high, lateral, -1);
      if (a === null || b === null) continue;
      const gap = spacing + b - a;
      if (gap < bestGap - 0.5) {
        bestGap = gap;
        best = { axis, lateral, from: a, to: spacing + b };
      }
    }
  }
  return best;
}

/**
 * Deck height along a bridge: flat at `deck` over the water, with ramps of `ramp` meters joining
 * the ground at both ends. `t` runs from 0 (start) to 1 (end).
 */
export function deckProfile(t: number, length: number, startGround: number, endGround: number, deck: number, ramp: number): number {
  const d0 = t * length;
  const d1 = (1 - t) * length;
  const k0 = Math.min(1, d0 / ramp);
  const k1 = Math.min(1, d1 / ramp);
  const smooth = (k: number) => k * k * (3 - 2 * k);
  if (d0 <= d1) return startGround + (deck - startGround) * smooth(k0);
  return endGround + (deck - endGround) * smooth(k1);
}

/** The linked island the player has just swum or walked to (past the middle of the channel). */
export function crossedTo(pos: { x: number; z: number }, others: readonly OtherIsland[], spacing: number): OtherIsland | null {
  for (const o of others) {
    if (!o.linked || !o.axis) continue;
    const off = o.axis === 'x' ? o.offset.x : o.offset.z;
    const s = (o.axis === 'x' ? pos.x : pos.z) * Math.sign(off);
    if (s > spacing / 2) return o;
  }
  return null;
}

/**
 * The linked island whose channel the player is heading into: within `margin` meters of the middle
 * line (where `crossedTo` hands over). Used to load the next island quietly before the crossing.
 */
export function nearCrossing(pos: { x: number; z: number }, others: readonly OtherIsland[], spacing: number, margin: number): OtherIsland | null {
  for (const o of others) {
    if (!o.linked || !o.axis) continue;
    const off = o.axis === 'x' ? o.offset.x : o.offset.z;
    const s = (o.axis === 'x' ? pos.x : pos.z) * Math.sign(off);
    if (s > spacing / 2 - margin) return o;
  }
  return null;
}

/** Where the player appears on the other island: the same spot, a little past the middle line. */
export function arrivalPoint(pos: { x: number; z: number }, other: OtherIsland, spacing: number, inset: number): { x: number; z: number } {
  const p = { x: pos.x - other.offset.x, z: pos.z - other.offset.z };
  const axis = other.axis ?? 'x';
  const off = axis === 'x' ? other.offset.x : other.offset.z;
  const limit = spacing / 2 - inset;
  // In the new island's frame the player came from -sign(off): keep them inside the limit.
  const v = (axis === 'x' ? p.x : p.z) * -Math.sign(off);
  const clamped = Math.min(v, limit) * -Math.sign(off);
  return axis === 'x' ? { x: clamped, z: p.z } : { x: p.x, z: clamped };
}
