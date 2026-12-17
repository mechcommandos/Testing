import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { applyLook, armDirection, cameraRelative, clearDistance, createOrbit, lookDirection, rayBox, updateOrbit } from '../../src/game/camera/followCamera';
import { Bindings, clampUnit, deadzone } from '../../src/game/input/bindings';
import { defaultSettings, migrateSettings } from '../../src/core/settings';
import { keyLabel } from '../../src/ui/settingsPanel';

const data = loadGameData();
const cam = data.engine.camera;
const flat = { terrainHeight: () => 0, boxes: [] };

describe('follow camera', () => {
  it('stays at the desired distance with nothing in the way', () => {
    const o = createOrbit(cam);
    expect(clearDistance({ x: 0, y: 1, z: 0 }, o, cam, flat)).toBeCloseTo(cam.radius);
  });

  it('pulls in when a hill is between the player and the camera', () => {
    const o = createOrbit(cam, 0); // camera behind, at -Z
    const hill = { terrainHeight: (_x: number, z: number) => (z < -2 ? 10 : 0), boxes: [] };
    expect(clearDistance({ x: 0, y: 1, z: 0 }, o, cam, hill)).toBeLessThan(3);
  });

  it('pulls in in front of a wall', () => {
    const o = createOrbit(cam, 0);
    const wall = { id: 'w', minX: -5, maxX: 5, minZ: -3, maxZ: -2.5, minY: 0, maxY: 10, climbable: false };
    const d = clearDistance({ x: 0, y: 1, z: 0 }, o, cam, { terrainHeight: () => 0, boxes: [wall] });
    expect(d).toBeLessThan(3);
    const pos = updateOrbit({ x: 0, y: 1, z: 0 }, o, cam, { terrainHeight: () => 0, boxes: [wall] }, 1 / 60);
    expect(pos.z).toBeGreaterThan(-2.5);
  });

  it('clamps pitch and zoom to the data limits', () => {
    const o = createOrbit(cam);
    applyLook(o, cam, 0, 10, 100);
    expect(o.pitch).toBe(cam.pitchMax);
    expect(o.distance).toBe(cam.maxRadius);
    applyLook(o, cam, 0, -10, -100);
    expect(o.pitch).toBe(cam.pitchMin);
    expect(o.distance).toBe(cam.minRadius);
  });

  it('looks up to the sky without sinking the camera into the ground', () => {
    const o = createOrbit(cam);
    applyLook(o, cam, 0, -10);
    expect(o.pitch).toBeLessThan(-1);
    const flat = { terrainHeight: () => 0, boxes: [] };
    const pos = updateOrbit({ x: 0, y: 1, z: 0 }, o, cam, flat, 1 / 60);
    expect(pos.y).toBeGreaterThan(1);
    expect(lookDirection(o).y).toBeGreaterThan(0.8);
    // Above the floor the camera still looks straight at the character.
    const p = createOrbit(cam);
    const d = armDirection(p, cam.armPitchMin);
    const l = lookDirection(p);
    expect(l.x).toBeCloseTo(-d.x);
    expect(l.y).toBeCloseTo(-d.y);
  });

  it('maps the stick relative to the camera (forward = view direction, right = screen right)', () => {
    const f = cameraRelative(0, 0, 1);
    expect(f.x).toBeCloseTo(0);
    expect(f.z).toBeCloseTo(1);
    const r = cameraRelative(0, 1, 0);
    expect(r.x).toBeCloseTo(-1); // right-handed, looking along +Z: screen right is -X
    expect(r.z).toBeCloseTo(0);
  });

  it('ray/box slab test', () => {
    const b = { id: 'b', minX: 1, maxX: 2, minZ: -1, maxZ: 1, minY: -1, maxY: 1, climbable: false };
    expect(rayBox({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, b, 10)).toBeCloseTo(1);
    expect(rayBox({ x: 0, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }, b, 10)).toBe(Infinity);
  });
});

describe('input bindings', () => {
  it('maps physical keys (WASD = ZQSD on AZERTY)', () => {
    const b = new Bindings(data.controls);
    expect(b.actionsForKey('KeyW')).toEqual(['moveForward']);
    expect(b.actionsForKey('KeyA')).toEqual(['moveLeft']);
  });

  it('rebinding steals the key from the other action and is saved as an override', () => {
    const b = new Bindings(data.controls);
    const stolen = b.rebind('jump', 'KeyE');
    expect(stolen).toEqual(['interact']);
    expect(b.actionsForKey('KeyE')).toEqual(['jump']);
    expect(b.keysFor('interact')).not.toContain('KeyE');
    const restored = new Bindings(data.controls, b.overrides());
    expect(restored.actionsForKey('KeyE')).toEqual(['jump']);
    restored.reset();
    expect(restored.overrides()).toEqual({});
  });

  it('applies a rescaled radial dead zone and clamps diagonals', () => {
    expect(deadzone(0.1, 0.1, 0.18)).toEqual({ x: 0, y: 0 });
    const full = deadzone(1, 0, 0.18);
    expect(full.x).toBeCloseTo(1);
    const d = clampUnit(1, 1);
    expect(Math.hypot(d.x, d.y)).toBeCloseTo(1);
  });

  it('labels keys readably', () => {
    expect(keyLabel('KeyW')).toBe('W');
    expect(keyLabel('KeyW', new Map([['KeyW', 'z']]))).toBe('Z');
    expect(keyLabel('Space')).toBe('␣');
  });
});

describe('settings', () => {
  it('migrates partial or invalid stored settings', () => {
    const d = defaultSettings('fr', true);
    expect(migrateSettings(null, d)).toEqual(d);
    expect(migrateSettings({ textScale: 1.4 }, d).textScale).toBe(1.4);
    expect(migrateSettings({ textScale: 99 }, d)).toEqual(d);
    // v1 (step 2) -> v2 -> v3 keeps the player's choices, adds the volumes, then automatic quality.
    const v1 = { version: 1, lang: 'en', textScale: 1.2, invertY: true, lookSensitivity: 1.5, haptics: false, showDebug: true, keys: { jump: ['KeyJ'] } };
    expect(migrateSettings(v1, d)).toEqual({ ...v1, version: 7, autoCamera: true, tapToMove: true, leftHanded: false, bigButtons: false, reduceMotion: false, playBreak: 0, musicVolume: d.musicVolume, sfxVolume: d.sfxVolume, quality: 'auto', readDialogues: true, ambienceVolume: 0.8, fpsCap: 60, colorVision: 'off' });
    const v2 = { ...v1, version: 2, musicVolume: 0.2, sfxVolume: 0.3 };
    expect(migrateSettings(v2, d)).toEqual({ ...v2, version: 7, autoCamera: true, tapToMove: true, leftHanded: false, bigButtons: false, reduceMotion: false, playBreak: 0, quality: 'auto', readDialogues: true, ambienceVolume: 0.8, fpsCap: 60, colorVision: 'off' });
  });
});
