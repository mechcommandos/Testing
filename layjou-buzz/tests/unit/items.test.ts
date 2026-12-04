import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { Inventory } from '../../src/game/items/inventory';
import { checkRecipe, craft } from '../../src/game/items/crafting';
import { rollLoot } from '../../src/game/items/loot';
import { Respawns } from '../../src/game/items/respawn';
import { pickTarget, type Target } from '../../src/game/interaction/targets';
import { rng } from '../../src/game/world/weather';

const data = loadGameData();
const settings = { slots: 4, stackSize: 5, unstackable: data.gameplay.inventory.unstackable };
const inv = () => new Inventory(settings, data.items);
const lantern = data.recipes.find((r) => r.id === 'shell-lantern')!;

describe('Inventory', () => {
  it('stacks up to stackSize, then uses free slots', () => {
    const i = inv();
    expect(i.add('shell', 7)).toBe(true);
    expect(i.state.slots.map((s) => s?.count ?? 0)).toEqual([5, 2, 0, 0]);
    expect(i.count('shell')).toBe(7);
  });

  it('never stacks tools and refuses what does not fit, atomically', () => {
    const i = inv();
    expect(i.add('tool-shovel', 1)).toBe(true);
    expect(i.add('tool-shovel', 1)).toBe(true);
    expect(i.state.slots.filter(Boolean)).toHaveLength(2);
    expect(i.add('shell', 11)).toBe(false);
    expect(i.count('shell')).toBe(0);
    expect(i.add('shell', 10)).toBe(true);
    expect(i.room('shell')).toBe(0);
  });

  it('removes from the last stacks and unequips a removed tool', () => {
    const i = inv();
    i.add('shell', 7);
    expect(i.remove('shell', 3)).toBe(true);
    expect(i.state.slots.map((s) => s?.count ?? 0)).toEqual([4, 0, 0, 0]);
    expect(i.remove('shell', 9)).toBe(false);
    i.add('tool-axe');
    expect(i.equip('tool-axe')).toBe(true);
    i.remove('tool-axe');
    expect(i.state.equipped).toBeNull();
  });

  it('equips only owned tools and cycles through them, then empty hands', () => {
    const i = inv();
    expect(i.equip('tool-axe')).toBe(false);
    i.add('tool-axe');
    i.add('tool-net');
    i.add('shell');
    expect(i.equip('shell')).toBe(false);
    expect(i.cycleTool()).toBe('tool-axe');
    expect(i.cycleTool()).toBe('tool-net');
    expect(i.cycleTool()).toBeNull();
    expect(i.cycleTool()).toBe('tool-axe');
  });

  it('rejects unknown items (no invented ids)', () => {
    expect(() => inv().add('unicorn')).toThrow(/Unknown item/);
  });
});

describe('crafting', () => {
  it('needs every input and consumes them atomically', () => {
    const i = inv();
    i.add('shell', 2);
    const c = checkRecipe(lantern, i);
    expect(c.ok).toBe(false);
    if (!c.ok) expect(c.missing.map((m) => m.item).sort()).toEqual(['pebbles', 'shell']);
    i.add('shell', 1);
    i.add('pebbles', 1);
    expect(craft(lantern, i).ok).toBe(true);
    expect(i.count('lantern')).toBe(1);
    expect(i.count('shell') + i.count('pebbles')).toBe(0);
  });

  it('refuses when the result would not fit', () => {
    const i = new Inventory({ slots: 2, stackSize: 5, unstackable: ['tool'] }, data.items);
    i.add('shell', 5);
    i.add('pebbles', 5);
    // Removing 3 shells + 1 pebble frees no slot: the lantern cannot fit.
    const c = checkRecipe(lantern, i);
    expect(c).toMatchObject({ ok: false, reason: 'full' });
    expect(i.count('shell')).toBe(5);
  });
});

describe('loot', () => {
  it('follows the weights and the count range', () => {
    const table = [
      { item: 'shell', weight: 3, min: 1, max: 2 },
      { item: 'pebbles', weight: 1, min: 2, max: 2 },
    ];
    const r = rng(9);
    const counts = { shell: 0, pebbles: 0 } as Record<string, number>;
    for (let n = 0; n < 4000; n++) {
      const l = rollLoot(table, r);
      counts[l.item]!++;
      if (l.item === 'shell') expect([1, 2]).toContain(l.count);
      else expect(l.count).toBe(2);
    }
    expect(counts.shell! / 4000).toBeGreaterThan(0.7);
    expect(counts.shell! / 4000).toBeLessThan(0.8);
  });

  it('every gameplay loot table only gives real items', () => {
    const ids = new Set(data.items.map((i) => i.id));
    for (const table of Object.values(data.gameplay.loot)) for (const e of table) expect(ids.has(e.item)).toBe(true);
  });
});

describe('Respawns', () => {
  it('brings things back after the delay, in game hours', () => {
    const r = new Respawns();
    r.take('pickup:a', 30);
    expect(r.available('pickup:a', 40, 24)).toBe(false);
    expect(r.due(53, () => 24)).toEqual([]);
    expect(r.due(54, () => 24)).toEqual(['pickup:a']);
    expect(r.available('pickup:a', 54, 24)).toBe(true);
  });
});

describe('pickTarget', () => {
  const T = (id: string, x: number, z: number, extra: Partial<Target> = {}): Target => ({ id, kind: 'pickup', x, z, radius: 0, verb: 'v', label: 'l', enabled: true, ...extra });
  const facingZ = { x: 0, z: 0, yaw: 0 }; // yaw 0 = facing +Z

  it('prefers the closest target in front, ignores those behind or too far', () => {
    const targets = [T('front', 0, 1.2), T('closer-behind', 0, -0.8), T('far', 0, 5)];
    expect(pickTarget(targets, facingZ, 1.8, 0.2)?.id).toBe('front');
  });

  it('accounts for the size of big targets and skips disabled ones', () => {
    expect(pickTarget([T('house', 0, 4, { radius: 3, kind: 'station' })], facingZ, 1.8, 0.2)?.id).toBe('house');
    expect(pickTarget([T('gone', 0, 1, { enabled: false })], facingZ, 1.8, 0.2)).toBeNull();
  });

  it('accepts a target right next to the player whatever the facing', () => {
    expect(pickTarget([T('feet', 0.2, -0.2)], facingZ, 1.8, 0.2)?.id).toBe('feet');
  });
});
