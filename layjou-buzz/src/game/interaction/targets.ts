export type TargetKind = 'pickup' | 'station' | 'npc' | 'home' | 'travel' | 'ride';

export interface Target {
  id: string;
  kind: TargetKind;
  x: number;
  z: number;
  /** Extra reach for large targets (buildings). */
  radius: number;
  /** i18n key of the verb shown in the prompt ("prompt.pickup"). */
  verb: string;
  /** i18n key of the name shown in the prompt. */
  label: string;
  enabled: boolean;
}

/**
 * Picks the best interaction target: within reach, roughly in front of the player, closest first,
 * with facing as a tie-breaker. Pure, so it can be tested without a scene.
 */
export function pickTarget(
  targets: Iterable<Target>,
  player: { x: number; z: number; yaw: number },
  reach: number,
  facingDot: number,
): Target | null {
  const fx = Math.sin(player.yaw);
  const fz = Math.cos(player.yaw);
  let best: Target | null = null;
  let bestScore = Infinity;
  for (const t of targets) {
    if (!t.enabled) continue;
    const dx = t.x - player.x;
    const dz = t.z - player.z;
    const center = Math.hypot(dx, dz);
    const dist = Math.max(0, center - t.radius);
    if (dist > reach) continue;
    const dot = center > 1e-3 ? (dx * fx + dz * fz) / center : 1;
    if (dist > 0.4 && dot < facingDot) continue; // very close targets count even if beside the player
    const score = dist - dot * 0.5;
    if (score < bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}
