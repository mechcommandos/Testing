import { describe, expect, it } from 'vitest';
import { GroundSampler } from '../../src/buzz/groundSampler';
import { PlanetSurface, hills, seedOf, wrap } from '../../src/buzz/surface';
import { groundMesh, planetZones, streamPlan, wrapDistance, zoneAt, zoneCells, zoneContent, zoneCover } from '../../src/buzz/zones';
import { coverGeometry } from '../../src/buzz/groundCover';
import { bendPoint, bendVertex } from '../../src/buzz/curve';

/** A 24 x 24 m hub, 1 m grid, with a bump in the middle and a tilted border. */
function hub(): GroundSampler {
  const pos: number[] = [];
  for (let z = -12; z <= 12; z++) for (let x = -12; x <= 12; x++) pos.push(x, Math.exp(-(x * x + z * z) / 20) + x * 0.02, z);
  return GroundSampler.fromPositions(pos);
}
const P = 128;
const surface = new PlanetSurface(hub(), P, 1.6, 8, seedOf('planet_test'));
const settings = { period: P, loadRadius: 30, unloadRadius: 40, lookAhead: 2.5 };

describe('whole planet (D28): surface', () => {
  it('is the modelled terrain in the hub and meets it without a step', () => {
    expect(surface.heightAt(0, 0)).toBeCloseTo(hub().heightAt(0, 0), 6);
    for (const [x, z] of [[12, 3], [-12, -7], [5, 12], [12, 12]] as const) {
      const inside = surface.heightAt(x, z);
      expect(Math.abs(surface.heightAt(x + Math.sign(x) * 0.05, z + (Math.abs(z) === 12 ? Math.sign(z) * 0.05 : 0)) - inside)).toBeLessThan(0.02);
    }
  });

  it('has hills outside, the same for a given planet', () => {
    const far = [...Array(40).keys()].map((i) => surface.heightAt(30 + i, 10 - i * 0.5));
    expect(Math.max(...far) - Math.min(...far)).toBeGreaterThan(0.3);
    expect(Math.max(...far.map((h) => Math.abs(h - surface.base)))).toBeLessThanOrEqual(1.6 + 1e-9);
    expect(new PlanetSurface(hub(), P, 1.6, 8, seedOf('planet_test')).heightAt(40, -20)).toBe(surface.heightAt(40, -20));
    expect(new PlanetSurface(hub(), P, 1.6, 8, seedOf('planet_other')).heightAt(40, -20)).not.toBe(surface.heightAt(40, -20));
  });

  it('is a closed world: the ground repeats every period, seamlessly', () => {
    expect(wrap(70, P)).toBe(-58);
    expect(wrap(-64, P)).toBe(-64);
    for (const [x, z] of [[40, -20], [63.9, 10], [-5, 3], [100, 300]] as const) {
      expect(surface.heightAt(x + P, z)).toBeCloseTo(surface.heightAt(x, z), 9);
      expect(surface.heightAt(x, z - 2 * P)).toBeCloseTo(surface.heightAt(x, z), 9);
    }
    // No step across the seam (half a period from the hub).
    expect(Math.abs(surface.heightAt(63.99, 7) - surface.heightAt(64.01, 7))).toBeLessThan(0.01);
    expect(Math.abs(hills(-0.01, 5, 3, P) - hills(P - 0.01, 5, 3, P))).toBeLessThan(1e-9);
  });

  it('keeps the generated ground above a floor (a planet with water)', () => {
    const wet = new PlanetSurface(hub(), P, 3, 8, 7, 0.5);
    for (let i = 0; i < 50; i++) expect(wet.heightAt(20 + i * 0.8, -30 + i)).toBeGreaterThanOrEqual(0.5 - 1e-9);
  });
});

