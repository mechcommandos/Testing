import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { AssetLoader } from '../../core/loader';
import type { WorldMaterials } from '../world/materials';
import type { CharacterRig } from './rig';
import { instance } from '../home/cabin';

export interface HeldToolRules {
  /** Suffix of the rig node that carries the tool (the pipeline rigs are rigid: no hand bone). */
  hand: string;
  /** Where the hand holds a tool, as a fraction of its height from the bottom of the handle. */
  grip: number;
  /** Per tool: size in the hand (longest side, m) and orientation (degrees) relative to the arm. */
  tools: Record<string, { length: number; pitch: number; yaw: number; roll: number }>;
  /** Player modes in which the tool is put away (swimming, climbing…). */
  hiddenIn: string[];
}

const DEG = Math.PI / 180;

/**
 * The equipped tool, shown in the player's right hand. The pipeline tool models stand upright
 * (handle at y = 0) at real size; each one is scaled to `length`, gripped at `grip` of its height,
 * and tilted per tool so it is carried naturally. It follows the arm animation since it is a
 * child of the arm node. Models are cached: switching tools back and forth costs nothing.
 */
export class HeldTool {
  private readonly holder: TransformNode;
  private armScale = 1;
  private hasHand = false;
  private readonly cache = new Map<string, Promise<TransformNode | null>>();
  private shown: TransformNode | null = null;
  private wanted: string | null = null;
  current: string | null = null;
  private hidden = false;

  constructor(
    private readonly loader: AssetLoader,
    private readonly materials: WorldMaterials,
    rig: CharacterRig,
    private readonly rules: HeldToolRules,
    private readonly modelOf: (item: string) => string | undefined,
  ) {
    this.holder = new TransformNode('held-tool', loader.scene);
    this.attach(rig);
  }

  /** Moves the tool to another character (wardrobe): the tool stays in hand. */
  attach(rig: CharacterRig): void {
    // The arm is a mesh node in the rigid rig; the hand is the lowest point of the arm, in arm space.
    const arm = rig.root.getChildMeshes(false).find((n) => n.name.endsWith(this.rules.hand)) ?? null;
    this.hasHand = arm !== null;
    this.holder.parent = arm;
    this.holder.setEnabled(this.hasHand);
    if (!arm) return;
    const box = arm.getBoundingInfo().boundingBox;
    this.holder.position.set((box.minimum.x + box.maximum.x) / 2, box.minimum.y + 0.04, (box.minimum.z + box.maximum.z) / 2);
    arm.computeWorldMatrix(true);
    const scale = arm.absoluteScaling.y || 1;
    // Tools are sized in world meters: rescale the cached ones if the new arm is scaled differently.
    if (scale !== this.armScale) {
      const k = this.armScale / scale;
      for (const p of this.cache.values())
        void p.then((pivot) =>
          pivot?.getChildren().forEach((n) => {
            const node = n as TransformNode;
            node.scaling.scaleInPlace(k);
            node.position.scaleInPlace(k);
          }),
        );
      this.armScale = scale;
    }
  }

  /** True when the rig has a hand to hold tools. */
  get available(): boolean {
    return this.hasHand;
  }

  private load(item: string): Promise<TransformNode | null> {
    let p = this.cache.get(item);
    if (!p) {
      const pose = this.rules.tools[item];
      const model = this.modelOf(item);
      p =
        pose && model
          ? instance(this.loader, this.materials, model, `held-${item}`)
              .then((node) => {
                const { min, max } = node.getHierarchyBoundingVectors(true);
                const size = Math.max(max.x - min.x, max.y - min.y, max.z - min.z) || 1;
                // Undo the arm's own scaling so `length` is in world meters.
                const s = pose.length / size / this.armScale;
                const pivot = new TransformNode(`held-pivot-${item}`, this.loader.scene);
                pivot.parent = this.holder;
                pivot.rotation.set(pose.pitch * DEG, pose.yaw * DEG, pose.roll * DEG);
                node.parent = pivot;
                node.scaling.setAll(s);
                // Grip point (handle) at the pivot.
                const gy = min.y + (max.y - min.y) * this.rules.grip;
                node.position.set((-(min.x + max.x) / 2) * s, -gy * s, (-(min.z + max.z) / 2) * s);
                pivot.setEnabled(false);
                return pivot;
              })
              .catch(() => null)
          : Promise.resolve(null);
      this.cache.set(item, p);
    }
    return p;
  }

  /** Shows `item` in the hand (null = empty hands). */
  async set(item: string | null): Promise<void> {
    this.wanted = item;
    const node = item ? await this.load(item) : null;
    if (this.wanted !== item) return; // a newer choice arrived while loading
    this.shown?.setEnabled(false);
    this.shown = node;
    this.current = node ? item : null;
    node?.setEnabled(!this.hidden);
  }

  /** Puts the tool away in some player modes (swim, dive, climb), shows it again afterwards. */
  setMode(mode: string): void {
    const hide = this.rules.hiddenIn.includes(mode);
    if (hide === this.hidden) return;
    this.hidden = hide;
    this.shown?.setEnabled(!hide);
  }

  get visible(): boolean {
    return !!this.shown && !this.hidden && this.shown.isEnabled();
  }
}
