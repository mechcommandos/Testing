import { hash2, wrap, type PlanetSurface, type Rect } from './surface';

/**
 * Zones of the whole planet (D28), engine-agnostic. The planet is a closed world that repeats every `period`
 * metres (see surface.ts); one period is tiled with square zones of `cell` metres. A zone is loaded when the
 * player, or the point the player is heading for, comes within a circle of `loadRadius` around its centre,
 * and released beyond `unloadRadius` (hysteresis: no flicker on a border). Distances are measured the short
 * way round the planet.
 */
export interface Zone {
  id: string;
  i: number;
  j: number;
  x: number;
  z: number;
}

/** Pure: the shortest way from `a` to `b` on a closed axis of length `period`. */
export function wrapDelta(a: number, b: number, period: number): number {
  return wrap(b - a, period);
}

/** Pure: distance on the closed planet. */
export function wrapDistance(a: { x: number; z: number }, b: { x: number; z: number }, period: number): number {
  return Math.hypot(wrapDelta(a.x, b.x, period), wrapDelta(a.z, b.z, period));
}

/** Pure: the zone a point belongs to. */
export function zoneAt(x: number, z: number, cell: number, period: number): { i: number; j: number; id: string } {
  const n = Math.round(period / cell);
  const i = Math.min(n - 1, Math.floor((wrap(x, period) + period / 2) / cell));
  const j = Math.min(n - 1, Math.floor((wrap(z, period) + period / 2) / cell));
  return { i, j, id: `${i},${j}` };
}

/** Pure: the zones of one period, nearest to the hub first. */
export function planetZones(period: number, cell: number): Zone[] {
  const n = Math.round(period / cell);
  const out: Zone[] = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) out.push({ id: `${i},${j}`, i, j, x: -period / 2 + (i + 0.5) * cell, z: -period / 2 + (j + 0.5) * cell });
  }
  return out.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
}

export interface StreamSettings {
  period: number;
  loadRadius: number;
  unloadRadius: number;
  lookAhead: number;
}

/** Pure: zones to build (nearest to where the player is heading first) and zones to release. */
export function streamPlan(
  zones: readonly Zone[],
  loaded: ReadonlySet<string>,
  pos: { x: number; z: number },
  vel: { x: number; z: number },
  s: StreamSettings,
): { load: string[]; unload: string[]; ahead: { x: number; z: number } } {
  // Look ahead along the speed, never further than the loading circle.
  let ax = vel.x * s.lookAhead;
  let az = vel.z * s.lookAhead;
  const l = Math.hypot(ax, az);
  if (l > s.loadRadius) {
    ax *= s.loadRadius / l;
    az *= s.loadRadius / l;
  }
  const ahead = { x: pos.x + ax, z: pos.z + az };
  const dist = (zn: Zone) => Math.min(wrapDistance(zn, pos, s.period), wrapDistance(zn, ahead, s.period));
  const load = zones
    .filter((zn) => !loaded.has(zn.id) && dist(zn) <= s.loadRadius)
    .sort((a, b) => wrapDistance(a, ahead, s.period) - wrapDistance(b, ahead, s.period))
    .map((zn) => zn.id);
  const unload = zones.filter((zn) => loaded.has(zn.id) && dist(zn) > s.unloadRadius).map((zn) => zn.id);
  return { load, unload, ahead };
}

/**
 * Pure: the terrain cells (lower corners, `step` m squares on a grid aligned with the hub's corner) a zone
 * draws: those whose centre is in its square and outside the hub square. The grid fits the period exactly
 * (`period` is a multiple of `step`), so the cells of all the zones tile the planet with no gap.
 */
export function zoneCells(zone: Zone, cell: number, step: number, hub: Rect, period: number): [number, number][] {
  const out: [number, number][] = [];
  const reach = cell / 2 + step;
  const i0 = Math.floor((zone.x - reach - hub.minX) / step);
  const i1 = Math.ceil((zone.x + reach - hub.minX) / step);
  const j0 = Math.floor((zone.z - reach - hub.minZ) / step);
  const j1 = Math.ceil((zone.z + reach - hub.minZ) / step);
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const x = hub.minX + i * step;
      const z = hub.minZ + j * step;
      const cx = x + step / 2;
      const cz = z + step / 2;
      if (cx > hub.minX && cx < hub.maxX && cz > hub.minZ && cz < hub.maxZ) continue;
      if (zoneAt(cx, cz, cell, period).id !== zone.id) continue;
      out.push([x, z]);
    }
  }
  return out;
}

export interface GroundMesh {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
}

