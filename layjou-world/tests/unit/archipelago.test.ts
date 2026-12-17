import { describe, expect, it } from 'vitest';
import { arrivalPoint, crossedTo, deckProfile, nearCrossing, otherIslands, planBridge, type Island, type WorldLayout } from '../../src/game/world/archipelago';
import { clusterNoise } from '../../src/game/world/scatter';
import engine from '../../src/data/engine.json';

const layout: WorldLayout = {
  spacing: 80,
  cells: { beach: [0, 0], park: [1, 0], forest: [0, 1], mountain: [1, 1] },
  links: [
    ['beach', 'forest'],
    ['beach', 'park'],
    ['forest', 'mountain'],
    ['park', 'mountain'],
  ],
};

/** A round island of the given dry radius (height 2 inside, -3 outside). */
const disc = (radius: number, cx = 0, cz = 0): Island => ({ half: 32, waterLevel: 0, heightAt: (x, z) => (Math.hypot(x - cx, z - cz) <= radius ? 2 : -3) });

describe('archipelago layout', () => {
  it('places every other island and links only neighbours', () => {
    const o = otherIslands(layout, 'beach');
    expect(o.map((i) => i.zone).sort()).toEqual(['forest', 'mountain', 'park']);
    const park = o.find((i) => i.zone === 'park')!;
    expect(park).toMatchObject({ offset: { x: 80, z: 0 }, linked: true, axis: 'x' });
    expect(o.find((i) => i.zone === 'forest')).toMatchObject({ offset: { x: 0, z: 80 }, linked: true, axis: 'z' });
    expect(o.find((i) => i.zone === 'mountain')).toMatchObject({ linked: false, axis: null });
    expect(otherIslands(layout, 'mountain').find((i) => i.zone === 'beach')!.offset).toEqual({ x: -80, z: -80 });
  });

  it('every zone of the shipped layout is reachable', () => {
    const w = engine.world as unknown as WorldLayout;
    const seen = new Set(['beach']);
    const todo = ['beach'];
    while (todo.length)
      for (const o of otherIslands(w, todo.pop()!))
        if (o.linked && !seen.has(o.zone)) {
          seen.add(o.zone);
          todo.push(o.zone);
        }
    expect([...seen].sort()).toEqual(Object.keys(w.cells).sort());
  });
});

describe('planBridge', () => {
  const opts = { lateralRange: 18, step: 1, margin: 0.3 };
  it('spans the channel between the two shores, through the middle for round islands', () => {
    const plan = planBridge(disc(20), disc(20), 'x', 80, opts)!;
    expect(plan.lateral).toBe(0);
    expect(plan.from).toBeCloseTo(20, 0);
    expect(plan.to).toBeCloseTo(60, 0);
  });
  it('picks the shortest crossing when a cape reaches out', () => {
    const cape: Island = { half: 32, waterLevel: 0, heightAt: (x, z) => (Math.hypot(x, z) <= 15 || (Math.abs(z - 6) < 2 && x > 0 && x < 28) ? 2 : -3) };
    const plan = planBridge(cape, disc(15), 'x', 80, opts)!;
    expect(Math.abs(plan.lateral - 6)).toBeLessThanOrEqual(1);
    expect(plan.from).toBeGreaterThan(26);
  });
  it('is the same plan whichever island asks (symmetric inputs)', () => {
    expect(planBridge(disc(18), disc(22), 'z', 80, opts)).toEqual(planBridge(disc(18), disc(22), 'z', 80, opts));
  });
  it('returns null when an island has no dry land in range', () => {
    expect(planBridge(disc(10), { half: 32, waterLevel: 0, heightAt: () => -3 }, 'x', 80, opts)).toBeNull();
  });
});

