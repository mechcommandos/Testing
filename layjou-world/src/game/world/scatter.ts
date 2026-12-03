import type { VegetationRule } from '../../data/schemas';
import type { BoxCollider, CircleCollider } from '../player/controller';
import { rng } from './weather';

export interface ScatterInput {
  width: number;
  depth: number;
  heightAt(x: number, z: number): number;
  /** Weight (0..1) of a named splat channel at world (x, z). */
  channelWeight(channel: string, x: number, z: number): number;
  waterLevel: number;
  circles: readonly CircleCollider[];
  boxes: readonly BoxCollider[];
  /** Points to keep clear (spawn, triggers), with radius. */
  keepClear: ReadonlyArray<{ x: number; z: number; radius: number }>;
}

export interface Placement {
  model: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
}

/**
 * Deterministic jittered-grid scattering: one candidate per cell (cell area = 1 / density),
 * accepted with probability = channel weight above the rule's threshold. Same seed, same island.
 */
export function scatter(rules: readonly VegetationRule[], input: ScatterInput, seed: number): Placement[] {
  const out: Placement[] = [];
  rules.forEach((rule, ruleIndex) => {
    if (rule.density <= 0) return;
    const random = rng(seed * 7919 + ruleIndex * 104729);
    const cell = 1 / Math.sqrt(rule.density);
    const clearance = rule.clearance ?? 0.3;
    const placedHere: Array<{ x: number; z: number }> = [];
    for (let gz = -input.depth / 2; gz < input.depth / 2; gz += cell) {
      for (let gx = -input.width / 2; gx < input.width / 2; gx += cell) {
        const x = gx + random() * cell;
        const z = gz + random() * cell;
        const roll = random();
        const yawR = random();
        const scaleR = random();
        const modelR = random();
        const w = input.channelWeight(rule.channel, x, z);
        if (w < rule.minWeight) continue;
        if (roll > (w - rule.minWeight) / (1 - rule.minWeight + 1e-6)) continue;
        const y = input.heightAt(x, z);
        if (y < input.waterLevel + rule.aboveWater) continue;
        if (input.boxes.some((b) => x > b.minX - clearance && x < b.maxX + clearance && z > b.minZ - clearance && z < b.maxZ + clearance)) continue;
        if (input.circles.some((c) => Math.hypot(x - c.x, z - c.z) < c.radius + clearance)) continue;
        if (input.keepClear.some((k) => Math.hypot(x - k.x, z - k.z) < k.radius)) continue;
        if (rule.clearance && placedHere.some((p) => Math.hypot(x - p.x, z - p.z) < rule.clearance! * 2)) continue;
        placedHere.push({ x, z });
        out.push({
          model: rule.models[Math.floor(modelR * rule.models.length)] ?? rule.models[0]!,
          x,
          y,
          z,
          yaw: yawR * Math.PI * 2,
          scale: rule.scale[0] + scaleR * (rule.scale[1] - rule.scale[0]),
        });
      }
    }
  });
  return out;
}

/** Groups placements by square chunk (for frustum culling and distance fading). */
export function chunkKey(x: number, z: number, size: number): string {
  return `${Math.floor(x / size)},${Math.floor(z / size)}`;
}