describe('whole planet (D28): zones', () => {
  const zones = planetZones(P, 16);
  it('tiles one period with square zones, wrapping round the planet', () => {
    expect(zones.length).toBe(64);
    expect(new Set(zones.map((z) => z.id)).size).toBe(64);
    expect(zoneAt(-64, -64, 16, P).id).toBe('0,0');
    expect(zoneAt(63.9, 0, 16, P).id).toBe('7,4');
    expect(zoneAt(64.1, 0, 16, P).id).toBe('0,4');
    expect(wrapDistance({ x: 60, z: 0 }, { x: -60, z: 0 }, P)).toBeCloseTo(8, 9);
  });

  it('terrain cells cover the planet outside the hub exactly once', () => {
    const seen = new Map<string, string>();
    for (const zn of zones) {
      for (const [x, z] of zoneCells(zn, 16, 2, surface.hub, P)) {
        const k = `${wrap(x + 1, P)}|${wrap(z + 1, P)}`;
        expect(seen.has(k), k).toBe(false);
        seen.set(k, zn.id);
        expect(surface.inHub(x + 1, z + 1, -0.01)).toBe(false);
      }
    }
    expect(seen.size).toBe((P / 2) * (P / 2) - 12 * 12);
  });

  it('a mesh shares the corners of its cells and faces up', () => {
    const m = groundMesh([[12, 0], [14, 0]], 2, surface);
    expect(m.positions.length / 3).toBe(6);
    expect(m.indices.length).toBe(12);
    const p = (k: number) => ({ x: m.positions[m.indices[k]! * 3]!, z: m.positions[m.indices[k]! * 3 + 2]! });
    const [a, b, c] = [p(0), p(1), p(2)];
    const ux = b.x - a.x;
    const uz = b.z - a.z;
    const vx = c.x - a.x;
    const vz = c.z - a.z;
    expect(uz * vx - ux * vz).toBeGreaterThan(0); // normal y of (b - a) x (c - a)
    for (let i = 1; i < m.normals.length; i += 3) expect(m.normals[i]!).toBeGreaterThan(0.5);
  });
});

describe('whole planet (D28): streaming', () => {
  const zones = planetZones(P, 16);
  it('loads the zones around the player, nearest first, and releases far ones', () => {
    const plan = streamPlan(zones, new Set(), { x: 0, z: 0 }, { x: 0, z: 0 }, settings);
    expect(['3,3', '4,3', '3,4', '4,4']).toContain(plan.load[0]);
    expect(plan.load.length).toBeGreaterThanOrEqual(8);
    expect(plan.load.length).toBeLessThan(zones.length / 2);
    const far = streamPlan(zones, new Set(plan.load), { x: 50, z: 0 }, { x: 0, z: 0 }, settings);
    expect(far.unload.length).toBeGreaterThan(0);
  });

  it('loads across the seam, the short way round', () => {
    const plan = streamPlan(zones, new Set(), { x: 62, z: 0 }, { x: 0, z: 0 }, settings);
    expect(plan.load).toContain('0,4');
    expect(plan.load).toContain('7,4');
  });

  it('preloads where the player is heading, and does not release a zone just behind (hysteresis)', () => {
    const still = streamPlan(zones, new Set(), { x: 20, z: 0 }, { x: 0, z: 0 }, settings);
    const running = streamPlan(zones, new Set(), { x: 20, z: 0 }, { x: 8, z: 0 }, settings);
    expect(running.load.length).toBeGreaterThan(still.load.length);
    const ahead = running.load.filter((id) => !still.load.includes(id));
    for (const id of ahead) expect(wrap(zones.find((z) => z.id === id)!.x - 20, P)).toBeGreaterThan(0);
    const kept = streamPlan(zones, new Set(still.load), { x: 24, z: 0 }, { x: 0, z: 0 }, settings);
    expect(kept.unload).toEqual([]);
  });
});

describe('whole planet (D28): zone content', () => {
  const zones = planetZones(P, 16);
  const models = [{ model: 'rock', radius: 0.6 }, { model: 'tree', radius: 0.9 }, { model: 'bush', radius: 0.5 }];
  const items = [{ item: 'item_space_dew', model: 'dew' }];
  const free = (x: number, z: number) => !surface.inHub(x, z, 1.5);
  it('places decor clusters and items in its square, the same every time, away from the hub and each other', () => {
    const zn = zones.find((z) => z.id === '5,2')!;
    const a = zoneContent(zn, 16, 99, models, items, { props: [14, 22], pickups: 2 }, free, 'planet_test');
    const b = zoneContent(zn, 16, 99, models, items, { props: [14, 22], pickups: 2 }, free, 'planet_test');
    expect(a).toEqual(b);
    expect(a.pickups.map((p) => p.key)).toEqual([`planet_test~${zn.id}#0`, `planet_test~${zn.id}#1`]);
    const all = [...a.props.map((p) => ({ x: p.x, z: p.z })), ...a.pickups];
    for (const p of all) {
      expect(free(p.x, p.z)).toBe(true);
      expect(zoneAt(p.x, p.z, 16, P).id).toBe(zn.id);
    }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(Math.hypot(all[i]!.x - all[j]!.x, all[i]!.z - all[j]!.z)).toBeGreaterThan(0.4);
    const total = zones.reduce((n, z) => n + zoneContent(z, 16, 99, models, items, { props: [14, 22], pickups: 2 }, free, 'planet_test').props.length, 0);
    expect(total / zones.length).toBeGreaterThan(6);
  });
});

