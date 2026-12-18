import type { Scene } from '@babylonjs/core/scene';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { AssetLoader } from '../../core/loader';
import type { Zone, EngineSettings } from '../../data/schemas';
import type { HeightField } from './heightfield';
import type { WorldMaterials } from './materials';
import { CharacterRig } from '../player/rig';

export interface PlacedZone {
  root: TransformNode;
  props: TransformNode[];
  pois: Map<string, TransformNode>;
  npcs: Map<string, CharacterRig>;
  placeholders: string[];
}

/** Ids of everything a zone scene needs before it can be shown. */
export function zoneRequirements(zone: Zone, settings: EngineSettings): string[] {
  return [
    zone.heightmap,
    zone.splat,
    zone.atlas,
    settings.render.toonRamp,
    settings.player.model,
    ...zone.props.map((p) => p.model),
    ...zone.npcs.map((n) => n.model),
    ...zone.pointsOfInterest.map((p) => p.model),
    // Procedural plants (proc.*) are generated, not loaded.
    ...(settings.vegetation.zones[zone.id] ?? []).flatMap((r) => r.models).filter((m) => !m.startsWith('proc.')),
    settings.weather.rainTexture,
  ];
}

/** Model -> shared toon material (keyed by the model's atlas dependency in the manifest). */
export async function toonForModel(loader: AssetLoader, materials: WorldMaterials, modelId: string) {
  const atlasId = loader.manifest.get(modelId).dependencies.find((d) => d.startsWith('texture.'));
  if (!atlasId) throw new Error(`${modelId} has no atlas dependency`);
  return materials.toonFor(atlasId, await loader.texture(atlasId));
}

let placeholderMaterial: StandardMaterial | null = null;
function placeholder(scene: Scene, name: string): TransformNode {
  placeholderMaterial ??= Object.assign(new StandardMaterial('placeholder', scene), {
    diffuseColor: Color3.FromHexString('#f268ac'),
    emissiveColor: Color3.FromHexString('#7a2b55'),
  });
  const box = CreateBox(`placeholder-${name}`, { size: 0.6 }, scene);
  box.material = placeholderMaterial;
  box.position.y = 0.3;
  const node = new TransformNode(`placeholder-root-${name}`, scene);
  box.parent = node;
  return node;
}

export const propYaw = (index: number) => (index * 2.399963) % (Math.PI * 2);

/** Turn and size of a prop: what the data says, else the golden-angle spread of its index and the model's own size. */
export function propPose(prop: { yaw?: number; scale?: number }, index: number): { yaw: number; scale: number } {
  return { yaw: prop.yaw ?? propYaw(index), scale: prop.scale ?? 1 };
}

/** A prop built in code instead of loaded from a model (the park's Ferris wheel); called once per placement. */
export type PropBuilder = (name: string) => TransformNode;

/** Instantiates props, NPCs and points of interest with heights offset from the terrain. */
export async function placeZone(
  scene: Scene,
  zone: Zone,
  field: HeightField,
  loader: AssetLoader,
  materials: WorldMaterials,
  builders: ReadonlyMap<string, PropBuilder> = new Map(),
): Promise<PlacedZone> {
  const root = new TransformNode(`zone-${zone.id}`, scene);
  const placed: PlacedZone = { root, props: [], pois: new Map(), npcs: new Map(), placeholders: [] };

  const instantiate = async (modelId: string, name: string): Promise<TransformNode> => {
    try {
      const container = await loader.model(modelId);
      const material = await toonForModel(loader, materials, modelId);
      const entries = container.instantiateModelsToScene((n) => `${name}:${n}`, false, { doNotInstantiate: true });
      const node = new TransformNode(name, scene);
      for (const r of entries.rootNodes) r.parent = node;
      for (const m of node.getChildMeshes()) {
        m.material = material;
        m.isPickable = false;
      }
      for (const g of entries.animationGroups) g.start(true);
      return node;
    } catch {
      placed.placeholders.push(modelId);
      return placeholder(scene, name);
    }
  };

  const ground = (x: number, y: number, z: number) => field.heightAt(x, z) + y;

  await Promise.all([
    ...zone.props.map(async (p, i) => {
      const name = `prop-${i}-${p.model}`;
      const build = builders.get(p.model);
      const node = build ? build(name) : await instantiate(p.model, name);
      const pose = propPose(p, i);
      node.parent = root;
      node.position.set(p.position[0], ground(...p.position), p.position[2]);
      node.rotation.y = pose.yaw;
      node.scaling.setAll(pose.scale);
      placed.props[i] = node; // by index: addPickups matches props to zone.props[i]
    }),
    ...zone.pointsOfInterest.map(async (p) => {
      const node = await instantiate(p.model, `poi-${p.id}`);
      node.parent = root;
      node.position.set(p.position[0], ground(...p.position), p.position[2]);
      placed.pois.set(p.id, node);
    }),
    ...zone.npcs.map(async (n) => {
      try {
        const rig = CharacterRig.instantiate(await loader.model(n.model), `npc-${n.npc}`, await toonForModel(loader, materials, n.model));
        rig.root.parent = root;
        rig.root.position.set(n.position[0], ground(...n.position), n.position[2]);
        rig.play('idle');
        placed.npcs.set(n.npc, rig);
      } catch {
        placed.placeholders.push(n.model);
        const node = placeholder(scene, n.npc);
        node.parent = root;
        node.position.set(n.position[0], ground(...n.position), n.position[2]);
      }
    }),
  ]);
  return placed;
}
