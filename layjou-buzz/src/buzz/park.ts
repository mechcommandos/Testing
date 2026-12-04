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
/** Rides are drawn larger than their model: they are the landmarks of the park (D25). */
export const RIDE_SCALE = 1.3;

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
    node.scaling.setAll(RIDE_SCALE);
    node.metadata = { ride: r.id, restored };
    this.nodes.set(r.id, node);
  }

  async restore(id: string): Promise<void> {
    const r = this.rides.find((x) => x.id === id);
    if (!r) return;
    await this.show(r, true);
    this.pop.set(id, 0);
  }

  /** Seconds since a ride was restored (it pops up), by ride. */
  private readonly pop = new Map<string, number>();
  private time = 0;

  /**
   * Restored rides are alive (D25): they pop up when repaired, then sway and breathe; the carousel
   * turns slowly. Dormant rides stay still.
   */
  update(dt: number, calm = false): void {
    this.time += dt;
    let i = 0;
    for (const [id, node] of this.nodes) {
      i++;
      if (!(node.metadata as { restored?: boolean } | null)?.restored) continue;
      const since = this.pop.get(id);
      let scale = RIDE_SCALE;
      if (since !== undefined) {
        const t = since + dt;
        if (t >= 0.7) this.pop.delete(id);
        else this.pop.set(id, t);
        // Overshoot then settle.
        const k = Math.min(1, t / 0.7);
        scale *= (0.55 + 0.45 * k) * (1 + 0.25 * Math.sin(k * Math.PI));
      }
      if (calm) {
        node.scaling.setAll(scale);
        continue;
      }
      const breath = 1 + 0.02 * Math.sin(this.time * 2 + i);
      node.scaling.set(scale / breath, scale * breath, scale / breath);
      if (/carousel/.test(id)) node.rotation.y += dt * 0.35;
      else node.rotation.z = 0.025 * Math.sin(this.time * 1.3 + i * 2);
    }
  }

  colliders(): CircleCollider[] {
    return this.rides.map((r) => ({ x: r.position[0], z: r.position[2], radius: RIDE_RADIUS, top: this.groundAt(r.position[0], r.position[2]) + 3 }));
  }

  dispose(): void {
    for (const n of this.nodes.values()) n.dispose(false, false);
    this.nodes.clear();
  }
}
