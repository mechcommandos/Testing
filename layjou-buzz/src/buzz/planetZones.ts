import '@babylonjs/core/Meshes/thinInstanceMesh';
import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import type { Material } from '@babylonjs/core/Materials/material';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AssetLoader } from '../core/loader';
import type { BuzzEngine } from '../data/buzzSchemas';
import type { EngineSettings } from '../data/schemas';
import type { WorldMaterials } from '../game/world/materials';
import type { TerrainLook } from '../game/world/terrain';
import type { CircleCollider } from '../game/player/controller';
import { groundShader, lightGround } from './planetGround';
import { placeModel } from './planetScene';
import type { PickupSpot } from './items';
import { hills, type PlanetSurface } from './surface';
import { groundMesh, planetZones, streamPlan, zoneCells, zoneContent, zoneCover, type DecorModel, type Zone, type ZoneContent } from './zones';
import { coverGeometry, type CoverColors } from './groundCover';

/**
 * The whole planet, streamed (D28). The planet is a closed world repeating every `period` metres, bent into a
 * sphere when drawn (curve.ts). The modelled centre (hub) is built by planetScene and always kept; the rest
 * of the period is cut into square zones built when the player comes near or heads their way, and released
 * behind. A zone is placed at its copy nearest to the player (positions, colliders and items follow when the
 * player loops round the planet):
 * - one ground mesh per zone (1 m grid) on World's splat shader, with a splat generated for the disc;
 * - decor: the planet's own models, one thin-instance mesh per model for all loaded zones (a draw call per
 *   model, whatever the number of zones);
 * - ground cover: clumps of blades, flowers and pebbles, one thin-instance mesh for all loaded zones (D30);
 * - items to pick up (clones of a prepared template), their colliders and soft shadows.
 * A coarse ground of the whole period (4 m grid), always there and slightly lower, fills the distance.
 * Building happens in the frame loop within a time budget, one zone at a time: no long frame.
 */
type World = BuzzEngine['world'];

export interface ZoneHooks {
  /** Items to pick up that appeared or went away with their zone. */
  pickups(added: { spot: PickupSpot; node: TransformNode }[], removed: string[]): void;
  /** Colliders changed (rebuild the player's environment). */
  colliders(): void;
  /** Soft shadows of a zone (null: remove them). */
  shadows(group: string, spots: { x: number; z: number; r: number }[] | null): void;
}

interface Template {
  /** Meshes with their local transform baked in, used as thin-instance hosts. */
  hosts: Mesh[];
  radius: number;
  height: number;
  /** Footprint centre offset at scale 1 (m). */
  cx: number;
  cz: number;
}

interface Loaded {
  zone: Zone;
  /** The copy of the zone in use: a whole number of periods (m). */
  ox: number;
  oz: number;
  content: ZoneContent;
  cover: ReturnType<typeof zoneCover>;
  ground: Mesh;
  pickups: { key: string; item: string; node: TransformNode; x: number; z: number }[];
  colliders: CircleCollider[];
}

/** Decor props kept per planet: a few families make a coherent landscape and few draw calls. */
const DECOR_MODELS = 10;
const SPLAT = 128;

export class PlanetZones {
  readonly root: TransformNode;
  readonly zones: Zone[];
  private readonly loaded = new Map<string, Loaded>();
  private readonly queue: string[] = [];
  private readonly templates = new Map<string, Template>();
  private readonly pickupTemplates = new Map<string, TransformNode>();
  private readonly dirty = new Set<string>();
  private readonly materials: ShaderMaterial[] = [];
  private splat: RawTexture | null = null;
  /** The material of every ground mesh near the player (zones and the adopted centre). */
  private near: Material | null = null;
  /** Ground meshes of the modelled centre that joined the planet's ground (tests). */
  adopted = 0;
  private far: Mesh | null = null;
  /** Ground cover: one clump drawn for every spot of the loaded zones (null: none on this preset). */
  private cover: Mesh | null = null;
  private coverDirty = false;
  private planTimer = 0;
  /** Where the player was at the last update. */
  private at = { x: 0, z: 0 };
  /** Soft shadows of each zone, relative to its canonical copy. */
  private readonly shadowSpots = new Map<string, { x: number; z: number; r: number }[]>();
  private readonly sun = new Vector3();
  /** Zones built and released since the planet was entered (tests and the debug line). */
  built = 0;
  released = 0;
  /** Longest single zone build (ms). */
  slowest = 0;

