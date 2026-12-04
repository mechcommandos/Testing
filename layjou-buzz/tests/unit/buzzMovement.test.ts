import { describe, expect, it } from 'vitest';
import engineJson from '../../src/data/engine.json';
import buzzEngineJson from '../../src/data/game/buzz-engine.json';
import { EngineSettings } from '../../src/data/schemas';
import { BuzzEngine } from '../../src/data/buzzSchemas';
import { jumpProfile, movementFor } from '../../src/buzz/movement';
import { createPlayer, NO_INPUT, stepPlayer, type PlayerEnv } from '../../src/game/player/controller';

const base = EngineSettings.parse(engineJson).movement;
const buzz = BuzzEngine.parse(buzzEngineJson);
const flat: PlayerEnv = { terrainHeight: () => 0, waterLevel: -10, bounds: { minX: -12, maxX: 12, minZ: -12, maxZ: 12 }, circles: [], boxes: [] };

function simulatedApex(m: ReturnType<typeof movementFor>, env: PlayerEnv = flat): { apex: number; air: number } {
  const s = createPlayer({ x: 0, y: 0, z: 0 });
  stepPlayer(s, { ...NO_INPUT, jumpPressed: true, jumpHeld: true }, env, m, 1 / 60);
  let apex = 0;
  let t = 1 / 60;
  while (s.mode !== 'ground' && t < 10) {
    stepPlayer(s, NO_INPUT, env, m, 1 / 60);
    apex = Math.max(apex, s.pos.y);
    t += 1 / 60;
  }
  return { apex, air: t };
}

describe('planet gravity', () => {
  it('has physics for every planet of the universe', () => {
    for (const id of ['planet_pastelia', 'planet_cristallis', 'planet_aquarion', 'planet_nebuleuse', 'planet_ferraille', 'planet_playora']) {
      expect(buzz.planets[id], id).toBeDefined();
    }
  });

  it('jumps higher and floats longer under low gravity (Nébuleuse) than at World gravity', () => {
    const world = movementFor(base, { gravity: 1, jumpScale: 1 });
    const nebula = movementFor(base, buzz.planets.planet_nebuleuse!);
    const w = jumpProfile(world);
    const n = jumpProfile(nebula);
    expect(n.height / w.height).toBeCloseTo(0.95 ** 2 / Math.sqrt(0.45), 2);
    expect(n.airTime).toBeGreaterThan(w.airTime * 1.3);
    const sw = simulatedApex(world);
    const sn = simulatedApex(nebula);
    expect(sw.apex).toBeCloseTo(w.height, 0);
    expect(sn.apex).toBeGreaterThan(sw.apex * 1.2);
    expect(sn.air).toBeGreaterThan(sw.air * 1.3);
  });

  it('lifts the glider while jump is held, until the pack is empty, then refills on the ground', () => {
    const m = movementFor(base, buzz.planets.planet_pastelia!);
    const env: PlayerEnv = { ...flat, jetpack: buzz.jetpack };
    const s = createPlayer({ x: 0, y: 0, z: 0 });
    for (let i = 0; i < 120; i++) stepPlayer(s, NO_INPUT, env, m, 1 / 60); // refuel on the ground
    expect(s.fuel).toBeCloseTo(buzz.jetpack.fuelSeconds);
    stepPlayer(s, { ...NO_INPUT, jumpPressed: true }, env, m, 1 / 60);
    for (let i = 0; i < 20; i++) stepPlayer(s, NO_INPUT, env, m, 1 / 60);
    stepPlayer(s, { ...NO_INPUT, jumpPressed: true }, env, m, 1 / 60);
    expect(s.mode).toBe('glide');
    const y0 = s.pos.y;
    for (let i = 0; i < 30; i++) stepPlayer(s, { ...NO_INPUT, jumpHeld: true }, env, m, 1 / 60);
    expect(s.pos.y).toBeGreaterThan(y0);
    for (let i = 0; i < 120; i++) stepPlayer(s, { ...NO_INPUT, jumpHeld: true }, env, m, 1 / 60);
    expect(s.fuel).toBe(0);
  });
});
