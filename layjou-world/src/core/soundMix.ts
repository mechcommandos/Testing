import type { Bus } from './audio';

export interface SoundMixInput {
  /** 0 = night, 1 = full day (GameClock.daylight). */
  daylight: number;
  underwater: boolean;
  /** 0–1 rain intensity (weather mix). */
  rain: number;
}

export interface SoundMixRules {
  ambience: number;
  underwaterAmbience: number;
  nightLayer: number;
  rain: number;
}

export const SOUND_MIX: SoundMixRules = { ambience: 0.5, underwaterAmbience: 0.15, nightLayer: 0.35, rain: 0.8 };

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Target levels of the looping layers for this moment: day and night music cross-fade with the
 * light (dusk and dawn last a while, no hard switch), the zone ambience ducks under water, a night
 * layer (crickets) rises after dusk, rain follows the weather.
 */
export function soundMix(i: SoundMixInput, r: SoundMixRules = SOUND_MIX): { dayMusic: number; nightMusic: number; ambience: number; night: number; rain: number } {
  const day = smooth(0.2, 0.7, i.daylight);
  return {
    dayMusic: day,
    nightMusic: 1 - day,
    ambience: i.underwater ? r.underwaterAmbience : r.ambience,
    night: i.underwater ? 0 : (1 - day) * r.nightLayer,
    rain: i.rain * r.rain,
  };
}

interface LoopPort {
  loop(id: string, bus: Bus, level?: number): void;
  setLoopLevel(id: string, level: number, seconds?: number): void;
  stopLoop(id: string): void;
}

/**
 * Starts a loop only while it is audible and releases it after a silence: two music tracks
 * decoded at once weigh ~45 MB, so the night track is only decoded around dusk.
 */
export class LazyLoop {
  private declared = false;
  private silentFor = 0;

  constructor(
    private readonly audio: LoopPort,
    readonly id: string,
    private readonly bus: Bus,
    private readonly releaseAfter = 20,
  ) {}

  get active(): boolean {
    return this.declared;
  }

  update(level: number, dt: number, fade = 4): void {
    if (level > 0.01) {
      this.silentFor = 0;
      if (!this.declared) {
        this.audio.loop(this.id, this.bus, 0);
        this.declared = true;
      }
      this.audio.setLoopLevel(this.id, level, fade);
      return;
    }
    if (!this.declared) return;
    this.audio.setLoopLevel(this.id, 0, fade);
    this.silentFor += dt;
    if (this.silentFor >= this.releaseAfter) {
      this.audio.stopLoop(this.id);
      this.declared = false;
      this.silentFor = 0;
    }
  }
}
