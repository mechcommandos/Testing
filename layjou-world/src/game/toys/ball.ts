/** A beach ball to kick around: a toy with no goal, just for the fun of it. Pure simulation. */
export interface Ball {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Rolling angle around the horizontal axis perpendicular to the motion, for the mesh. */
  roll: number;
  heading: number;
}

export interface BallWorld {
  ground(x: number, z: number): number;
  waterLevel: number;
  /** The ball stays inside this square (meters from the island centre). */
  half: number;
}

export interface BallRules {
  radius: number;
  gravity: number;
  bounce: number;
  /** Speed kept per second while rolling on the ground / floating. */
  rollKeep: number;
  kickSpeed: number;
  kickLift: number;
  reach: number;
}

export const BALL_RULES: BallRules = { radius: 0.34, gravity: 14, bounce: 0.62, rollKeep: 0.35, kickSpeed: 5.5, kickLift: 4.2, reach: 0.75 };

export type BallEvent = 'kick' | 'bounce' | 'splash';

/**
 * One step. The player kicks the ball by walking or jumping into it: it leaves along the line
 * from the player to the ball, faster when the player runs.
 */
export function stepBall(b: Ball, dt: number, world: BallWorld, player: { x: number; y: number; z: number; speed: number }, r: BallRules = BALL_RULES): BallEvent[] {
  const events: BallEvent[] = [];
  const dx = b.x - player.x;
  const dz = b.z - player.z;
  const d = Math.hypot(dx, dz);
  if (d < r.reach && Math.abs(b.y - r.radius - player.y) < 1.4 && (player.speed > 0.4 || d < r.reach * 0.6)) {
    const away = d > 1e-3 ? { x: dx / d, z: dz / d } : { x: 0, z: 1 };
    const approaching = b.vx * away.x + b.vz * away.z < r.kickSpeed * 0.5;
    if (approaching) {
      const power = r.kickSpeed * (0.55 + Math.min(1, player.speed / 6) * 0.6);
      b.vx = away.x * power;
      b.vz = away.z * power;
      b.vy = r.kickLift * (0.6 + Math.min(1, player.speed / 6) * 0.4);
      events.push('kick');
    }
  }
  // Speed before this step's gravity: a ball at rest has none, however long the frame was.
  const falling = b.vy;
  b.vy -= r.gravity * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
  // Island edge: a soft invisible wall, so the ball never floats away for good.
  if (Math.abs(b.x) > world.half) {
    b.x = Math.sign(b.x) * world.half;
    b.vx = -b.vx * 0.5;
  }
  if (Math.abs(b.z) > world.half) {
    b.z = Math.sign(b.z) * world.half;
    b.vz = -b.vz * 0.5;
  }
  const floor = world.ground(b.x, b.z) + r.radius;
  const surface = world.waterLevel + r.radius * 0.35;
  if (floor < surface && b.y < surface) {
    // Floats: bobs up to the surface and slows down.
    if (b.vy < -2.5) events.push('splash');
    b.y += (surface - b.y) * Math.min(1, dt * 8);
    b.vy = (b.vy + r.gravity * dt) * Math.max(0, 1 - dt * 6); // buoyancy cancels the weight
    const keep = Math.pow(r.rollKeep * 0.5, dt);
    b.vx *= keep;
    b.vz *= keep;
  } else if (b.y <= floor) {
    b.y = floor;
    if (falling < -1.2) {
      b.vy = -b.vy * r.bounce;
      events.push('bounce');
    } else {
      b.vy = 0;
      // Rolls down slopes a little, and slows down on the flat.
      const e = 0.25;
      b.vx -= ((world.ground(b.x + e, b.z) - world.ground(b.x - e, b.z)) / (2 * e)) * 6 * dt;
      b.vz -= ((world.ground(b.x, b.z + e) - world.ground(b.x, b.z - e)) / (2 * e)) * 6 * dt;
      const keep = Math.pow(r.rollKeep, dt);
      b.vx *= keep;
      b.vz *= keep;
    }
  }
  const speed = Math.hypot(b.vx, b.vz);
  if (speed > 0.05) {
    b.heading = Math.atan2(b.vx, b.vz);
    b.roll += (speed / r.radius) * dt;
  }
  return events;
}
