import { describe, expect, it } from 'vitest';
import buzzEngineJson from '../../src/data/game/buzz-engine.json';
import engineJson from '../../src/data/engine.json';
import { BuzzEngine } from '../../src/data/buzzSchemas';
import { EngineSettings } from '../../src/data/schemas';
import { periodOf, planetTime, planetWeather } from '../../src/buzz/ambience';
import { Soundscape } from '../../src/buzz/soundscape';
import { WeatherSystem } from '../../src/game/world/weather';
import { GameClock } from '../../src/game/world/clock';
import { loadBuzzData } from '../../src/buzz/data';

const engine = BuzzEngine.parse(buzzEngineJson);
const world = EngineSettings.parse(engineJson);
const data = loadBuzzData();

describe('day periods and wildlife', () => {
  it('maps hours onto the four creature periods', () => {
    const p = engine.time.periods;
    expect(periodOf(3, p)).toBe('night');
    expect(periodOf(p.morning, p)).toBe('morning');
    expect(periodOf(11.9, p)).toBe('morning');
    expect(periodOf(p.afternoon, p)).toBe('afternoon');
    expect(periodOf(p.evening + 0.1, p)).toBe('evening');
    expect(periodOf(23, p)).toBe('night');
    expect(periodOf(24 + 9, p)).toBe('morning');
  });

  it('every Pastelia period shows at least one species of its wildlife', () => {
    const zone = data.zones.get('planet_pastelia')!;
    const ext = data.extensions.find((e) => e.zone === zone.id);
    const species = [...(zone.wildlife ?? []), ...(ext?.wildlife ?? [])].map((id) => data.creatures.find((c) => c.id === id)!);
    for (const period of ['morning', 'afternoon', 'evening', 'night'] as const) expect(species.some((c) => c.time === period)).toBe(true);
  });

  it("uses the planet's day length on World's clock", () => {
    const t = planetTime(world.time, engine, 'planet_pastelia');
    expect(t.dayLengthMinutes).toBe(engine.planets.planet_pastelia!.dayLengthMinutes);
    const clock = new GameClock(t);
    expect(clock.hour).toBe(engine.time.startHour);
    clock.advance(t.dayLengthMinutes * 60);
    expect(clock.day).toBe(2);
    expect(clock.hour).toBeCloseTo(engine.time.startHour, 5);
  });
});

describe('space weather', () => {
  it('each planet only draws its own moods, with no rain or clouds', () => {
    for (const [planet, p] of Object.entries(engine.planets)) {
      const w = planetWeather(engine, planet);
      expect(Object.keys(w.states).sort()).toEqual([...p.weather].sort());
      for (const s of Object.values(w.states)) expect([s.rain, s.clouds]).toEqual([0, 0]);
      const sys = new WeatherSystem(w);
      for (let i = 0; i < 200; i++) sys.update(30);
      expect(p.weather).toContain(sys.state);
    }
  });

  it('rejects a planet mood that has no definition', () => {
    const bad = structuredClone(buzzEngineJson) as { planets: Record<string, { weather: string[] }> };
    bad.planets.planet_pastelia!.weather.push('hail');
    expect(BuzzEngine.safeParse(bad).success).toBe(false);
  });
});

describe('soundscape', () => {
  const loops = () => {
    const calls: string[] = [];
    return { calls, port: { loop: (id: string) => void calls.push(`loop:${id}`), setLoopLevel: () => undefined, stopLoop: (id: string) => void calls.push(`stop:${id}`) } };
  };

  it('cross-fades day and night music with the light, over the ambience', () => {
    const s = new Soundscape(loops().port);
    s.setPlanet({ day: 'day', night: 'night', ambience: 'amb' });
    const noon = s.levels(1);
    expect(noon.get('day')!.level).toBe(1);
    expect(noon.get('night')!.level).toBe(0);
    const dusk = s.levels(0.45);
    expect(dusk.get('day')!.level).toBeGreaterThan(0);
    expect(dusk.get('night')!.level).toBeGreaterThan(0);
    expect(s.levels(0).get('night')!.level).toBe(1);
    expect(noon.get('amb')!.bus).toBe('ambience');
  });

  it('plays only the ship theme aboard, and releases silent tracks after a while', () => {
    const { calls, port } = loops();
    const s = new Soundscape(port);
    s.setPlanet({ day: 'day', night: 'night', ambience: null });
    s.setShipMusic('ship');
    s.update(0.1, 1);
    expect(s.active).toEqual(['day']);
    s.aboard = true;
    for (let i = 0; i < 30; i++) s.update(1, 1);
    expect(s.active).toEqual(['ship']);
    expect(calls).toContain('stop:day');
  });
});
