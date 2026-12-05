import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Material } from '@babylonjs/core/Materials/material';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { Mesh as MeshClass } from '@babylonjs/core/Meshes/mesh';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { Color3 } from '@babylonjs/core/Maths/math.color';

function paint(mesh: Mesh, hex: string): Mesh {
  const c = Color3.FromHexString(hex);
  const n = mesh.getTotalVertices();
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) out.set([c.r, c.g, c.b, 1], i * 4);
  mesh.setVerticesData(VertexBuffer.ColorKind, out);
  return mesh;
}

/**
 * "It is here": a fat arrow pointing down, bobbing and turning above a thing or a person.
 * One vertex-coloured mesh; the game moves it with `place` and animates it with `spin`.
 */
export class GuideArrow {
  readonly mesh: Mesh;
  private baseY = 0;

  constructor(scene: Scene, material: Material, color: string, rim: string) {
    const head = paint(CreateCylinder('guide-head', { diameterTop: 0.62, diameterBottom: 0, height: 0.5, tessellation: 4 }, scene), color);
    const stem = paint(CreateCylinder('guide-stem', { diameter: 0.26, height: 0.4, tessellation: 4 }, scene), rim);
    stem.position.y = 0.45;
    this.mesh = MeshClass.MergeMeshes([head, stem], true, true)!;
    this.mesh.name = 'guide-arrow';
    this.mesh.scaling.setAll(1.5);
    this.mesh.material = material;
    this.mesh.isPickable = false;
    this.mesh.setEnabled(false);
  }

  /** Shows the arrow with its tip `above` meters over the point; null hides it. */
  place(at: { x: number; y: number; z: number } | null, above = 1.9): void {
    this.mesh.setEnabled(!!at);
    if (!at) return;
    this.baseY = at.y + above;
    this.mesh.position.set(at.x, this.baseY, at.z);
  }

  get shown(): boolean {
    return this.mesh.isEnabled();
  }

  spin(seconds: number): void {
    if (!this.mesh.isEnabled()) return;
    this.mesh.rotation.y = seconds * 2.2;
    this.mesh.position.y = this.baseY + 0.25 + Math.sin(seconds * 4) * 0.14;
  }
}
