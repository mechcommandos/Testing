import type { Fish, Gameplay } from '../../data/schemas';

export type FishingPhase = 'idle' | 'waiting' | 'nibble' | 'bite' | 'caught' | 'escaped';
export type FishingEvent = 'nibble' | 'bite' | 'caught' | 'escaped' | 'tooEarly';

/**
 * Fishing state machine (pure). cast() → waiting → a few nibbles (pressing then scares the fish)
 * → bite (press within biteWindow to catch) → caught / escaped.
 */
export class FishingLine {
  phase: FishingPhase = 'idle';
  private timer = 0;
  private nibblesLeft = 0;
  catch: { fish: string; lengthCm: number } | null = null;

  constructor(
    private readonly s: Gameplay['fishing'],
    private readonly pool: readonly Fish[],
    private readonly random: () => number,
  ) {}

  private range([a, b]: readonly [number, number]): number {
    return a + this.random() * (b - a);
  }

  /** Starts waiting for a fish; false (nothing happens) when no fish lives here. */
  cast(): boolean {
    if (this.pool.length === 0) return false;
    this.phase = 'waiting';
    this.catch = null;
    this.timer = this.range(this.s.waitSeconds);
    this.nibblesLeft = Math.round(this.range(this.s.nibbles));
    return true;
  }

  /** Picks a fish by weight and a length within its range. */
  roll(): { fish: string; lengthCm: number } {
    const total = this.pool.reduce((n, f) => n + (this.s.weights[f.id] ?? 1), 0);
    let r = this.random() * total;
    let fish = this.pool[this.pool.length - 1]!;
    for (const f of this.pool) {
      r -= this.s.weights[f.id] ?? 1;
      if (r < 0) {
        fish = f;
        break;
      }
    }
    const len = fish.minLengthCm + this.random() * (fish.maxLengthCm - fish.minLengthCm);
    return { fish: fish.id, lengthCm: Math.round(len * 10) / 10 };
  }

  update(dt: number): FishingEvent | null {
    if (this.phase !== 'waiting' && this.phase !== 'nibble' && this.phase !== 'bite') return null;
    this.timer -= dt;
    if (this.timer > 0) return null;
    if (this.phase === 'bite') {
      this.phase = 'escaped';
      return 'escaped';
    }
    if (this.nibblesLeft > 0) {
      this.nibblesLeft--;
      this.phase = 'nibble';
      this.timer = this.s.nibbleSeconds;
      return 'nibble';
    }
    this.phase = 'bite';
    this.timer = this.s.biteWindow;
    return 'bite';
  }

  /** The player pulls the line. */
  pull(): FishingEvent | null {
    if (this.phase === 'bite') {
      this.catch = this.roll();
      this.phase = 'caught';
      return 'caught';
    }
    if (this.phase === 'waiting' || this.phase === 'nibble') {
      this.phase = 'escaped';
      return 'tooEarly';
    }
    return null;
  }

  reset(): void {
    this.phase = 'idle';
  }

  get active(): boolean {
    return this.phase === 'waiting' || this.phase === 'nibble' || this.phase === 'bite';
  }
}

/** True when (x, z) is open water deep enough to fish. */
export function canFishAt(groundY: number, waterLevel: number, minDepth: number): boolean {
  return waterLevel - groundY >= minDepth;
}