/** Pure: a ground mesh over cells (shared corners), heights and normals from the surface, uvs over one period. */
export function groundMesh(cells: readonly [number, number][], step: number, surface: Pick<PlanetSurface, 'heightAt' | 'normalAt' | 'period'>, drop = 0): GroundMesh {
  const corner = new Map<string, number>();
  const pos: number[] = [];
  const nrm: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const P = surface.period;
  const vertex = (x: number, z: number): number => {
    const k = `${Math.round(x * 100)}|${Math.round(z * 100)}`;
    let v = corner.get(k);
    if (v === undefined) {
      v = pos.length / 3;
      corner.set(k, v);
      pos.push(x, surface.heightAt(x, z) - drop, z);
      nrm.push(...surface.normalAt(x, z));
      uv.push(x / P + 0.5, z / P + 0.5);
    }
    return v;
  };
  for (const [x, z] of cells) {
    const a = vertex(x, z);
    const b = vertex(x + step, z);
    const c = vertex(x, z + step);
    const d = vertex(x + step, z + step);
    // Counter-clockwise seen from above (right-handed scene: faces up).
    idx.push(a, c, b, b, c, d);
  }
  return { positions: Float32Array.from(pos), normals: Float32Array.from(nrm), uvs: Float32Array.from(uv), indices: Uint32Array.from(idx) };
}

/**
 * Pure: the ground cover of a zone (D30): small clumps of blades, flowers and pebbles scattered over its
 * square, always the same for a planet. Nothing in the hub square.
 */
export function zoneCover(zone: Zone, cell: number, seed: number, count: number, free: (x: number, z: number) => boolean): { x: number; z: number; yaw: number; scale: number }[] {
  const out: { x: number; z: number; yaw: number; scale: number }[] = [];
  for (let n = 0; n < count; n++) {
    const r = (k: number) => hash2(zone.i * 53 + n * 7 + k, zone.j * 71 + n * 13 + k * 3, seed + 977);
    const x = zone.x + (r(0) - 0.5) * cell;
    const z = zone.z + (r(1) - 0.5) * cell;
    if (!free(x, z)) continue;
    out.push({ x, z, yaw: r(2) * Math.PI * 2, scale: 0.7 + r(3) * 0.7 });
  }
  return out;
}

export interface DecorModel {
  model: string;
  /** Footprint radius at scale 1 (m). */
  radius: number;
}

export interface ZoneContent {
  props: { model: string; x: number; z: number; yaw: number; scale: number }[];
  pickups: { key: string; item: string; model: string; x: number; z: number }[];
}

/**
 * Pure: what stands in a zone, always the same for a planet: a few clusters of the planet's own decor models
 * and a couple of items to pick up, inside its square. Nothing in the hub square (the modelled props are there).
 */
export function zoneContent(
  zone: Zone,
  cell: number,
  seed: number,
  models: readonly DecorModel[],
  items: readonly { item: string; model: string }[],
  counts: { props: readonly [number, number]; pickups: number },
  free: (x: number, z: number, clearance: number) => boolean,
  planet: string,
): ZoneContent {
  const out: ZoneContent = { props: [], pickups: [] };
  let k = 0;
  const rand = () => hash2(zone.i * 131 + k, zone.j * 197 + k++ * 7, seed);
  const taken: { x: number; z: number; r: number }[] = [];
  const clear = (x: number, z: number, r: number) =>
    Math.abs(x - zone.x) < cell / 2 - r && Math.abs(z - zone.z) < cell / 2 - r && free(x, z, r) && taken.every((t) => Math.hypot(t.x - x, t.z - z) > t.r + r + 0.4);
  if (models.length) {
    const want = counts.props[0] + Math.floor(rand() * (counts.props[1] - counts.props[0] + 1));
    const clusters = 3 + Math.floor(rand() * 2);
    for (let c = 0; c < clusters; c++) {
      const a = rand() * Math.PI * 2;
      const d = rand() * cell * 0.35;
      const cx = zone.x + Math.cos(a) * d;
      const cz = zone.z + Math.sin(a) * d;
      const family = [models[Math.floor(rand() * models.length)]!, models[Math.floor(rand() * models.length)]!];
      for (let n = 0; n < Math.ceil(want / clusters) * 3 && out.props.length < Math.ceil((want * (c + 1)) / clusters); n++) {
        const m = family[n % 2]!;
        const pa = rand() * Math.PI * 2;
        const pd = Math.sqrt(rand()) * 5;
        const x = cx + Math.cos(pa) * pd;
        const z = cz + Math.sin(pa) * pd;
        const scale = 0.8 + rand() * 0.5;
        const yaw = rand() * Math.PI * 2;
        if (!clear(x, z, m.radius * scale)) continue;
        taken.push({ x, z, r: m.radius * scale });
        out.props.push({ model: m.model, x, z, yaw, scale });
      }
    }
  }
  for (let p = 0, tries = 0; p < counts.pickups && items.length && tries < 40; tries++) {
    const it = items[Math.floor(rand() * items.length)]!;
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * cell * 0.45;
    const x = zone.x + Math.cos(a) * d;
    const z = zone.z + Math.sin(a) * d;
    if (!clear(x, z, 0.6)) continue;
    taken.push({ x, z, r: 0.6 });
    out.pickups.push({ key: `${planet}~${zone.id}#${p}`, item: it.item, model: it.model, x, z });
    p++;
  }
  return out;
}