  private constructor(
    private readonly scene: Scene,
    private readonly planet: string,
    private readonly surface: PlanetSurface,
    private readonly world: World,
    private readonly seed: number,
    private readonly decor: DecorModel[],
    private readonly items: { item: string; model: string }[],
    private readonly hooks: ZoneHooks,
    private readonly collision: { radiusScale: number; minPropRadius: number },
    parent: TransformNode,
  ) {
    this.root = new TransformNode(`zones-${planet}`, scene);
    this.root.parent = parent;
    this.zones = planetZones(world.period, world.cell);
  }

  static async create(
    scene: Scene,
    o: {
      planet: string;
      parent: TransformNode;
      surface: PlanetSurface;
      world: World;
      seed: number;
      loader: AssetLoader;
      materials: WorldMaterials;
      palette: Record<string, string>;
      looks: TerrainLook[];
      /** Splat weights along the hub border (the generated ground continues it). */
      weights: number[];
      ground: BuzzEngine['ground'];
      terrain: EngineSettings['terrain'];
      ramp: Texture;
      /** Models the hub places, with the ones to keep out of the decor (puzzle, ship...). */
      models: readonly string[];
      exclude: ReadonlySet<string>;
      items: { item: string; model: string }[];
      collision: { radiusScale: number; minPropRadius: number };
      hooks: ZoneHooks;
      /**
       * One ground for the whole planet (D32): the modelled centre's own ground meshes take the generated
       * ground's material and its world-wide pattern, so nothing shows where the centre ends.
       */
      hub?: readonly AbstractMesh[];
      /** A planet whose ground is an effect of its own (Aquarion's jelly): the generated ground wears it too. */
      shared?: Material;
      /** Ground cover: its colours and a vertex-colour toon material with instancing (omitted: no cover). */
      cover?: { colors: CoverColors; material: ShaderMaterial };
    },
  ): Promise<PlanetZones> {
    // Decor templates: small and medium props of the planet, baked for thin instances.
    const candidates = [...new Set(o.models)].filter((m) => !o.exclude.has(m) && !o.items.some((i) => i.model === m));
    const templates = new Map<string, Template>();
    const temp = new TransformNode('zone-templates', scene);
    temp.setEnabled(false);
    for (const model of candidates) {
      const t = await template(scene, o.loader, o.materials, o.palette, model, temp).catch(() => null);
      if (t) templates.set(model, t);
    }
    const ranked = [...templates.entries()]
      .filter(([, t]) => t.height >= 0.15 && t.height <= 4.5 && t.radius <= 1.8)
      .sort((a, b) => hills(a[1].radius * 10, a[1].height * 10, o.seed) - hills(b[1].radius * 10, b[1].height * 10, o.seed));
    const keep = new Set(ranked.slice(0, DECOR_MODELS).map(([m]) => m));
    for (const [m, t] of templates) if (!keep.has(m)) for (const h of t.hosts) h.dispose();
    const decor = ranked.slice(0, DECOR_MODELS).map(([model, t]) => ({ model, radius: Math.max(0.3, t.radius) }));
    const z = new PlanetZones(scene, o.planet, o.surface, o.world, o.seed, decor, o.items, o.hooks, o.collision, o.parent);
    for (const m of keep) {
      const t = templates.get(m)!;
      for (const h of t.hosts) h.parent = z.root;
      z.templates.set(m, t);
    }
    // Item templates: one clone per item model, copied when a zone is built.
    for (const it of o.items) {
      if (z.pickupTemplates.has(it.model)) continue;
      const node = await placeModel(scene, o.loader, o.materials, o.palette, it.model, `zone-pickup-${it.model}`);
      node.parent = temp;
      z.pickupTemplates.set(it.model, node);
    }
    z.buildGround(o.looks, o.weights, o.ground, o.terrain, o.palette, o.ramp, o.shared);
    if (!o.shared) for (const m of o.hub ?? []) z.adopt(m);
    if (o.cover && o.world.cover > 0) {
      const g = coverGeometry(o.cover.colors);
      const mesh = new Mesh(`zone-cover-${o.planet}`, scene);
      const data = new VertexData();
      data.positions = g.positions;
      data.normals = g.normals;
      data.colors = g.colors;
      data.indices = g.indices;
      data.applyToMesh(mesh);
      mesh.material = o.cover.material;
      mesh.isPickable = false;
      mesh.parent = z.root;
      mesh.setEnabled(false);
      z.cover = mesh;
    }
    // Keep the templates (disabled) with the zones so that they are released with the planet.
    temp.parent = z.root;
    return z;
  }

