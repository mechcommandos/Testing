import type { Item, Recipe } from '../data/schemas';
import type { BuzzData } from './data';

/**
 * Buzz items in the shape of World's Item (id, model, icon, sound), so World's inventory,
 * crafting and item panels work on them unchanged. Buzz items have no `kind`: they all stack.
 */
export function worldItems(data: BuzzData): Item[] {
  return data.items.map((i) => ({ id: i.id, model: i.model, icon: i.icon, sound: i.sound }) as Item);
}

/** Buzz recipes as World recipes: their model, icon and sound default to the result item's. */
export function worldRecipes(data: BuzzData): Recipe[] {
  const byId = new Map(data.items.map((i) => [i.id, i]));
  return data.recipes.map((r) => {
    const result = byId.get(r.result);
    if (!result) throw new Error(`Recipe ${r.id}: unknown result ${r.result}`);
    return { id: r.id, inputs: r.inputs.map((x) => ({ ...x })), result: r.result, model: result.model, icon: result.icon, sound: result.sound } as Recipe;
  });
}

/**
 * Models that stand for exactly one item: a prop with such a model on a planet can be picked up.
 * Shared models (the five star-seeds all use `prop_space_bud`) are quest rewards, never pickups.
 */
export function pickupModels(data: BuzzData): Map<string, string> {
  const count = new Map<string, number>();
  for (const i of data.items) count.set(i.model, (count.get(i.model) ?? 0) + 1);
  return new Map(data.items.filter((i) => count.get(i.model) === 1).map((i) => [i.model, i.id]));
}

export interface PickupSpot {
  /** Stable key for respawns and the save: `<planet>#<prop index>`. */
  key: string;
  item: string;
  prop: number;
  x: number;
  z: number;
}

/** Pure: the pickups of a planet, from its zone props. */
export function planetPickups(data: BuzzData, planetId: string): PickupSpot[] {
  const zone = data.zones.get(planetId);
  if (!zone) return [];
  const models = pickupModels(data);
  const out: PickupSpot[] = [];
  zone.props.forEach((p, i) => {
    const item = models.get(p.model);
    if (item) out.push({ key: `${planetId}#${i}`, item, prop: i, x: p.position[0], z: p.position[2] });
  });
  return out;
}
