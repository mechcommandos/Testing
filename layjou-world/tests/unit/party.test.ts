import { describe, expect, it } from 'vitest';
import {
  DRINKS,
  PARTY_GAMES,
  Trail,
  drinkWishes,
  emptyTray,
  hiders,
  hidingSpots,
  partyPrize,
  peek,
  pops,
  refill,
  serve,
  spawnBubble,
  stepBubble,
  type BubbleArea,
} from '../../src/game/activities/party';
import { loadGameData } from '../../src/data';
import { otherIslands } from '../../src/game/world/archipelago';

const guests = ['praline', 'sorbet', 'lilas', 'pomelo', 'myrtille', 'nougat', 'cerise', 'pistache', 'perle', 'litchi'];

describe('festival island in the world', () => {
  const data = loadGameData();

  it('is a fifth island, joined to the beach by a bridge', () => {
    expect(Object.keys(data.zones)).toContain('festival');
    const fromBeach = otherIslands(data.engine.world, 'beach');
    expect(fromBeach.find((o) => o.zone === 'festival')?.linked).toBe(true);
    // The beach keeps the forest and the park on its other sides.
    expect(fromBeach.filter((o) => o.linked).map((o) => o.zone).sort()).toEqual(['festival', 'forest', 'park']);
    const fromFestival = otherIslands(data.engine.world, 'festival');
    expect(fromFestival.filter((o) => o.linked).map((o) => o.zone)).toEqual(['beach']);
    // No two islands on the same cell.
    const cells = Object.values(data.engine.world.cells).map((c) => c!.join(','));
    expect(new Set(cells).size).toBe(cells.length);
  });

  it('has Pibou at the stand, ten guests, three crates and a place in the travel list', () => {
    const z = data.zones.festival;
    expect(z.npcs.map((n) => n.npc)).toEqual(['pibou']);
    expect(z.pointsOfInterest.filter((p) => p.id.startsWith('guest-')).map((p) => p.id.slice(6))).toEqual(guests);
    for (const d of DRINKS) expect(z.pointsOfInterest.some((p) => p.id === `festival-${d}-box`), d).toBe(true);
    expect(z.pointsOfInterest.some((p) => p.id === 'festival-kiosk')).toBe(true);
    expect(data.gameplay.travel.order).toContain('festival');
  });

  it('prizes and colours exist', () => {
    const items = new Set(data.items.map((i) => i.id));
    for (const p of data.story.party.prizes) expect(items.has(p), p).toBe(true);
    for (const c of [...Object.values(data.story.party.colors), ...data.story.party.bubbleColors]) expect(data.palette[c], c).toBeTruthy();
    expect(data.story.party.hide.count).toBeLessThanOrEqual(guests.length);
  });
});

describe('tea party (colours)', () => {
  it('gives every guest a wish, the three colours evenly', () => {
    const wishes = drinkWishes(guests, 12);
    expect(Object.keys(wishes).sort()).toEqual([...guests].sort());
    const count = DRINKS.map((d) => Object.values(wishes).filter((w) => w === d).length);
    expect(Math.max(...count) - Math.min(...count)).toBeLessThanOrEqual(1);
    expect(drinkWishes(guests, 12)).toEqual(wishes);
    expect(drinkWishes(guests, 13)).not.toEqual(wishes);
  });

  it('a guest only takes the right colour; a wrong one costs nothing', () => {
    let tray = refill('mint', 3);
    let r = serve(tray, 'berry');
    expect(r.result).toBe('wrong');
    expect(r.tray).toEqual(tray);
    r = serve(tray, 'mint');
    expect(r.result).toBe('served');
    expect(r.tray).toEqual({ drink: 'mint', left: 2 });
    tray = serve(serve(r.tray, 'mint').tray, 'mint').tray;
    expect(tray).toEqual({ drink: null, left: 0 });
    expect(serve(tray, 'mint').result).toBe('empty');
    expect(serve(emptyTray(), 'citrus').result).toBe('empty');
  });

  it('ten guests need at least four trays of three', () => {
    const wishes = drinkWishes(guests, 5);
    let trips = 0;
    for (const d of DRINKS) trips += Math.ceil(Object.values(wishes).filter((w) => w === d).length / 3);
    expect(trips).toBeGreaterThanOrEqual(4);
    expect(trips).toBeLessThanOrEqual(6);
  });
});

