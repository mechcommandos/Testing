import type { Recipe } from '../../data/schemas';
import type { Inventory } from './inventory';

export type CraftCheck = { ok: true } | { ok: false; reason: 'missing' | 'full'; missing: Array<{ item: string; need: number; have: number }> };

export function checkRecipe(recipe: Recipe, inv: Inventory): CraftCheck {
  const missing = recipe.inputs
    .map((i) => ({ item: i.item, need: i.count, have: inv.count(i.item) }))
    .filter((m) => m.have < m.need);
  if (missing.length) return { ok: false, reason: 'missing', missing };
  // The result must fit once the inputs are gone: simulate on a copy.
  const before = JSON.stringify(inv.state);
  for (const i of recipe.inputs) inv.remove(i.item, i.count);
  const fits = inv.room(recipe.result) >= 1;
  Object.assign(inv.state, JSON.parse(before));
  return fits ? { ok: true } : { ok: false, reason: 'full', missing: [] };
}

/** Consumes the inputs and adds the result, atomically. */
export function craft(recipe: Recipe, inv: Inventory): CraftCheck {
  const check = checkRecipe(recipe, inv);
  if (!check.ok) return check;
  for (const i of recipe.inputs) inv.remove(i.item, i.count);
  inv.add(recipe.result, 1);
  return check;
}
