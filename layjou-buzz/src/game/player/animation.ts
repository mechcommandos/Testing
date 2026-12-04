import type { AnimationKey, MovementSettings } from '../../data/schemas';
import { groundSpeed, type PlayerState } from './controller';

/** Logical animation for the current controller state. */
export function animationKey(s: PlayerState, p: MovementSettings): AnimationKey {
  switch (s.mode) {
    case 'climb':
      return 'climb';
    case 'glide':
      return 'glide';
    case 'swim':
      return 'swim';
    case 'dive':
      return 'dive';
    case 'air':
      return s.vel.y > 0 ? 'jump' : 'fall';
    case 'ground': {
      const v = groundSpeed(s);
      if (v < 0.15) return 'idle';
      return v > (p.walkSpeed + p.runSpeed) / 2 ? 'run' : 'walk';
    }
  }
}

/**
 * Resolves logical keys to clips present in the rig, using the ordered candidates of engine.json.
 * `missing` lists keys whose preferred clip is absent (reported in MISSING_ASSETS / HUD).
 */
export function resolveClips(
  map: Partial<Record<AnimationKey, string[]>>,
  available: ReadonlySet<string>,
): { clips: Map<AnimationKey, string>; missing: AnimationKey[] } {
  const clips = new Map<AnimationKey, string>();
  const missing: AnimationKey[] = [];
  for (const [key, candidates] of Object.entries(map) as Array<[AnimationKey, string[]]>) {
    if (!available.has(candidates[0] ?? '')) missing.push(key);
    const clip = candidates.find((c) => available.has(c));
    if (clip) clips.set(key, clip);
  }
  return { clips, missing };
}

/** Playback speed so walk/run cycles roughly match ground speed (avoids foot sliding). */
export function playbackSpeed(key: AnimationKey, s: PlayerState, p: MovementSettings): number {
  const v = groundSpeed(s);
  if (key === 'walk') return Math.max(0.5, Math.min(1.6, v / p.walkSpeed));
  if (key === 'run') return Math.max(0.7, Math.min(1.5, v / p.runSpeed));
  if (key === 'climb') return Math.abs(s.vel.y) > 0.05 || Math.hypot(s.vel.x, s.vel.z) > 0.05 ? 1 : 0;
  return 1;
}
