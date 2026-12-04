import type { Bug } from '../../data/schemas';

export type DayPart = 'dawn' | 'day' | 'dusk' | 'night';

/** Part of the day from the clock settings (dawn and dusk last transitionHours around their hour). */
export function dayPart(hour: number, t: { dawnHour: number; duskHour: number; transitionHours: number }): DayPart {
  const half = t.transitionHours / 2;
  if (Math.abs(hour - t.dawnHour) <= half) return 'dawn';
  if (Math.abs(hour - t.duskHour) <= half) return 'dusk';
  return hour > t.dawnHour && hour < t.duskHour ? 'day' : 'night';
}

/** Bugs that can appear in this biome at this time. */
export function bugsFor(bugs: readonly Bug[], biome: string, part: DayPart): Bug[] {
  return bugs.filter((b) => b.biome === biome && (b.time === 'any' || b.time === part));
}

export interface Flyer {
  bug: string;
  x: number;
  y: number;
  z: number;
  phase: number;
  homeX: number;
  homeZ: number;
}

/** Fluttering path around a home point (pure, deterministic from the phase). */
export function flutter(f: Flyer, time: number, speed: number, height: number): { x: number; y: number; z: number; yaw: number } {
  const a = time * speed + f.phase;
  const x = f.homeX + Math.cos(a) * 1.6 + Math.sin(a * 2.3) * 0.4;
  const z = f.homeZ + Math.sin(a * 0.8) * 1.6;
  const y = height + Math.sin(a * 3.1) * 0.25;
  const yaw = Math.atan2(-Math.sin(a) * 1.6, Math.cos(a * 0.8) * 1.28);
  return { x, y, z, yaw };
}

/** Index of the closest flyer within reach in front of the player, or -1. */
export function netTarget(flyers: readonly Flyer[], p: { x: number; z: number; yaw: number }, range: number): number {
  const fx = Math.sin(p.yaw);
  const fz = Math.cos(p.yaw);
  let best = -1;
  let bestD = Infinity;
  flyers.forEach((f, i) => {
    const dx = f.x - p.x;
    const dz = f.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d > range || (d > 0.4 && (dx * fx + dz * fz) / d < 0.2)) return;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}