describe('hide and seek', () => {
  const candidates = Array.from({ length: 20 }, (_, i) => ({ x: Math.sin(i) * 10, z: Math.cos(i * 1.7) * 10 }));

  it('picks distinct guests and distinct places, far from each other', () => {
    const who = hiders(guests, 6, 3);
    expect(new Set(who).size).toBe(6);
    expect(hiders(guests, 6, 4)).not.toEqual(who);
    const spots = hidingSpots(candidates, 6, 3);
    expect(spots).toHaveLength(6);
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) expect(Math.hypot(spots[i]!.x - spots[j]!.x, spots[i]!.z - spots[j]!.z)).toBeGreaterThan(2);
    expect(hidingSpots(candidates.slice(0, 2), 6, 3)).toHaveLength(2);
    expect(hidingSpots([], 6, 3)).toEqual([]);
  });

  it('a hidden guest peeks out regularly, then crouches again', () => {
    const samples = Array.from({ length: 64 }, (_, i) => peek(i * 0.1, 0));
    expect(Math.max(...samples)).toBeGreaterThan(0.95);
    expect(samples.filter((s) => s === 0).length).toBeGreaterThan(samples.length / 2);
    // Two guests do not peek at the same time.
    expect(peek(0.45, 0)).toBeGreaterThan(0.9);
    expect(peek(0.45, 2)).toBe(0);
  });
});

describe('conga line', () => {
  it('followers walk the path the leader walked, one gap apart', () => {
    const trail = new Trail(0.2);
    for (let x = 0; x <= 5; x += 0.1) trail.push(x, 0);
    for (let z = 0; z <= 5; z += 0.1) trail.push(5, z);
    const head = trail.at(0)!;
    expect(head.x).toBeCloseTo(5, 0);
    expect(head.z).toBeCloseTo(5, 0);
    const a = trail.at(1)!;
    const b = trail.at(2)!;
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(1, 1);
    // 7 m back is before the corner: the follower is still on the first leg, not cutting across.
    const far = trail.at(7)!;
    expect(far.z).toBeCloseTo(0, 1);
    expect(far.x).toBeLessThan(3.5);
  });

  it('a short path keeps everybody at its start; an empty one has no place', () => {
    const trail = new Trail(0.2);
    expect(trail.at(1)).toBeNull();
    trail.push(1, 1);
    expect(trail.at(3)).toEqual({ x: 1, z: 1 });
    trail.push(1.05, 1); // too close: ignored
    trail.push(2, 1);
    expect(trail.at(0)).toEqual({ x: 2, z: 1 });
    trail.clear();
    expect(trail.at(0)).toBeNull();
  });

  it('forgets the oldest steps', () => {
    const trail = new Trail(0.5, 5);
    for (let x = 0; x <= 50; x += 0.5) trail.push(x, 0);
    expect(trail.at(100)!.x).toBeGreaterThan(43);
  });
});

describe('bubbles', () => {
  const area: BubbleArea = { from: { x: 0, z: -4 }, center: { x: 0, z: 2 }, radius: 8 };

  it('leave the machine and stay over the party field', () => {
    for (let n = 0; n < 12; n++) {
      const b = spawnBubble(n, 7, area);
      expect(b.x).toBe(0);
      expect(b.z).toBe(-4);
      for (let i = 0; i < 1200; i++) stepBubble(b, 1 / 30, i / 30, 0.2, area);
      expect(Math.hypot(b.x - area.center.x, b.z - area.center.z)).toBeLessThan(area.radius + 1);
      expect(b.y).toBeGreaterThan(0.5);
      expect(b.y).toBeLessThan(3);
    }
  });

  it('two in three float at child height, one in three needs a jump', () => {
    const low = spawnBubble(0, 1, area);
    const high = spawnBubble(2, 1, area);
    for (let i = 0; i < 300; i++) {
      stepBubble(low, 1 / 30, i / 30, 0, area);
      stepBubble(high, 1 / 30, i / 30, 0, area);
    }
    const here = (b: typeof low, y: number) => pops(b, { x: b.x, y, z: b.z }, 0.75);
    expect(here(low, 0)).toBe(true);
    expect(here(high, 0)).toBe(false);
    expect(here(high, 1.1)).toBe(true); // at the top of a jump
    expect(pops(low, { x: low.x + 3, y: 0, z: low.z }, 0.75)).toBe(false);
  });
});

describe('prizes', () => {
  it('each game has its own prize of the day, and it changes tomorrow', () => {
    const prizes = ['a', 'b', 'c', 'd', 'e', 'f'];
    const today = PARTY_GAMES.map((g) => partyPrize(prizes, g, 3));
    expect(new Set(today).size).toBe(PARTY_GAMES.length);
    expect(partyPrize(prizes, 'drinks', 4)).not.toBe(partyPrize(prizes, 'drinks', 3));
  });
});
