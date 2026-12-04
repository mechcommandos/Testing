import { rng } from '../world/weather';

export interface RoutineRules {
  /** Stroll radius around the NPC's spot (metres). */
  radius: number;
  /** Walking speed (m/s). */
  speed: number;
  /** Pause between two strolls (seconds, min and max). */
  pause: [number, number];
  /** Out between these hours; at home (on its spot) the rest of the night. */
  wakeHour: number;
  sleepHour: number;
  /** Stops and turns to the player closer than this (so a child can always talk). */
  stopRadius: number;
}

export type Walkable = (x: number, z: number) => boolean;

/**
 * A simple daily routine on waypoints: during the day the NPC strolls to random walkable points
 * around its spot and pauses there; at night it walks back to its spot. It stops and faces the
 * player who comes close, and while talking.
 */
export class NpcRoutine {
  x: number;
  z: number;
  yaw = 0;
  moving = false;
  private target: { x: number; z: number } | null = null;
  private wait: number;
  private readonly random: () => number;

  constructor(
    readonly home: { x: number; z: number },
    private readonly rules: RoutineRules,
    private readonly walkable: Walkable,
    seed: number,
  ) {
    this.x = home.x;
    this.z = home.z;
    this.random = rng(seed);
    this.wait = this.pause();
  }

  awake(hour: number): boolean {
    return hour >= this.rules.wakeHour && hour < this.rules.sleepHour;
  }

  update(dt: number, hour: number, player: { x: number; z: number } | null, talking: boolean): void {
    const near = player && Math.hypot(player.x - this.x, player.z - this.z) < this.rules.stopRadius;
    if (talking || near) {
      this.moving = false;
      if (player) this.yaw = Math.atan2(player.x - this.x, player.z - this.z);
      return;
    }
    if (!this.awake(hour)) {
      this.target = this.home;
    } else if (!this.target) {
      this.moving = false;
      this.wait -= dt;
      if (this.wait > 0) return;
      this.target = this.pickPoint();
      this.wait = this.pause();
      if (!this.target) return;
    }
    if (!this.target) {
      this.moving = false;
      return;
    }
    const dx = this.target.x - this.x;
    const dz = this.target.z - this.z;
    const d = Math.hypot(dx, dz);
    const step = this.rules.speed * dt;
    if (d <= step) {
      this.x = this.target.x;
      this.z = this.target.z;
      this.target = null;
      this.moving = false;
      return;
    }
    const nx = this.x + (dx / d) * step;
    const nz = this.z + (dz / d) * step;
    // Something in the way (a placed object, the player's cabin): give up this stroll. An NPC whose
    // spot is inside a blocked area (its own stall) may always walk out of it.
    if (!this.walkable(nx, nz) && this.walkable(this.x, this.z) && this.target !== this.home) {
      this.target = null;
      this.moving = false;
      return;
    }
    this.x = nx;
    this.z = nz;
    this.yaw = Math.atan2(dx, dz);
    this.moving = true;
  }

  private pause(): number {
    const [a, b] = this.rules.pause;
    return a + this.random() * (b - a);
  }

  /** A reachable point in the stroll circle: its middle and its end must be walkable. */
  private pickPoint(): { x: number; z: number } | null {
    for (let i = 0; i < 8; i++) {
      const a = this.random() * Math.PI * 2;
      const r = this.rules.radius * (0.35 + 0.65 * this.random());
      const p = { x: this.home.x + Math.sin(a) * r, z: this.home.z + Math.cos(a) * r };
      const startFree = this.walkable(this.x, this.z);
      if (this.walkable(p.x, p.z) && (!startFree || this.walkable((p.x + this.x) / 2, (p.z + this.z) / 2))) return p;
    }
    return null;
  }
}
