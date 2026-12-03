import type { Scene } from '@babylonjs/core/scene';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture';
import type { Zone } from '../../data/schemas';
import type { WorldMaterials } from './materials';

/** Water plane and sky dome for a zone, using the pipeline's water and sky effects. */
export function createEnvironment(scene: Scene, zone: Zone, waterLevel: number, materials: WorldMaterials, atlas: BaseTexture): Mesh[] {
  const size = Math.max(zone.terrainMeters.width, zone.terrainMeters.depth) * 3;
  const water = CreateGround(`water-${zone.id}`, { width: size, height: size, subdivisions: 48 }, scene);
  water.position.y = waterLevel;
  water.material = materials.create('water', atlas);
  water.isPickable = false;

  const sky = CreateSphere('sky', { diameter: size * 2, segments: 16, sideOrientation: Mesh.BACKSIDE }, scene);
  sky.material = materials.create('sky');
  sky.infiniteDistance = true;
  sky.isPickable = false;
  sky.applyFog = false;
  return [water, sky];
}
