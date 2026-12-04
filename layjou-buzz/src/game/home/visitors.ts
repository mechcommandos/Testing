import { rng } from '../world/weather';

export interface VisitorRules {
  /** No visitor before the cabin holds this many pieces of furniture. */
  minFurniture: number;
  /** Friendship level (hearts) needed to visit. */
  minHearts: number;
  /** Visiting hours. */
  fromHour: number;
  toHour: number;
}

export interface VisitorCandidate {
  id: string;
  /** Palette colours the NPC likes (npcs.json `colors`). */
  colors: readonly string[];
  hearts: number;
}

/**
 * Today's visitor, chosen by the cabin's style: each piece of furniture whose colour variant is one
 * of the NPC's colours counts double, friendship adds the rest. The same day always gives the same
 * visitor (seeded by the day), so leaving and coming back does not reroll it.
 */
export function pickVisitor(day: number, furnitureColors: readonly string[], candidates: readonly VisitorCandidate[], rules: VisitorRules): string | null {
  if (furnitureColors.length < rules.minFurniture) return null;
  const scored = candidates
    .filter((c) => c.hearts >= rules.minHearts)
    .map((c) => ({ id: c.id, score: 1 + c.hearts + 2 * furnitureColors.filter((col) => c.colors.includes(col)).length }));
  if (!scored.length) return null;
  const total = scored.reduce((s, c) => s + c.score, 0);
  let r = rng(day * 7919 + 13)() * total;
  for (const c of scored) {
    r -= c.score;
    if (r <= 0) return c.id;
  }
  return scored[scored.length - 1]!.id;
}

export function visiting(hour: number, rules: VisitorRules): boolean {
  return hour >= rules.fromHour && hour < rules.toHour;
}
