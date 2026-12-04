import '@babylonjs/core/Animations/animatable';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import '@babylonjs/core/Cameras/Inputs/arcRotateCameraPointersInput';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { loadGameData } from './data/index';
import { EventBus, type GameEvents } from './core/events';
import { ManifestIndex } from './core/manifest';
import { AssetLoader, configureDraco } from './core/loader';
import { createEngine } from './core/engine';
import { WorldMaterials } from './game/world/materials';
import { CharacterRig } from './game/player/rig';
import { loadBuzzData } from './buzz/data';
import { PlanetStreamer } from './buzz/planetStreamer';
import { buildPlanetScene, materialFor, type PlanetScene } from './buzz/planetScene';

declare global {
  interface Window {
    __buzz?: {
      ready: boolean;
      error?: string;
      planet?: () => string | null;
      stats?: () => Record<string, number>;
      placeholders: string[];
      events: string[];
      travel?: (planet: string) => Promise<{ released: number; failed: string[] }>;
    };
  }
}

const hooks: NonNullable<Window['__buzz']> = { ready: false, placeholders: [], events: [] };
window.__buzz = hooks;

function status(text: string): void {
  const p = document.querySelector('#launch-screen [role=status]');
  if (p) p.textContent = text;
}

async function boot(): Promise<void> {
  const world = loadGameData();
  const buzz = loadBuzzData();
  const assetsBase = new URL('assets/', document.baseURI).href;
  configureDraco(document.baseURI);
  const index = await ManifestIndex.fetch(new URL('manifest.json', assetsBase).href);

  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const { engine, scene, stats } = createEngine(canvas, world.engine, world.palette.ink ?? '#1d2350');
  const bus = new EventBus<GameEvents>();
  bus.on('load:progress', (p) => status(`Chargement… ${p.loaded}/${p.total}`));
  bus.on('load:error', (e) => hooks.events.push(`load:error:${e.id}`));
  const loader = new AssetLoader(index, scene, bus);
  const skinModel = buzz.wardrobe.find((w) => w.id === buzz.pilot.defaultSkin)?.model ?? world.engine.player.model;
  const pinned = [skinModel, world.engine.render.toonRamp];
  const streamer = new PlanetStreamer(buzz, index, loader, assetsBase, undefined, pinned);
  const ramp = await loader.texture(world.engine.render.toonRamp);
  const materials = new WorldMaterials(scene, ramp, world.palette);

  let planet: PlanetScene | null = null;
  const enter = async (planetId: string) => {
    const result = await streamer.enter(planetId);
    planet?.dispose();
    planet = await buildPlanetScene(scene, buzz, planetId, loader, materials, world.palette, {
      onPlaceholder: (id) => hooks.placeholders.push(id),
    });
    hooks.events.push(`enter:${planetId}`);
    return { released: result.released, failed: [...result.failed] };
  };
  await enter(buzz.universe.initialPlanet);

  // Step 1 test scene: Layjou's rig at the landing point, orbit camera.
  const rig = CharacterRig.instantiate(await loader.model(skinModel), 'player', await materialFor(loader, materials, skinModel));
  const landing = buzz.zones.get(buzz.universe.initialPlanet)?.landing ?? [0, 0, 0];
  rig.root.position.set(landing[0], planet!.ground.heightAt(landing[0], landing[2]), landing[2]);
  rig.play('idle');

  const camera = new ArcRotateCamera('camera', -Math.PI / 2, 1.15, 6, rig.root.position.add(new Vector3(0, 0.6, 0)), scene);
  camera.lowerRadiusLimit = 2.5;
  camera.upperRadiusLimit = 14;
  camera.upperBetaLimit = 1.45;
  camera.minZ = 0.05;
  camera.attachControl(canvas, true);

  const horizon = Color3.FromHexString(world.palette.sky ?? '#9fd8f2');
  const start = performance.now();
  scene.onBeforeRenderObservable.add(() => {
    materials.update({ time: (performance.now() - start) / 1000, daylight: 1, sunDir: { x: -0.4, y: 0.85, z: 0.35 }, nightTint: Color3.White(), weatherLight: 1, wind: 1, horizon });
  });
  engine.runRenderLoop(() => scene.render());

  hooks.planet = () => streamer.planet;
  hooks.stats = () => {
    const s = stats();
    return { ...s, triangles: scene.getActiveIndices() / 3, cacheEntries: loader.size, assetsIndexed: index.size };
  };
  hooks.travel = async (id) => {
    const r = await enter(id);
    const g = planet!.ground;
    rig.root.position.set(0, g.heightAt(0, 0), 0);
    camera.target = rig.root.position.add(new Vector3(0, 0.6, 0));
    return r;
  };
  document.getElementById('launch-screen')?.classList.add('hidden');
  hooks.ready = true;
}

boot().catch((error: unknown) => {
  hooks.error = error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error);
  status('Oups, le chargement a échoué.');
  console.error(error);
});