  /** The ground materials (near zones, and the far ground pushed back in depth) and the coarse far mesh. */
  private buildGround(looks: TerrainLook[], weights: number[], ground: BuzzEngine['ground'], terrain: EngineSettings['terrain'], palette: Record<string, string>, ramp: Texture, shared?: Material): void {
    const P = this.world.period;
    const px = new Uint8Array(SPLAT * SPLAT * 4);
    const base = weights.length === 4 && weights.some((w) => w > 0) ? weights : [1, 0, 0, 0];
    for (let j = 0; j < SPLAT; j++) {
      for (let i = 0; i < SPLAT; i++) {
        // Texel centres over one period (the texture repeats with the planet).
        const x = ((i + 0.5) / SPLAT - 0.5) * P;
        const z = ((j + 0.5) / SPLAT - 0.5) * P;
        const w = base.map((b, c) => b * (0.35 + 1.3 * hills(x, z, this.seed + 101 * (c + 1), P)));
        const sum = w.reduce((a, b) => a + b, 0) || 1;
        for (let c = 0; c < 4; c++) px[(j * SPLAT + i) * 4 + c] = Math.round((w[c]! / sum) * 255);
      }
    }
    let far: Material;
    if (shared) {
      // The planet's own ground effect everywhere (it belongs to the shared materials: never disposed here).
      shared.backFaceCulling = false;
      // Opaque: the see-through jelly showed every layer of ground under it (hub over zones over the far mesh).
      shared.needAlphaBlending = () => false;
      shared.forceDepthWrite = true;
      this.near = far = shared;
    } else {
      this.splat = RawTexture.CreateRGBATexture(px, SPLAT, SPLAT, this.scene, false, false);
      const near = groundShader(this.scene, `zone-ground-${this.planet}`, looks, ground, terrain, palette, this.splat, ramp);
      const back = groundShader(this.scene, `zone-far-${this.planet}`, looks, ground, terrain, palette, this.splat, ramp);
      for (const m of [near, back]) m.backFaceCulling = false;
      // The far ground loses every depth tie with the zones and the hub drawn over it.
      back.zOffset = 2;
      back.zOffsetUnits = 8;
      this.materials.push(near, back);
      this.near = near;
      far = back;
    }
    const fs = this.world.farStep;
    const hub = this.surface.hub;
    // One period of cells on the grid of the hub's corner (one more row and column overlap the seam).
    const cells: [number, number][] = [];
    const n = P / fs;
    const x0 = hub.minX - Math.ceil((hub.minX + P / 2) / fs) * fs;
    const z0 = hub.minZ - Math.ceil((hub.minZ + P / 2) / fs) * fs;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const x = x0 + i * fs;
        const z = z0 + j * fs;
        if (x >= hub.minX && x + fs <= hub.maxX && z >= hub.minZ && z + fs <= hub.maxZ) continue;
        cells.push([x, z]);
      }
    }
    this.far = this.mesh(`zone-far-${this.planet}`, groundMesh(cells, fs, this.surface, 0.3), far);
  }

  /** A ground mesh of the modelled centre joins the planet's ground: same material, same pattern coordinates. */
  private adopt(mesh: AbstractMesh): void {
    if (!this.near || !(mesh instanceof Mesh)) return;
    const positions = mesh.getVerticesData(VertexBuffer.PositionKind);
    if (!positions) return;
    mesh.makeGeometryUnique();
    mesh.computeWorldMatrix(true);
    const world = mesh.getWorldMatrix();
    const P = this.world.period;
    const uvs = new Float32Array((positions.length / 3) * 2);
    const p = new Vector3();
    for (let v = 0; v < positions.length / 3; v++) {
      Vector3.TransformCoordinatesFromFloatsToRef(positions[v * 3]!, positions[v * 3 + 1]!, positions[v * 3 + 2]!, world, p);
      uvs[v * 2] = p.x / P + 0.5;
      uvs[v * 2 + 1] = p.z / P + 0.5;
    }
    mesh.setVerticesData(VertexBuffer.UVKind, uvs, false);
    mesh.material = this.near;
    this.adopted++;
  }

  private mesh(name: string, g: ReturnType<typeof groundMesh>, material: Material): Mesh {
    const mesh = new Mesh(name, this.scene);
    const data = new VertexData();
    data.positions = g.positions;
    data.normals = g.normals;
    data.uvs = g.uvs;
    data.indices = g.indices;
    data.applyToMesh(mesh);
    mesh.material = material;
    mesh.isPickable = false;
    mesh.parent = this.root;
    return mesh;
  }

  /** Builds every zone around a point now (entering the planet: nothing pops in front of the player). */
  loadAround(x: number, z: number): void {
    this.at = { x, z };
    const plan = streamPlan(this.zones, new Set(this.loaded.keys()), { x, z }, { x: 0, z: 0 }, this.world);
    for (const id of plan.unload) this.release(id);
    for (const id of plan.load) this.build(id);
    this.flush();
  }

  /** The copy of a zone nearest to the player (offsets in whole periods). */
  private copyOf(zone: Zone): { ox: number; oz: number } {
    const P = this.world.period;
    return { ox: P * Math.round((this.at.x - zone.x) / P), oz: P * Math.round((this.at.z - zone.z) / P) };
  }

  /** Moves the zones whose nearest copy changed (the player went round the planet, or jumped a period). */
  private follow(): void {
    let moved = false;
    for (const l of this.loaded.values()) {
      const { ox, oz } = this.copyOf(l.zone);
      if (ox === l.ox && oz === l.oz) continue;
      const dx = ox - l.ox;
      const dz = oz - l.oz;
      l.ox = ox;
      l.oz = oz;
      l.ground.position.set(ox, 0, oz);
      this.coverDirty ||= l.cover.length > 0;
      for (const p of l.content.props) this.dirty.add(p.model);
      for (const c of l.colliders) {
        c.x += dx;
        c.z += dz;
      }
      for (const p of l.pickups) {
        p.x += dx;
        p.z += dz;
        p.node.position.x += dx;
        p.node.position.z += dz;
      }
      if (l.pickups.length) {
        const keys = l.pickups.map((p) => p.key);
        this.hooks.pickups(l.pickups.map((p) => ({ spot: { key: p.key, item: p.item, prop: -1, x: p.x, z: p.z }, node: p.node })), keys);
      }
      this.hooks.shadows(`zone:${l.zone.id}`, this.shadowSpots.get(l.zone.id)?.map((s) => ({ ...s, x: s.x + ox, z: s.z + oz })) ?? null);
      moved ||= l.colliders.length > 0;
    }
    if (moved) this.hooks.colliders();
  }

  /** Per frame: plans a few times a second, then builds the queued zones within the time budget. */
  update(dt: number, pos: { x: number; z: number }, vel: { x: number; z: number }): void {
    this.planTimer -= dt;
    const jumped = Math.hypot(pos.x - this.at.x, pos.z - this.at.z) > this.world.period / 4;
    this.at = { x: pos.x, z: pos.z };
    if (this.planTimer <= 0 || jumped) {
      this.planTimer = 0.2;
      this.follow();
      const plan = streamPlan(this.zones, new Set(this.loaded.keys()), pos, vel, this.world);
      for (const id of plan.unload) this.release(id);
      this.queue.length = 0;
      this.queue.push(...plan.load);
    }
    const start = performance.now();
    // At least one zone per frame when one is due; more while the budget lasts.
    while (this.queue.length && (performance.now() - start < this.world.budgetMs || performance.now() === start)) {
      const id = this.queue.shift()!;
      if (!this.loaded.has(id)) this.build(id);
      if (performance.now() - start >= this.world.budgetMs) break;
    }
    this.flush();
  }

  private build(id: string): void {
    const zone = this.zones.find((z) => z.id === id);
    if (!zone || this.loaded.has(id)) return;
    const t0 = performance.now();
    const s = this.surface;
    const { ox, oz } = this.copyOf(zone);
    const cells = zoneCells(zone, this.world.cell, this.world.step, s.hub, this.world.period);
    const ground = this.mesh(`zone-${id}`, groundMesh(cells, this.world.step, s), this.near!);
    ground.position.set(ox, 0, oz);
    const free = (x: number, z: number, clearance: number) => !s.inHub(x, z, 1.5 + clearance);
    const content = zoneContent(zone, this.world.cell, this.seed, this.decor, this.items, { props: this.world.props, pickups: this.world.pickups }, free, this.planet);
    const cover = this.cover ? zoneCover(zone, this.world.cell, this.seed, this.world.cover, (x, z) => !s.inHub(x, z, 0.3)) : [];
    this.coverDirty ||= cover.length > 0;
    const colliders: CircleCollider[] = [];
    const shadows: { x: number; z: number; r: number }[] = [];
    for (const p of content.props) {
      const t = this.templates.get(p.model);
      if (!t) continue;
      this.dirty.add(p.model);
      const r = t.radius * p.scale;
      const c = Math.cos(p.yaw);
      const sn = Math.sin(p.yaw);
      // Footprint centre: the model's offset turned by the yaw.
      const ox0 = (t.cx * c + t.cz * sn) * p.scale;
      const oz0 = (-t.cx * sn + t.cz * c) * p.scale;
      const radius = r * this.collision.radiusScale;
      const cx = p.x + ox0;
      const cz = p.z + oz0;
      if (radius >= this.collision.minPropRadius) colliders.push({ x: cx + ox, z: cz + oz, radius, top: s.heightAt(p.x, p.z) + t.height * p.scale });
      if (t.height * p.scale >= 0.45 && r <= 2.2) shadows.push({ x: cx, z: cz, r: Math.min(1.25, r * 1.05) });
    }
    const pickups: Loaded['pickups'] = [];
    const added: { spot: PickupSpot; node: TransformNode }[] = [];
    for (const p of content.pickups) {
      const tpl = this.pickupTemplates.get(p.model);
      if (!tpl) continue;
      const node = tpl.clone(`pickup-${p.key}`, this.root)!;
      node.setEnabled(true);
      node.position.set(p.x + ox, s.heightAt(p.x, p.z), p.z + oz);
      node.rotation.y = (p.x * 7 + p.z * 3) % (Math.PI * 2);
      pickups.push({ key: p.key, item: p.item, node, x: p.x + ox, z: p.z + oz });
      added.push({ spot: { key: p.key, item: p.item, prop: -1, x: p.x + ox, z: p.z + oz }, node });
    }
    this.loaded.set(id, { zone, ox, oz, content, cover, ground, pickups, colliders });
    if (added.length) this.hooks.pickups(added, []);
    this.shadowSpots.set(id, shadows);
    if (shadows.length) this.hooks.shadows(`zone:${id}`, shadows.map((sh) => ({ ...sh, x: sh.x + ox, z: sh.z + oz })));
    if (colliders.length) this.hooks.colliders();
    this.built++;
    this.slowest = Math.max(this.slowest, performance.now() - t0);
  }

  private release(id: string): void {
    const l = this.loaded.get(id);
    if (!l) return;
    this.loaded.delete(id);
    l.ground.dispose();
    this.coverDirty ||= l.cover.length > 0;
    for (const p of l.content.props) this.dirty.add(p.model);
    for (const p of l.pickups) p.node.dispose();
    if (l.pickups.length) this.hooks.pickups([], l.pickups.map((p) => p.key));
    this.shadowSpots.delete(id);
    this.hooks.shadows(`zone:${id}`, null);
    if (l.colliders.length) this.hooks.colliders();
    this.released++;
  }

  /** Rebuilds the thin-instance buffers of the models whose zones changed. */
  private flush(): void {
    for (const model of this.dirty) {
      const t = this.templates.get(model);
      if (!t) continue;
      const list = [...this.loaded.values()].flatMap((l) => l.content.props.filter((p) => p.model === model).map((p) => ({ p, ox: l.ox, oz: l.oz })));
      const buffer = new Float32Array(list.length * 16);
      list.forEach(({ p, ox, oz }, i) =>
        Matrix.Compose(new Vector3(p.scale, p.scale, p.scale), Quaternion.FromEulerAngles(0, p.yaw, 0), new Vector3(p.x + ox, this.surface.heightAt(p.x, p.z) - 0.04, p.z + oz)).copyToArray(buffer, i * 16),
      );
      for (const h of t.hosts) {
        h.thinInstanceSetBuffer('matrix', list.length ? buffer : null, 16, true);
        h.setEnabled(list.length > 0);
        if (list.length) h.thinInstanceRefreshBoundingInfo(false);
      }
    }
    this.dirty.clear();
    if (this.cover && this.coverDirty) {
      this.coverDirty = false;
      const list = [...this.loaded.values()].flatMap((l) => l.cover.map((c) => ({ c, ox: l.ox, oz: l.oz })));
      const buffer = new Float32Array(list.length * 16);
      list.forEach(({ c, ox, oz }, i) =>
        Matrix.Compose(new Vector3(c.scale, c.scale, c.scale), Quaternion.FromEulerAngles(0, c.yaw, 0), new Vector3(c.x + ox, this.surface.heightAt(c.x, c.z) - 0.01, c.z + oz)).copyToArray(buffer, i * 16),
      );
      this.cover.thinInstanceSetBuffer('matrix', list.length ? buffer : null, 16, true);
      this.cover.setEnabled(list.length > 0);
      if (list.length) this.cover.thinInstanceRefreshBoundingInfo(false);
    }
  }

  /** Clumps of ground cover drawn now. */
  get coverCount(): number {
    return this.cover ? [...this.loaded.values()].reduce((n, l) => n + l.cover.length, 0) : 0;
  }

  colliders(): CircleCollider[] {
    return [...this.loaded.values()].flatMap((l) => l.colliders);
  }

  updateLighting(l: Parameters<typeof lightGround>[1]): void {
    for (const m of this.materials) lightGround(m, l, this.sun);
  }

  get loadedIds(): string[] {
    return [...this.loaded.keys()];
  }

  get pending(): number {
    return this.queue.length;
  }

  /** Decor instances drawn now. */
  get instances(): number {
    return [...this.loaded.values()].reduce((n, l) => n + l.content.props.filter((p) => this.templates.has(p.model)).length, 0);
  }

  get decorModels(): string[] {
    return this.decor.map((d) => d.model);
  }

  dispose(): void {
    for (const id of [...this.loaded.keys()]) this.release(id);
    this.far?.dispose();
    for (const m of this.materials) m.dispose(true, false);
    this.splat?.dispose();
    this.root.dispose(false, false);
  }
}

