import { Animation } from '@babylonjs/core/Animations/animation';
import { AnimationGroup } from '@babylonjs/core/Animations/animationGroup';
import { Quaternion } from '@babylonjs/core/Maths/math.vector';
import type { Scene } from '@babylonjs/core/scene';
import type { DerivedClip, DerivedLimb } from '../data/buzzSchemas';
import type { CharacterRig } from '../game/player/rig';

const FPS = 30;
const RAD = Math.PI / 180;

/**
 * Pure: the angles of a limb (degrees around x, y, z, as in the models' own clips) at `t` seconds.
 * Each limb sways around its `base` pose, `cycles` whole times per loop: the clip closes on itself.
 */
export function limbAngles(limb: DerivedLimb, t: number, seconds: number): [number, number, number] {
  const s = Math.sin(2 * Math.PI * ((limb.cycles * t) / seconds + limb.phase));
  return [limb.base[0] + limb.swing[0] * s, limb.base[1] + limb.swing[1] * s, limb.base[2] + limb.swing[2] * s];
}

/**
 * The pipeline rigs come with eight clips and none for falling: the jump clip looped, limbs pumping
 * all the way down. The models cannot be regenerated here, and a rig is five rigid limbs turned by
 * node rotations, so the missing clip is written at load from a few angles (buzz-engine.json
 * `derivedClips`). A clip the model already has is never replaced. Returns the names added.
 */
export function addDerivedClips(rig: CharacterRig, clips: Readonly<Record<string, DerivedClip>>, scene: Scene): string[] {
  const nodes = rig.root.getDescendants(false);
  const added: string[] = [];
  for (const [name, clip] of Object.entries(clips)) {
    if (rig.animations.has(name)) continue;
    const group = new AnimationGroup(name, scene);
    const frames = Math.max(2, Math.round(clip.seconds * FPS));
    for (const [suffix, limb] of Object.entries(clip.limbs)) {
      const node = nodes.find((n) => n.name.endsWith(`-${suffix}`));
      if (!node) continue;
      const animation = new Animation(`${name}-${suffix}`, 'rotationQuaternion', FPS, Animation.ANIMATIONTYPE_QUATERNION, Animation.ANIMATIONLOOPMODE_CYCLE);
      animation.setKeys(
        Array.from({ length: frames + 1 }, (_, frame) => {
          const [x, y, z] = limbAngles(limb, (frame / frames) * clip.seconds, clip.seconds);
          return { frame, value: Quaternion.FromEulerAngles(x * RAD, y * RAD, z * RAD) };
        }),
      );
      group.addTargetedAnimation(animation, node);
    }
    if (!group.targetedAnimations.length) {
      group.dispose();
      continue;
    }
    // Same short cross-fade as the clips of the model (rig.ts).
    group.enableBlending = true;
    group.blendingSpeed = 0.12;
    rig.animations.set(name, group);
    added.push(name);
  }
  return added;
}
