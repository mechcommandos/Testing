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

/** Deterministic smooth value noise in [0, 1] (two octaves), the same on every device. */
export function clusterNoise(x: number, z: number, size: number, seed: number): number {
  const hash = (i: number, j: number) => {
    let h = (i * 374761393 + j * 668265263 + seed * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const octave = (px: number, pz: number) => {
    const i = Math.floor(px);
    const j = Math.floor(pz);
    const fx = px - i;
    const fz = pz - j;
    const sx = fx * fx * (3 - 2 * fx);
    const sz = fz * fz * (3 - 2 * fz);
    const a = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * sx;
    const b = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * sx;
    return a + (b - a) * sz;
  };
  return octave(x / size, z / size) * 0.7 + octave((x / size) * 2.1 + 17.3, (z / size) * 2.1 - 4.1) * 0.3;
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
        // `any`: grows on every ground type (sea floor plants).
        const w = rule.channel === 'any' ? 1 : input.channelWeight(rule.channel, x, z);
        if (w < rule.minWeight) continue;
        if (roll > (w - rule.minWeight) / (1 - rule.minWeight + 1e-6)) continue;
        if (rule.cluster) {
          const n = clusterNoise(x, z, rule.cluster.size, rule.cluster.seed ?? ruleIndex + 1);
          const v = rule.cluster.invert ? 1 - n : n;
          // Soft edge: sparse at the border of a grove, dense in its heart.
          if (random() > Math.min(1, Math.max(0, (v - rule.cluster.threshold) / 0.12))) continue;
        }
        let y = input.heightAt(x, z);
        if (rule.depth) {
          const depth = input.waterLevel - y;
          if (depth < rule.depth[0] || depth > rule.depth[1]) continue;
        } else if (rule.floatDepth !== undefined) {
          const depth = input.waterLevel - y;
          if (depth < 0.1 || depth > rule.floatDepth) continue;
          y = input.waterLevel + 0.01;
        } else {
          if (y < input.waterLevel + rule.aboveWater) continue;
          if (rule.maxAboveWater !== undefined && y > input.waterLevel + rule.maxAboveWater) continue;
        }
        if (rule.maxSlope !== undefined) {
          const e = 0.6;
          const gx = (input.heightAt(x + e, z) - input.heightAt(x - e, z)) / (2 * e);
          const gz = (input.heightAt(x, z + e) - input.heightAt(x, z - e)) / (2 * e);
          if (Math.hypot(gx, gz) > rule.maxSlope) continue;
        }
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