/** A model as thin-instance hosts: each mesh with its place in the model baked into its own geometry. */
async function template(scene: Scene, loader: AssetLoader, materials: WorldMaterials, palette: Record<string, string>, model: string, parent: TransformNode): Promise<Template | null> {
  const node = await placeModel(scene, loader, materials, palette, model, `tpl-${model}`);
  node.computeWorldMatrix(true);
  const meshes = node.getChildMeshes(false).filter((m): m is Mesh => m instanceof Mesh && m.getTotalVertices() > 0);
  // The vertex-toon shader (standalone models) has no instancing: such models stay out of the decor.
  if (!meshes.length || meshes.some((m) => m.material?.name === 'vertex-toon' || !m.material)) {
    node.dispose();
    return null;
  }
  const { min, max } = node.getHierarchyBoundingVectors(true);
  const hosts = meshes.map((m) => {
    m.computeWorldMatrix(true);
    const host = m.clone(`decor-${model}-${m.name}`, null, true)!;
    host.makeGeometryUnique();
    host.position.setAll(0);
    host.rotationQuaternion = null;
    host.rotation.setAll(0);
    host.scaling.setAll(1);
    host.bakeTransformIntoVertices(m.getWorldMatrix());
    host.isPickable = false;
    host.parent = parent;
    host.setEnabled(false);
    return host;
  });
  node.dispose();
  return {
    hosts,
    radius: Math.min(max.x - min.x, max.z - min.z) / 2,
    height: max.y - min.y,
    cx: (min.x + max.x) / 2,
    cz: (min.z + max.z) / 2,
  };
}
