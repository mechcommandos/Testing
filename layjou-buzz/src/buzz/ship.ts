import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';
import type { AssetLoader } from '../core/loader';
import type { WorldMaterials } from '../game/world/materials';
import type { CircleCollider } from '../game/player/controller';
import type { BuzzData } from './data';
import { shipCabin } from './planetAssets';
import { placeModel } from './planetScene';

/** Hull footprint radius (ship_restored is 5.1 × 3.7 m) and how close the player must be to board. */
export const HULL_RADIUS = 1.9;
export const BOARD_DISTANCE = 3.1;
/** Distance to the cockpit console that opens the star map. */
export const CONSOLE_DISTANCE = 1.25;

export interface Spot {
  x: number;
  z: number;
  yaw: number;
}

/**
 * Pure: where the ship parks on a planet. Tries rings around the landing point and keeps the spot
 * with the most room from props, aliens and wildlife, inside the planet edges. Deterministic (D12).
 */
export function parkingSpot(
  landing: { x: number; z: number },
  obstacles: readonly { x: number; z: number; radius: number }[],
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  hullRadius = HULL_RADIUS,
): Spot {
  let best: Spot & { room: number } = { x: landing.x, z: landing.z + 3.5, yaw: Math.PI, room: -Infinity };
  for (const radius of [3.4, 4.4, 5.4]) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const x = landing.x + Math.sin(a) * radius;
      const z = landing.z + Math.cos(a) * radius;
      if (x - hullRadius < bounds.minX || x + hullRadius > bounds.maxX || z - hullRadius < bounds.minZ || z + hullRadius > bounds.maxZ) continue;
      let room = Infinity;
      for (const o of obstacles) room = Math.min(room, Math.hypot(o.x - x, o.z - z) - o.radius - hullRadius);
      if (room > best.room + 1e-6) best = { x, z, yaw: Math.atan2(landing.x - x, landing.z - z), room };
    }
  }
  return { x: best.x, z: best.z, yaw: best.yaw };
}

export interface ShipExterior {
  root: TransformNode;
  spot: Spot;
  collider: CircleCollider;
  dispose(): void;
}

/** The parked hull: dormant until the first repair quest (`event_space_first_seed`), restored after. */
export async function buildShipExterior(
  scene: Scene,
  data: BuzzData,
  loader: AssetLoader,
  materials: WorldMaterials,
  palette: Record<string, string>,
  spot: Spot,
  groundY: number,
  restored: boolean,
  onPlaceholder?: (id: string) => void,
): Promise<ShipExterior> {
  const cabin = shipCabin(data);
  const model = restored ? cabin.restored : cabin.dormant;
  const root = await placeModel(scene, loader, materials, palette, model, `ship-hull-${model}`, 'toon', onPlaceholder);
  root.position.set(spot.x, groundY, spot.z);
  root.rotation.y = spot.yaw;
  root.metadata = { ship: cabin.id, restored };
  return { root, spot, collider: { x: spot.x, z: spot.z, radius: HULL_RADIUS, top: groundY + 2.78 }, dispose: () => root.dispose(false, false) };
}

export interface ShipInterior {
  root: TransformNode;
  floorY: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  console: { x: number; z: number };
  spawn: Spot;
  parts: TransformNode[];
  dispose(): void;
}

/** The cabin, from `cabins.json`: room shell, furniture and cockpit console at their data positions. */
export async function buildShipInterior(
  scene: Scene,
  data: BuzzData,
  loader: AssetLoader,
  materials: WorldMaterials,
  palette: Record<string, string>,
  edgeMargin: number,
  onPlaceholder?: (id: string) => void,
): Promise<ShipInterior> {
  const cabin = shipCabin(data);
  const root = new TransformNode(`ship-${cabin.id}`, scene);
  const parts = await Promise.all(
    cabin.parts.map(async (p, i) => {
      const node = await placeModel(scene, loader, materials, palette, p.model, `cabin-${i}-${p.model}`, 'toon', onPlaceholder);
      node.parent = root;
      node.position.set(p.position[0], p.position[1], p.position[2]);
      node.rotation.y = p.yaw;
      node.scaling.set(p.scale[0], p.scale[1], p.scale[2]);
      node.metadata = { model: p.model };
      return node;
    }),
  );
  // The furniture stands on the cabin floor: its lowest data height is the floor.
  const furniture = cabin.parts.filter((p) => p.position[1] > 0);
  const floorY = furniture.length ? Math.min(...furniture.map((p) => p.position[1])) : 0;
  const consolePart = cabin.parts.find((p) => p.model.endsWith('_console')) ?? cabin.parts[cabin.parts.length - 1]!;
  const hw = cabin.widthMeters / 2 - edgeMargin;
  const hd = cabin.depthMeters / 2 - edgeMargin;
  return {
    root,
    floorY,
    bounds: { minX: -hw, maxX: hw, minZ: -hd, maxZ: hd },
    console: { x: consolePart.position[0], z: consolePart.position[2] },
    // Facing the console, in the free middle of the room.
    spawn: { x: 0, z: 0, yaw: Math.atan2(consolePart.position[0], consolePart.position[2]) },
    parts,
    dispose: () => root.dispose(false, false),
  };
}
