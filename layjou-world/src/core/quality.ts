/**
 * Graphics quality (step 9): three presets from engine.json, an automatic pick from the device,
 * and an adaptive resolution that trades sharpness for a steady frame rate on weak phones.
 * Pure logic, unit-tested; main.ts applies the numbers to the engine.
 */
export type QualityLevel = 'low' | 'medium' | 'high';
export type QualitySetting = 'auto' | QualityLevel;

export interface QualityPreset {
  /** Highest device pixel ratio rendered (sharpness vs. fill rate). */
  pixelRatio: number;
  /** Vegetation drawn within this radius (m). */
  vegetationDistance: number;
  /** Trees and rocks of the other islands on the horizon. */
  horizonVegetation: boolean;
  /** Fish schools around a diver. */
  fishSchools: number;
  /** Rim light, prop haze and sea glints (see shaders/soft.ts). */
  softDetail: boolean;
  /** How many characters near the camera get a coloured outline (0 = none, see world/ink.ts). */
  ink: number;
}

export interface AdaptiveRules {
  targetFps: number;
  /** Seconds below the target before lowering the resolution, and above target + headroom before raising it. */
  lowerAfter: number;
  raiseAfter: number;
  headroom: number;
  step: number;
  minRatio: number;
}

export interface DeviceInfo {
  /** navigator.deviceMemory (GB), when the browser tells. */
  memoryGb?: number;
  cores?: number;
  /** Touch-first device (phone, tablet). */
  coarse: boolean;
}

/** Best guess before the first frame: weak phones start low, desktops high. */
export function autoLevel(d: DeviceInfo): QualityLevel {
  const mem = d.memoryGb ?? 4;
  const cores = d.cores ?? 4;
  if (mem <= 2 || cores <= 2) return 'low';
  if (d.coarse && (mem <= 4 || cores <= 4)) return 'low';
  if (d.coarse) return 'medium';
  return 'high';
}

export function resolveLevel(setting: QualitySetting, device: DeviceInfo): QualityLevel {
  return setting === 'auto' ? autoLevel(device) : setting;
}

/**
 * Lowers the render resolution step by step while the frame rate stays under the target, and
 * raises it back (never above `maxRatio`) when there is comfortable headroom for a while.
 */
export class AdaptiveResolution {
  private low = 0;
  private high = 0;
  ratio: number;

  constructor(
    private readonly rules: AdaptiveRules,
    private maxRatio: number,
  ) {
    this.ratio = maxRatio;
  }

  /** New ceiling (quality preset changed); the ratio restarts from it. */
  reset(maxRatio: number): void {
    this.maxRatio = maxRatio;
    this.ratio = maxRatio;
    this.low = this.high = 0;
  }

  /** Feeds one frame; returns the new pixel ratio when it changed, else null. */
  sample(fps: number, dt: number): number | null {
    const r = this.rules;
    if (fps < r.targetFps) {
      this.low += dt;
      this.high = 0;
    } else if (fps > r.targetFps + r.headroom) {
      this.high += dt;
      this.low = 0;
    } else {
      this.low = Math.max(0, this.low - dt);
      this.high = Math.max(0, this.high - dt);
    }
    if (this.low >= r.lowerAfter && this.ratio > r.minRatio) {
      this.low = 0;
      this.ratio = Math.max(r.minRatio, round(this.ratio - r.step));
      return this.ratio;
    }
    if (this.high >= r.raiseAfter && this.ratio < this.maxRatio) {
      this.high = 0;
      this.ratio = Math.min(this.maxRatio, round(this.ratio + r.step));
      return this.ratio;
    }
    return null;
  }
}

const round = (v: number) => Math.round(v * 100) / 100;

/**
 * Frame-rate cap: the frame to draw now, or to skip. `last` is when the previous frame was drawn.
 * A small margin (2 ms) keeps 30 i/s steady on 60 Hz screens despite timer jitter.
 */
export function frameDue(now: number, last: number, cap: number): boolean {
  return now - last >= 1000 / cap - 2;
}

/**
 * With a 30 i/s cap the frame rate can no longer show headroom, so adaptive resolution only steps
 * down when even 30 i/s cannot be held, and never steps up (neutral value inside the band).
 */
export function cappedFps(rendered: number, cap: number, rules: { targetFps: number; headroom: number }): number {
  if (cap >= rules.targetFps + rules.headroom) return rendered;
  return rendered >= cap - 2 ? rules.targetFps + 1 : rendered * (rules.targetFps / cap);
}
