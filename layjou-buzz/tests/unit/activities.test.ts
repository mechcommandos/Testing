import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { FishingLine, canFishAt } from '../../src/game/activities/fishing';
import { CookingGame } from '../../src/game/activities/cooking';
import { Album } from '../../src/game/activities/album';
import { bugsFor, dayPart, flutter, netTarget, type Flyer } from '../../src/game/activities/bugs';
import { rng } from '../../src/game/world/weather';

const data = loadGameData();
const fishing = data.gameplay.fishing;
const beachFish = data.fish.filter((f) => f.biome === 'beach');

const run = (line: FishingLine, seconds: number, step = 0.05) => {
  const events: string[] = [];
  for (let t = 0; t < seconds; t += step) {
    const e = line.update(step);
    if (e) events.push(e);
  }
  return events;
};

describe('FishingLine', () => {
  it('nibbles, then bites; pulling during the bite catches a real beach fish', () => {
    const line = new FishingLine(fishing, beachFish, rng(1));
    line.cast();
    const events: string[] = [];
    while (line.phase !== 'bite') {
      const e = line.update(0.05);
      if (e) events.push(e);
    }
    expect(events.at(-1)).toBe('bite');
    expect(events.filter((e) => e === 'nibble').length).toBeGreaterThanOrEqual(fishing.nibbles[0]);
    expect(line.pull()).toBe('caught');
    const fish = beachFish.find((f) => f.id === line.catch!.fish)!;
    expect(line.catch!.lengthCm).toBeGreaterThanOrEqual(fish.minLengthCm);
    expect(line.catch!.lengthCm).toBeLessThanOrEqual(fish.maxLengthCm);
  });

  it('pulling too early scares the fish; waiting too long lets it escape', () => {
    const early = new FishingLine(fishing, beachFish, rng(2));
    early.cast();
    expect(early.pull()).toBe('tooEarly');
    const late = new FishingLine(fishing, beachFish, rng(3));
    late.cast();
    expect(run(late, 30)).toContain('escaped');
    expect(late.active).toBe(false);
  });

  it('never bites where no fish lives (the bite used to crash the pull and freeze the game)', () => {
    const empty = new FishingLine(fishing, [], rng(5));
    expect(empty.cast()).toBe(false);
    expect(empty.active).toBe(false);
    for (let i = 0; i < 100; i++) expect(empty.update(0.5)).toBeNull();
    expect(empty.pull()).toBeNull();
  });

  it('follows the rarity weights', () => {
    const line = new FishingLine(fishing, beachFish, rng(4));
    const n: Record<string, number> = {};
    for (let i = 0; i < 6000; i++) {
      const id = line.roll().fish;
      n[id] = (n[id] ?? 0) + 1;
    }
    expect(n['ribbon-fin']!).toBeGreaterThan(n['moon-minnow']! * 3);
  });

  it('only fishes in deep enough water', () => {
    expect(canFishAt(-1, 0, fishing.minDepth)).toBe(true);
    expect(canFishAt(-0.1, 0, fishing.minDepth)).toBe(false);
  });
});

describe('CookingGame', () => {
  it('scores hits inside the zone, moves the zone, and always serves at least 1 star', () => {
    const g = new CookingGame(data.gameplay.cooking, rng(5));
    let guard = 0;
    while (!g.done && guard++ < 100_000) {
      g.update(0.004);
      if (g.cursor > g.zone.start + 0.01 && g.cursor < g.zone.end - 0.01) g.press();
    }
    expect(g.hits).toBe(data.gameplay.cooking.rounds);
    expect(g.stars).toBe(3);
    const miss = new CookingGame(data.gameplay.cooking, rng(6));
    while (!miss.done) {
      miss.cursor = miss.zone.end + 0.05 > 1 ? 0 : miss.zone.end + 0.05;
      expect(miss.press()).toBe('miss');
    }
    expect(miss.stars).toBe(1);
  });

  it('bounces the cursor between 0 and 1', () => {
    const g = new CookingGame(data.gameplay.cooking, rng(7));
    for (let i = 0; i < 500; i++) {
      g.update(0.05);
      expect(g.cursor).toBeGreaterThanOrEqual(0);
      expect(g.cursor).toBeLessThanOrEqual(1);
    }
  });
});

describe('Album', () => {
  it('records new entries, counts and records', () => {
    const a = new Album();
    expect(a.record('fish', 'ribbon-fin', 1, { cm: 10 })).toEqual({ isNew: true, isRecord: false });
    expect(a.record('fish', 'ribbon-fin', 2, { cm: 9 })).toEqual({ isNew: false, isRecord: false });
    expect(a.record('fish', 'ribbon-fin', 3, { cm: 12 })).toEqual({ isNew: false, isRecord: true });
    expect(a.state.fish['ribbon-fin']).toEqual({ count: 3, firstDay: 1, bestCm: 12 });
    expect(a.progress('fish', beachFish.length)).toEqual({ found: 1, total: 6 });
  });
});

describe('bugs', () => {
  const time = data.engine.time;
  it('splits the day into dawn / day / dusk / night from the clock data', () => {
    expect(dayPart(time.dawnHour, time)).toBe('dawn');
    expect(dayPart(12, time)).toBe('day');
    expect(dayPart(time.duskHour, time)).toBe('dusk');
    expect(dayPart(2, time)).toBe('night');
  });

  it('only allows the biome bugs at their time (none on the beach in the data)', () => {
    expect(bugsFor(data.bugs, 'beach', 'day')).toEqual([]);
    expect(bugsFor(data.bugs, 'forest', 'day').map((b) => b.id).sort()).toEqual(['dusk-wing', 'petal-wing']);
    expect(bugsFor(data.bugs, 'forest', 'dusk').map((b) => b.id).sort()).toEqual(['dew-wing', 'lemon-wing']);
  });

  it('flutters around home and the net catches the one in front', () => {
    const f: Flyer = { bug: 'petal-wing', x: 0, y: 0, z: 0, phase: 0, homeX: 5, homeZ: 5 };
    for (let t = 0; t < 20; t += 0.5) {
      const p = flutter(f, t, 0.8, 1);
      expect(Math.hypot(p.x - 5, p.z - 5)).toBeLessThan(2.5);
    }
    const flyers: Flyer[] = [
      { ...f, x: 0, z: 1.2 },
      { ...f, x: 0, z: -1 },
    ];
    expect(netTarget(flyers, { x: 0, z: 0, yaw: 0 }, 1.8)).toBe(0);
    expect(netTarget(flyers, { x: 0, z: 0, yaw: Math.PI }, 1.8)).toBe(1);
    expect(netTarget(flyers, { x: 10, z: 10, yaw: 0 }, 1.8)).toBe(-1);
  });
});
