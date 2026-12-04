import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Material } from '@babylonjs/core/Materials/material';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import '@babylonjs/core/Meshes/thinInstanceMesh';
import type { AssetLoader } from '../../core/loader';
import type { VegetationRule } from '../../data/schemas';
import type { WorldMaterials } from './materials';
import { chunkKey, type Placement } from './scatter';
import { isFloraId } from './floraIds';
import { buildFlora } from './flora';

interface Batch {
  mesh: Mesh;
  /** Mesh transform inside the model, baked into every instance matrix. */
  base: Matrix;
  buffer: Float32Array;
}

interface ModelGroup {
  batches: Batch[];
  chunks: Map<string, Placement[]>;
}

/**
 * Vegetation rendered with thin instances: one draw call per (model, sub-mesh), whatever the count.
 * Placements are bucketed in square chunks; when the camera changes chunk, the instance buffers are
 * refilled with the chunks within maxDistance only (distance culling, cheap on mobile).
 */
export class Vegetation {
  private readonly groups = new Map<string, ModelGroup>();
  private readonly hidden = new Set<Placement>();
  private lastKey = '';
  visible = 0;

  private enabled = true;

  private constructor(
    private readonly chunkSize: number,
    private maxDistance: number,
  ) {}

  /** Quality presets: draw radius and on/off (horizon islands); applied at the next update. */
  setMaxDistance(d: number): void {
    this.maxDistance = d;
    this.lastKey = '';
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    this.lastKey = '';
  }

  setPlacementVisible(placement: Placement, visible: boolean): void {
    if (visible) this.hidden.delete(placement);
    else this.hidden.add(placement);
    this.lastKey = '';
  }

  static async create(
    loader: AssetLoader,
    materials: WorldMaterials,
    rules: readonly VegetationRule[],
    placements: readonly Placement[],
    opts: { chunkSize: number; maxDistance: number; flora?: (id: string) => Material },
    onMissing: (id: string) => void,
  ): Promise<Vegetation> {
    const veg = new Vegetation(opts.chunkSize, opts.maxDistance);
    const windy = new Set(rules.filter((r) => r.wind).flatMap((r) => r.models));
    const byModel = new Map<string, Placement[]>();
    for (const p of placements) {
      let list = byModel.get(p.model);
      if (!list) byModel.set(p.model, (list = []));
      list.push(p);
    }
    await Promise.all(
      [...byModel].map(async ([modelId, list]) => {
        try {
          if (isFloraId(modelId)) {
            // Procedural plant: one generated mesh, no asset to load.
            if (!opts.flora) throw new Error('no flora material');
            const m = buildFlora(modelId, loader.scene);
            m.material = opts.flora(modelId);
            m.isPickable = false;
            m.alwaysSelectAsActiveMesh = true;
            m.doNotSyncBoundingInfo = true;
            const buffer = new Float32Array(list.length * 16);
            m.thinInstanceSetBuffer('matrix', buffer, 16, false);
            m.thinInstanceCount = 0;
            m.freezeWorldMatrix();
            veg.groups.set(modelId, { batches: [{ mesh: m, base: Matrix.Identity(), buffer }], chunks: chunksOf(list, opts.chunkSize) });
            return;
          }
          const container = await loader.model(modelId);
          const atlasId = loader.manifest.get(modelId).dependencies.find((d) => d.startsWith('texture.'));
          if (!atlasId) throw new Error(`${modelId} has no atlas dependency`);
          const atlas = await loader.texture(atlasId);
          const material = windy.has(modelId) ? materials.grassFor(atlasId, atlas) : materials.toonFor(atlasId, atlas);
          const entries = container.instantiateModelsToScene((n) => `veg-${modelId}:${n}`, false, { doNotInstantiate: true });
          const batches: Batch[] = [];
          for (const root of entries.rootNodes) {
            for (const m of root.getChildMeshes(false) as Mesh[]) {
              if (!m.getTotalVertices()) continue;
              const base = m.computeWorldMatrix(true).clone();
              m.setParent(null);
              m.position.setAll(0);
              m.rotationQuaternion = Quaternion.Identity();
              m.scaling.setAll(1);
              m.material = material;
              m.isPickable = false;
              m.alwaysSelectAsActiveMesh = true; // culling is done per chunk below
              m.doNotSyncBoundingInfo = true;
              const buffer = new Float32Array(list.length * 16);
              m.thinInstanceSetBuffer('matrix', buffer, 16, false);
              m.thinInstanceCount = 0;
              m.freezeWorldMatrix();
              batches.push({ mesh: m, base, buffer });
            }
            root.dispose(false, false);
          }
          for (const g of entries.animationGroups) g.dispose();
          veg.groups.set(modelId, { batches, chunks: chunksOf(list, opts.chunkSize) });
        } catch (e) {
          console.warn(`vegetation: ${modelId} unavailable`, e instanceof Error ? e.message : e);
          onMissing(modelId);
        }
      }),
    );
    return veg;
  }

  /** Refills the instance buffers around (x, z) when the viewer changes chunk. */
  update(x: number, z: number, force = false): void {
    const key = chunkKey(x, z, this.chunkSize);
    if (!force && key === this.lastKey) return;
    this.lastKey = key;
    const s = this.chunkSize;
    const reach = this.maxDistance + s * 0.71;
    const placement = new Matrix();
    const scale = new Vector3();
    const rot = new Quaternion();
    const pos = new Vector3();
    const tmp = new Matrix();
    this.visible = 0;
    for (const group of this.groups.values()) {
      let n = 0;
      for (const [k, list] of this.enabled ? group.chunks : []) {
        const [cx, cz] = k.split(',').map(Number) as [number, number];
        if (Math.hypot((cx + 0.5) * s - x, (cz + 0.5) * s - z) > reach) continue;
        for (const p of list) {
          if (this.hidden.has(p)) continue;
          scale.setAll(p.scale);
          Quaternion.RotationYawPitchRollToRef(p.yaw, 0, 0, rot);
          pos.set(p.x, p.y, p.z);
          Matrix.ComposeToRef(scale, rot, pos, placement);
          for (const b of group.batches) {
            b.base.multiplyToRef(placement, tmp);
            tmp.copyToArray(b.buffer, n * 16);
          }
          n++;
        }
      }
      for (const b of group.batches) {
        b.mesh.setEnabled(n > 0);
        b.mesh.thinInstanceCount = n;
        b.mesh.thinInstanceBufferUpdated('matrix');
      }
      this.visible += n;
    }
  }

  /** World origins currently submitted to the GPU, used by the scene inspector. */
  renderedOrigins(model: string): Array<[number, number]> {
    const batch = this.groups.get(model)?.batches[0];
    if (!batch) return [];
    return Array.from({ length: batch.mesh.thinInstanceCount }, (_, i) =>
      [batch.buffer[i * 16 + 12]!, batch.buffer[i * 16 + 14]!] as [number, number]);
  }

  get drawCalls(): number {
    let n = 0;
    for (const g of this.groups.values()) n += g.batches.length;
    return n;
  }

  dispose(): void {
    for (const g of this.groups.values()) for (const b of g.batches) b.mesh.dispose(false, false);
    this.groups.clear();
  }
}

function chunksOf(list: readonly Placement[], size: number): Map<string, Placement[]> {
  const chunks = new Map<string, Placement[]>();
  for (const p of list) {
    const k = chunkKey(p.x, p.z, size);
    let c = chunks.get(k);
    if (!c) chunks.set(k, (c = []));
    c.push(p);
  }
  return chunks;
}
