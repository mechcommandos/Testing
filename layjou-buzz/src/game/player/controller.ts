import type { MovementSettings } from '../../data/schemas';

/**
 * Engine-agnostic player controller: a state machine plus a simple kinematic solver
 * (height-field ground, circle and box colliders). No Babylon import, so it runs in Vitest.
 * Coordinates: right-handed, +Y up, character forward = +Z at yaw 0 (yaw = atan2(dx, dz)).
 */

export type PlayerMode = 'ground' | 'air' | 'glide' | 'swim' | 'dive' | 'climb';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CircleCollider {
  x: number;
  z: number;
  radius: number;
  /** Top of the obstacle; the player can stand on it if within step height. */
  top: number;
}

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  climbable: boolean;
}

export interface PlayerEnv {
  terrainHeight(x: number, z: number): number;
  waterLevel: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  circles: readonly CircleCollider[];
  boxes: readonly BoxCollider[];
  /** False when the player has no glider (step 4: the leaf glider is an item). */
  canGlide?: boolean;
  /** Buzz: holding jump while gliding lifts the player while the pack has fuel (seconds). */
  jetpack?: { lift: number; fuelSeconds: number; rechargePerSecond: number };
}

export interface PlayerInput {
  /** Desired horizontal direction in world space, length 0..1 (analog magnitude). */
  moveX: number;
  moveZ: number;
  /** Raw stick (x = right, y = forward), used while climbing: up/down the wall and sideways along it. */
  stickX: number;
  stickY: number;
  run: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  dive: boolean;
}

export const NO_INPUT: PlayerInput = { moveX: 0, moveZ: 0, stickX: 0, stickY: 0, run: false, jumpPressed: false, jumpHeld: false, dive: false };

export type PlayerEventType = 'jump' | 'land' | 'hardLand' | 'glideStart' | 'glideEnd' | 'enterWater' | 'exitWater' | 'diveStart' | 'climbStart' | 'mantle' | 'step';
export interface PlayerEvent {
  type: PlayerEventType;
  speed?: number;
}

export interface PlayerState {
  pos: Vec3;
  vel: Vec3;
  yaw: number;
  mode: PlayerMode;
  /** Seconds since the player last stood on ground (coyote time). */
  airTime: number;
  /** Seconds left on a buffered jump press. */
  jumpBuffer: number;
  /** Box being climbed and the outward face normal (xz). */
  climb: { box: BoxCollider; nx: number; nz: number } | null;
  /** Distance walked since the last footstep event. */
  stride: number;
  canGlide: boolean;
  /** Buzz jetpack fuel, in seconds of lift. */
  fuel: number;
}

export function createPlayer(pos: Vec3, yaw = 0): PlayerState {
  return {
    pos: { ...pos },
    vel: { x: 0, y: 0, z: 0 },
    yaw,
    mode: 'ground',
    airTime: 0,
    jumpBuffer: 0,
    climb: null,
    stride: 0,
    canGlide: true,
    fuel: 0,
  };
}

const STRIDE_METERS = 0.9;

function approach(current: number, target: number, maxDelta: number): number {
  if (current < target) return Math.min(target, current + maxDelta);
  return Math.max(target, current - maxDelta);
}

function wrapAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function turnTowards(yaw: number, target: number, maxStep: number): number {
  const d = wrapAngle(target - yaw);
  return wrapAngle(yaw + Math.max(-maxStep, Math.min(maxStep, d)));
}

/** Height the feet rest on at (x, z), given the current feet height (for step-up rules). */
export function supportHeight(env: PlayerEnv, x: number, z: number, feetY: number, p: MovementSettings): number {
  let h = env.terrainHeight(x, z);
  for (const b of env.boxes) {
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && b.maxY <= feetY + p.stepHeight) h = Math.max(h, b.maxY);
  }
  for (const c of env.circles) {
    if (c.radius > 0 && c.top <= feetY + p.stepHeight && Math.hypot(x - c.x, z - c.z) <= c.radius) h = Math.max(h, c.top);
  }
  return h;
}

interface Contact {
  box: BoxCollider;
  nx: number;
  nz: number;
}

