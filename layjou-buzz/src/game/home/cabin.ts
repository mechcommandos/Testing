import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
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

export interface GableRoof {
  rise: number;
  overhang: number;
  thickness: number;
}

/** UV of the vertex whose normal best matches `dir`: where a model's atlas holds that face's color. */
async function faceUv(loader: AssetLoader, materials: WorldMaterials, model: string, dir: [number, number, number]): Promise<{ uv: [number, number]; material: Awaited<ReturnType<typeof toonForModel>>; side: number }> {
  const node = await instance(loader, materials, model, `uv-${model}`);
  let best = -Infinity;
  let side = 0;
  let uv: [number, number] = [0.5, 0.5];
  for (const m of node.getChildMeshes()) {
    const n = m.getVerticesData(VertexBuffer.NormalKind);
    const t = m.getVerticesData(VertexBuffer.UVKind);
    if (!n || !t) continue;
    if (m instanceof Mesh) side = m.sideOrientation;
    for (let i = 0; i < n.length / 3; i++) {
      const d = n[i * 3]! * dir[0] + n[i * 3 + 1]! * dir[1] + n[i * 3 + 2]! * dir[2];
      if (d > best + 1e-4) {
        best = d;
        uv = [t[i * 2]!, t[i * 2 + 1]!];
      }
    }
  }
  node.dispose(false, false);
  return { uv, material: await toonForModel(loader, materials, model), side };
}

/**
 * Two-sided roof over the cabin floor rectangle: two sloped slabs meeting at a ridge that runs from
 * the door side to the back, with the gable ends filled in the wall color. Colors come from the
 * cabin-roof and cabin-wall atlases, so it matches the other cabin parts.
 */
async function buildGableRoof(loader: AssetLoader, materials: WorldMaterials, rect: { minX: number; maxX: number; minZ: number; maxZ: number }, baseY: number, roof: GableRoof, parent: TransformNode): Promise<TransformNode> {
  const node = new TransformNode('cabin-gable-roof', loader.scene);
  node.parent = parent;
  const top = await faceUv(loader, materials, 'model.cabin-roof', [0, 1, 0]);
  const wall = await faceUv(loader, materials, 'model.cabin-wall', [0, 0, 1]);
  const cx = (rect.minX + rect.maxX) / 2;
  const half = (rect.maxX - rect.minX) / 2;
  const ridgeY = baseY + roof.rise;
  const slope = roof.rise / half;
  const z0 = rect.minZ - roof.overhang;
  const z1 = rect.maxZ + roof.overhang;
  const eaveX = half + roof.overhang;
  const eaveY = ridgeY - slope * eaveX;

  const mesh = (name: string, uv: [number, number], quads: number[][][]): Mesh => {
    const positions: number[] = [];
    const indices: number[] = [];
    const uvs: number[] = [];
    // Every face both ways (a few dozen triangles): no winding to get wrong, seen from inside too.
    for (const q of quads.flatMap((f) => [f, [...f].reverse()])) {
      const b = positions.length / 3;
      for (const v of q) {
        positions.push(...v);
        uvs.push(...uv);
      }
      if (q.length === 4) indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
      else indices.push(b, b + 1, b + 2);
    }
    const normals: number[] = [];
    VertexData.ComputeNormals(positions, indices, normals);
    const vd = new VertexData();
    Object.assign(vd, { positions, indices, uvs, normals });
    const m = new Mesh(name, loader.scene);
    // Same orientation as the loaded cabin parts, so the far view can merge them (faces are two-sided).
    m.sideOrientation = top.side;
    vd.applyToMesh(m);
    m.parent = node;
    m.isPickable = false;
    return m;
  };

  // Each slab: top, underside, eave edge and the two gable-side edges (counter-clockwise from outside).
  const quads: number[][][] = [];
  const t = roof.thickness;
  for (const side of [-1, 1]) {
    const ex = cx + side * eaveX;
    const topRidge = [cx, ridgeY + t, 0];
    const topEave = [ex, eaveY + t, 0];
    const lowRidge = [cx, ridgeY, 0];
    const lowEave = [ex, eaveY, 0];
    const at = (p: number[], z: number) => [p[0]!, p[1]!, z];
    quads.push(
      [at(topRidge, z0), at(topEave, z0), at(topEave, z1), at(topRidge, z1)],
      [at(lowRidge, z1), at(lowEave, z1), at(lowEave, z0), at(lowRidge, z0)],
      [at(topEave, z0), at(lowEave, z0), at(lowEave, z1), at(topEave, z1)],
      [at(topRidge, z0), at(lowRidge, z0), at(lowEave, z0), at(topEave, z0)],
      [at(topEave, z1), at(lowEave, z1), at(lowRidge, z1), at(topRidge, z1)],
    );
  }
  mesh('cabin-roof-slopes', top.uv, quads).material = top.material;

  // Gable triangles above the front and back walls, both faces.
  const tri: number[][][] = [];
  for (const z of [rect.minZ, rect.maxZ]) {
    const a = [rect.minX, baseY, z];
    const b = [rect.maxX, baseY, z];
    const c = [cx, ridgeY - slope * 0.02, z];
    tri.push([a, c, b]);
  }
  mesh('cabin-roof-gables', wall.uv, tri).material = wall.material;
  return node;
}

/** Builds a cabin from its cabins.json parts (positions are relative to the first floor cell). */
export async function buildCabin(loader: AssetLoader, materials: WorldMaterials, cabin: Cabin, origin: { x: number; y: number; z: number }, roof?: GableRoof): Promise<BuiltCabin> {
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
  if (roof) {
    const floors = cabin.parts.filter((p) => p.model.endsWith('cabin-floor'));
    const h = cabin.gridMeters / 2;
    const rect = {
      minX: Math.min(...floors.map((f) => f.position[0])) - h,
      maxX: Math.max(...floors.map((f) => f.position[0])) + h,
      minZ: Math.min(...floors.map((f) => f.position[2])) - h,
      maxZ: Math.max(...floors.map((f) => f.position[2])) + h,
    };
    // Wall tops: the walls stand on the floor (0.15 m) and are 2 m tall.
    out.roof.push(await buildGableRoof(loader, materials, rect, 2.15, roof, root));
  }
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
