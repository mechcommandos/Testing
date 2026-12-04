import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { BoxCollider, CircleCollider } from '../player/controller';

/** World-space bounds of a node hierarchy (computed from the real meshes). */
function bounds(node: TransformNode) {
  node.computeWorldMatrix(true);
  for (const m of node.getChildMeshes()) m.computeWorldMatrix(true);
  const { min, max } = node.getHierarchyBoundingVectors(true);
  return { min, max };
}

/** Round obstacle from a prop's footprint. Tiny props (shells, starfish) do not collide. */
export function circleFor(node: TransformNode, radiusScale: number, minRadius: number): CircleCollider | null {
  const { min, max } = bounds(node);
  const radius = (Math.min(max.x - min.x, max.z - min.z) / 2) * radiusScale;
  if (!Number.isFinite(radius) || radius < minRadius) return null;
  return { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2, radius, top: max.y };
}

export function boxFor(id: string, node: TransformNode, climbable: boolean): BoxCollider {
  const { min, max } = bounds(node);
  return { id, minX: min.x, maxX: max.x, minZ: min.z, maxZ: max.z, minY: min.y, maxY: max.y, climbable };
}
