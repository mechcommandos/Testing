import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { createPlayer, NO_INPUT, stepPlayer, type PlayerEnv, type PlayerInput, type PlayerState, type PlayerEventType } from '../../src/game/player/controller';
import { animationKey, resolveClips } from '../../src/game/player/animation';

const p = loadGameData().engine.movement;
const DT = 1 / 60;

function flatEnv(over: Partial<PlayerEnv> = {}): PlayerEnv {
  return {
    terrainHeight: () => 0,
    waterLevel: -10,
    bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 },
    circles: [],
    boxes: [],
    ...over,
  };
}

function run(s: PlayerState, env: PlayerEnv, input: Partial<PlayerInput>, seconds: number): PlayerEventType[] {
  const events: PlayerEventType[] = [];
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    const inp = { ...NO_INPUT, ...input, jumpPressed: i === 0 ? !!input.jumpPressed : false };
    events.push(...stepPlayer(s, inp, env, p, DT).map((e) => e.type));
  }
  return events;
}

describe('player controller', () => {
  it('walks at walk speed, runs at run speed, and faces its movement', () => {
    const s = createPlayer({ x: 0, y: 0, z: 0 });
    run(s, flatEnv(), { moveX: 1 }, 1);
    expect(s.vel.x).toBeCloseTo(p.walkSpeed, 3);
    expect(s.yaw).toBeCloseTo(Math.PI / 2, 2); // +X = atan2(1, 0)
    run(s, flatEnv(), { moveX: 1, run: true }, 1);
    expect(s.vel.x).toBeCloseTo(p.runSpeed, 3);
    expect(animationKey(s, p)).toBe('run');
  });

  it('jumps to the height given by v^2 / 2g and lands', () => {
    const s = createPlayer({ x: 0, y: 0, z: 0 });
    let peak = 0;
    const events: PlayerEventType[] = [];
    events.push(...stepPlayer(s, { ...NO_INPUT, jumpPressed: true }, flatEnv(), p, DT).map((e) => e.type));
    for (let i = 0; i < 120; i++) {
      events.push(...stepPlayer(s, NO_INPUT, flatEnv(), p, DT).map((e) => e.type));
      peak = Math.max(peak, s.pos.y);
    }
    expect(peak).toBeCloseTo((p.jumpSpeed * p.jumpSpeed) / (2 * p.gravity), 0);
    expect(events).toContain('jump');
    expect(events).toContain('land');
    expect(s.mode).toBe('ground');
  });

  it('buffers a jump pressed just before landing', () => {
    const s = createPlayer({ x: 0, y: 0.05, z: 0 });
    s.mode = 'air';
    s.airTime = 1; // past coyote time: the press can only be buffered
    s.vel.y = -3;
    const ev = stepPlayer(s, { ...NO_INPUT, jumpPressed: true }, flatEnv(), p, DT).map((e) => e.type);
    expect(ev).toContain('land');
    const ev2 = stepPlayer(s, NO_INPUT, flatEnv(), p, DT).map((e) => e.type);
    expect(ev2).toContain('jump');
  });

  it('glides with a capped fall speed after a second jump press in the air', () => {
    const s = createPlayer({ x: 0, y: 10, z: 0 });
    s.mode = 'air';
    s.airTime = 1;
    const ev = run(s, flatEnv(), { jumpPressed: true }, 1.5);
    expect(ev).toContain('glideStart');
    expect(s.mode).toBe('glide');
    expect(s.vel.y).toBeGreaterThanOrEqual(-p.glide.fallSpeed - 1e-6);
    expect(Math.hypot(s.vel.x, s.vel.z)).toBeGreaterThan(p.walkSpeed);
  });

  it('cannot glide right above the ground', () => {
    const s = createPlayer({ x: 0, y: 0.2, z: 0 });
    s.mode = 'air';
    s.airTime = 1;
    s.vel.y = 0.5;
    expect(run(s, flatEnv(), { jumpPressed: true }, DT)).not.toContain('glideStart');
  });

  it('swims at the surface in deep water, dives and resurfaces', () => {
    const env = flatEnv({ terrainHeight: () => -3, waterLevel: 0 });
    const s = createPlayer({ x: 0, y: -3, z: 0 });
    const ev = run(s, env, {}, 1);
    expect(ev).toContain('enterWater');
    expect(s.mode).toBe('swim');
    expect(s.pos.y).toBeCloseTo(-p.swim.floatDepth, 1);
    run(s, env, { dive: true }, 0.5);
    expect(s.mode).toBe('dive');
    expect(s.pos.y).toBeLessThan(-p.swim.floatDepth - 0.5);
    run(s, env, {}, 3);
    expect(s.mode).toBe('swim');
  });

  it('walks out of the water onto the shore', () => {
    // Shore rises with x: deep at x < 0, dry at x > 4.
    const env = flatEnv({ terrainHeight: (x) => Math.min(0.5, -2 + x * 0.5), waterLevel: 0 });
    const s = createPlayer({ x: -2, y: -0.55, z: 0 });
    s.mode = 'swim';
    const ev = run(s, env, { moveX: 1 }, 4);
    expect(ev).toContain('exitWater');
    expect(s.mode).toBe('ground');
  });

  it('is pushed out of round obstacles and steps onto low ones', () => {
    const tall = flatEnv({ circles: [{ x: 2, z: 0, radius: 0.5, top: 2 }] });
    const s = createPlayer({ x: 0, y: 0, z: 0 });
    run(s, tall, { moveX: 1 }, 2);
    expect(s.pos.x).toBeLessThanOrEqual(2 - 0.5 - p.radius + 1e-6);
    const low = flatEnv({ circles: [{ x: 2, z: 0, radius: 0.5, top: p.stepHeight * 0.5 }] });
    const t = createPlayer({ x: 0, y: 0, z: 0 });
    run(t, low, { moveX: 1 }, 0.9);
    expect(t.pos.x).toBeGreaterThan(1.5);
  });

  it('stays inside the zone bounds', () => {
    const s = createPlayer({ x: 0, y: 0, z: 0 });
    run(s, flatEnv({ bounds: { minX: -3, maxX: 3, minZ: -3, maxZ: 3 } }), { moveX: 1, run: true }, 3);
    expect(s.pos.x).toBeCloseTo(3 - p.radius, 5);
  });

  it('climbs a climbable box, then mantles onto the top', () => {
    const box = { id: 'wall', minX: 2, maxX: 4, minZ: -2, maxZ: 2, minY: 0, maxY: 2.5, climbable: true };
    const env = flatEnv({ boxes: [box] });
    const s = createPlayer({ x: 0, y: 0, z: 0 });
    const ev = run(s, env, { moveX: 1, stickY: 1 }, 1.2);
    expect(ev).toContain('climbStart');
    expect(s.mode).toBe('climb');
    expect(animationKey(s, p)).toBe('climb');
    const ev2 = run(s, env, { stickY: 1 }, 3); // climbing only needs the stick
    expect(ev2).toContain('mantle');
    expect(s.mode).toBe('ground');
    expect(s.pos.y).toBeCloseTo(2.5, 5);
    expect(s.pos.x).toBeGreaterThan(2 + p.radius - 1e-6);
  });

  it('moves sideways along the wall with the horizontal stick only', () => {
    const box = { id: 'wall', minX: 2, maxX: 4, minZ: -2, maxZ: 2, minY: 0, maxY: 5, climbable: true };
    const s = createPlayer({ x: 0, y: 0, z: 0 });
    run(s, flatEnv({ boxes: [box] }), { moveX: 1 }, 1.2);
    expect(s.mode).toBe('climb');
    const y0 = s.pos.y;
    run(s, flatEnv({ boxes: [box] }), { stickX: 1 }, 0.5);
    expect(s.pos.y).toBeCloseTo(y0, 5);
    expect(s.pos.z).toBeGreaterThan(0); // right-handed: facing +X, the right hand side is +Z
  });

  it('does not climb a box that is not climbable', () => {
    const env = flatEnv({ boxes: [{ id: 'b', minX: 2, maxX: 4, minZ: -2, maxZ: 2, minY: 0, maxY: 2.5, climbable: false }] });
    const s = createPlayer({ x: 0, y: 0, z: 0 });
    expect(run(s, env, { moveX: 1 }, 2)).not.toContain('climbStart');
    expect(s.pos.x).toBeCloseTo(2 - p.radius, 5);
  });

  it('pushes off a wall when jumping while climbing', () => {
    const box = { id: 'wall', minX: 2, maxX: 4, minZ: -2, maxZ: 2, minY: 0, maxY: 5, climbable: true };
    const s = createPlayer({ x: 0, y: 0, z: 0 });
    run(s, flatEnv({ boxes: [box] }), { moveX: 1, stickY: 1 }, 1);
    expect(s.mode).toBe('climb');
    run(s, flatEnv({ boxes: [box] }), { jumpPressed: true }, DT);
    expect(s.mode).toBe('air');
    expect(s.vel.x).toBeLessThan(0);
  });

  it('reports a hard landing after a long fall', () => {
    const s = createPlayer({ x: 0, y: 20, z: 0 });
    s.mode = 'air';
    expect(run(s, flatEnv(), {}, 3)).toContain('hardLand');
  });
});

describe('animation clips', () => {
  it('falls back to the next candidate and reports missing clips', () => {
    const map = loadGameData().engine.player.animationMap;
    const { clips, missing } = resolveClips(map, new Set(['idle', 'walk', 'run', 'jump', 'glide', 'swim', 'fish', 'cook']));
    expect(clips.get('climb')).toBe('walk');
    expect(clips.get('dive')).toBe('swim');
    expect(clips.get('fall')).toBe('jump');
    expect(missing.sort()).toEqual(['climb', 'dive', 'fall']);
  });
});