/** Pushes the player out of colliders it cannot step onto. Returns the box contact, if any. */
function resolveCollisions(s: PlayerState, env: PlayerEnv, p: MovementSettings): Contact | null {
  const r = p.radius;
  let contact: Contact | null = null;
  for (const c of env.circles) {
    if (c.radius <= 0 || c.top <= s.pos.y + p.stepHeight) continue;
    const dx = s.pos.x - c.x;
    const dz = s.pos.z - c.z;
    const dist = Math.hypot(dx, dz);
    const min = c.radius + r;
    if (dist < min) {
      const nx = dist > 1e-6 ? dx / dist : 1;
      const nz = dist > 1e-6 ? dz / dist : 0;
      s.pos.x = c.x + nx * min;
      s.pos.z = c.z + nz * min;
      const vn = s.vel.x * nx + s.vel.z * nz;
      if (vn < 0) {
        s.vel.x -= vn * nx;
        s.vel.z -= vn * nz;
      }
    }
  }
  for (const b of env.boxes) {
    if (s.pos.y >= b.maxY - p.stepHeight || s.pos.y + 1.2 < b.minY) continue;
    const cx = Math.max(b.minX, Math.min(s.pos.x, b.maxX));
    const cz = Math.max(b.minZ, Math.min(s.pos.z, b.maxZ));
    const dx = s.pos.x - cx;
    const dz = s.pos.z - cz;
    const dist = Math.hypot(dx, dz);
    if (dist >= r) continue;
    let nx: number;
    let nz: number;
    if (dist > 1e-6) {
      nx = dx / dist;
      nz = dz / dist;
      s.pos.x = cx + nx * r;
      s.pos.z = cz + nz * r;
    } else {
      // Center inside the box: leave through the closest face.
      const faces = [
        { d: s.pos.x - b.minX, nx: -1, nz: 0 },
        { d: b.maxX - s.pos.x, nx: 1, nz: 0 },
        { d: s.pos.z - b.minZ, nx: 0, nz: -1 },
        { d: b.maxZ - s.pos.z, nx: 0, nz: 1 },
      ].sort((a, c) => a.d - c.d);
      const f = faces[0]!;
      nx = f.nx;
      nz = f.nz;
      if (nx !== 0) s.pos.x = nx < 0 ? b.minX - r : b.maxX + r;
      else s.pos.z = nz < 0 ? b.minZ - r : b.maxZ + r;
    }
    // Snap the normal to the dominant face axis (climbing works on faces, not corners).
    if (Math.abs(nx) >= Math.abs(nz)) {
      nx = Math.sign(nx);
      nz = 0;
    } else {
      nz = Math.sign(nz);
      nx = 0;
    }
    const vn = s.vel.x * nx + s.vel.z * nz;
    if (vn < 0) {
      s.vel.x -= vn * nx;
      s.vel.z -= vn * nz;
    }
    contact = { box: b, nx, nz };
  }
  const { minX, maxX, minZ, maxZ } = env.bounds;
  s.pos.x = Math.max(minX + r, Math.min(maxX - r, s.pos.x));
  s.pos.z = Math.max(minZ + r, Math.min(maxZ - r, s.pos.z));
  return contact;
}

function waterDepth(env: PlayerEnv, s: PlayerState): number {
  return env.waterLevel - env.terrainHeight(s.pos.x, s.pos.z);
}

/**
 * Advances the player by dt seconds. Mutates `s` and returns the gameplay events of the step
 * (sound, haptics, animation triggers are driven from these).
 */
