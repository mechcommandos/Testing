import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { gardenAt, rollGarden, type Garden } from './gardens';
import type { GameData } from '../../data/index';
import type { Recipe, ToolSettings, Zone } from '../../data/schemas';
import type { CircleCollider } from '../player/controller';
import type { Placement } from '../world/scatter';
import { Inventory } from '../items/inventory';
import { craft, type CraftCheck } from '../items/crafting';
import { rollLoot } from '../items/loot';
import { Respawns } from '../items/respawn';
import { pickTarget, type Target } from './targets';
import { rng } from '../world/weather';

export type Outcome =
  | { type: 'got'; item: string; count: number; at: { x: number; z: number }; effect: 'pickup' | 'dig' | 'shake' }
  | { type: 'full' }
  | { type: 'nothing' }
  | { type: 'again' }
  | { type: 'soon'; tool: string }
  | { type: 'glider' }
  | { type: 'station'; stations: string[]; recipes: Recipe[] }
  | { type: 'npc'; npc: string }
  | { type: 'cast'; at: { x: number; z: number } }
  | { type: 'net' }
  | { type: 'home' }
  | { type: 'travel' }
  | { type: 'ride'; ride: string }
  | { type: 'watered'; at: { x: number; z: number }; regrown: number; tool: string };

interface PickupState {
  item: string;
  setVisible: (visible: boolean) => void;
}

/**
 * Step 4 gameplay: pickups, stations, tools, inventory and crafting for one zone.
 * Scene objects are only shown/hidden here; all rules come from gameplay.json.
 */
export class ZoneGameplay {
  readonly inventory: Inventory;
  readonly respawns: Respawns;
  private readonly targets = new Map<string, Target>();
  private readonly pickups = new Map<string, PickupState>();
  private readonly random = rng(1234);
  private readonly cooldowns = new Map<string, number>();
  private readonly itemByModel: Map<string, string>;
  focus: Target | null = null;

  constructor(
    private readonly data: GameData,
    private readonly zone: Zone,
    private readonly world: {
      waterLevel: number;
      heightAt(x: number, z: number): number;
      channelWeight(ch: string, x: number, z: number): number;
      vegetation: readonly Placement[];
      /** Vegetable plots of this island (dig there for the plot's crop). */
      gardens?: readonly Garden[];
    },
  ) {
    this.inventory = new Inventory(data.gameplay.inventory, data.items);
    for (const s of data.gameplay.startInventory) this.inventory.add(s.item, s.count);
    this.respawns = new Respawns();
    this.itemByModel = new Map(data.items.filter((i) => !i.kind || i.kind === 'food').map((i) => [i.model, i.id]));
  }

  addPickup(key: string, model: string, x: number, z: number, setVisible: (on: boolean) => void): void {
    const item = this.itemByModel.get(model);
    if (!item) return;
    const id = `pickup:${this.zone.id}:${key}`;
    this.pickups.set(id, { item, setVisible });
    this.targets.set(id, { id, kind: 'pickup', x, z, radius: 0, verb: 'prompt.pickup', label: `item.${item}`, enabled: true });
  }

  addPropPickup(key: string, model: string, node: TransformNode, collider?: CircleCollider): void {
    const radius = collider?.radius ?? 0;
    this.addPickup(key, model, node.position.x, node.position.z, (visible) => {
      node.setEnabled(visible);
      if (collider) collider.radius = visible ? radius : 0;
    });
  }

  addStations(pois: ReadonlyMap<string, { x: number; z: number; radius: number }>): void {
    const byPoi = new Map<string, string[]>();
    for (const p of this.data.gameplay.stationPlacements[this.zone.id] ?? []) byPoi.set(p.poi, [...(byPoi.get(p.poi) ?? []), p.station]);
    for (const [poi, stations] of byPoi) {
      const at = pois.get(poi);
      if (!at) continue;
      const id = `station:${poi}`;
      this.targets.set(id, { id, kind: 'station', x: at.x, z: at.z, radius: at.radius, verb: 'prompt.station', label: `poi.${poi}`, enabled: true });
      this.stationsAt.set(id, stations);
    }
  }
  private readonly stationsAt = new Map<string, string[]>();

  /** The player's cabin door (step 7). */
  addHome(x: number, z: number): void {
    this.targets.set('home', { id: 'home', kind: 'home', x, z, radius: 0.4, verb: 'prompt.home', label: 'poi.home', enabled: true });
  }

  /** Step 8: the zone's trail sign (travel to another biome). */
  addTravel(x: number, z: number): void {
    this.targets.set('travel', { id: 'travel', kind: 'travel', x, z, radius: 0.4, verb: 'prompt.travel', label: 'poi.travel', enabled: true });
  }

