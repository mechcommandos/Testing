import type { EngineSettings } from '../../data/schemas';

export type Period = 'day' | 'night';
type TimeSettings = EngineSettings['time'];

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** In-game clock. Hours are 0..24; a full day lasts dayLengthMinutes of real time. */
export class GameClock {
  hour: number;
  day = 1;

  constructor(private readonly t: TimeSettings, startHour = t.startHour) {
    this.hour = startHour;
  }

  /** Advances by dt real seconds; returns the new period when it changed. */
  advance(dtSeconds: number): Period | null {
    const before = this.period;
    this.hour += (dtSeconds / (this.t.dayLengthMinutes * 60)) * 24;
    while (this.hour >= 24) {
      this.hour -= 24;
      this.day += 1;
    }
    const after = this.period;
    return after !== before ? after : null;
  }

  /** 0 at night, 1 in full day, smooth ramps centered on dawn and dusk. */
  get daylight(): number {
    const h = this.hour;
    const half = this.t.transitionHours / 2;
    return smooth(this.t.dawnHour - half, this.t.dawnHour + half, h) * (1 - smooth(this.t.duskHour - half, this.t.duskHour + half, h));
  }

  get period(): Period {
    return this.hour >= this.t.dawnHour && this.hour < this.t.duskHour ? 'day' : 'night';
  }

  /**
   * Unit vector toward the light. The sun crosses the sky east -> west between dawn and dusk;
   * at night the moon follows the same arc (dimmed by daylight in the shaders).
   */
  get sunDirection(): { x: number; y: number; z: number } {
    const { dawnHour, duskHour } = this.t;
    const dayLen = duskHour - dawnHour;
    const inDay = this.period === 'day';
    const span = inDay ? dayLen : 24 - dayLen;
    const start = inDay ? dawnHour : duskHour;
    const progress = (((this.hour - start + 24) % 24) / span) * Math.PI; // 0..PI
    const elev = Math.max(0.25, Math.sin(progress) * this.t.sunElevationMax);
    const az = progress;
    const x = Math.cos(az) * Math.cos(elev);
    const z = 0.35 * Math.cos(elev);
    const y = Math.sin(elev);
    const len = Math.hypot(x, y, z);
    return { x: x / len, y: y / len, z: z / len };
  }

  /** "HH:MM" for the HUD. */
  get label(): string {
    const h = Math.floor(this.hour);
    const m = Math.floor((this.hour - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
}
