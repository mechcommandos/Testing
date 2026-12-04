/**
 * Vegetable gardens: tilled plots where the shovel finds one crop (carrots, leeks, beets…).
 * Each plot shows its crop's leaves on the soil (gardenBeds.ts), so a player looking for carrots
 * knows where to dig. Placement is deterministic per island (seed + zone), on dry, gentle ground,
 * away from buildings, rocks and paths. Pure logic, unit-tested.
 */
import { rng } from '../world/weather';

export interface GardenRules {
  seed: number;
  /** Plot radius range (m). */
  radius: [number, number];
  /** Minimum distance between two plot centers (m). */
  minSpacing: number;
  /** Number of plots per island. */
  perZone: Record<string, number>;
  /** Crops and their look: leaf color, and the color of the part peeking out of the soil. */
  crops: Record<string, { leaf: string; top: string }>;
  /** Chance of digging the plot's own crop (else another vegetable). */
  cropShare: number;
  /** How many of the crop one dig gives. */
  count: [number, number];
  /** Keep this far (m) from the island edge, and no steeper than maxSlope (rise per meter). */
  margin: number;
  maxSlope: number;
  /** Height above the water the plot needs (m). */
  minHeight: number;
}

export interface Garden {
  x: number;
  z: number;
  radius: number;
  /** Row direction (radians). */
  rot: number;
  crop: string;
}

export interface GardenArea {
  width: number;
  depth: number;
  waterLevel: number;
  heightAt(x: number, z: number): number;
  /** True when a plot of radius r at (x, z) would overlap something (building, tree, path…). */
  blocked(x: number, z: number, r: number): boolean;
}

const hashZone = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export function placeGardens(rules: GardenRules, zoneId: string, area: GardenArea): Garden[] {
  const wanted = rules.perZone[zoneId] ?? 0;
  const crops = Object.keys(rules.crops);
  if (!wanted || !crops.length) return [];
  const random = rng(rules.seed + hashZone(zoneId));
  // Each island grows a different selection first, then cycles through every crop.
  const order = [...crops];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const out: Garden[] = [];
  const hw = area.width / 2 - rules.margin;
  const hd = area.depth / 2 - rules.margin;
  for (let tries = 0; tries < 600 && out.length < wanted; tries++) {
    const x = (random() * 2 - 1) * hw;
    const z = (random() * 2 - 1) * hd;
    const radius = rules.radius[0] + random() * (rules.radius[1] - rules.radius[0]);
    if (out.some((g) => Math.hypot(g.x - x, g.z - z) < rules.minSpacing)) continue;
    const h = area.heightAt(x, z);
    if (h < area.waterLevel + rules.minHeight) continue;
    // Gentle ground: the height varies little across the plot.
    let flat = true;
    for (let a = 0; a < 8 && flat; a++) {
      const px = x + Math.cos((a / 8) * Math.PI * 2) * radius;
      const pz = z + Math.sin((a / 8) * Math.PI * 2) * radius;
      const ph = area.heightAt(px, pz);
      if (Math.abs(ph - h) / radius > rules.maxSlope || ph < area.waterLevel + rules.minHeight) flat = false;
    }
    if (!flat || area.blocked(x, z, radius)) continue;
    out.push({ x, z, radius, rot: random() * Math.PI, crop: order[out.length % order.length]! });
  }
  return out;
}

/** The plot under (x, z), if any. */
export function gardenAt(gardens: readonly Garden[], x: number, z: number): { garden: Garden; index: number } | null {
  for (let i = 0; i < gardens.length; i++) {
    const g = gardens[i]!;
    if (Math.hypot(g.x - x, g.z - z) <= g.radius) return { garden: g, index: i };
  }
  return null;
}

/** What one dig in a plot gives: mostly its crop, sometimes another vegetable. */
export function rollGarden(g: Garden, rules: GardenRules, random: () => number): { item: string; count: number } {
  const crops = Object.keys(rules.crops);
  const item = random() < rules.cropShare || crops.length < 2 ? g.crop : crops.filter((c) => c !== g.crop)[Math.floor(random() * (crops.length - 1))]!;
  const [lo, hi] = rules.count;
  return { item, count: lo + Math.floor(random() * (hi - lo + 1)) };
}
