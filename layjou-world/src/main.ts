import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import '@babylonjs/core/Animations/animatable';
import { loadGameData } from './data/index';
import { checkReferences } from './data/references';
import { EventBus, type GameEvents } from './core/events';
import { ManifestIndex } from './core/manifest';
import { AssetLoader, configureDraco } from './core/loader';
import { createEngine } from './core/engine';
import { detectLang, setLang, t } from './core/i18n';
import { initPlatform } from './core/platform';
import { decodeHeightmap, createTerrain, createSplatTexture } from './game/world/terrain';
import { createEnvironment } from './game/world/environment';
import { WorldMaterials } from './game/world/materials';
import { placeZone, toonForModel, zoneRequirements } from './game/world/zone';
import { CharacterRig } from './game/player/rig';
import { Hud } from './ui/hud';

declare global {
  interface Window {
    __layjou?: {
      ready: boolean;
      error?: string;
      stats?: () => Record<string, number>;
      missing: string[];
      dataIssues: number;
      play?: (name: string) => boolean;
      animations?: string[];
    };
  }
}

async function boot(): Promise<void> {
  const state: NonNullable<Window['__layjou']> = { ready: false, missing: [], dataIssues: 0 };
  window.__layjou = state;
  setLang(detectLang());
  void initPlatform();

  const data = loadGameData();
  const base = document.baseURI;
  const manifest = await ManifestIndex.fetch(new URL('assets/manifest.json', base).href);
  const issues = checkReferences(data, manifest.manifest);
  state.dataIssues = issues.length;
  for (const issue of issues) console.warn(`[data] ${issue.severity} ${issue.file}: ${issue.message}`);

  const hud = new Hud(document.getElementById('ui') ?? document.body, data.ui, manifest);
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const clearHex = data.palette[data.engine.render.clearColor] ?? '#b4deef';
  const { engine, scene, stats } = createEngine(canvas, data.engine, clearHex);
  configureDraco(base);

  const bus = new EventBus<GameEvents>();
  const loader = new AssetLoader(manifest, scene, bus);
  const zone = data.zones[manifest.manifest.initialZone];
  const zoneKey = `zone.${zone.id}`;
  bus.on('load:progress', (p) => hud.progress(zoneKey, p.loaded, p.total, p.bytesTotal ? p.bytesLoaded / p.bytesTotal : 1));
  bus.on('load:error', (e) => {
    state.missing.push(e.id);
    console.warn(`[assets] ${e.id}: ${e.error}`);
  });

  const t0 = performance.now();
  await loader.preload(zone.id, zoneRequirements(zone, data.engine), { asBytes: new Set([zone.heightmap, zone.splat]) });
  const field = decodeHeightmap(await loader.bytes(zone.heightmap), zone);

  const ramp = await loader.texture(data.engine.render.toonRamp, { nearest: true });
  const atlas = await loader.texture(zone.atlas);
  const materials = new WorldMaterials(scene, ramp, data.palette);
  createTerrain(scene, zone, field, { splat: createSplatTexture(scene, await loader.bytes(zone.splat), zone.splat), ramp }, data.engine, data.palette);
  const waterLevel = (data.engine.water[zone.id]?.levelRatio ?? 0) * zone.terrainMeters.height;
  createEnvironment(scene, zone, waterLevel, materials, atlas);
  const placed = await placeZone(scene, zone, field, loader, materials);
  state.missing.push(...placed.placeholders);

  // Test rig: the player avatar standing next to the first NPC.
  const playerModel = data.engine.player.model;
  const player = CharacterRig.instantiate(await loader.model(playerModel), 'player', await toonForModel(loader, materials, playerModel));
  const spawn = zone.npcs[0]?.position ?? [0, 0, 0];
  const px = spawn[0] - 1.5;
  const pz = spawn[2] + 1;
  player.root.position.set(px, field.heightAt(px, pz), pz);
  player.root.rotation.y = Math.PI;

  const camera = new ArcRotateCamera('camera', -Math.PI / 2, data.engine.camera.beta, data.engine.camera.radius, new Vector3(px, field.heightAt(px, pz) + 0.8, pz), scene);
  camera.lowerRadiusLimit = data.engine.camera.minRadius;
  camera.upperRadiusLimit = data.engine.camera.maxRadius;
  camera.upperBetaLimit = Math.PI / 2 - 0.05;
  camera.minZ = 0.1;
  camera.maxZ = 400;
  camera.wheelDeltaPercentage = 0.01;
  camera.pinchDeltaPercentage = 0.004;
  camera.attachControl(canvas, true);

  const names = data.engine.player.animations.filter((n) => player.animations.has(n));
  for (const n of data.engine.player.animations) if (!player.animations.has(n)) state.missing.push(`${playerModel}#${n}`);
  const markActive = hud.animationPicker(names, (n) => {
    player.play(n);
    markActive(player.playing);
  });
  player.play(names[0] ?? 'idle');
  markActive(player.playing);
  state.play = (n) => {
    const ok = player.play(n);
    markActive(player.playing);
    return ok;
  };
  state.animations = names;

  await scene.whenReadyAsync();
  const loadMs = Math.round(performance.now() - t0);
  hud.hideLoading();
  state.stats = () => ({ ...stats(), loadMs, cachedAssets: loader.size });
  state.ready = true;
  bus.emit('zone:ready', { zone: zone.id });

  let lastHud = 0;
  engine.runRenderLoop(() => {
    const now = performance.now();
    materials.update(now / 1000, 1);
    scene.render();
    if (now - lastHud > 500) {
      lastHud = now;
      const s = stats();
      const budget = data.engine.render.drawCallBudget;
      hud.debug.textContent = `${t('debug.fps')} ${s.fps} · ${t('debug.drawCalls')} ${s.drawCalls}/${budget} · ${t('debug.missing')} ${state.missing.length} · ${t('debug.dataIssues')} ${state.dataIssues} · ${loadMs} ms`;
    }
  });
}

boot().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(error);
  if (window.__layjou) window.__layjou.error = message;
  const ui = document.getElementById('ui');
  if (ui) ui.textContent = t('loading.error', { error: message });
});
