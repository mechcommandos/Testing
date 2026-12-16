import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { AnimationGroup } from '@babylonjs/core/Animations/animationGroup';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Scene } from '@babylonjs/core/scene';
import { describe, expect, it } from 'vitest';
import engineJson from '../../src/data/engine.json';
import buzzEngineJson from '../../src/data/game/buzz-engine.json';
import { addDerivedClips, limbAngles } from '../../src/buzz/derivedClips';
import { BuzzEngine } from '../../src/data/buzzSchemas';
import { EngineSettings } from '../../src/data/schemas';
import { resolveClips } from '../../src/game/player/animation';
import type { CharacterRig } from '../../src/game/player/rig';

const clips = BuzzEngine.parse(buzzEngineJson).derivedClips;
const map = EngineSettings.parse(engineJson).player.animationMap;
const LIMBS = ['arm-left', 'arm-right', 'head', 'leg-left', 'leg-right'] as const;

/** The pipeline rig as the loader builds it: a root, a body, five limbs named after the model. */
function rig(scene: Scene, own: string[] = []): CharacterRig {
  const root = new TransformNode('player', scene);
  const body = new TransformNode('skin-berry-body', scene);
  body.parent = root;
  for (const limb of LIMBS) new TransformNode(`skin-berry-${limb}`, scene).parent = body;
  return { root, animations: new Map(own.map((name) => [name, new AnimationGroup(name, scene)])) } as unknown as CharacterRig;
}

describe('clips written at load (D41)', () => {
  it('the fall closes on itself, arms mirrored and raised, legs in turn', () => {
    const fall = clips.fall;
    for (const limb of Object.values(fall.limbs)) {
      const start = limbAngles(limb, 0, fall.seconds);
      const end = limbAngles(limb, fall.seconds, fall.seconds);
      for (let i = 0; i < 3; i++) expect(end[i]).toBeCloseTo(start[i]!, 6);
    }
    const left = fall.limbs['arm-left']!;
    const right = fall.limbs['arm-right']!;
    for (const t of [0, 0.13, 0.4, 0.71]) {
      const l = limbAngles(left, t, fall.seconds);
      const r = limbAngles(right, t, fall.seconds);
      expect(r[2]).toBeCloseTo(-l[2], 6);
      // Past the horizontal (the glide clip of the models holds the arms at 58 to 68 degrees).
      expect(Math.abs(l[2])).toBeGreaterThan(95);
    }
    const quarter = fall.seconds / fall.limbs['leg-left']!.cycles / 4;
    expect(limbAngles(fall.limbs['leg-left']!, quarter, fall.seconds)[0]).toBeGreaterThan(limbAngles(fall.limbs['leg-right']!, quarter, fall.seconds)[0]);
  });

  it('adds the clip to a rig that lacks it, on the limbs of that rig, and the player then falls with it', () => {
    const scene = new Scene(new NullEngine());
    const r = rig(scene, ['idle', 'walk', 'run', 'jump', 'glide', 'swim']);
    expect(resolveClips(map, new Set(r.animations.keys())).clips.get('fall')).toBe('jump');
    expect(addDerivedClips(r, clips, scene)).toEqual(['fall']);
    const fall = r.animations.get('fall')!;
    expect(fall.targetedAnimations.map((t) => (t.target as TransformNode).name).sort()).toEqual(LIMBS.map((l) => `skin-berry-${l}`).sort());
    for (const t of fall.targetedAnimations) {
      expect(t.animation.targetProperty).toBe('rotationQuaternion');
      expect(t.animation.enableBlending).toBe(true);
      const keys = t.animation.getKeys();
      expect(keys.length).toBeGreaterThan(10);
      expect(keys.at(-1)!.frame / t.animation.framePerSecond).toBeCloseTo(clips.fall.seconds, 5);
    }
    const resolved = resolveClips(map, new Set(r.animations.keys()));
    expect(resolved.clips.get('fall')).toBe('fall');
    expect(resolved.missing).not.toContain('fall');
    // Asked twice: nothing more is added.
    expect(addDerivedClips(r, clips, scene)).toEqual([]);
    scene.dispose();
  });

  it('never replaces a clip the model brings', () => {
    const scene = new Scene(new NullEngine());
    const r = rig(scene, ['idle', 'jump', 'fall']);
    const own = r.animations.get('fall');
    expect(addDerivedClips(r, clips, scene)).toEqual([]);
    expect(r.animations.get('fall')).toBe(own);
    scene.dispose();
  });
});
