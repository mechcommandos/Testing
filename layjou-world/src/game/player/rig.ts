import type { AssetContainer } from '@babylonjs/core/assetContainer';
import type { AnimationGroup } from '@babylonjs/core/Animations/animationGroup';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Material } from '@babylonjs/core/Materials/material';
import { Quaternion } from '@babylonjs/core/Maths/math.vector';
import type { Euler, StrokePose } from './swimPose';

type PartName = 'body' | 'head' | 'armLeft' | 'armRight' | 'legLeft' | 'legRight';
const SUFFIX: Record<PartName, string> = { body: '-body', head: '-head', armLeft: '-arm-left', armRight: '-arm-right', legLeft: '-leg-left', legRight: '-leg-right' };

/**
 * Chibi rig instance. The pipeline rigs are rigid hierarchies (root, body, head, arms, legs)
 * animated by node rotations: no skinning, so many characters stay cheap on mobile.
 */
export class CharacterRig {
  readonly animations = new Map<string, AnimationGroup>();
  private current: AnimationGroup | null = null;
  /** Rig parts by role (pipeline names end with -body, -head, -arm-left…), for procedural poses. */
  readonly parts: Partial<Record<PartName, TransformNode>> = {};
  private bodyRest: { y: number; q: Quaternion } | null = null;
  private readonly baseScale: { x: number; y: number; z: number };

  private constructor(readonly root: TransformNode) {
    for (const node of root.getDescendants(false) as TransformNode[]) {
      for (const [part, suffix] of Object.entries(SUFFIX) as Array<[PartName, string]>) if (node.name.endsWith(suffix)) this.parts[part] = node;
    }
    const body = this.parts.body;
    if (body) this.bodyRest = { y: body.position.y, q: body.rotationQuaternion?.clone() ?? Quaternion.Identity() };
    this.baseScale = { x: root.scaling.x, y: root.scaling.y, z: root.scaling.z };
  }

  /** Called with every rig built (the game adds the ink outlines here). */
  static onCreate: ((rig: CharacterRig) => void) | null = null;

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
    CharacterRig.onCreate?.(rig);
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

  /** Stops the playing clip so a procedural pose can drive the limbs. */
  stopClip(): void {
    this.current?.stop();
    this.current = null;
  }

  /**
   * Leans the body forward by `pitch` (radians, around its hips) and lifts it by `lift`;
   * with a stroke pose, also drives the limbs and head, scaled by `weight` (0..1) for smooth entry.
   */
  lean(pitch: number, lift: number, pose: StrokePose | null, weight: number): void {
    const body = this.parts.body;
    if (!body || !this.bodyRest) return;
    body.position.y = this.bodyRest.y + lift;
    body.rotationQuaternion = this.bodyRest.q.multiply(Quaternion.RotationYawPitchRoll(0, pitch, 0));
    if (!pose) return;
    const set = (part: PartName, e: Euler) => {
      const node = this.parts[part];
      if (node) node.rotationQuaternion = Quaternion.FromEulerAngles(e[0] * weight, e[1] * weight, e[2] * weight);
    };
    set('armLeft', pose.armLeft);
    set('armRight', pose.armRight);
    set('legLeft', pose.legLeft);
    set('legRight', pose.legRight);
    set('head', pose.head);
  }

  /** Back to the standing body (clips do not animate the body node). */
  standUp(): void {
    const body = this.parts.body;
    if (!body || !this.bodyRest) return;
    body.position.y = this.bodyRest.y;
    body.rotationQuaternion = this.bodyRest.q.clone();
  }

  /** Limbs and head back to rest (after a procedural gesture, before a clip takes over again). */
  resetLimbs(): void {
    for (const part of ['head', 'armLeft', 'armRight', 'legLeft', 'legRight'] as const) {
      const node = this.parts[part];
      if (node) node.rotationQuaternion = Quaternion.Identity();
    }
  }

  /** Squash (k > 0: shorter and wider) or stretch (k < 0) of the whole character, volume kept roughly constant. */
  squash(k: number): void {
    const side = 1 + k * 0.5;
    this.root.scaling.set(this.baseScale.x * side, this.baseScale.y * (1 - k), this.baseScale.z * side);
  }

  dispose(): void {
    for (const g of this.animations.values()) g.dispose();
    this.root.dispose();
  }
}
