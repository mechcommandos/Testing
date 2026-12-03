import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import type { AssetLoader } from '../../core/loader';
import type { Cabin, Furniture } from '../../data/schemas';
import type { WorldMaterials } from '../world/materials';
import { toonForModel } from '../world/zone';
import type { CabinLayout, PlacedFurniture } from './layout';

export async function instance(loader: AssetLoader, materials: WorldMaterials, model: string, name: string): Promise<TransformNode> {
  const container = await loader.model(model);
  const material = await toonForModel(loader, materials, model);
  const entries = container.instantiateModelsToScene((n) => `${name}:${n}`, false, { doNotInstantiate: true });
  const node = new TransformNode(name, loader.scene);
  for (const r of entries.rootNodes) r.parent = node;
  for (const m of node.getChildMeshes()) {
    m.material = material;
    m.isPickable = false;
  }
  return node;
}

export interface BuiltCabin {
  root: TransformNode;
  /** Roof, chimney and the wall facing the decoration camera (door side), hidden in decoration view. */
  roof: TransformNode[];
  floors: AbstractMesh[];
  /** Height of the floor surface above the cabin origin. */
  floorTop: number;
}

/** Builds a cabin from its cabins.json parts (positions are relative to the first floor cell). */
export async function buildCabin(loader: AssetLoader, materials: WorldMaterials, cabin: Cabin, origin: { x: number; y: number; z: number }): Promise<BuiltCabin> {
  const root = new TransformNode(`cabin-${cabin.id}`, loader.scene);
  root.position.set(origin.x, origin.y, origin.z);
  const out: BuiltCabin = { root, roof: [], floors: [], floorTop: 0 };
  const frontZ = Math.min(...cabin.parts.filter((p) => p.model.endsWith('cabin-floor')).map((p) => p.position[2])) - cabin.gridMeters / 2;
  const isFront = (model: string, z: number) => /cabin-(wall|door|window)$/.test(model) && Math.abs(z - frontZ) < 0.05;
  await Promise.all(
    cabin.parts.map(async (p, i) => {
      const node = await instance(loader, materials, p.model, `cabin-${cabin.id}-${i}`);
      node.parent = root;
      node.position.set(...p.position);
      node.rotation.y = p.yaw;
      if (p.scale) node.scaling.set(...p.scale);
      if (p.model.endsWith('cabin-roof') || p.model.endsWith('cabin-chimney') || isFront(p.model, p.position[2])) out.roof.push(node);
      if (p.model.endsWith('cabin-floor')) {
        for (const m of node.getChildMeshes()) {
          m.isPickable = true;
          out.floors.push(m);
        }
      }
    }),
  );
  root.computeWorldMatrix(true);
  for (const f of out.floors) {
    f.computeWorldMatrix(true);
    out.floorTop = Math.max(out.floorTop, f.getBoundingInfo().boundingBox.maximumWorld.y - origin.y);
  }
  return out;
}

/** Keeps furniture nodes in sync with the layout state; measures footprints from the real models. */
export class FurnitureView {
  private readonly nodes = new Map<number, { node: TransformNode; key: string }>();
  private readonly sizes = new Map<string, { w: number; d: number; cx: number; cz: number }>();
  readonly byMesh = new Map<AbstractMesh, number>();

  constructor(
    private readonly loader: AssetLoader,
    private readonly materials: WorldMaterials,
    private readonly furniture: Map<string, Furniture>,
    private readonly cabin: BuiltCabin,
    private readonly step: number,
  ) {}

  private model(id: string, variant: number): string {
    const f = this.furniture.get(id);
    if (!f) throw new Error(`Unknown furniture ${id}`);
    return (f.variants[variant] ?? f.variants[0]!).model;
  }

  size = (id: string): { w: number; d: number } => this.sizes.get(id) ?? { w: this.step, d: this.step };

  /** Loads the first variant once to measure the footprint (rounded up to the grid). */
  async measure(id: string): Promise<void> {
    if (this.sizes.has(id)) return;
    const node = await instance(this.loader, this.materials, this.model(id, 0), `measure-${id}`);
    const { min, max } = node.getHierarchyBoundingVectors(true);
    node.dispose(false, false);
    const up = (v: number) => Math.max(this.step, Math.ceil((v - 0.02) / this.step) * this.step);
    this.sizes.set(id, { w: up(max.x - min.x), d: up(max.z - min.z), cx: (min.x + max.x) / 2, cz: (min.z + max.z) / 2 });
  }

  /** Creates, moves or removes nodes so they match `layout`. */
  async sync(layout: CabinLayout): Promise<void> {
    const live = new Set<number>();
    for (const it of layout.state.items) {
      live.add(it.uid);
      const key = `${it.furniture}:${it.variant}`;
      let entry = this.nodes.get(it.uid);
      if (entry && entry.key !== key) {
        this.drop(it.uid);
        entry = undefined;
      }
      if (!entry) {
        const node = await instance(this.loader, this.materials, this.model(it.furniture, it.variant), `furniture-${it.uid}`);
        node.parent = this.cabin.root;
        for (const m of node.getChildMeshes()) {
          m.isPickable = true;
          this.byMesh.set(m, it.uid);
        }
        entry = { node, key };
        this.nodes.set(it.uid, entry);
      }
      this.pose(entry.node, it);
    }
    for (const uid of [...this.nodes.keys()]) if (!live.has(uid)) this.drop(uid);
  }

  private pose(node: TransformNode, it: PlacedFurniture): void {
    const s = this.sizes.get(it.furniture);
    const yaw = (it.rot * Math.PI) / 2;
    // Rotate the model about its footprint centre.
    const cx = s?.cx ?? 0;
    const cz = s?.cz ?? 0;
    const c = Math.cos(yaw);
    const sn = Math.sin(yaw);
    node.rotation.y = yaw;
    node.position.set(it.x - (cx * c + cz * sn), this.cabin.floorTop, it.z - (-cx * sn + cz * c));
  }

  private drop(uid: number): void {
    const e = this.nodes.get(uid);
    if (!e) return;
    for (const m of e.node.getChildMeshes()) this.byMesh.delete(m);
    e.node.dispose(false, false);
    this.nodes.delete(uid);
  }

  nodeOf(uid: number): TransformNode | undefined {
    return this.nodes.get(uid)?.node;
  }
}
