import type { Scene } from '@babylonjs/core/scene';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { AssetLoader } from '../core/loader';
import type { WorldMaterials } from '../game/world/materials';
import type { CircleCollider } from '../game/player/controller';
import type { BuzzData } from './data';
import { placeModel } from './planetScene';

export type ParkRide = Extract<BuzzData['rides'][number], { manager: string }>;

/** Pure: the attractions of a planet, from its zone puzzle (`restore_six_rides` lists them). */
export function parkRides(data: BuzzData, planetId: string): ParkRide[] {
  const zone = data.zones.get(planetId);
  const puzzle = data.puzzles.find((p) => p.id === zone?.puzzle);
  if (!puzzle || !('items' in puzzle)) return [];
  return puzzle.items.map((id) => data.rides.find((r) => r.id === id)).filter((r): r is ParkRide => !!r && 'manager' in r);
}

/** Pure: the mini-game played on a ride, if any (the coaster is a panoramic ride, D20). */
export function minigameOf(data: BuzzData, ride: string): BuzzData['minigames'][number] | null {
  return data.minigames.find((m) => m.ride === ride) ?? null;
}

/** Pure: the inauguration puzzle is solved when every ride of the planet is restored. */
export function inaugurated(data: BuzzData, planetId: string, restored: readonly string[]): boolean {
  const rides = parkRides(data, planetId);
  return rides.length > 0 && rides.every((r) => restored.includes(r.id));
}

/** Footprint of a ride for the player and the camera. */
export const RIDE_RADIUS = 1.5;

/** The rides of the current planet, dormant or restored. */
export class Park {
  readonly nodes = new Map<string, TransformNode>();

  private constructor(
    private readonly scene: Scene,
    private readonly loader: AssetLoader,
    private readonly materials: WorldMaterials,
    private readonly palette: Record<string, string>,
    readonly rides: ParkRide[],
    private readonly groundAt: (x: number, z: number) => number,
    private readonly parent: TransformNode,
    private readonly onPlaceholder?: (id: string) => void,
  ) {}

  static async build(
    scene: Scene,
    data: BuzzData,
    planetId: string,
    loader: AssetLoader,
    materials: WorldMaterials,
    palette: Record<string, string>,
    restored: readonly string[],
    groundAt: (x: number, z: number) => number,
    parent: TransformNode,
    onPlaceholder?: (id: string) => void,
  ): Promise<Park> {
    const park = new Park(scene, loader, materials, palette, parkRides(data, planetId), groundAt, parent, onPlaceholder);
    await Promise.all(park.rides.map((r) => park.show(r, restored.includes(r.id))));
    return park;
  }

  private async show(r: ParkRide, restored: boolean): Promise<void> {
    this.nodes.get(r.id)?.dispose(false, false);
    const model = restored ? r.restored : r.dormant;
    const node = await placeModel(this.scene, this.loader, this.materials, this.palette, model, `ride-${r.id}`, 'toon', this.onPlaceholder);
    node.parent = this.parent;
    const [x, , z] = r.position;
    node.position.set(x, this.groundAt(x, z), z);
    // Facing the centre of the ring, where the friends stand.
    node.rotation.y = Math.atan2(-x, -z);
    node.metadata = { ride: r.id, restored };
    this.nodes.set(r.id, node);
  }

  async restore(id: string): Promise<void> {
    const r = this.rides.find((x) => x.id === id);
    if (r) await this.show(r, true);
  }

  colliders(): CircleCollider[] {
    return this.rides.map((r) => ({ x: r.position[0], z: r.position[2], radius: RIDE_RADIUS, top: this.groundAt(r.position[0], r.position[2]) + 3 }));
  }

  dispose(): void {
    for (const n of this.nodes.values()) n.dispose(false, false);
    this.nodes.clear();
  }
}
