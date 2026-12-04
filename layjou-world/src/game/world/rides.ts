export type RideMotion = 'wheel' | 'spin' | 'lift' | 'prize';

export interface RideDef {
  motion: RideMotion;
  seconds: number;
  /** Distance from the ride's centre (spin) or radius of the circle (wheel), meters. */
  radius: number;
  /** Seat height (spin), lowest point (wheel) or how high it climbs (lift). */
  height: number;
  turns: number;
}

export interface RidePose {
  /** Offset from the ride's centre on the ground. */
  x: number;
  y: number;
  z: number;
  /** Where the rider looks (yaw), and how far the ride itself has turned. */
  yaw: number;
  spin: number;
}

const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * Where the rider is at `t` in [0, 1]. Rides start and end gently (eased), at the same place.
 * - spin: around the centre, on the platform (carousel, spinner);
 * - wheel: a vertical circle in front of the wheel, facing along `facing`;
 * - lift: straight up, a slow turn to look around, and back down.
 */
export function ridePose(def: RideDef, t: number, facing = 0): RidePose {
  const p = Math.min(1, Math.max(0, t));
  const a = ease(p) * def.turns * Math.PI * 2;
  switch (def.motion) {
    case 'spin':
      return { x: Math.sin(a + facing) * def.radius, y: def.height, z: Math.cos(a + facing) * def.radius, yaw: a + facing + Math.PI / 2, spin: a };
    case 'wheel': {
      // Circle in the plane of the wheel (perpendicular to `facing`), starting at the bottom.
      const side = Math.sin(a) * def.radius;
      return { x: Math.cos(facing) * side, y: def.height + (1 - Math.cos(a)) * def.radius, z: -Math.sin(facing) * side, yaw: facing, spin: a };
    }
    case 'lift':
      return { x: 0, y: Math.sin(p * Math.PI) ** 2 * def.height + 0.6, z: 0, yaw: facing + a, spin: 0 };
    case 'prize':
      return { x: 0, y: 0, z: 0, yaw: facing, spin: 0 };
  }
}

/** Weighted pick for the booth's daily prize. */
export function pickPrize(prizes: ReadonlyArray<{ item: string; weight: number }>, random: number): string {
  const total = prizes.reduce((s, p) => s + p.weight, 0);
  let r = Math.min(0.999999, Math.max(0, random)) * total;
  for (const p of prizes) {
    r -= p.weight;
    if (r < 0) return p.item;
  }
  return prizes[prizes.length - 1]!.item;
}
