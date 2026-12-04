/**
 * Underwater breaststroke, computed from the stroke phase (the character rigs have no "dive" clip).
 * Angles are Euler (x, y, z) in radians for the rigid rig nodes, in the body's own frame:
 * an arm or leg at (0, 0, 0) hangs straight down; x = π points it along the body, above the head.
 * Left limbs spread with a negative z, right limbs mirror it.
 */
/** How far the body leans forward underwater (radians; π/2 = fully flat). Slightly less, so the face stays visible. */
export const DIVE_PITCH = 1.25;
/** Length of the rigs' "dive" clip (tools/assets/dive.ts DIVE_SECONDS): one stroke. */
export const DIVE_CLIP_SECONDS = 1.6;

export type Euler = readonly [number, number, number];
export interface StrokePose {
  armLeft: Euler;
  armRight: Euler;
  legLeft: Euler;
  legRight: Euler;
  /** Extra head tilt (looks ahead while the body lies flat). */
  head: Euler;
  /** Small body lift and pitch wobble with the stroke. */
  bob: number;
}

// Left-side keyframes; the right side is mirrored (z negated).
const ARM_REACH: Euler = [Math.PI * 0.94, 0, -0.18]; // hands together, ahead of the head
const ARM_PULL: Euler = [Math.PI * 0.55, 0, -1.25]; // wide sweep out to the sides
const ARM_TUCK: Euler = [Math.PI * 0.6, 0, -0.25]; // hands back under the chest
const LEG_TOGETHER: Euler = [0.05, 0, -0.06];
const LEG_FROG: Euler = [0.75, 0, -0.62]; // knees drawn up and out

const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: Euler, b: Euler, t: number): Euler => {
  const k = smooth(Math.min(1, Math.max(0, t)));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
const mirror = (e: Euler): Euler => [e[0], -e[1], -e[2]];

/**
 * One stroke, phase in [0, 1): pull (arms sweep out) → tuck (hands in, knees up) →
 * kick (arms reach forward while the legs snap together) → glide.
 */
export function breaststroke(phase: number): StrokePose {
  const p = ((phase % 1) + 1) % 1;
  let arm: Euler;
  let leg: Euler;
  if (p < 0.35) {
    arm = mix(ARM_REACH, ARM_PULL, p / 0.35);
    leg = LEG_TOGETHER;
  } else if (p < 0.55) {
    arm = mix(ARM_PULL, ARM_TUCK, (p - 0.35) / 0.2);
    leg = mix(LEG_TOGETHER, LEG_FROG, (p - 0.35) / 0.2);
  } else if (p < 0.75) {
    arm = mix(ARM_TUCK, ARM_REACH, (p - 0.55) / 0.2);
    leg = mix(LEG_FROG, LEG_TOGETHER, (p - 0.55) / 0.2);
  } else {
    arm = ARM_REACH;
    leg = LEG_TOGETHER;
  }
  // The head rises a little while pulling, like taking a look ahead.
  const look = Math.sin(Math.min(1, p / 0.55) * Math.PI);
  return {
    armLeft: arm,
    armRight: mirror(arm),
    legLeft: leg,
    legRight: mirror(leg),
    head: [-0.15 * look, 0, 0],
    bob: Math.sin(p * Math.PI * 2) * 0.04,
  };
}

/** Strokes per second: a calm stroke when hovering, faster when swimming (capped for small eyes). */
export function strokeRate(speed: number, maxSpeed: number): number {
  return 0.45 + 0.6 * Math.min(1, speed / Math.max(0.01, maxSpeed));
}