  /** Step 8: a park ride to repair; `solved` rides show the "look" prompt and say thanks. */
  setRide(ride: string, x: number, z: number, radius: number, solved: boolean): void {
    this.targets.set(`ride:${ride}`, { id: `ride:${ride}`, kind: 'ride', x, z, radius, verb: solved ? 'prompt.rideDone' : 'prompt.ride', label: `ride.${ride}`, enabled: true });
  }

  /** `name` is a proper noun from npcs.json, shown as-is in every language. */
  addNpc(npc: string, name: string, x: number, z: number): void {
    this.targets.set(`npc:${npc}`, { id: `npc:${npc}`, kind: 'npc', x, z, radius: 0.3, verb: 'prompt.npc', label: name, enabled: true });
  }

  /** Step 8b: NPCs walk (routines) and visitors come and go; their talk target follows them. */
  moveNpc(npc: string, x: number, z: number, enabled = true): void {
    const t = this.targets.get(`npc:${npc}`);
    if (!t) return;
    t.x = x;
    t.z = z;
    t.enabled = enabled;
  }

  /** Updates the focused target; call every frame. */
  updateFocus(player: { x: number; z: number; yaw: number }): Target | null {
    const it = this.data.gameplay.interaction;
    this.focus = pickTarget(this.targets.values(), player, it.radius, it.facingDot);
    return this.focus;
  }

  /** Hides the pickups a loaded save says were taken and have not grown back yet. */
  hideTaken(): void {
    for (const [k, p] of this.pickups) {
      if (this.respawns.taken[k] === undefined) continue;
      p.setVisible(false);
      this.targets.get(k)!.enabled = false;
    }
  }

  /** Brings back pickups whose delay has elapsed. */
  tick(nowHours: number): void {
    const g = this.data.gameplay;
    const due = this.respawns.due(nowHours, (k) => (k.startsWith('pickup:') ? g.pickups.respawnHours : k.startsWith('dig:') ? g.dig.respawnHours : g.harvest.respawnHours));
    for (const k of due) {
      const p = this.pickups.get(k);
      if (!p) continue;
      p.setVisible(true);
      this.targets.get(k)!.enabled = true;
    }
  }

  interact(nowHours: number): Outcome | null {
    const t = this.focus;
    if (!t) return null;
    if (t.kind === 'npc') return { type: 'npc', npc: t.id.slice(4) };
    if (t.kind === 'home') return { type: 'home' };
    if (t.kind === 'travel') return { type: 'travel' };
    if (t.kind === 'ride') return { type: 'ride', ride: t.id.slice(5) };
    if (t.kind === 'station') {
      const stations = this.stationsAt.get(t.id) ?? [];
      const ids = new Set(stations.flatMap((s) => this.data.gameplay.stations[s]?.recipes ?? []));
      return { type: 'station', stations, recipes: this.data.recipes.filter((r) => ids.has(r.id)) };
    }
    const p = this.pickups.get(t.id)!;
    if (!this.inventory.add(p.item, 1)) return { type: 'full' };
    p.setVisible(false);
    t.enabled = false;
    this.respawns.take(t.id, nowHours);
    this.focus = null;
    return { type: 'got', item: p.item, count: 1, at: { x: t.x, z: t.z }, effect: 'pickup' };
  }

  canUse(tool: string, nowSeconds: number): boolean {
    return (this.cooldowns.get(tool) ?? -Infinity) <= nowSeconds;
  }

  /** The vegetable plot where the shovel would dig (in front of the player), if any. */
  gardenAhead(player: { x: number; z: number; yaw: number }): Garden | null {
    const range = Object.values(this.data.gameplay.tools).find((t) => t.action === 'dig')?.range ?? 1;
    const x = player.x + Math.sin(player.yaw) * range;
    const z = player.z + Math.cos(player.yaw) * range;
    return (gardenAt(this.world.gardens ?? [], x, z) ?? gardenAt(this.world.gardens ?? [], player.x, player.z))?.garden ?? null;
  }

