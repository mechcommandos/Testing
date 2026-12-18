import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Material } from '@babylonjs/core/Materials/material';
import type { AssetLoader } from '../../core/loader';
import type { Cabin, Zone } from '../../data/schemas';
import { buildCabin, instance, type GableRoof } from '../home/cabin';
import { interiorOf } from '../home/layout';
import type { WorldMaterials } from './materials';
import type { HeightField } from './heightfield';
import { propPose } from './zone';

export function cabinOrigin(cabin: Cabin, position: readonly number[], field: HeightField) {
  const x = position[0]!, z = position[1]!;
  const bounds = interiorOf(cabin, 0);
  return { x, y: field.heightAt(x + (bounds.minX + bounds.maxX) / 2, z + (bounds.minZ + bounds.maxZ) / 2), z };
}

/** Bake the authored island geometry into one static draw per material, outside gameplay and collisions. */
export async function buildDistantLandmarks(
  loader: AssetLoader, materials: WorldMaterials, zone: Zone, field: HeightField,
  offset: { x: number; y: number; z: number }, restored: ReadonlyMap<string, string>,
  home: { cabin: Cabin; position: readonly number[]; roof?: GableRoof } | null,
  taken: Readonly<Record<string, number>>,
): Promise<void> {
  const root = new TransformNode('distant-' + zone.id, loader.scene);
  root.position.set(offset.x, offset.y, offset.z);
  const props = zone.props.flatMap((prop, i) => taken[`pickup:${zone.id}:${i}`] === undefined
    ? [{ ...prop, ...propPose(prop, i) }] : []);
  const landmarks = [...props, ...zone.pointsOfInterest.map(poi => ({ ...poi, yaw: 0, scale: 1 }))];
  for (const { model, position: [x, y, z], yaw, scale } of landmarks) {
    const node = await instance(loader, materials, restored.get(model) ?? model, `distant-${zone.id}-${model}`);
    node.parent = root;
    node.position.set(x, field.heightAt(x, z) + y, z);
    node.rotation.y = yaw;
    node.scaling.setAll(scale);
  }
  if (home) {
    const cabin = await buildCabin(loader, materials, home.cabin, cabinOrigin(home.cabin, home.position, field), home.roof);
    cabin.root.parent = root;
  }
  const batches = new Map<Material, Mesh[]>();
  for (const mesh of root.getChildMeshes()) {
    if (!(mesh instanceof Mesh) || !mesh.material || !mesh.getTotalVertices()) continue;
    mesh.computeWorldMatrix(true);
    const group = batches.get(mesh.material) ?? [];
    group.push(mesh);
    batches.set(mesh.material, group);
  }
  let index = 0;
  for (const [material, meshes] of batches) {
    const merged = Mesh.MergeMeshes(meshes, false, true);
    if (!merged) throw new Error('Unable to build distant landmarks for ' + zone.id);
    merged.name = `landmarks-${zone.id}-${index++}`;
    merged.material = material;
    merged.isPickable = false;
    merged.freezeWorldMatrix();
  }
  root.dispose();
}
