import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import type { Material } from '@babylonjs/core/Materials/material';
import { CreateDisc } from '@babylonjs/core/Meshes/Builders/discBuilder';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { CharacterRig } from './rig';

/**
 * The player's mouth (1.5.2). The player models have none of their own colour: it is the dark blue
 * of the visor, so the face looked blank. The friends' models have a coral mouth with a peach
 * tongue; this builds the same for the player, a little bigger, and gives it two expressions:
 * a smile, and a round "oh!" while in the air, gliding or diving.
 * One small mesh (a few triangles) parented to the head: it follows every animation for free.
 */
export interface FaceRules {
  /** Palette keys. */
  colors: { mouth: string; tongue: string };
  /** Width of the smile and its height, in model meters. */
  width: number;
  height: number;
  /** Height of the top of the smile in the head's own frame (the heads share one base, whatever the hat). */
  y: number;
}

export type Mood = 'smile' | 'wow';

/** Scale of the mouth for a mood: the "oh!" is narrower and taller than the smile. */
export function mouthShape(mood: Mood): { x: number; y: number } {
  return mood === 'wow' ? { x: 0.62, y: 1.45 } : { x: 1, y: 1 };
}

/**
 * Front of the head (largest z) around the mouth: the mouth is laid just in front of it.
 * `positions` are the head's vertices (x, y, z) in its own frame; the face looks along +z.
 */
export function mouthAnchor(positions: ArrayLike<number>, rules: Pick<FaceRules, 'width' | 'height' | 'y'>): { y: number; z: number } | null {
  const y = rules.y - rules.height / 2;
  let z = -Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    if (Math.abs(positions[i]!) <= rules.width * 0.55 && Math.abs(positions[i + 1]! - y) <= rules.height) z = Math.max(z, positions[i + 2]!);
  }
  return Number.isFinite(z) ? { y, z } : null;
}

function paint(mesh: Mesh, hex: string): Mesh {
  const c = Color3.FromHexString(hex);
  const n = mesh.getTotalVertices();
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) out.set([c.r, c.g, c.b, 1], i * 4);
  mesh.setVerticesData(VertexBuffer.ColorKind, out);
  return mesh;
}

export class PlayerFace {
  private mouth: Mesh | null = null;
  private mood: Mood = 'smile';
  private x = 1;
  private y = 1;

  constructor(
    private readonly scene: Scene,
    private readonly material: Material,
    private readonly rules: FaceRules,
    private readonly color: (key: string) => string,
  ) {}

  /** Builds the mouth on this rig's head (call again after a change of outfit: the old one goes with the old rig). */
  attach(rig: CharacterRig): boolean {
    this.mouth?.dispose();
    this.mouth = null;
    const head = rig.parts.head as AbstractMesh | undefined;
    const positions = head?.getVerticesData?.(VertexBuffer.PositionKind);
    if (!head || !positions) return false;
    const at = mouthAnchor(positions, this.rules);
    if (!at) return false;
    const { width, height } = this.rules;
    // A smile: the lower half of a disc, flat side up; the tongue is a small disc at the bottom.
    const lips = CreateDisc('player-mouth', { radius: width / 2, tessellation: 18, arc: 0.5, sideOrientation: Mesh.DOUBLESIDE }, this.scene);
    lips.rotation.z = Math.PI;
    lips.scaling.y = height / (width / 2);
    lips.bakeCurrentTransformIntoVertices();
    const tongue = CreateDisc('player-tongue', { radius: width * 0.2, tessellation: 12, sideOrientation: Mesh.DOUBLESIDE }, this.scene);
    tongue.scaling.y = 0.6;
    tongue.position.set(0, -height * 0.62, 0.002);
    tongue.bakeCurrentTransformIntoVertices();
    const mouth = Mesh.MergeMeshes([paint(lips, this.color(this.rules.colors.mouth)), paint(tongue, this.color(this.rules.colors.tongue))], true)!;
    mouth.name = 'player-mouth';
    mouth.material = this.material;
    mouth.isPickable = false;
    mouth.parent = head;
    // The flat top of the smile sits at `y`; a hair in front of the visor.
    mouth.position.set(0, this.rules.y, at.z + 0.006);
    this.mouth = mouth;
    this.x = this.y = 1;
    return true;
  }

  get current(): { mood: Mood; visible: boolean } {
    return { mood: this.mood, visible: !!this.mouth?.isEnabled() };
  }

  update(dt: number, mood: Mood): void {
    this.mood = mood;
    if (!this.mouth) return;
    const want = mouthShape(mood);
    const k = Math.min(1, dt * 12);
    this.x += (want.x - this.x) * k;
    this.y += (want.y - this.y) * k;
    this.mouth.scaling.set(this.x, this.y, 1);
  }

  dispose(): void {
    this.mouth?.dispose();
    this.mouth = null;
  }
}
