import type { Bus } from '../core/audio';
import { LazyLoop, soundMix } from '../core/soundMix';

interface LoopPort {
  loop(id: string, bus: Bus, level?: number): void;
  setLoopLevel(id: string, level: number, seconds?: number): void;
  stopLoop(id: string): void;
}

export interface PlanetSounds {
  day: string;
  night: string | null;
  ambience: string | null;
}

/**
 * Music and ambience of the place the player is in: on a planet, day and night music cross-fade
 * with the light (World's soundMix) over the zone ambience; in the ship, the ship theme. Each track
 * is a LazyLoop, decoded only while audible and released after a silence (memory on small devices).
 */
export class Soundscape {
  private readonly loops = new Map<string, LazyLoop>();
  private planet: PlanetSounds | null = null;
  private ship: string | null = null;
  aboard = false;

  constructor(private readonly audio: LoopPort) {}

  setPlanet(sounds: PlanetSounds): void {
    this.planet = sounds;
  }

  setShipMusic(id: string | null): void {
    this.ship = id;
  }

  /** Target level of every known track for this moment. */
  levels(daylight: number): Map<string, { level: number; bus: Bus }> {
    const out = new Map<string, { level: number; bus: Bus }>();
    if (this.aboard) {
      if (this.ship) out.set(this.ship, { level: 1, bus: 'music' });
      return out;
    }
    const p = this.planet;
    if (!p) return out;
    const mix = soundMix({ daylight, underwater: false, rain: 0 });
    if (p.night) {
      out.set(p.day, { level: mix.dayMusic, bus: 'music' });
      out.set(p.night, { level: mix.nightMusic, bus: 'music' });
    } else out.set(p.day, { level: 1, bus: 'music' });
    if (p.ambience) out.set(p.ambience, { level: mix.ambience, bus: 'ambience' });
    return out;
  }

  update(dt: number, daylight: number): void {
    const levels = this.levels(daylight);
    for (const [id, l] of levels) if (!this.loops.has(id)) this.loops.set(id, new LazyLoop(this.audio, id, l.bus));
    for (const [id, loop] of this.loops) loop.update(levels.get(id)?.level ?? 0, dt, 3);
  }

  /** Tracks currently declared to the audio system (tests, memory checks). */
  get active(): string[] {
    return [...this.loops.values()].filter((l) => l.active).map((l) => l.id);
  }
}
