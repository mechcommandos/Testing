import { describe, expect, it } from 'vitest';
import { ACTION_SECONDS, actionPose, squashAt } from '../../src/game/player/actionPose';
import { recenterYaw } from '../../src/game/camera/followCamera';
import { createGoal, rayToSurface, steer, tappedTarget } from '../../src/game/input/tapMove';
import { BALL_RULES, stepBall, type Ball } from '../../src/game/toys/ball';
import { shadowPixels, shadowScale } from '../../src/game/world/blobShadow';
import { defaultSettings, migrateSettings } from '../../src/core/settings';

describe('gestures (0.17)', () => {
  it('every gesture starts and ends at rest', () => {
    for (const kind of Object.keys(ACTION_SECONDS) as Array<keyof typeof ACTION_SECONDS>) {
      for (const t of [0, 1]) {
        const f = actionPose(kind, t);
        const all = [...f.pose.armLeft, ...f.pose.armRight, ...f.pose.legLeft, ...f.pose.legRight, ...f.pose.head, f.pitch, f.lift];
        for (const v of all) expect(Math.abs(v)).toBeLessThan(0.21);
      }
    }
  });
  it('picking up bends the body and reaches down; cheering lifts both arms', () => {
    const pick = actionPose('pickup', 0.5);
    expect(pick.pitch).toBeGreaterThan(0.6);
    expect(pick.pose.armLeft[0]).toBeGreaterThan(1);
    const cheer = actionPose('cheer', 0.4);
    expect(cheer.pose.armLeft[0]).toBeGreaterThan(2.5);
    expect(cheer.pose.armRight[0]).toBeGreaterThan(2.5);
    expect(cheer.lift).toBeGreaterThan(0);
  });
  it('the landing squash fades out', () => {
    expect(squashAt(0.2, 0)).toBeCloseTo(0.2);
    expect(Math.abs(squashAt(0.2, 0.6))).toBeLessThan(0.002);
  });
});

describe('automatic camera', () => {
  it('turns toward the walking direction, by the shortest way', () => {
    expect(recenterYaw(0, 1, 0.1)).toBeGreaterThan(0);
    expect(recenterYaw(0, -1, 0.1)).toBeLessThan(0);
    expect(recenterYaw(3, -3, 0.1)).toBeGreaterThan(3); // across the ±π seam
  });
  it('never overshoots and settles', () => {
    let yaw = 0;
    for (let i = 0; i < 600; i++) yaw = recenterYaw(yaw, 1.2, 1 / 60);
    expect(yaw).toBeGreaterThan(1.1);
    expect(yaw).toBeLessThanOrEqual(1.2);
  });
  it('leaves the view alone when walking toward the camera', () => {
    expect(recenterYaw(0, Math.PI, 0.1)).toBe(0);
    expect(recenterYaw(0, 2.6, 0.1)).toBe(0);
  });
});

describe('tap to walk', () => {
  it('walks to the goal, runs when far, and arrives', () => {
    const goal = createGoal(10, 0, null, 0.35);
    const first = steer(goal, { x: 0, z: 0 }, 0.016);
    expect(first).toMatchObject({ state: 'moving', x: 1, z: 0, run: true });
    expect(steer(goal, { x: 8, z: 0 }, 0.016)).toMatchObject({ state: 'moving', run: false });
    expect(steer(goal, { x: 9.8, z: 0 }, 0.016).state).toBe('arrived');
  });
  it('gives up when blocked', () => {
    const goal = createGoal(10, 0, null, 0.35);
    let last = steer(goal, { x: 0, z: 0 }, 0.1);
    for (let i = 0; i < 20 && last.state === 'moving'; i++) last = steer(goal, { x: 0, z: 0 }, 0.1);
    expect(last.state).toBe('gaveUp');
  });
  it('finds where a camera ray meets the ground', () => {
    const hit = rayToSurface({ x: 0, y: 10, z: 0 }, { x: 0, y: -Math.SQRT1_2, z: Math.SQRT1_2 }, () => 2)!;
    expect(hit.z).toBeCloseTo(8, 1);
    expect(hit.y).toBe(2);
    expect(rayToSurface({ x: 0, y: 10, z: 0 }, { x: 0, y: 0.2, z: 0.98 }, () => 0)).toBeNull();
  });
  it('a tap near something usable picks it', () => {
    const targets = [
      { id: 'a', x: 0, z: 0, radius: 0, enabled: true },
      { id: 'b', x: 3, z: 0, radius: 1, enabled: true },
      { id: 'c', x: 0.2, z: 0, radius: 0, enabled: false },
    ];
    expect(tappedTarget(targets, 0.5, 0, 1)?.id).toBe('a');
    expect(tappedTarget(targets, 4.5, 0, 1)?.id).toBe('b');
    expect(tappedTarget(targets, 10, 10, 1)).toBeNull();
  });
});

