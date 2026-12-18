import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import type { Material } from '@babylonjs/core/Materials/material';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';

export interface RopePose {
  /** Middle of the rope. */
  mid: { x: number; y: number; z: number };
  length: number;
  /** Unit vector from the stake to the basket. */
  dir: { x: number; y: number; z: number };
}

/** Where a rope stretched from `from` to `to` sits: its middle, its length and its direction. */
export function ropePose(from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }): RopePose {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const length = Math.hypot(dx, dy, dz);
  const k = length > 1e-9 ? 1 / length : 0;
  return {
    mid: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, z: (from.z + to.z) / 2 },
    length,
    dir: length > 1e-9 ? { x: dx * k, y: dy * k, z: dz * k } : { x: 0, y: 1, z: 0 },
  };
}

function paint(mesh: Mesh, hex: string): Mesh {
  const c = Color3.FromHexString(hex);
  const n = mesh.getTotalVertices();
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) out.set([c.r, c.g, c.b, 1], i * 4);
  mesh.setVerticesData(VertexBuffer.ColorKind, out);
  return mesh;
}

/**
 * 1.10: the rope that keeps the balloon tied to the ground. A short wooden stake stays where it is;
 * the rope runs from it to the underside of the basket and stretches as the balloon rises.
 */
export class Tether {
  private readonly rope: Mesh;
  private readonly stake: Mesh;
  /** Length of the rope at the last update (for tests). */
  length = 0;

  constructor(
    scene: Scene,
    material: Material,
    parent: TransformNode,
    /** The stake's foot, in the parent's frame. */
    readonly anchor: Vector3,
    colors: { rope: string; stake: string },
    thickness = 0.08,
  ) {
    this.rope = paint(CreateCylinder('balloon-rope', { height: 1, diameter: thickness, tessellation: 5 }, scene), colors.rope);
    this.rope.material = material;
    this.rope.parent = parent;
    this.rope.isPickable = false;
    this.rope.rotationQuaternion = new Quaternion();
    this.stake = paint(CreateCylinder('balloon-stake', { height: 0.42, diameterTop: 0.1, diameterBottom: 0.2, tessellation: 7 }, scene), colors.stake);
    this.stake.material = material;
    this.stake.parent = parent;
    this.stake.isPickable = false;
    this.stake.position.set(anchor.x, anchor.y + 0.21, anchor.z);
  }

  /** Stretches the rope from the top of the stake to `top` (the underside of the basket, in the parent's frame). */
  update(top: { x: number; y: number; z: number }): void {
    const from = { x: this.anchor.x, y: this.anchor.y + 0.36, z: this.anchor.z };
    const pose = ropePose(from, top);
    this.length = pose.length;
    this.rope.position.set(pose.mid.x, pose.mid.y, pose.mid.z);
    this.rope.scaling.y = Math.max(1e-3, pose.length);
    Quaternion.FromUnitVectorsToRef(Vector3.Up(), new Vector3(pose.dir.x, pose.dir.y, pose.dir.z), this.rope.rotationQuaternion!);
  }

  dispose(): void {
    this.rope.dispose();
    this.stake.dispose();
  }
}
