import '@babylonjs/core/Meshes/thinInstanceMesh';
import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { AssetLoader } from '../core/loader';
import type { WorldMaterials } from '../game/world/materials';
import { placeModel, type PlanetScene } from './planetScene';

/**
 * What surrounds the playable ground (D25): the planet's round body under and beyond the terrain,
 * big rocks on its rim, neighbour planets in the sky and soft round shadows under props.
 * Everything is procedural or cloned from the zone's own models: no new asset id.
 */

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => {
  const c = Color3.FromHexString(hex);
  return [c.r, c.g, c.b];
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Where the flat ground ends and the planet starts to curve away. */
export const RIM_START = 13;
const RIM_END = 95;
const CURVE = 70;

/** Pure: height of the planet body at a distance from the centre, below the edge height. */
export function bodyHeight(edgeY: number, r: number): number {
  const d = Math.max(0, r - RIM_START);
  return edgeY - (d * d) / (2 * CURVE);
}

/** Pure: deterministic pseudo-random in [0, 1) from an index and a salt. */
export function scatter(i: number, salt: number): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export interface SkyBody {
  /** Direction from the viewer (unit-ish), size in metres at 100 m. */
  dir: [number, number, number];
  size: number;
  color: string;
  band: string;
  ring: boolean;
}

/** Pure: the neighbour planets shown in the sky of a planet, from the universe order (their own colours). */
export function skyBodies(planets: readonly { id: string; color: string; band: string }[], current: string): SkyBody[] {
  const others = planets.filter((p) => p.id !== current);
  const k = Math.max(0, planets.findIndex((p) => p.id === current));
  return others.slice(0, 4).map((p, i) => {
    const az = ((i + 0.35 + k * 0.23) / Math.min(4, others.length)) * Math.PI * 2;
    const el = 0.1 + scatter(i, k + 1) * 0.3;
    return {
      dir: [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)],
      size: 9 + scatter(i, k + 7) * 12,
      color: p.color,
      band: p.band,
      ring: i % 2 === 0,
    };
  });
}

export interface DressingOptions {
  /** Ground colours near the edge (palette hex): base and shade. */
  ground: string;
  shade: string;
  /** Fallback horizon colour when the sky texture cannot be read. */
  horizon: string;
  bodies: SkyBody[];
  /** Models never cloned on the rim (puzzle props). */
  exclude: ReadonlySet<string>;
  /** Rim rocks and sky bodies are skipped on the low quality preset. */
  rich: boolean;
  skyTexture: BaseTexture | null;
  /**
   * The whole planet is walkable and drawn round (D28): no body skirt nor rim rocks around the modelled
   * square, the generated ground (planetZones.ts) goes on all the way round.
   */
  round?: boolean;
}

function paint(mesh: Mesh, color: (x: number, y: number, z: number) => Rgb): void {
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind)!;
  const out = new Float32Array((pos.length / 3) * 4);
  for (let i = 0; i < pos.length / 3; i++) {
    const c = color(pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!);
    out.set([c[0], c[1], c[2], 1], i * 4);
  }
  mesh.setVerticesData(VertexBuffer.ColorKind, out);
}

async function horizonColor(texture: BaseTexture | null, fallback: string): Promise<Rgb> {
  try {
    const size = texture?.getSize();
    const px = (await texture?.readPixels()) as Uint8Array | null | undefined;
    if (!px || !size || !size.width) return rgb(fallback);
    // The sky sphere maps v = 0.5 to the horizon: average that row.
    const row = Math.floor(size.height / 2);
    let r = 0;
    let g = 0;
    let b = 0;
    for (let x = 0; x < size.width; x++) {
      const i = (row * size.width + x) * 4;
      r += px[i]!;
      g += px[i + 1]!;
      b += px[i + 2]!;
    }
    const n = size.width * 255;
    return r + g + b > 0 ? [r / n, g / n, b / n] : rgb(fallback);
  } catch {
    return rgb(fallback);
  }
}

export class PlanetDressing {
  readonly root: TransformNode;
  private readonly heavens: TransformNode;
  private shadows: Mesh | null = null;
  private playerShadow: Mesh | null = null;
  private readonly spots: { x: number; y: number; z: number; r: number }[] = [];
  /** Shadows added and removed together (a zone of the planet). */
  private readonly groups = new Map<string, { x: number; y: number; z: number; r: number }[]>();
  private readonly spin: { node: TransformNode; speed: number }[] = [];
  private shadowMaterial: StandardMaterial | null = null;
  /** Rim rocks placed, sky bodies shown (tests). */
  /** The sky's colour at the horizon: distant things melt into it (D30). */
  horizon = new Color3(0.72, 0.65, 0.91);
  rim = 0;
  bodies = 0;
  edgeY = 0;