describe('whole planet (D28): round planet', () => {
  const s = { radius: 30, period: P, x: 10, y: 1, z: -5 };
  it('leaves the player\'s spot alone, sinks and leans the distance, wraps to the nearest copy', () => {
    expect(bendPoint(s, 10, 1, -5)).toEqual([10, 1, -5]);
    const [, y5] = bendPoint(s, 15, 1, -5);
    const [, y20] = bendPoint(s, 30, 1, -5);
    expect(y5).toBeLessThan(1);
    expect(y5).toBeGreaterThan(0.4);
    expect(y20).toBeLessThan(y5 - 4);
    // Far behind the planet everything folds into the antipode (nothing torn by the wrap can show).
    expect(bendPoint(s, 10 + 60, 1, -5)).toEqual([10, -59, -5]);
    // A quarter of the way round (a distance of radius x pi/2), the ground hangs straight below the edge.
    const [qx, qy] = bendPoint(s, 10 + (30 * Math.PI) / 2, 1, -5);
    expect(qx).toBeCloseTo(40, 6);
    expect(qy).toBeCloseTo(-29, 6);
    // A point one period away is drawn in the same place.
    const a = bendPoint(s, 20, 2, 0);
    const b = bendPoint(s, 20 + P, 2, -P);
    for (let i = 0; i < 3; i++) expect(b[i]!).toBeCloseTo(a[i]!, 6);
  });

  it('appends the bend to the end of any vertex shader', () => {
    const code = 'uniform mat4 m;\nvoid main(void) {\n  gl_Position = m * vec4(1.0);\n}\n';
    const out = bendVertex(code);
    expect(out.indexOf('void curveApply')).toBeLessThan(out.indexOf('void main'));
    expect(out.indexOf('curveApply(gl_Position);')).toBeGreaterThan(out.indexOf('gl_Position = m'));
    expect(out.trimEnd().endsWith('}')).toBe(true);
    expect(bendVertex(out)).toBe(out);
  });
});

describe('soft look (D30): ground cover', () => {
  it('scatters the same clumps in a zone every time, inside its square and out of the hub', () => {
    const zn = planetZones(P, 16).find((z) => z.id === '4,3')!;
    const free = (x: number, z: number) => !surface.inHub(x, z, 0.3);
    const a = zoneCover(zn, 16, 5, 56, free);
    expect(a).toEqual(zoneCover(zn, 16, 5, 56, free));
    expect(a.length).toBeGreaterThan(5);
    expect(a.length).toBeLessThan(56);
    for (const c of a) {
      expect(free(c.x, c.z)).toBe(true);
      expect(zoneAt(c.x, c.z, 16, P).id).toBe(zn.id);
    }
    expect(zoneCover(planetZones(P, 16).find((z) => z.id === '0,0')!, 16, 5, 56, free).length).toBe(56);
  });

  it('is one light clump in the planet colours', () => {
    const g = coverGeometry({ blade: [0.3, 0.6, 0.4], flower: [1, 0.6, 0.8], heart: [1, 0.9, 0.5], pebble: [0.7, 0.6, 0.9] });
    expect(g.indices.length / 3).toBeLessThanOrEqual(32);
    expect(g.positions.length).toBe(g.normals.length);
    expect(g.colors.length / 4).toBe(g.positions.length / 3);
    expect(Math.max(...g.indices)).toBe(g.positions.length / 3 - 1);
    for (let i = 1; i < g.positions.length; i += 3) expect(g.positions[i]!).toBeGreaterThanOrEqual(0);
  });
});
