/**
 * Dev-only model viewer (not part of the production build): /viewer.html?ids=model.melo,model.pibou&anim=idle
 * Renders the given manifest models in a row with the game's toon materials.
 */
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import '@babylonjs/core/Animations/animatable';
import { loadGameData } from '../data/index';
import { EventBus, type GameEvents } from '../core/events';
import { ManifestIndex } from '../core/manifest';
import { AssetLoader, configureDraco } from '../core/loader';
import { createEngine } from '../core/engine';
import { WorldMaterials } from '../game/world/materials';
import { toonForModel } from '../game/world/zone';
import { CharacterRig } from '../game/player/rig';

async function main(): Promise<void> {
  const params = new URLSearchParams(location.search);
  const data = loadGameData();
  const ids = (params.get('ids') ?? data.npcs.map((n) => n.model).join(',')).split(',');
  const anim = params.get('anim') ?? 'idle';
  const manifest = await ManifestIndex.fetch(new URL('assets/manifest.json', document.baseURI).href);
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const { engine, scene } = createEngine(canvas, data.engine, data.palette['porcelain'] ?? '#fff8eb');
  configureDraco(document.baseURI);
  const loader = new AssetLoader(manifest, scene, new EventBus<GameEvents>());
  const materials = new WorldMaterials(scene, await loader.texture(data.engine.render.toonRamp, { nearest: true }), data.palette);
  const ground = CreateGround('ground', { width: 40, height: 40 }, scene);
  const gm = new StandardMaterial('g', scene);
  gm.diffuseColor = Color3.FromHexString(data.palette['cream'] ?? '#ffebce');
  gm.specularColor = Color3.Black();
  gm.emissiveColor = gm.diffuseColor.scale(0.6);
  ground.material = gm;
  const spacing = 1.6;
  for (const [i, id] of ids.entries()) {
    const rig = CharacterRig.instantiate(await loader.model(id), id, await toonForModel(loader, materials, id));
    if (params.has('noturn')) rig.root.rotation.y = 0;
    rig.root.position.set((i - (ids.length - 1) / 2) * -spacing, 0, 0);
    rig.root.rotationQuaternion = null;
    rig.root.rotation.y = Math.PI; // face the camera (characters look along +Z)
    rig.play(anim);
  }
  const cam = new ArcRotateCamera('cam', -Math.PI / 2, 1.35, Math.max(4, ids.length * 1.25), new Vector3(0, 0.6, 0), scene);
  cam.attachControl(canvas, true);
  engine.runRenderLoop(() => {
    materials.update({ time: performance.now() / 1000, daylight: 1, sunDir: { x: -0.4, y: 0.85, z: 0.35 }, nightTint: Color3.White(), weatherLight: 1, wind: 1, horizon: Color3.White() });
    scene.render();
  });
  await scene.whenReadyAsync();
  (window as unknown as { __viewerReady: boolean }).__viewerReady = true;
}
void main();