export function stepPlayer(s: PlayerState, input: PlayerInput, env: PlayerEnv, p: MovementSettings, dt: number): PlayerEvent[] {
  const events: PlayerEvent[] = [];
  const mag = Math.min(1, Math.hypot(input.moveX, input.moveZ));
  const dirX = mag > 1e-4 ? input.moveX / Math.hypot(input.moveX, input.moveZ) : 0;
  const dirZ = mag > 1e-4 ? input.moveZ / Math.hypot(input.moveX, input.moveZ) : 0;
  if (input.jumpPressed) s.jumpBuffer = p.jumpBuffer;
  else s.jumpBuffer = Math.max(0, s.jumpBuffer - dt);

  const faceMovement = () => {
    if (mag > 0.05) s.yaw = turnTowards(s.yaw, Math.atan2(dirX, dirZ), p.turnSpeed * dt);
  };

  switch (s.mode) {
    case 'climb': {
      const c = s.climb!;
      // Facing the wall (forward = -normal), the player's right is (nz, -nx).
      const tx = c.nz;
      const tz = -c.nx;
      s.vel.x = tx * input.stickX * p.climb.speed;
      s.vel.z = tz * input.stickX * p.climb.speed;
      s.vel.y = input.stickY * p.climb.speed;
      s.yaw = Math.atan2(-c.nx, -c.nz);
      s.pos.x += s.vel.x * dt;
      s.pos.z += s.vel.z * dt;
      s.pos.y += s.vel.y * dt;
      // Stay glued to the face, within its extent.
      const b = c.box;
      const r = p.radius;
      if (c.nx !== 0) {
        s.pos.x = c.nx < 0 ? b.minX - r : b.maxX + r;
        s.pos.z = Math.max(b.minZ, Math.min(b.maxZ, s.pos.z));
      } else {
        s.pos.z = c.nz < 0 ? b.minZ - r : b.maxZ + r;
        s.pos.x = Math.max(b.minX, Math.min(b.maxX, s.pos.x));
      }
      if (s.jumpBuffer > 0) {
        s.jumpBuffer = 0;
        s.vel.x = c.nx * p.climb.pushOffSpeed;
        s.vel.z = c.nz * p.climb.pushOffSpeed;
        s.vel.y = p.jumpSpeed * 0.7;
        s.mode = 'air';
        s.climb = null;
        events.push({ type: 'jump' });
        break;
      }
      if (s.pos.y >= b.maxY - 0.05) {
        // Mantle onto the top, fully inside the roof footprint.
        s.pos.y = b.maxY;
        s.pos.x = Math.max(b.minX + r, Math.min(b.maxX - r, s.pos.x - c.nx * (r * 2 + 0.05)));
        s.pos.z = Math.max(b.minZ + r, Math.min(b.maxZ - r, s.pos.z - c.nz * (r * 2 + 0.05)));
        s.vel = { x: 0, y: 0, z: 0 };
        s.mode = 'ground';
        s.climb = null;
        events.push({ type: 'mantle' });
        break;
      }
      const floor = env.terrainHeight(s.pos.x, s.pos.z);
      if (s.pos.y < floor) s.pos.y = floor;
      // Only climbing down onto the ground detaches; hanging still at the bottom keeps the grip.
      if (s.pos.y <= floor && input.stickY < 0) {
        s.mode = 'ground';
        s.climb = null;
        events.push({ type: 'land', speed: 0 });
      }
      break;
    }

    case 'swim':
    case 'dive': {
      const speed = p.swim.speed * mag;
      s.vel.x = approach(s.vel.x, dirX * speed, p.acceleration * dt);
      s.vel.z = approach(s.vel.z, dirZ * speed, p.acceleration * dt);
      faceMovement();
      const surfaceY = env.waterLevel - p.swim.floatDepth;
      if (s.mode === 'swim') {
        s.vel.y = 0;
        s.pos.y = approach(s.pos.y, surfaceY, p.swim.buoyancy * 2 * dt);
        if (input.dive) {
          s.mode = 'dive';
          events.push({ type: 'diveStart' });
        } else if (s.jumpBuffer > 0) {
          s.jumpBuffer = 0;
          s.vel.y = p.swim.jumpSpeed;
          s.mode = 'air';
          events.push({ type: 'jump' });
        }
      } else {
        s.vel.y = input.dive ? -p.swim.diveSpeed : p.swim.buoyancy;
        if (!input.dive && s.pos.y >= surfaceY) {
          s.pos.y = surfaceY;
          s.mode = 'swim';
        }
      }
      s.pos.x += s.vel.x * dt;
      s.pos.z += s.vel.z * dt;
      s.pos.y += s.vel.y * dt;
      if (s.mode === 'dive') s.pos.y = Math.min(s.pos.y, surfaceY);
      resolveCollisions(s, env, p);
      const floor = supportHeight(env, s.pos.x, s.pos.z, s.pos.y, p);
      if (s.pos.y < floor) s.pos.y = floor;
      // Hysteresis (80 %) so the player does not flicker between swimming and walking on the shore line.
      if (s.mode !== 'air' && waterDepth(env, s) < p.swim.depthToSwim * 0.8) {
        s.mode = 'ground';
        s.pos.y = floor;
        events.push({ type: 'exitWater' });
      }
      break;
    }

    case 'ground':
    case 'air':
    case 'glide': {
      const grounded = s.mode === 'ground';
      const gliding = s.mode === 'glide';
      const target = gliding ? p.glide.speed * Math.max(mag, 0.6) : (input.run ? p.runSpeed : p.walkSpeed) * mag;
      const accel = p.acceleration * (grounded ? 1 : p.airControl) * dt;
      if (gliding) {
        // The glider always moves forward; input steers.
        const fx = mag > 0.05 ? dirX : Math.sin(s.yaw);
        const fz = mag > 0.05 ? dirZ : Math.cos(s.yaw);
        s.vel.x = approach(s.vel.x, fx * target, accel * 2);
        s.vel.z = approach(s.vel.z, fz * target, accel * 2);
      } else {
        s.vel.x = approach(s.vel.x, dirX * target, accel);
        s.vel.z = approach(s.vel.z, dirZ * target, accel);
      }
      faceMovement();

      // Jump / glide toggles.
      if (s.jumpBuffer > 0) {
        if (grounded || s.airTime <= p.coyoteTime) {
          if (s.mode === 'ground' || s.mode === 'air') {
            s.jumpBuffer = 0;
            s.vel.y = p.jumpSpeed;
            s.mode = 'air';
            s.airTime = p.coyoteTime + 1;
            events.push({ type: 'jump' });
          }
        } else if (s.mode === 'air' && s.canGlide && env.canGlide !== false && s.pos.y - env.terrainHeight(s.pos.x, s.pos.z) >= p.glide.minHeight) {
          s.jumpBuffer = 0;
          s.mode = 'glide';
          events.push({ type: 'glideStart' });
        } else if (s.mode === 'glide') {
          s.jumpBuffer = 0;
          s.mode = 'air';
          events.push({ type: 'glideEnd' });
        }
      }

      const pack = env.jetpack;
      if (pack) {
        if (s.mode === 'ground') s.fuel = Math.min(pack.fuelSeconds, s.fuel + pack.rechargePerSecond * dt);
        else if (s.mode === 'glide' && input.jumpHeld && s.fuel > 0) {
          s.fuel = Math.max(0, s.fuel - dt);
          s.vel.y = approach(s.vel.y, 1.6, (pack.lift + p.gravity) * dt);
        }
      }
      if (s.mode !== 'ground') {
        s.vel.y -= p.gravity * dt;
        const minVy = s.mode === 'glide' ? -p.glide.fallSpeed : -p.maxFallSpeed;
        if (s.vel.y < minVy) s.vel.y = s.mode === 'glide' ? approach(s.vel.y, minVy, p.gravity * 2 * dt) : minVy;
      }

      const prevX = s.pos.x;
      const prevZ = s.pos.z;
      s.pos.x += s.vel.x * dt;
      s.pos.z += s.vel.z * dt;
      s.pos.y += s.vel.y * dt;
      const contact = resolveCollisions(s, env, p);

      // Climb: pushing into a climbable face.
      if (contact?.box.climbable && mag > 0.3) {
        const push = -(dirX * contact.nx + dirZ * contact.nz);
        if (push >= p.climb.attachAngle) {
          s.mode = 'climb';
          s.climb = contact;
          s.vel = { x: 0, y: 0, z: 0 };
          s.airTime = 0;
          events.push({ type: 'climbStart' });
          break;
        }
      }

      const floor = supportHeight(env, s.pos.x, s.pos.z, Math.max(s.pos.y, env.terrainHeight(prevX, prevZ)), p);
      if (s.mode === 'ground') {
        if (s.pos.y - floor > p.stepHeight) {
          s.mode = 'air'; // walked off a ledge
          s.airTime = 0;
        } else {
          s.pos.y = floor;
          s.vel.y = 0;
          s.airTime = 0;
          s.stride += Math.hypot(s.pos.x - prevX, s.pos.z - prevZ);
          if (s.stride >= STRIDE_METERS) {
            s.stride = 0;
            events.push({ type: 'step' });
          }
        }
      } else {
        s.airTime += dt;
        if (s.pos.y <= floor && s.vel.y <= 0) {
          const impact = -s.vel.y;
          if (s.mode === 'glide') events.push({ type: 'glideEnd' });
          s.pos.y = floor;
          s.vel.y = 0;
          s.mode = 'ground';
          s.airTime = 0;
          events.push({ type: impact >= p.hardLandingSpeed ? 'hardLand' : 'land', speed: impact });
        }
      }
      if (s.pos.y <= env.waterLevel - p.swim.floatDepth && waterDepth(env, s) >= p.swim.depthToSwim) {
        if (s.mode === 'glide') events.push({ type: 'glideEnd' });
        s.mode = 'swim';
        s.vel.y = 0;
        events.push({ type: 'enterWater' });
      }
      break;
    }
  }
  return events;
}

/** Horizontal speed, used to pick walk/run animations. */
export function groundSpeed(s: PlayerState): number {
  return Math.hypot(s.vel.x, s.vel.z);
}
