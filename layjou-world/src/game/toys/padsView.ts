import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Material } from '@babylonjs/core/Materials/material';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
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

/** A flat, round, coloured stone to step on. */
export function createStone(scene: Scene, material: Material, radius: number, color: string, rim: string): Mesh {
  const top = paint(CreateCylinder('stone-top', { diameter: radius * 1.7, height: 0.1, tessellation: 14 }, scene), color);
  top.position.y = 0.09;
  const base = paint(CreateCylinder('stone-base', { diameterTop: radius * 1.9, diameterBottom: radius * 2.1, height: 0.14, tessellation: 14 }, scene), rim);
  const mesh = MeshClass.MergeMeshes([top, base], true, true)!;
  mesh.name = 'singing-stone';
  mesh.material = material;
  mesh.isPickable = false;
  return mesh;
}

/** A fat mushroom with a springy cap: jump pad. */
export function createMushroom(scene: Scene, material: Material, radius: number, cap: string, dots: string, stem: string): Mesh {
  const parts: Mesh[] = [paint(CreateCylinder('shroom-stem', { diameterTop: radius * 0.9, diameterBottom: radius * 1.1, height: 0.45, tessellation: 10 }, scene), stem)];
  parts[0]!.position.y = 0.22;
  const top = paint(CreateSphere('shroom-cap', { diameter: radius * 2.3, segments: 10, slice: 0.5 }, scene), cap);
  top.scaling.y = 0.55;
  top.position.y = 0.42;
  parts.push(top);
  for (let i = 0; i < 5; i++) {
    const d = paint(CreateSphere(`shroom-dot${i}`, { diameter: radius * 0.42, segments: 6 }, scene), dots);
    const a = (i / 5) * Math.PI * 2;
    d.scaling.y = 0.35;
    d.position.set(Math.sin(a) * radius * 0.62, 0.42 + radius * 0.5, Math.cos(a) * radius * 0.62);
    parts.push(d);
  }
  const mesh = MeshClass.MergeMeshes(parts, true, true)!;
  mesh.name = 'bouncy-mushroom';
  mesh.material = material;
  mesh.isPickable = false;
  return mesh;
}
