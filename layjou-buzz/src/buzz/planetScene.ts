import type { Scene } from '@babylonjs/core/scene';
import type { Material } from '@babylonjs/core/Materials/material';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import type { AssetLoader } from '../core/loader';
import type { WorldMaterials } from '../game/world/materials';
import type { WorldEffect } from '../shaders/materials.js';
import { CharacterRig } from '../game/player/rig';
import type { BuzzData } from './data';
import { GroundSampler } from './groundSampler';
import { PlanetSurface, seedOf } from './surface';
import type { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { createVertexToon } from '../game/world/bridge';

export interface PlanetScene {
  planet: string;
  root: TransformNode;
  /** The whole planet's ground: the modelled centre and the generated closed world around it (D28). */
  ground: PlanetSurface;
  terrain: TransformNode;
  sky: Mesh;
  props: TransformNode[];
  aliens: Map<string, CharacterRig>;
  creatures: TransformNode[];
  /** Model ids drawn as placeholder boxes (missing or failed assets, see MISSING_ASSETS.md). */
  placeholders: string[];
  dispose(): void;
}

/** First texture dependency of a model: its atlas (World ids `texture.x`, Buzz ids `texture_x`). */
export async function materialFor(loader: AssetLoader, materials: WorldMaterials, modelId: string, effect: WorldEffect = 'toon'): Promise<Material> {
  const deps = loader.manifest.get(modelId).dependencies;
  const atlasId = deps.find((d) => loader.manifest.has(d) && loader.manifest.get(d).type === 'texture');
  if (!atlasId) throw new Error(`${modelId} has no atlas dependency`);
  const atlas = await loader.texture(atlasId);
  if (effect === 'toon') return materials.toonFor(atlasId, atlas);
  return materials.sharedEffect(effect, atlasId, atlas);
}

let placeholderMaterial: StandardMaterial | null = null;
function placeholder(scene: Scene, name: string, palette: Record<string, string>): TransformNode {
  if (!placeholderMaterial || placeholderMaterial.getScene() !== scene) {
    placeholderMaterial = new StandardMaterial('buzz-placeholder', scene);
    placeholderMaterial.diffuseColor = Color3.FromHexString(palette.lavender ?? '#b9a7e8');
    placeholderMaterial.emissiveColor = Color3.FromHexString(palette.plum ?? '#6b4a8a').scale(0.4);
  }
  const node = new TransformNode(`placeholder-${name}`, scene);
  const box = CreateBox(`placeholder-box-${name}`, { size: 0.5 }, scene);
  box.material = placeholderMaterial;
  box.position.y = 0.25;
  box.parent = node;
  return node;
}

const toons = new WeakMap<Scene, ShaderMaterial>();
const glasses = new WeakMap<Scene, Map<string, StandardMaterial>>();

/**
 * A standalone model (no atlas, D27) keeps its glTF materials, but the scene has no lights: PBR would
 * be black. Opaque parts get their colour baked into the vertices and the shared vertex-toon shader;
 * see-through parts (a cockpit glass) a flat translucent material.
 */
function repaint(scene: Scene, materials: WorldMaterials, mesh: Mesh): void {
  const pbr = mesh.material as PBRMaterial | null;
  if (!pbr || pbr.getClassName() !== 'PBRMaterial') return;
  const base = pbr.albedoColor.toGammaSpace();
  if (pbr.alpha < 0.9) {
    const key = base.toHexString();
    const cache = glasses.get(scene) ?? new Map<string, StandardMaterial>();
    glasses.set(scene, cache);
    let glass = cache.get(key);
    if (!glass) {
      glass = new StandardMaterial(`glass-${key}`, scene);
      glass.disableLighting = true;
      glass.emissiveColor = base;
      glass.alpha = Math.max(0.3, pbr.alpha);
      glass.backFaceCulling = true;
      cache.set(key, glass);
    }
    mesh.material = glass;
    return;
  }
  const c = base.add(pbr.emissiveColor.toGammaSpace().scale(0.6));
  const n = mesh.getTotalVertices();
  const colors = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) colors.set([Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b), 1], i * 4);
  mesh.setVerticesData(VertexBuffer.ColorKind, colors);
  let toon = toons.get(scene);
  if (!toon) {
    toon = materials.register(createVertexToon(scene, materials.ramp as Texture));
    toons.set(scene, toon);
  }
  mesh.material = toon;
}

/** Instantiates a model as clones: geometry is shared with the cached container, one draw call per mesh. */
async function instantiate(scene: Scene, loader: AssetLoader, material: Material | null, modelId: string, name: string, materials?: WorldMaterials): Promise<TransformNode> {
  const container = await loader.model(modelId);
  const entries = container.instantiateModelsToScene((n) => `${name}:${n}`, false, { doNotInstantiate: true });
  const node = new TransformNode(name, scene);
  for (const r of entries.rootNodes) r.parent = node;
  for (const m of node.getChildMeshes()) {
    if (material) m.material = material;
    else if (materials) repaint(scene, materials, m as Mesh);
    m.isPickable = false;
  }
  return node;
}

/** A model as clones with its atlas material; a lavender placeholder box when it is missing or fails. */
export async function placeModel(
  scene: Scene,
  loader: AssetLoader,
  materials: WorldMaterials,
  palette: Record<string, string>,
  modelId: string,
  name: string,
  effect: WorldEffect = 'toon',
  onPlaceholder?: (modelId: string) => void,
): Promise<TransformNode> {
  try {
    const material = loader.manifest.get(modelId).dependencies.length
      ? await materialFor(loader, materials, modelId, effect)
      : null;
    return await instantiate(scene, loader, material, modelId, name, materials);
  } catch {
    onPlaceholder?.(modelId);
    return placeholder(scene, name, palette);
  }
}