describe('the toy ball', () => {
  const world = { ground: () => 0, waterLevel: -5, half: 30 };
  const rest = (): Ball => ({ x: 0.5, y: BALL_RULES.radius, z: 0, vx: 0, vy: 0, vz: 0, roll: 0, heading: 0 });
  it('is kicked away from the player and comes to rest', () => {
    const b = rest();
    const events = stepBall(b, 1 / 60, world, { x: 0, y: 0, z: 0, speed: 4 });
    expect(events).toContain('kick');
    expect(b.vx).toBeGreaterThan(2);
    expect(b.vy).toBeGreaterThan(0);
    let bounces = 0;
    for (let i = 0; i < 60 * 12; i++) bounces += stepBall(b, 1 / 60, world, { x: 0, y: 0, z: 0, speed: 0 }).filter((e) => e === 'bounce').length;
    expect(bounces).toBeGreaterThan(0);
    expect(b.x).toBeGreaterThan(2);
    expect(Math.hypot(b.vx, b.vz)).toBeLessThan(0.2);
    expect(b.y).toBeCloseTo(BALL_RULES.radius, 2);
  });
  it('stays still when nobody touches it, floats on water and stays on the island', () => {
    const b = rest();
    for (let i = 0; i < 60; i++) expect(stepBall(b, 1 / 60, world, { x: 9, y: 0, z: 9, speed: 3 })).toEqual([]);
    expect(b.x).toBe(0.5);
    const sea = { ground: () => -3, waterLevel: 0, half: 4 };
    const f: Ball = { x: 0, y: 2, z: 0, vx: 9, vy: 0, vz: 0, roll: 0, heading: 0 };
    for (let i = 0; i < 60 * 5; i++) stepBall(f, 1 / 60, sea, { x: 50, y: 0, z: 50, speed: 0 });
    expect(f.y).toBeGreaterThan(-0.1);
    expect(Math.abs(f.x)).toBeLessThanOrEqual(4);
  });
  it('does not "bounce" at rest on a slow frame (1.7: it made a sound on every long frame)', () => {
    const b = rest();
    for (const dt of [0.1, 0.2, 0.25]) expect(stepBall(b, dt, world, { x: 9, y: 0, z: 9, speed: 0 })).toEqual([]);
    expect(b.y).toBeCloseTo(BALL_RULES.radius, 5);
  });
});

describe('round shadows', () => {
  it('are opaque in the middle, clear at the rim, and shrink with height', () => {
    const px = shadowPixels(16, 0.5);
    expect(px[(8 * 16 + 8) * 4 + 3]).toBeGreaterThan(100);
    expect(px[3]).toBe(0);
    expect(shadowScale(0)).toBe(1);
    expect(shadowScale(2)).toBeLessThan(shadowScale(0.5));
    expect(shadowScale(50)).toBe(0.45);
  });
});

describe('settings v6', () => {
  it('older settings gain the comfort options', () => {
    const fallback = defaultSettings('fr', true);
    const { autoCamera: _a, tapToMove: _t, leftHanded: _l, bigButtons: _b, ...v5 } = { ...fallback, version: 5, musicVolume: 0.3 };
    const s = migrateSettings(v5, fallback);
    expect(s).toMatchObject({ version: 7, musicVolume: 0.3, autoCamera: true, tapToMove: true, leftHanded: false, bigButtons: false, reduceMotion: false, playBreak: 0 });
    // A game saved by 1.8 (version 6) gets the two new options off.
    const { reduceMotion: _m, playBreak: _p, ...v6 } = { ...fallback, version: 6, musicVolume: 0.4 };
    expect(migrateSettings(v6, fallback)).toMatchObject({ version: 7, musicVolume: 0.4, reduceMotion: false, playBreak: 0 });
  });
});