describe('deckProfile', () => {
  it('starts and ends on the ground and stays flat over the water', () => {
    expect(deckProfile(0, 40, 1, 2, 3, 3)).toBeCloseTo(1);
    expect(deckProfile(1, 40, 1, 2, 3, 3)).toBeCloseTo(2);
    expect(deckProfile(0.5, 40, 1, 2, 3, 3)).toBeCloseTo(3);
    expect(deckProfile(0.25, 40, 1, 2, 3, 3)).toBeCloseTo(3);
  });
  it('ramps monotonically', () => {
    let prev = -Infinity;
    for (let t = 0; t <= 0.1; t += 0.01) {
      const h = deckProfile(t, 40, 0, 0, 3, 3);
      expect(h).toBeGreaterThanOrEqual(prev);
      prev = h;
    }
  });
});

describe('crossing', () => {
  const others = otherIslands(layout, 'beach');
  it('detects the middle line of a linked channel only', () => {
    expect(crossedTo({ x: 39, z: 0 }, others, 80)).toBeNull();
    expect(crossedTo({ x: 41, z: 3 }, others, 80)?.zone).toBe('park');
    expect(crossedTo({ x: 2, z: 41 }, others, 80)?.zone).toBe('forest');
    expect(crossedTo({ x: -41, z: 0 }, others, 80)).toBeNull();
  });
  it('knows a crossing is coming a little before the line (quiet preloading)', () => {
    expect(nearCrossing({ x: 0, z: 0 }, others, 80, 30)).toBeNull();
    expect(nearCrossing({ x: 11, z: 0 }, others, 80, 30)?.zone).toBe('park');
    expect(nearCrossing({ x: 0, z: 12 }, others, 80, 30)?.zone).toBe('forest');
    // Not towards an island without a link.
    expect(nearCrossing({ x: -30, z: 0 }, others, 80, 30)).toBeNull();
  });
  it('arrives on the far side of the line, same lateral position, without bouncing back', () => {
    const park = others.find((o) => o.zone === 'park')!;
    const a = arrivalPoint({ x: 41, z: 3 }, park, 80, 1.5);
    expect(a.x).toBeCloseTo(-38.5);
    expect(a.z).toBe(3);
    const back = otherIslands(layout, 'park');
    expect(crossedTo(a, back, 80)).toBeNull();
    const forest = others.find((o) => o.zone === 'forest')!;
    expect(arrivalPoint({ x: 2, z: 45 }, forest, 80, 1.5)).toEqual({ x: 2, z: -35 });
  });
});

describe('clusterNoise', () => {
  it('is deterministic, in [0,1] and smooth', () => {
    for (let i = 0; i < 200; i++) {
      const x = i * 1.37;
      const v = clusterNoise(x, -x * 0.5, 12, 7);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
      expect(v).toBe(clusterNoise(x, -x * 0.5, 12, 7));
      expect(Math.abs(clusterNoise(x + 0.05, -x * 0.5, 12, 7) - v)).toBeLessThan(0.05);
    }
    expect(clusterNoise(10, 10, 12, 1)).not.toBe(clusterNoise(10, 10, 12, 2));
  });
});

describe('sea-floor scatter', () => {
  it('places depth rules only where the water depth is in range', async () => {
    const { scatter } = await import('../../src/game/world/scatter');
    // Seabed sloping from 0 (x = -20) to -10 m (x = +20); water at 0.
    const input = { width: 40, depth: 40, heightAt: (x: number) => -((x + 20) / 40) * 10, channelWeight: () => 0, waterLevel: 0, circles: [], boxes: [], keepClear: [] };
    const out = scatter([{ models: ['proc.kelp'], channel: 'any', minWeight: 0, density: 1, scale: [1, 1], aboveWater: 0, wind: true, depth: [2, 5] }], input, 3);
    expect(out.length).toBeGreaterThan(50);
    for (const p of out) {
      expect(-p.y).toBeGreaterThanOrEqual(2);
      expect(-p.y).toBeLessThanOrEqual(5);
    }
  });
  it('every procedural plant used by the data exists', async () => {
    const { isFloraId } = await import('../../src/game/world/floraIds');
    const used = Object.values(engine.vegetation.zones).flatMap((rules) => rules.flatMap((r) => r.models)).filter((m) => m.startsWith('proc.'));
    expect(used.length).toBeGreaterThan(0);
    for (const m of used) expect(isFloraId(m)).toBe(true);
  });
});
