import type { BuzzEngine } from '../data/buzzSchemas';
import type { EngineSettings, WeatherSettings } from '../data/schemas';

export type DayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

/** Pure: the wildlife period of an hour (creatures.json `time`), from buzz-engine.json `time.periods`. */
export function periodOf(hour: number, periods: BuzzEngine['time']['periods']): DayPeriod {
  const h = ((hour % 24) + 24) % 24;
  if (h >= periods.night || h < periods.morning) return 'night';
  if (h >= periods.evening) return 'evening';
  if (h >= periods.afternoon) return 'afternoon';
  return 'morning';
}

/** World's clock settings with the planet's day length and the Buzz start hour. */
export function planetTime(world: EngineSettings['time'], engine: BuzzEngine, planetId: string): EngineSettings['time'] {
  const p = engine.planets[planetId];
  return { ...world, dayLengthMinutes: p?.dayLengthMinutes ?? world.dayLengthMinutes, startHour: engine.time.startHour };
}

/**
 * World's WeatherSystem settings for one planet: only its own moods, no clouds and no rain
 * (space weather is a drift of the zone particle texture, see planetWeather.ts).
 */
export function planetWeather(engine: BuzzEngine, planetId: string, seedOffset = 0): WeatherSettings {
  const p = engine.planets[planetId];
  if (!p) throw new Error(`No physics for ${planetId}`);
  const states = Object.fromEntries(
    p.weather.map((name) => {
      const s = engine.weather.states[name]!;
      return [name, { weight: s.weight, clouds: 0, rain: 0, wind: s.wind, light: s.light }];
    }),
  );
  let seed = engine.weather.seed + seedOffset;
  for (const c of planetId) seed = (seed * 31 + c.charCodeAt(0)) | 0;
  return { seed, minMinutes: engine.weather.minMinutes, maxMinutes: engine.weather.maxMinutes, states, rainParticles: 0, rainTexture: 'texture.spark', rainArea: 24 };
}
