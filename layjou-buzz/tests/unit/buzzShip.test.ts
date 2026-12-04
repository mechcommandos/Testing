import { describe, expect, it } from 'vitest';
import { loadBuzzData } from '../../src/buzz/data';
import { planetAssets, shipCabin } from '../../src/buzz/planetAssets';
import { canTravel, starMap } from '../../src/buzz/progress';
import { BUZZ_SAVE_BACKUP_KEY, BUZZ_SAVE_KEY, BuzzSaveStore, newBuzzSave, parseBuzzSave } from '../../src/buzz/save';
import { HULL_RADIUS, parkingSpot } from '../../src/buzz/ship';
import type { KeyValueStore } from '../../src/core/save';

const data = loadBuzzData();

function memoryStore(): { kv: KeyValueStore; map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    kv: {
      get: async ({ key }) => ({ value: map.get(key) ?? null }),
      set: async ({ key, value }) => void map.set(key, value),
      remove: async ({ key }) => void map.delete(key),
    },
  };
}

describe('star map (universe.json requiresEvent)', () => {
  it('opens only Pastelia at first, then one planet per seed event, in order', () => {
    const first = starMap(data.universe, new Set());
    expect(first.map((e) => e.planet)).toEqual(['planet_pastelia', 'planet_cristallis', 'planet_aquarion', 'planet_nebuleuse', 'planet_ferraille', 'planet_playora']);
    expect(first.filter((e) => e.status === 'open').map((e) => e.planet)).toEqual(['planet_pastelia']);
    const events = new Set<string>();
    for (let i = 1; i < first.length; i++) {
      const needed = first[i]!.requiresEvent!;
      expect(canTravel(data.universe, events, first[i]!.planet)).toBe(false);
      events.add(needed);
      expect(canTravel(data.universe, events, first[i]!.planet)).toBe(true);
    }
    expect(canTravel(data.universe, events, 'planet_unknown')).toBe(false);
  });
});

describe('ship on every planet (D12)', () => {
  it('the Nuage-Fusée hull and cabin are part of every planet, so a trip never reloads them', () => {
    const cabin = shipCabin(data);
    expect(cabin.id).toBe('cabin_space_cloud');
    for (const p of data.universe.planets) {
      const a = planetAssets(data, p.id);
      expect(a.models).toEqual(expect.arrayContaining([cabin.dormant, cabin.restored, ...cabin.parts.map((x) => x.model)]));
      expect(a.packs).toEqual(expect.arrayContaining(data.universe.initialPacks));
    }
  });

  it('parks away from obstacles, inside the edges, facing the landing point', () => {
    const bounds = { minX: -11, maxX: 11, minZ: -11, maxZ: 11 };
    const obstacles = [
      { x: 0, z: 3.4, radius: 1 },
      { x: 3.4, z: 0, radius: 1 },
    ];
    const spot = parkingSpot({ x: 0, z: 0 }, obstacles, bounds);
    for (const o of obstacles) expect(Math.hypot(spot.x - o.x, spot.z - o.z)).toBeGreaterThan(o.radius + HULL_RADIUS);
    expect(Math.abs(spot.x) + HULL_RADIUS).toBeLessThanOrEqual(11);
    expect(Math.abs(spot.z) + HULL_RADIUS).toBeLessThanOrEqual(11);
    // Facing the landing point: (sin yaw, cos yaw) points from the hull to the origin.
    expect(Math.sin(spot.yaw) * -spot.x + Math.cos(spot.yaw) * -spot.z).toBeGreaterThan(0);
    expect(parkingSpot({ x: 0, z: 0 }, obstacles, bounds)).toEqual(spot);
  });
});

describe('Buzz save', () => {
  it('round-trips, keeps the previous write as backup and falls back to it', async () => {
    const { kv, map } = memoryStore();
    const store = new BuzzSaveStore(async () => kv);
    expect(await store.load()).toBeNull();
    const a = newBuzzSave('planet_pastelia', new Date('2026-12-04T10:00:00Z'));
    expect(await store.write(a)).toBe(true);
    const b = { ...a, aboard: true, events: ['event_space_first_seed'] };
    await store.write(b);
    expect(await store.load()).toEqual(b);
    expect(JSON.parse(map.get(BUZZ_SAVE_BACKUP_KEY)!)).toEqual(a);
    map.set(BUZZ_SAVE_KEY, '{broken');
    expect(await store.load()).toEqual(a);
  });

  it('rejects unknown versions, bad planets and extra keys', () => {
    const ok = newBuzzSave('planet_pastelia');
    expect(parseBuzzSave(JSON.stringify(ok)).ok).toBe(true);
    expect(parseBuzzSave(JSON.stringify({ ...ok, version: 2 }))).toEqual({ ok: false, reason: 'version' });
    expect(parseBuzzSave(JSON.stringify({ ...ok, planet: 'mars' }))).toEqual({ ok: false, reason: 'invalid' });
    expect(parseBuzzSave(JSON.stringify({ ...ok, coins: 9 }))).toEqual({ ok: false, reason: 'invalid' });
    expect(parseBuzzSave(null)).toEqual({ ok: false, reason: 'empty' });
  });

  it('uses its own keys, never a Layjou World save key', () => {
    expect(BUZZ_SAVE_KEY.startsWith('layjou-buzz.')).toBe(true);
    expect(BUZZ_SAVE_BACKUP_KEY.startsWith('layjou-buzz.')).toBe(true);
  });
});
