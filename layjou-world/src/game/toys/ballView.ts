import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Material } from '@babylonjs/core/Materials/material';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Ball } from './ball';

/** A striped beach ball (six coloured slices painted on the vertices; toon-lit like the bridges). */
export function createBallMesh(scene: Scene, material: Material, radius: number, colors: readonly string[]): Mesh {
  const mesh = CreateSphere('toy-ball', { diameter: radius * 2, segments: 12 }, scene);
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind)!;
  const n = pos.length / 3;
  const out = new Float32Array(n * 4);
  const palette = colors.map((c) => Color3.FromHexString(c));
  for (let i = 0; i < n; i++) {
    const a = Math.atan2(pos[i * 3 + 2]!, pos[i * 3]!) + Math.PI;
    const c = palette[Math.min(palette.length - 1, Math.floor((a / (Math.PI * 2)) * palette.length))]!;
    out.set([c.r, c.g, c.b, 1], i * 4);
  }
  mesh.setVerticesData(VertexBuffer.ColorKind, out);
  mesh.material = material;
  mesh.isPickable = false;
  mesh.rotationQuaternion = new Quaternion();
  return mesh;
}

const AXIS = new Vector3();
/** Moves the mesh to the simulated ball and rolls it along its heading. */
export function syncBall(mesh: Mesh, b: Ball): void {
  mesh.position.set(b.x, b.y, b.z);
  AXIS.set(Math.cos(b.heading), 0, -Math.sin(b.heading));
  Quaternion.RotationAxisToRef(AXIS, b.roll, mesh.rotationQuaternion!);
}
