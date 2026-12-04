import type { Gameplay } from '../../data/schemas';

/** Weighted draw from a loot table; `random` returns [0, 1). */
export function rollLoot(table: Gameplay['loot'][string], random: () => number): { item: string; count: number } {
  const total = table.reduce((s, e) => s + e.weight, 0);
  let r = random() * total;
  let pick = table[table.length - 1]!;
  for (const e of table) {
    r -= e.weight;
    if (r < 0) {
      pick = e;
      break;
    }
  }
  return { item: pick.item, count: pick.min + Math.floor(random() * (pick.max - pick.min + 1)) };
}
