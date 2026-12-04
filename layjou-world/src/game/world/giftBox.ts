import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Material } from '@babylonjs/core/Materials/material';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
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

/** The daily surprise: a wrapped present (box, two ribbons, a knot), one mesh, vertex-coloured. */
export function createGiftBox(scene: Scene, material: Material, size: number, box: string, ribbon: string): Mesh {
  const parts = [
    paint(CreateBox('gift-body', { size }, scene), box),
    paint(CreateBox('gift-r1', { width: size * 1.04, height: size * 1.04, depth: size * 0.22 }, scene), ribbon),
    paint(CreateBox('gift-r2', { width: size * 0.22, height: size * 1.04, depth: size * 1.04 }, scene), ribbon),
    paint(CreateBox('gift-knot', { size: size * 0.34 }, scene), ribbon),
  ];
  parts[3]!.position.y = size * 0.62;
  const mesh = MeshClass.MergeMeshes(parts, true, true)!;
  mesh.name = 'daily-surprise';
  mesh.material = material;
  mesh.isPickable = false;
  return mesh;
}
