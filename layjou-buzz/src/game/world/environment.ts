import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { Vector2 } from '@babylonjs/core/Maths/math.vector';
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture';
import type { Zone } from '../../data/schemas';
import type { WorldMaterials } from './materials';
import { SkyDome, type SkyRules } from './skyDome';

export interface SeaRules {
  /** Radius of the round sea (m), centered on the archipelago. */
  seaRadius: number;
  /** The sea melts into the horizon color between these distances from the center (m). */
  seaFade: [number, number];
  /** Sky dome radius (m); must stay inside the camera far plane. */
  skyRadius: number;
}

/**
 * Round sea mesh: concentric rings, denser near the center where the waves are seen up close.
 * UVs match a ground plane of the same diameter, so the pipeline water shader is unchanged.
 */
export function createSeaDisc(name: string, radius: number, scene: Scene, rings = 48, segments = 96): Mesh {
  const positions: number[] = [0, 0, 0];
  const normals: number[] = [0, 1, 0];
  const uvs: number[] = [0.5, 0.5];
  const indices: number[] = [];
  for (let r = 1; r <= rings; r++) {
    const t = r / rings;
    const rad = radius * t * t; // quadratic spacing
    for (let s = 0; s < segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      const x = Math.cos(a) * rad;
      const z = Math.sin(a) * rad;
      positions.push(x, 0, z);
      normals.push(0, 1, 0);
      uvs.push(x / (2 * radius) + 0.5, z / (2 * radius) + 0.5);
    }
  }
  const at = (r: number, s: number) => (r === 0 ? 0 : 1 + (r - 1) * segments + (s % segments));
  // Counter-clockwise seen from above (right-handed scene): the top side is the front face.
  for (let s = 0; s < segments; s++) indices.push(0, at(1, s), at(1, s + 1));
  for (let r = 1; r < rings; r++)
    for (let s = 0; s < segments; s++) {
      const a = at(r, s), b = at(r, s + 1), c = at(r + 1, s), d = at(r + 1, s + 1);
      indices.push(a, d, b, a, c, d);
    }
  const mesh = new Mesh(name, scene);
  const vd = new VertexData();
  vd.positions = positions;
  vd.normals = normals;
  vd.uvs = uvs;
  vd.indices = indices;
  vd.applyToMesh(mesh);
  return mesh;
}

/** Round sea and painted sky for a zone. */
export function createEnvironment(scene: Scene, zone: Zone, waterLevel: number, materials: WorldMaterials, atlas: BaseTexture, sea: SeaRules, sky: SkyRules): { water: Mesh; sky: SkyDome } {
  const water = createSeaDisc(`water-${zone.id}`, sea.seaRadius, scene);
  water.position.y = waterLevel;
  const material = materials.create('water', atlas);
  material.setVector2('seaFade', new Vector2(sea.seaFade[0], sea.seaFade[1]));
  water.material = material;
  water.isPickable = false;
  return { water, sky: new SkyDome(scene, sky, sea.skyRadius) };
}