export interface BuildOptions {
  /** Called for each model drawn as a placeholder. */
  onPlaceholder?: (modelId: string) => void;
  /** Creatures shown at the current time of day (`morning`...); all of them when omitted. */
  timeOfDay?: string;
  /** The whole planet (D28): period, hill height and blend band (m); the generated ground stays above `floor`. */
  world?: { period: number; hills: number; band: number; floor?: number };
}

export async function buildPlanetScene(
  scene: Scene,
  data: BuzzData,
  planetId: string,
  loader: AssetLoader,
  materials: WorldMaterials,
  palette: Record<string, string>,
  options: BuildOptions = {},
): Promise<PlanetScene> {
  const zone = data.zones.get(planetId);
  if (!zone) throw new Error(`Unknown planet ${planetId}`);
  const root = new TransformNode(`planet-${planetId}`, scene);
  const placeholders: string[] = [];
  const overrides = new Map((zone.materialOverrides ?? []).map((o) => [o.model, o.effect as WorldEffect]));

  const place = (modelId: string, name: string, effect?: WorldEffect): Promise<TransformNode> =>
    placeModel(scene, loader, materials, palette, modelId, name, effect ?? overrides.get(modelId) ?? 'toon', (id) => {
      placeholders.push(id);
      options.onPlaceholder?.(id);
    });

  // Terrain: rendered from the pipeline mesh; its vertices also give the ground height.
  const terrain = await place(zone.terrain, `terrain-${planetId}`, (zone.surfaceEffect as WorldEffect | undefined) === 'jelly' ? 'jelly' : 'toon');
  terrain.parent = root;
  const terrainMesh = terrain.getChildMeshes().find((m) => m.getTotalVertices() > 0);
  const positions = terrainMesh?.getVerticesData(VertexBuffer.PositionKind);
  const sampler = positions ? GroundSampler.fromPositions(positions) : GroundSampler.fromPositions([-12, 0, -12, 12, 0, -12, -12, 0, 12, 12, 0, 12]);
  const w = options.world ?? { period: 128, hills: 0, band: 8 };
  const ground = new PlanetSurface(sampler, w.period, w.hills, w.band, seedOf(planetId), w.floor);
  for (const m of terrain.getChildMeshes()) m.freezeWorldMatrix();

  // Sky: a large inverted sphere with the planet's starry gradient.
  const sky = CreateSphere(`sky-${planetId}`, { diameter: 160, segments: 48, sideOrientation: 1 }, scene);
  sky.parent = root;
  sky.isPickable = false;
  sky.infiniteDistance = true;
  try {
    const skyTexture = await loader.texture(zone.sky);
    sky.material = materials.sharedEffect('planet_sky', zone.sky, skyTexture);
    // The sky is not bent with the round ground (curve.ts).
    sky.material.metadata = { ...(sky.material.metadata as object | null), flat: true };
  } catch {
    placeholders.push(zone.sky);
  }

  const props = await Promise.all(zone.props.map(async (p, i) => {
    const node = await place(p.model, `prop-${i}-${p.model}`);
    node.parent = root;
    node.position.set(p.position[0], p.position[1], p.position[2]);
    node.rotation.y = p.yaw;
    if (p.scale) node.scaling.set(p.scale[0], p.scale[1], p.scale[2]);
    node.freezeWorldMatrix();
    for (const m of node.getChildMeshes()) m.freezeWorldMatrix();
    return node;
  }));

  const aliens = new Map<string, CharacterRig>();
  await Promise.all(zone.characters.map(async (c) => {
    const alien = data.aliens.find((a) => a.id === c.speaker);
    const modelId = c.model ?? alien?.model;
    if (!modelId) return;
    try {
      const rig = CharacterRig.instantiate(await loader.model(modelId), `alien-${c.speaker}`, await materialFor(loader, materials, modelId));
      rig.root.parent = root;
      rig.root.position.set(c.position[0], c.position[1], c.position[2]);
      rig.root.rotation.y = c.yaw ?? 0;
      rig.play('idle');
      aliens.set(c.speaker, rig);
    } catch {
      placeholders.push(modelId);
      options.onPlaceholder?.(modelId);
      const node = placeholder(scene, c.speaker, palette);
      node.parent = root;
      node.position.set(c.position[0], c.position[1], c.position[2]);
    }
  }));

  // Wildlife: one specimen per species visible now, spread on a ring around the landing point.
  const ext = data.extensions.find((e) => e.zone === zone.id);
  const species = [...new Set([...(zone.wildlife ?? []), ...(ext?.wildlife ?? [])])]
    .map((id) => data.creatures.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => !!c && (!options.timeOfDay || c.time === options.timeOfDay));
  const creatures = await Promise.all(species.map(async (c, i) => {
    const node = await place(c.model, `creature-${c.id}`);
    const angle = (i / Math.max(1, species.length)) * Math.PI * 2 + 0.4;
    const radius = 4.5 + (i % 3) * 1.6;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    node.parent = root;
    node.position.set(x, ground.heightAt(x, z), z);
    node.rotation.y = -angle;
    node.metadata = { species: c.id };
    return node;
  }));

  return {
    planet: planetId,
    root,
    ground,
    terrain,
    sky,
    props,
    aliens,
    creatures,
    placeholders,
    dispose() {
      for (const rig of aliens.values()) rig.dispose();
      root.dispose(false, false);
    },
  };
}
