import type { WeatherSettings, WeatherState } from '../../data/schemas';

/** Small deterministic PRNG (mulberry32) so weather and scattering are reproducible. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface WeatherMix {
  clouds: number;
  rain: number;
  wind: number;
  light: number;
}

/**
 * Weather state machine: weighted random states with random durations (data-driven), and a smooth
 * blend toward the new state so clouds, rain, wind and light never pop.
 */
export class WeatherSystem {
  state: string;
  private remaining: number;
  private readonly random: () => number;
  readonly mix: WeatherMix;
  /** Seasonal weight multipliers (seasons.ts), applied to the next picks. */
  scale: Record<string, number> = {};

  constructor(
    private readonly w: WeatherSettings,
    initial?: string,
    private readonly blendSeconds = 20,
  ) {
    this.random = rng(w.seed);
    this.state = initial && w.states[initial] ? initial : this.pick(null);
    const s = this.current;
    this.mix = { clouds: s.clouds, rain: s.rain, wind: s.wind, light: s.light };
    this.remaining = this.duration();
  }

  get current(): WeatherState {
    const s = this.w.states[this.state];
    if (!s) throw new Error(`Unknown weather ${this.state}`);
    return s;
  }

  private duration(): number {
    return (this.w.minMinutes + this.random() * (this.w.maxMinutes - this.w.minMinutes)) * 60;
  }

  /** Weighted pick, never repeating the previous state when another one is possible. */
  private pick(previous: string | null): string {
    const weight = (k: string, w: number) => w * (this.scale?.[k] ?? 1);
    const entries = Object.entries(this.w.states).filter(([k, v]) => weight(k, v.weight) > 0 && k !== previous);
    const pool = entries.length ? entries : Object.entries(this.w.states);
    const total = pool.reduce((s, [k, v]) => s + weight(k, v.weight), 0);
    let r = this.random() * total;
    for (const [k, v] of pool) {
      r -= weight(k, v.weight);
      if (r <= 0) return k;
    }
    return pool[pool.length - 1]![0];
  }

  /** Forces a state (debug, events, scripted scenes). */
  set(state: string): void {
    if (!this.w.states[state]) throw new Error(`Unknown weather ${state}`);
    this.state = state;
    this.remaining = this.duration();
  }

  /** Advances by dt seconds; returns the new state name when it changed. */
  update(dt: number): string | null {
    let changed: string | null = null;
    this.remaining -= dt;
    if (this.remaining <= 0) {
      this.state = this.pick(this.state);
      this.remaining = this.duration();
      changed = this.state;
    }
    const target = this.current;
    const k = 1 - Math.exp(-dt / (this.blendSeconds / 4));
    this.mix.clouds += (target.clouds - this.mix.clouds) * k;
    this.mix.rain += (target.rain - this.mix.rain) * k;
    this.mix.wind += (target.wind - this.mix.wind) * k;
    this.mix.light += (target.light - this.mix.light) * k;
    return changed;
  }
}