  private constructor(
    private readonly scene: Scene,
    private readonly planet: PlanetScene,
  ) {
    this.root = new TransformNode(`dressing-${planet.planet}`, scene);
    this.root.parent = planet.root;
    this.heavens = new TransformNode(`heavens-${planet.planet}`, scene);
    this.heavens.parent = planet.root;
  }

  static async build(
    scene: Scene,
    planet: PlanetScene,
    loader: AssetLoader,
    materials: WorldMaterials,
    palette: Record<string, string>,
    toon: ShaderMaterial,
    zoneProps: readonly { model: string }[],
    o: DressingOptions,
  ): Promise<PlanetDressing> {
    const d = new PlanetDressing(scene, planet);
    const far = await horizonColor(o.skyTexture, o.horizon);
    d.horizon = new Color3(far[0], far[1], far[2]);
    if (!o.round) d.buildBody(toon, rgb(o.ground), rgb(o.shade), far);
    d.buildShadows(zoneProps);
    if (o.rich) {
      d.buildHeavens(toon, o.bodies, far);
      if (!o.round) await d.buildRim(loader, materials, palette, zoneProps, o.exclude);
    }
    return d;
  }

  /** The round body: a skirt around the terrain square, flat near it then curving down to the horizon colour. */
  private buildBody(toon: ShaderMaterial, ground: Rgb, shade: Rgb, far: Rgb): void {
    const g = this.planet.ground;
    const b = g.bounds;
    // Perimeter heights of the terrain: the body meets its lowest point, a curtain closes the rest.
    const N = 24;
    const edge: { x: number; z: number; y: number }[] = [];
    for (let i = 0; i < N; i++) {
      const t = i / N;
      edge.push({ x: b.minX + (b.maxX - b.minX) * t, z: b.minZ, y: 0 });
    }
    for (let i = 0; i < N; i++) edge.push({ x: b.maxX, z: b.minZ + ((b.maxZ - b.minZ) * i) / N, y: 0 });
    for (let i = 0; i < N; i++) edge.push({ x: b.maxX - ((b.maxX - b.minX) * i) / N, z: b.maxZ, y: 0 });
    for (let i = 0; i < N; i++) edge.push({ x: b.minX, z: b.maxZ - ((b.maxZ - b.minZ) * i) / N, y: 0 });
    for (const e of edge) e.y = g.heightAt(e.x * 0.999, e.z * 0.999);
    const edgeY = Math.min(...edge.map((e) => e.y)) - 0.02;
    this.edgeY = edgeY;

    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const push = (x: number, y: number, z: number, c: Rgb) => {
      positions.push(x, y, z);
      colors.push(c[0], c[1], c[2], 1);
      return positions.length / 3 - 1;
    };
    // Rings from the terrain perimeter outwards: the first ring is the perimeter itself (no gap).
    const M = edge.length;
    const radii = [0, 0.6, 2, 5, 10, 18, 30, 48, 70, RIM_END - RIM_START + 6];
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    const half = Math.max(b.maxX - b.minX, b.maxZ - b.minZ) / 2;
    const ring = (k: number): number[] =>
      edge.map((e) => {
        const out = radii[k]!;
        const len = Math.hypot(e.x - cx, e.z - cz) || 1;
        // Square at the terrain, round further out.
        const round = smooth(0, 12, out);
        const r = len + out + (half * 1.2 - len) * round;
        const x = cx + ((e.x - cx) / len) * r;
        const z = cz + ((e.z - cz) / len) * r;
        const y = k === 0 ? e.y : bodyHeight(edgeY, Math.max(RIM_START, RIM_START + out - 1.2)) + (k === 1 ? (e.y - edgeY) * 0.35 : 0);
        const tint = mix(mix(ground, shade, smooth(0, 6, out) * 0.55), far, smooth(22, 80, out));
        return push(x, y, z, tint);
      });
    let prev = ring(0);
    for (let k = 1; k < radii.length; k++) {
      const next = ring(k);
      for (let i = 0; i < M; i++) {
        const j = (i + 1) % M;
        indices.push(prev[i]!, next[i]!, prev[j]!, prev[j]!, next[i]!, next[j]!);
      }
      prev = next;
    }
    const normals: number[] = [];
    VertexData.ComputeNormals(positions, indices, normals);
    // Whatever the winding, the body faces up.
    if ((normals[1] ?? 1) < 0) {
      for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2]!, indices[i + 1]!];
      VertexData.ComputeNormals(positions, indices, normals);
    }
    const mesh = new Mesh(`body-${this.planet.planet}`, this.scene);
    const data = new VertexData();
    data.positions = positions;
    data.indices = indices;
    data.normals = normals;
    data.colors = colors;
    data.applyToMesh(mesh);
    mesh.material = toon;
    mesh.isPickable = false;
    mesh.parent = this.root;
    mesh.freezeWorldMatrix();
    mesh.alwaysSelectAsActiveMesh = true;
  }

  /** Neighbour planets, far away: they follow the camera so they never get closer. */
  private buildHeavens(toon: ShaderMaterial, bodies: readonly SkyBody[], far: Rgb): void {
    bodies.forEach((body, i) => {
      const node = new TransformNode(`sky-body-${i}`, this.scene);
      node.parent = this.heavens;
      const dist = 100;
      node.position.set(body.dir[0] * dist, body.dir[1] * dist, body.dir[2] * dist);
      const sphere = CreateSphere(`sky-planet-${i}`, { diameter: body.size, segments: 10 }, this.scene);
      const base = mix(rgb(body.color), far, 0.35);
      const band = mix(rgb(body.band), far, 0.35);
      const r = body.size / 2;
      paint(sphere, (_x, y) => mix(base, band, 0.5 + 0.5 * Math.sin((y / r) * 5 + i * 1.7) > 0.62 ? 1 : 0));
      sphere.material = toon;
      sphere.parent = node;
      sphere.isPickable = false;
      if (body.ring) {
        const torus = CreateTorus(`sky-ring-${i}`, { diameter: body.size * 1.9, thickness: body.size * 0.16, tessellation: 28 }, this.scene);
        torus.scaling.y = 0.06;
        paint(torus, () => mix(band, [1, 1, 1], 0.35));
        torus.material = toon;
        torus.parent = node;
        torus.isPickable = false;
      }
      node.rotation.set(0.35 + scatter(i, 3) * 0.5, 0, 0.25 - scatter(i, 5) * 0.6);
      this.spin.push({ node, speed: 0.01 + scatter(i, 9) * 0.02 });
      this.bodies++;
    });
  }

  /** Big rocks and plants of the planet on the rim, where the player never goes: they hide the seam. */
  private async buildRim(loader: AssetLoader, materials: WorldMaterials, palette: Record<string, string>, zoneProps: readonly { model: string }[], exclude: ReadonlySet<string>): Promise<void> {
    const tall: { model: string; h: number }[] = [];
    const seen = new Set<string>();
    zoneProps.forEach((p, i) => {
      const node = this.planet.props[i];
      if (!node || seen.has(p.model) || exclude.has(p.model)) return;
      seen.add(p.model);
      const { min, max } = node.getHierarchyBoundingVectors(true);
      const h = max.y - min.y;
      const w = Math.max(max.x - min.x, max.z - min.z);
      if (h >= 0.7 && w < 3.5 && h / Math.max(0.1, w) > 0.45) tall.push({ model: p.model, h });
    });
    tall.sort((a, b) => b.h - a.h);
    const models = tall.slice(0, 6);
    if (!models.length) return;
    const COUNT = 18;
    await Promise.all(
      [...Array(COUNT).keys()].map(async (i) => {
        const m = models[i % models.length]!;
        const node = await placeModel(this.scene, loader, materials, palette, m.model, `rim-${i}-${m.model}`);
        const a = (i / COUNT) * Math.PI * 2 + scatter(i, 1) * 0.25;
        const r = RIM_START + 4.5 + scatter(i, 2) * 7;
        const want = 2.6 + scatter(i, 4) * 3.4;
        const s = Math.min(6, want / m.h);
        node.parent = this.root;
        node.position.set(Math.cos(a) * r, bodyHeight(this.edgeY, r) - 0.25, Math.sin(a) * r);
        node.rotation.y = scatter(i, 6) * Math.PI * 2;
        node.scaling.setAll(s);
        node.freezeWorldMatrix();
        for (const c of node.getChildMeshes()) c.freezeWorldMatrix();
        this.rim++;
      }),
    );
  }

  /** One disc, many places (thin instances): a soft dark round under each standing prop. */
  private buildShadows(zoneProps: readonly { model: string }[]): void {
    const material = new StandardMaterial(`shadow-${this.planet.planet}`, this.scene);
    material.diffuseColor = Color3.Black();
    material.specularColor = Color3.Black();
    material.emissiveColor = new Color3(0.12, 0.08, 0.2);
    material.disableLighting = true;
    material.disableDepthWrite = true;
    material.zOffset = -4;
    material.zOffsetUnits = -60;
    material.backFaceCulling = false;
    this.shadowMaterial = material;
    const disc = (name: string) => {
      // A dark core that fades to nothing at the rim (vertex alpha: no texture).
      const T = 20;
      const positions = [0, 0, 0];
      const colors = [1, 1, 1, 0.42];
      const indices: number[] = [];
      for (const [radius, alpha] of [[0.55, 0.38], [1, 0]] as const) {
        for (let i = 0; i < T; i++) {
          const a = (i / T) * Math.PI * 2;
          positions.push(Math.cos(a) * radius, 0, Math.sin(a) * radius);
          colors.push(1, 1, 1, alpha);
        }
      }
      for (let i = 0; i < T; i++) {
        const j = (i + 1) % T;
        indices.push(0, 1 + i, 1 + j, 1 + i, 1 + T + i, 1 + j, 1 + j, 1 + T + i, 1 + T + j);
      }
      const m = new Mesh(name, this.scene);
      const data = new VertexData();
      data.positions = positions;
      data.indices = indices;
      data.colors = colors;
      data.normals = positions.map((_v, i) => (i % 3 === 1 ? 1 : 0));
      data.applyToMesh(m);
      m.hasVertexAlpha = true;
      m.material = material;
      m.isPickable = false;
      m.parent = this.root;
      return m;
    };
    this.shadows = disc(`shadows-${this.planet.planet}`);
    this.shadows.alwaysSelectAsActiveMesh = true;
    this.playerShadow = disc(`shadow-player-${this.planet.planet}`);
    const g = this.planet.ground;
    zoneProps.forEach((_p, i) => {
      const node = this.planet.props[i];
      if (!node) return;
      const { min, max } = node.getHierarchyBoundingVectors(true);
      const h = max.y - min.y;
      const r = Math.max(max.x - min.x, max.z - min.z) / 2;
      if (h < 0.45 || r > 2.2) return;
      this.spots.push({ x: node.position.x, y: g.heightAt(node.position.x, node.position.z), z: node.position.z, r: Math.min(1.25, r * 1.05) });
    });
    for (const rig of this.planet.aliens.values()) {
      const p = rig.root.position;
      this.spots.push({ x: p.x, y: g.heightAt(p.x, p.z), z: p.z, r: 0.5 });
    }
    this.flush();
  }

  /** Adds a shadow (parked hull, rides). */
  addShadow(x: number, z: number, r: number): void {
    this.spots.push({ x, y: this.planet.ground.heightAt(x, z), z, r });
    this.flush();
  }

  /** Sets (or with null removes) a group of shadows (a zone of the planet). */
  setShadows(group: string, spots: readonly { x: number; z: number; r: number }[] | null): void {
    if (!spots?.length) {
      if (!this.groups.delete(group)) return;
    } else {
      this.groups.set(group, spots.map((s) => ({ ...s, y: this.planet.ground.heightAt(s.x, s.z) })));
    }
    this.flush();
  }

  get shadowCount(): number {
    let n = this.spots.length;
    for (const g of this.groups.values()) n += g.length;
    return n;
  }

  private flush(): void {
    if (!this.shadows) return;
    const all = [...this.spots, ...[...this.groups.values()].flat()];
    const buffer = new Float32Array(all.length * 16);
    all.forEach((s, i) => Matrix.Compose(new Vector3(s.r, 1, s.r), Quaternion.Identity(), new Vector3(s.x, s.y + 0.07, s.z)).copyToArray(buffer, i * 16));
    this.shadows.thinInstanceSetBuffer('matrix', all.length ? buffer : null, 16, true);
    this.shadows.setEnabled(all.length > 0);
  }

  /** The sky follows the camera; the player's shadow follows the ground under the player. */
  update(dt: number, eye: { x: number; y: number; z: number }, player: { x: number; y: number; z: number } | null, visible: boolean): void {
    this.heavens.position.set(eye.x, eye.y * 0.2, eye.z);
    for (const s of this.spin) s.node.rotation.y += s.speed * dt;
    const ps = this.playerShadow;
    if (!ps) return;
    ps.setEnabled(visible && !!player);
    if (!player || !visible) return;
    const gy = this.planet.ground.heightAt(player.x, player.z);
    const up = Math.max(0, player.y - gy);
    const k = 0.48 / (1 + up * 0.35);
    ps.position.set(player.x, gy + 0.05, player.z);
    ps.scaling.set(k, 1, k);
    ps.visibility = Math.max(0.25, 1 - up * 0.12);
  }

  dispose(): void {
    this.root.dispose(false, false);
    this.heavens.dispose(false, false);
    this.shadowMaterial?.dispose();
    this.spots.length = 0;
    this.groups.clear();
    this.spin.length = 0;
  }
}
