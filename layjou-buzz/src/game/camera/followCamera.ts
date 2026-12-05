import type { CameraSettings } from '../../data/schemas';
import type { BoxCollider, Vec3 } from '../player/controller';

export interface CameraEnv {
  terrainHeight(x: number, z: number): number;
  boxes: readonly BoxCollider[];
}

export interface OrbitState {
  /** Azimuth: the camera sits behind the target and looks along (sin yaw, 0, cos yaw). */
  yaw: number;
  /** Elevation angle above the horizon, radians. */
  pitch: number;
  /** Desired (zoom) distance. */
  distance: number;
  /** Smoothed distance actually used after collision. */
  current: number;
}

export function createOrbit(c: CameraSettings, yaw = 0): OrbitState {
  return { yaw, pitch: Math.PI / 2 - c.beta, distance: c.radius, current: c.radius };
}

export function applyLook(o: OrbitState, c: CameraSettings, dYaw: number, dPitch: number, dZoom = 0): void {
  o.yaw = Math.atan2(Math.sin(o.yaw + dYaw), Math.cos(o.yaw + dYaw));
  o.pitch = Math.max(c.pitchMin, Math.min(c.pitchMax, o.pitch + dPitch));
  o.distance = Math.max(c.minRadius, Math.min(c.maxRadius, o.distance + dZoom));
}

/** Ray/box slab test: entry distance along the unit direction, or Infinity. */
export function rayBox(o: Vec3, d: Vec3, b: BoxCollider, maxT: number): number {
  let tmin = 0;
  let tmax = maxT;
  const axes: Array<[number, number, number, number]> = [
    [o.x, d.x, b.minX, b.maxX],
    [o.y, d.y, b.minY, b.maxY],
    [o.z, d.z, b.minZ, b.maxZ],
  ];
  for (const [oo, dd, lo, hi] of axes) {
    if (Math.abs(dd) < 1e-8) {
      if (oo < lo || oo > hi) return Infinity;
    } else {
      let t1 = (lo - oo) / dd;
      let t2 = (hi - oo) / dd;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return Infinity;
    }
  }
  return tmin;
}

/** Unit vector from the target toward the camera (the arm stops at `armMin`: see viewTarget). */
export function armDirection(o: OrbitState, armMin = -Infinity): Vec3 {
  const p = Math.max(o.pitch, armMin);
  return {
    x: -Math.sin(o.yaw) * Math.cos(p),
    y: Math.sin(p),
    z: -Math.cos(o.yaw) * Math.cos(p),
  };
}

/**
 * The point the camera looks at: the target, or, when the view goes below the lowest arm angle (looking up
 * at the sky), a point ahead of the camera at the same distance, raised to the view angle.
 */
export function viewTarget(cam: Vec3, target: Vec3, o: OrbitState, c: CameraSettings): Vec3 {
  if (o.pitch >= c.armPitchMin) return target;
  const d = Math.hypot(target.x - cam.x, target.y - cam.y, target.z - cam.z) || 1;
  const cp = Math.cos(o.pitch);
  return { x: cam.x + Math.sin(o.yaw) * cp * d, y: cam.y - Math.sin(o.pitch) * d, z: cam.z + Math.cos(o.yaw) * cp * d };
}

/**
 * Spring-arm collision: the longest unobstructed distance (<= desired) from the target
 * toward the camera, against the terrain height field and box colliders.
 */
export function clearDistance(target: Vec3, o: OrbitState, c: CameraSettings, env: CameraEnv): number {
  const dir = armDirection(o, c.armPitchMin);
  let max = o.distance;
  const steps = 24;
  for (let i = 1; i <= steps; i++) {
    const t = (o.distance * i) / steps;
    const x = target.x + dir.x * t;
    const y = target.y + dir.y * t;
    const z = target.z + dir.z * t;
    if (y < env.terrainHeight(x, z) + c.groundClearance) {
      max = (o.distance * (i - 1)) / steps;
      break;
    }
  }
  for (const b of env.boxes) {
    // Ignore boxes containing the target (e.g. while standing on a roof).
    if (target.x > b.minX && target.x < b.maxX && target.z > b.minZ && target.z < b.maxZ && target.y > b.minY && target.y < b.maxY) continue;
    const hit = rayBox(target, dir, b, max);
    if (hit < max) max = hit - 0.2;
  }
  return Math.max(0.5, max);
}

/** Smooths the arm length (snaps in, eases out) and returns the camera position. */
export function updateOrbit(target: Vec3, o: OrbitState, c: CameraSettings, env: CameraEnv, dt: number): Vec3 {
  const clear = clearDistance(target, o, c, env);
  if (clear < o.current) o.current = clear;
  else o.current += (clear - o.current) * (1 - Math.exp(-c.zoomSharpness * dt));
  const dir = armDirection(o, c.armPitchMin);
  return { x: target.x + dir.x * o.current, y: target.y + dir.y * o.current, z: target.z + dir.z * o.current };
}

/**
 * Camera-relative stick -> world direction on the ground plane (stickY = forward, stickX = right).
 * Right-handed, +Y up: right = forward x up = (-cos yaw, 0, sin yaw).
 */
export function cameraRelative(yaw: number, stickX: number, stickY: number): { x: number; z: number } {
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  return { x: fx * stickY - fz * stickX, z: fz * stickY + fx * stickX };
}
