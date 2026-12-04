import { describe, expect, it } from 'vitest';
import { NpcRoutine, type RoutineRules } from '../../src/game/social/routine';
import { pickVisitor, visiting, type VisitorRules } from '../../src/game/home/visitors';
import { seasonColor, seasonOf } from '../../src/game/world/seasons';
import { WeatherSystem } from '../../src/game/world/weather';
import { readFileSync } from 'node:fs';
import { loadGameData } from '../../src/data/index';
import { Manifest } from '../../src/data/schemas';
import { checkReferences } from '../../src/data/references';

const rules: RoutineRules = { radius: 3, speed: 1, pause: [1, 2], wakeHour: 7, sleepHour: 20, stopRadius: 2 };
const run = (r: NpcRoutine, seconds: number, hour: number, player: { x: number; z: number } | null = null, talking = false) => {
  for (let t = 0; t < seconds; t += 0.1) r.update(0.1, hour, player, talking);
};

const data = loadGameData();
const manifest = Manifest.parse(JSON.parse(readFileSync('public/assets/manifest.json', 'utf8')));

describe('step 8b: NPC routines', () => {
  it('strolls around its spot during the day, never beyond the radius nor on blocked ground', () => {
    const walkable = (x: number) => x > -1; // a wall west of the spot
    const r = new NpcRoutine({ x: 0, z: 0 }, rules, walkable, 3);
    let moved = false;
    for (let i = 0; i < 600; i++) {
      r.update(0.1, 10, null, false);
      moved ||= r.moving;
      expect(Math.hypot(r.x, r.z)).toBeLessThanOrEqual(rules.radius + 1e-6);
      expect(r.x).toBeGreaterThan(-1);
    }
    expect(moved).toBe(true);
  });

  it('walks out of a blocked spot (its own stall) and does not walk back into it by day', () => {
    const walkable = (x: number, z: number) => Math.hypot(x, z) > 1;
    const r = new NpcRoutine({ x: 0, z: 0 }, rules, walkable, 5);
    run(r, 20, 10);
    expect(Math.hypot(r.x, r.z)).toBeGreaterThan(1);
  });

  it('walks back to its spot at night and stays there', () => {
    const r = new NpcRoutine({ x: 5, z: 5 }, rules, () => true, 9);
    run(r, 30, 12);
    run(r, 20, 22);
    expect(r.x).toBeCloseTo(5, 5);
    expect(r.z).toBeCloseTo(5, 5);
    expect(r.moving).toBe(false);
  });

  it('stops and faces a child who comes close, and while talking', () => {
    const r = new NpcRoutine({ x: 0, z: 0 }, rules, () => true, 1);
    run(r, 5, 10);
    const before = { x: r.x, z: r.z };
    run(r, 3, 10, { x: r.x + 1, z: r.z });
    expect(r.x).toBe(before.x);
    expect(r.moving).toBe(false);
    expect(r.yaw).toBeCloseTo(Math.PI / 2, 5);
    run(r, 3, 10, null, true);
    expect(r.x).toBe(before.x);
  });
});

describe('step 8b: cabin visitors', () => {
  const vr: VisitorRules = { minFurniture: 3, minHearts: 1, fromHour: 9, toHour: 18 };
  const friends = [
    { id: 'sivelle', colors: ['peach', 'sage'], hearts: 1 },
    { id: 'orlune', colors: ['plum', 'mint'], hearts: 1 },
    { id: 'nuvin', colors: ['lavender'], hearts: 0 },
  ];
  it('needs some furniture and a friend', () => {
    expect(pickVisitor(1, ['mint', 'rose'], friends, vr)).toBeNull();
    expect(pickVisitor(1, ['mint', 'rose', 'butter'], friends.map((f) => ({ ...f, hearts: 0 })), vr)).toBeNull();
  });
  it('is the same all day, never a stranger, and the cabin style counts', () => {
    const style = ['mint', 'mint', 'mint', 'mint', 'mint'];
    const picks = Array.from({ length: 400 }, (_, d) => pickVisitor(d + 1, style, friends, vr));
    expect(picks.every((p) => p === 'sivelle' || p === 'orlune')).toBe(true);
    expect(pickVisitor(7, style, friends, vr)).toBe(pickVisitor(7, style, friends, vr));
    // Mint furniture: Orlune (mint) comes much more often than Sivelle.
    const orlune = picks.filter((p) => p === 'orlune').length;
    expect(orlune).toBeGreaterThan(picks.length * 0.7);
  });
  it('comes during visiting hours', () => {
    expect(visiting(8.9, vr)).toBe(false);
    expect(visiting(12, vr)).toBe(true);
    expect(visiting(18, vr)).toBe(false);
  });
});

describe('step 8b: seasons', () => {
  it('follow the saved day and loop over the year', () => {
    expect([1, 3, 4, 7, 10, 12, 13].map((d) => seasonOf(d, 3))).toEqual(['spring', 'spring', 'summer', 'autumn', 'winter', 'winter', 'spring']);
  });
  it('lean the grass toward the season colour', () => {
    expect(seasonColor([0, 1, 0], { grass: '#ff0000', amount: 0.5 })).toEqual([0.5, 0.5, 0]);
    expect(seasonColor([0.2, 0.4, 0.6], { grass: '#ffffff', amount: 0 })).toEqual([0.2, 0.4, 0.6]);
  });
  it('change the weather odds', () => {
    const w = { ...data.engine.weather, minMinutes: 0.001, maxMinutes: 0.002 };
    const count = (scale: Record<string, number>) => {
      const s = new WeatherSystem(w, 'clear');
      s.scale = scale;
      let rain = 0;
      for (let i = 0; i < 2000; i++) if (s.update(1) === 'rain') rain++;
      return rain;
    };
    expect(count({ rain: 3 })).toBeGreaterThan(count({ rain: 0.2 }) * 2);
  });
  it('data: season weather states, hours and look colours are valid', () => {
    const issues = checkReferences(data, manifest).filter((i) => /season|npcRoutine|visitors/.test(i.message));
    expect(issues).toEqual([]);
  });
});
