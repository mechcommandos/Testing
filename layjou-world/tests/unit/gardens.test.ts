import { describe, expect, it } from 'vitest';
import gameplay from '../../src/data/gameplay.json';
import { gardenAt, placeGardens, rollGarden, type GardenArea, type GardenRules } from '../../src/game/interaction/gardens';
import { rng } from '../../src/game/world/weather';

const rules = gameplay.gardens as unknown as GardenRules;
// A gentle island: a dome rising from the sea, flat enough for plots almost everywhere.
const area = (blocked: GardenArea['blocked'] = () => false): GardenArea => ({
  width: 120,
  depth: 120,
  waterLevel: 0,
  heightAt: (x, z) => 4 - Math.hypot(x, z) / 12,
  blocked,
});

describe('vegetable gardens', () => {
  it('places more plots in the forest and the mountain than on the beach', () => {
    const count = (zone: string) => placeGardens(rules, zone, area()).length;
    expect(count('forest')).toBe(rules.perZone.forest);
    expect(count('mountain')).toBe(rules.perZone.mountain);
    expect(count('forest')).toBeGreaterThan(count('beach'));
    expect(count('mountain')).toBeGreaterThan(count('beach'));
  });

  it('is deterministic, spaced, on dry ground and away from obstacles', () => {
    const blocked = (x: number, z: number, r: number) => Math.hypot(x - 10, z - 10) < 6 + r;
    const a = placeGardens(rules, 'forest', area(blocked));
    expect(placeGardens(rules, 'forest', area(blocked))).toEqual(a);
    for (const g of a) {
      expect(4 - Math.hypot(g.x, g.z) / 12).toBeGreaterThan(rules.minHeight);
      expect(Math.hypot(g.x - 10, g.z - 10)).toBeGreaterThan(6 + g.radius);
      for (const o of a) if (o !== g) expect(Math.hypot(o.x - g.x, o.z - g.z)).toBeGreaterThanOrEqual(rules.minSpacing);
    }
    // Every crop of an island is different until all crops are used.
    expect(new Set(a.map((g) => g.crop)).size).toBe(a.length);
  });

  it('finds the plot under a point and digs mostly its crop', () => {
    const [g] = placeGardens(rules, 'mountain', area());
    expect(gardenAt([g!], g!.x + g!.radius * 0.9, g!.z)?.index).toBe(0);
    expect(gardenAt([g!], g!.x + g!.radius + 0.2, g!.z)).toBeNull();
    const random = rng(5);
    let own = 0;
    for (let i = 0; i < 400; i++) {
      const out = rollGarden(g!, rules, random);
      expect(Object.keys(rules.crops)).toContain(out.item);
      expect(out.count).toBeGreaterThanOrEqual(rules.count[0]);
      expect(out.count).toBeLessThanOrEqual(rules.count[1]);
      if (out.item === g!.crop) own++;
    }
    expect(own / 400).toBeGreaterThan(rules.cropShare - 0.08);
  });

  it('places nothing on an island with no plots', () => {
    expect(placeGardens({ ...rules, perZone: {} }, 'forest', area())).toEqual([]);
  });
});
