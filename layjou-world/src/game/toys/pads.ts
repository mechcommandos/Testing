/**
 * Toys with no goal (1.2): singing stones and a bouncy mushroom. Pure rules; the meshes are built
 * in padsView.ts and the game feeds the player's position every frame.
 */
export interface Pad {
  x: number;
  z: number;
  radius: number;
}

/** Notes of the singing stones, as playback rates of one sound (a pentatonic scale: always in tune). */
export const STONE_RATES = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2] as const;

/** Index of the pad under the feet (on the ground only), or -1. */
export function padUnder(pads: readonly Pad[], pos: { x: number; z: number }, grounded: boolean): number {
  if (!grounded) return -1;
  for (let i = 0; i < pads.length; i++) if (Math.hypot(pos.x - pads[i]!.x, pos.z - pads[i]!.z) <= pads[i]!.radius) return i;
  return -1;
}

/**
 * A pad "sounds" when the feet arrive on it: stepping from one stone to the next plays a tune,
 * standing still plays nothing. Returns the pad to play (or -1) and the pad to remember.
 */
export function stepOn(last: number, now: number): { play: number; last: number } {
  return { play: now >= 0 && now !== last ? now : -1, last: now };
}

/** Stones in a gentle arc around `center`, `spacing` meters apart, facing `yaw`. */
export function stoneArc(center: { x: number; z: number }, count: number, spacing: number, yaw: number): Array<{ x: number; z: number }> {
  const out: Array<{ x: number; z: number }> = [];
  const r = Math.max(spacing, (spacing * count) / Math.PI);
  for (let i = 0; i < count; i++) {
    const a = yaw + ((i - (count - 1) / 2) * spacing) / r;
    out.push({ x: center.x + Math.sin(a) * r - Math.sin(yaw) * r, z: center.z + Math.cos(a) * r - Math.cos(yaw) * r });
  }
  return out;
}
