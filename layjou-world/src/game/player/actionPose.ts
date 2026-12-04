import type { Euler, StrokePose } from './swimPose';

/** Short one-shot gestures played over the walking clips (the rigs have no such clips yet). */
export type ActionKind = 'pickup' | 'swing' | 'cheer' | 'wave';

export const ACTION_SECONDS: Record<ActionKind, number> = { pickup: 0.45, swing: 0.5, cheer: 0.9, wave: 1.1 };

export interface ActionFrame {
  pose: StrokePose;
  /** Forward lean of the body (radians) and lift (meters). */
  pitch: number;
  lift: number;
}

const ZERO: Euler = [0, 0, 0];
const bell = (t: number) => Math.sin(Math.min(1, Math.max(0, t)) * Math.PI);
const ease = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/**
 * Pose at `t` in [0, 1] of the gesture. Angles follow swimPose.ts: an arm at (0,0,0) hangs down,
 * x = π points above the head; a negative z spreads a left limb.
 */
export function actionPose(kind: ActionKind, t: number): ActionFrame {
  const p = Math.min(1, Math.max(0, t));
  const out = (armLeft: Euler, armRight: Euler, head: Euler, pitch: number, lift: number, legs: Euler = ZERO): ActionFrame => ({
    pose: { armLeft, armRight, legLeft: legs, legRight: [legs[0], -legs[1], -legs[2]], head, bob: 0 },
    pitch,
    lift,
  });
  switch (kind) {
    case 'pickup': {
      // Bend down, both hands to the ground, back up.
      const b = bell(p);
      return out([1.25 * b, 0, -0.15 * b], [1.25 * b, 0, 0.15 * b], [0.25 * b, 0, 0], 0.75 * b, -0.06 * b);
    }
    case 'swing': {
      // Wind up (arm over the head), strike down, recover.
      const up = p < 0.4 ? ease(p / 0.4) : p < 0.62 ? 1 - ease((p - 0.4) / 0.22) * 0.8 : 0.2 * (1 - ease((p - 0.62) / 0.38));
      const strike = p > 0.4 ? bell((p - 0.4) / 0.6) : 0;
      return out([0.5 * strike, 0, -0.1], [2.7 * up, 0, 0.15 * up], [-0.15 * up + 0.2 * strike, 0, 0], 0.32 * strike - 0.1 * up, 0);
    }
    case 'cheer': {
      // Arms up, two little hops.
      const a = ease(Math.min(1, p / 0.15)) * (1 - ease(Math.max(0, (p - 0.85) / 0.15)));
      const hop = Math.abs(Math.sin(p * Math.PI * 2)) * a;
      return out([2.75 * a, 0, -0.45 * a], [2.75 * a, 0, 0.45 * a], [-0.22 * a, 0, 0], -0.08 * a, 0.2 * hop, [-0.25 * hop, 0, -0.12 * hop]);
    }
    case 'wave': {
      // One hand up, waving from side to side.
      const a = ease(Math.min(1, p / 0.18)) * (1 - ease(Math.max(0, (p - 0.82) / 0.18)));
      const sway = Math.sin(p * Math.PI * 6) * 0.35 * a;
      return out(ZERO, [2.55 * a, 0, 0.5 * a + sway], [-0.08 * a, 0, sway * 0.2], 0, 0);
    }
  }
}

/**
 * Squash and stretch after a landing or a jump: `k` > 0 squashes (wider, shorter), < 0 stretches.
 * A damped spring so it wobbles once and settles.
 */
export function squashAt(amount: number, seconds: number): number {
  return amount * Math.exp(-seconds * 9) * Math.cos(seconds * 24);
}
