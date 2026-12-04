import type { AssetContainer } from '@babylonjs/core/assetContainer';
import type { AnimationGroup } from '@babylonjs/core/Animations/animationGroup';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Material } from '@babylonjs/core/Materials/material';

/**
 * Chibi rig instance. The pipeline rigs are rigid hierarchies (root, body, head, arms, legs)
 * animated by node rotations: no skinning, so many characters stay cheap on mobile.
 */
export class CharacterRig {
  readonly animations = new Map<string, AnimationGroup>();
  private current: AnimationGroup | null = null;

  private constructor(readonly root: TransformNode) {}

  static instantiate(container: AssetContainer, name: string, material: Material): CharacterRig {
    const entries = container.instantiateModelsToScene((n) => n, false, { doNotInstantiate: true });
    const top = entries.rootNodes[0] as TransformNode | undefined;
    if (!top) throw new Error(`Rig ${name} has no root node`);
    top.name = name;
    const rig = new CharacterRig(top);
    for (const mesh of top.getChildMeshes()) mesh.material = material;
    for (const group of entries.animationGroups) {
      group.stop();
      // Short cross-fade between clips (rigid rigs blend node rotations cheaply).
      group.enableBlending = true;
      group.blendingSpeed = 0.12;
      rig.animations.set(group.name, group);
    }
    return rig;
  }

  get playing(): string | null {
    return this.current?.name ?? null;
  }

  play(name: string, loop = true, speed = 1): boolean {
    const next = this.animations.get(name);
    if (!next) return false;
    if (this.current === next && next.isPlaying) {
      next.speedRatio = speed;
      return true;
    }
    this.current?.stop();
    next.start(loop, speed);
    this.current = next;
    return true;
  }

  dispose(): void {
    for (const g of this.animations.values()) g.dispose();
    this.root.dispose();
  }
}