  /** Uses the equipped tool in front of the player. */
  useTool(player: { x: number; z: number; yaw: number }, nowSeconds: number, nowHours: number): Outcome | null {
    const tool = this.inventory.state.equipped;
    if (!tool) return null;
    const settings = this.data.gameplay.tools[tool];
    if (!settings || !this.canUse(tool, nowSeconds)) return null;
    this.cooldowns.set(tool, nowSeconds + settings.cooldown);
    const fx = Math.sin(player.yaw);
    const fz = Math.cos(player.yaw);
    switch (settings.action) {
      case 'dig':
        return this.dig(settings, player.x + fx * settings.range, player.z + fz * settings.range, nowHours);
      case 'shake':
        return this.shake(settings, player, fx, fz, nowHours);
      case 'glide':
        return { type: 'glider' };
      case 'cast': {
        const x = player.x + fx * settings.range;
        const z = player.z + fz * settings.range;
        const deep = this.world.waterLevel - this.world.heightAt(x, z) >= this.data.gameplay.fishing.minDepth;
        return deep ? { type: 'cast', at: { x, z } } : { type: 'nothing' };
      }
      case 'net':
        return { type: 'net' };
      case 'water':
        return this.water(tool, player.x + fx * settings.range, player.z + fz * settings.range, player);
      default:
        return { type: 'soon', tool };
    }
  }

  private give(table: string | undefined, at: { x: number; z: number }, effect: 'dig' | 'shake'): Outcome {
    if (!table) return { type: 'nothing' };
    const loot = rollLoot(this.data.gameplay.loot[table]!, this.random);
    if (!this.inventory.add(loot.item, loot.count)) return { type: 'full' };
    return { type: 'got', ...loot, at, effect };
  }

  private dig(s: ToolSettings, x: number, z: number, nowHours: number): Outcome {
    const d = this.data.gameplay.dig;
    // In a vegetable plot: its crop (one dig per 2 m cell, which grows back like the rest).
    const plot = gardenAt(this.world.gardens ?? [], x, z);
    if (plot) {
      const key = `dig:${this.zone.id}:garden${plot.index}:${Math.floor(x / d.cellSize)},${Math.floor(z / d.cellSize)}`;
      if (!this.respawns.available(key, nowHours, d.respawnHours)) return { type: 'again' };
      const loot = rollGarden(plot.garden, this.data.gameplay.gardens, this.random);
      if (!this.inventory.add(loot.item, loot.count)) return { type: 'full' };
      this.respawns.take(key, nowHours);
      return { type: 'got', ...loot, at: { x, z }, effect: 'dig' };
    }
    const weight = Math.max(...d.channels.map((c) => this.world.channelWeight(c, x, z)));
    if (weight < d.minWeight || this.world.heightAt(x, z) < this.world.waterLevel) return { type: 'nothing' };
    const key = `dig:${this.zone.id}:${Math.floor(x / d.cellSize)},${Math.floor(z / d.cellSize)}`;
    if (!this.respawns.available(key, nowHours, d.respawnHours)) return { type: 'again' };
    const out = this.give(s.loot, { x, z }, 'dig');
    if (out.type === 'got') this.respawns.take(key, nowHours);
    return out;
  }

  /** Watering a vegetable plot makes everything dug there grow back at once. */
  private water(tool: string, x: number, z: number, player: { x: number; z: number }): Outcome {
    const plot = gardenAt(this.world.gardens ?? [], x, z) ?? gardenAt(this.world.gardens ?? [], player.x, player.z);
    if (!plot) return { type: 'nothing' };
    const prefix = `dig:${this.zone.id}:garden${plot.index}:`;
    let regrown = 0;
    for (const key of Object.keys(this.respawns.taken)) {
      if (!key.startsWith(prefix)) continue;
      delete this.respawns.taken[key];
      regrown++;
    }
    return { type: 'watered', at: { x: plot.garden.x, z: plot.garden.z }, regrown, tool };
  }

  private shake(s: ToolSettings, p: { x: number; z: number }, fx: number, fz: number, nowHours: number): Outcome {
    const targets = new Set(s.targets ?? []);
    let best: Placement | null = null;
    let bestD = Infinity;
    for (const v of this.world.vegetation) {
      if (!targets.has(v.model)) continue;
      const dx = v.x - p.x;
      const dz = v.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d > s.range || (d > 0.5 && (dx * fx + dz * fz) / d < 0)) continue;
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    if (!best) return { type: 'nothing' };
    const key = `tree:${this.zone.id}:${best.x.toFixed(2)},${best.z.toFixed(2)}`;
    if (!this.respawns.available(key, nowHours, this.data.gameplay.harvest.respawnHours)) return { type: 'again' };
    const out = this.give(s.loot, { x: best.x, z: best.z }, 'shake');
    if (out.type === 'got') this.respawns.take(key, nowHours);
    return out;
  }

  craft(recipe: Recipe): CraftCheck {
    return craft(recipe, this.inventory);
  }

  /** Debug/test helper: all targets. */
  allTargets(): Target[] {
    return [...this.targets.values()];
  }
}
