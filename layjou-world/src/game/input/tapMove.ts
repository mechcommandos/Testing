/**
 * "One finger" play: a tap on the world sends the character there; a tap on something usable
 * walks up to it and uses it. Pure helpers, the scene work stays in main.ts.
 */
export interface TapGoal {
  x: number;
  z: number;
  /** Interaction target to use on arrival (gameplay target id), or null for a plain walk. */
  target: string | null;
  /** How close counts as arrived (meters). */
  arrive: number;
  /** Seconds since the goal was set, and since the character last got closer. */
  age: number;
  stuck: number;
  best: number;
}

export function createGoal(x: number, z: number, target: string | null, arrive: number): TapGoal {
  return { x, z, target, arrive, age: 0, stuck: 0, best: Infinity };
}

export type Steering = { state: 'moving'; x: number; z: number; run: boolean } | { state: 'arrived' } | { state: 'gaveUp' };

/** Direction to walk this frame (world space, unit length), or the end of the trip. */
export function steer(goal: TapGoal, pos: { x: number; z: number }, dt: number, limits = { maxSeconds: 14, stuckSeconds: 1.2 }): Steering {
  const dx = goal.x - pos.x;
  const dz = goal.z - pos.z;
  const dist = Math.hypot(dx, dz);
  if (dist <= goal.arrive) return { state: 'arrived' };
  goal.age += dt;
  // No progress for a while (a wall, a tree, deep water): give up instead of pushing forever.
  if (dist < goal.best - 0.05) {
    goal.best = dist;
    goal.stuck = 0;
  } else goal.stuck += dt;
  if (goal.age > limits.maxSeconds || goal.stuck > limits.stuckSeconds) return { state: 'gaveUp' };
  return { state: 'moving', x: dx / dist, z: dz / dist, run: dist > 5 };
}

/**
 * Where a ray from the camera meets the world surface `heightAt` (ground or sea level):
 * marches forward, then refines by bisection. Null when the ray never comes down within reach.
 */
export function rayToSurface(
  origin: { x: number; y: number; z: number },
  dir: { x: number; y: number; z: number },
  heightAt: (x: number, z: number) => number,
  maxDistance = 90,
  step = 0.5,
): { x: number; y: number; z: number } | null {
  const at = (t: number) => ({ x: origin.x + dir.x * t, y: origin.y + dir.y * t, z: origin.z + dir.z * t });
  const above = (t: number) => {
    const p = at(t);
    return p.y - heightAt(p.x, p.z);
  };
  if (above(0) <= 0) return null;
  let prev = 0;
  for (let t = step; t <= maxDistance; t += step) {
    if (above(t) <= 0) {
      let lo = prev;
      let hi = t;
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) / 2;
        if (above(mid) > 0) lo = mid;
        else hi = mid;
      }
      const p = at(hi);
      return { x: p.x, y: heightAt(p.x, p.z), z: p.z };
    }
    prev = t;
  }
  return null;
}

/** The usable thing closest to a tapped point, if the finger landed near one. */
export function tappedTarget<T extends { x: number; z: number; radius: number; enabled: boolean }>(targets: Iterable<T>, x: number, z: number, slack: number): T | null {
  let best: T | null = null;
  let bestD = Infinity;
  for (const t of targets) {
    if (!t.enabled) continue;
    const d = Math.hypot(t.x - x, t.z - z) - t.radius;
    if (d <= slack && d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}
