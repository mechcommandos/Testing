import { TargetCamera } from '@babylonjs/core/Cameras/targetCamera';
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
import { defaultSettings, loadSettings, saveSettings, type Settings } from './core/settings';
import { impact, setHaptics } from './core/haptics';
import { decodeHeightmap, createTerrain, createSplatTexture } from './game/world/terrain';
import { withSeabed } from './game/world/heightfield';
import { createEnvironment } from './game/world/environment';
import { WorldMaterials } from './game/world/materials';
import { placeZone, toonForModel, zoneRequirements } from './game/world/zone';
import { boxFor, circleFor } from './game/world/colliders';
import { CharacterRig } from './game/player/rig';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { GameClock } from './game/world/clock';
import { WeatherSystem } from './game/world/weather';
import { scatter } from './game/world/scatter';
import { Vegetation } from './game/world/vegetation';
import { SkyWeather } from './game/world/sky';
import { PlayerAvatar } from './game/player/player';
import type { BoxCollider, CircleCollider, PlayerEnv } from './game/player/controller';
import { applyLook, cameraRelative, createOrbit, updateOrbit } from './game/camera/followCamera';
import { InputManager } from './game/input/input';
import { Hud } from './ui/hud';
import { TouchControls } from './ui/touchControls';
import { SettingsPanel } from './ui/settingsPanel';

declare global {
  interface Window {
    __layjou?: {
      ready: boolean;
      error?: string;
      stats?: () => Record<string, number>;
      missing: string[];
      dataIssues: number;
      player?: () => { mode: string; x: number; y: number; z: number; anim: string; yaw: number };
      teleport?: (x: number, z: number) => void;
      boxes?: () => Array<{ id: string; minX: number; maxX: number; minZ: number; maxZ: number; maxY: number; climbable: boolean }>;
      world?: () => { hour: number; day: number; daylight: number; weather: string; vegetation: number; vegetationDrawCalls: number; raining: boolean };
      setHour?: (hour: number) => void;
      setWeather?: (state: string) => void;
      events: string[];
    };
  }
}

async function boot(): Promise<void> {
  const state: NonNullable<Window['__layjou']> = { ready: false, missing: [], dataIssues: 0, events: [] };
  window.__layjou = state;
  void initPlatform();

  const data = loadGameData();
  let settings: Settings = await loadSettings(defaultSettings(detectLang(), data.controls.hapticsDefault));
  const applySettings = (s: Settings) => {
    setLang(s.lang);
    document.documentElement.lang = s.lang;
    document.documentElement.style.setProperty('--lw-scale', String(s.textScale));
    setHaptics(s.haptics);
  };
  applySettings(settings);

  const base = document.baseURI;
  const manifest = await ManifestIndex.fetch(new URL('assets/manifest.json', base).href);
  const issues = checkReferences(data, manifest.manifest);
  state.dataIssues = issues.length;
  for (const issue of issues) console.warn(`[data] ${issue.severity} ${issue.file}: ${issue.message}`);

  const uiHost = document.getElementById('ui') ?? document.body;
  const hud = new Hud(uiHost, data.ui, manifest);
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

  // ----- zone -----
  const t0 = performance.now();
  await loader.preload(zone.id, zoneRequirements(zone, data.engine), { asBytes: new Set([zone.heightmap, zone.splat]) });
  const field = decodeHeightmap(await loader.bytes(zone.heightmap), zone);
  const ramp = await loader.texture(data.engine.render.toonRamp, { nearest: true });
  const atlas = await loader.texture(zone.atlas);
  const materials = new WorldMaterials(scene, ramp, data.palette);
  const water = data.engine.water[zone.id] ?? { levelRatio: 0, swimMargin: 0, seabedDepth: 0, seabedSlope: 1 };
  const waterLevel = water.levelRatio * zone.terrainMeters.height;
  const splat = createSplatTexture(scene, await loader.bytes(zone.splat), zone);
  const terrain = createTerrain(scene, zone, field, { splat: splat.texture, ramp }, data.engine, data.palette, waterLevel);
  const ground = withSeabed(field, water.seabedSlope, water.seabedDepth);
  createEnvironment(scene, zone, waterLevel, materials, atlas);
  const placed = await placeZone(scene, zone, field, loader, materials);
  state.missing.push(...placed.placeholders);

  // ----- colliders from the real geometry -----
  const climbable = new Set(data.engine.climbable[zone.id] ?? []);
  const boxes: BoxCollider[] = [...placed.pois].map(([id, node]) => boxFor(id, node, climbable.has(id)));
  const circles: CircleCollider[] = [...placed.props, ...[...placed.npcs.values()].map((r) => r.root)]
    .map((n) => circleFor(n, data.engine.collision.radiusScale, data.engine.collision.minPropRadius))
    .filter((c): c is CircleCollider => c !== null);
  // ----- vegetation (deterministic scatter, thin instances) -----
  const spawn = zone.npcs[0]?.position ?? [0, 0, 0];
  const sx = spawn[0] - 1.5;
  const sz = spawn[2] + 1.5;
  const vegRules = data.engine.vegetation.zones[zone.id] ?? [];
  const placements = scatter(
    vegRules,
    {
      width: zone.terrainMeters.width,
      depth: zone.terrainMeters.depth,
      heightAt: (x, z) => field.heightAt(x, z),
      channelWeight: (ch, x, z) => splat.map.weight(ch, x, z),
      waterLevel,
      circles,
      boxes,
      keepClear: [{ x: sx, z: sz, radius: 2 }, ...zone.npcs.map((n) => ({ x: n.position[0], z: n.position[2], radius: 1.5 }))],
    },
    data.engine.weather.seed,
  );
  const vegetation = await Vegetation.create(loader, materials, vegRules, placements, data.engine.vegetation, (id) => state.missing.push(id));
  // Rigid vegetation (no wind sway: trees) blocks the player with a trunk-sized cylinder.
  const solid = new Set(vegRules.filter((r) => !r.wind).flatMap((r) => r.models));
  for (const p of placements) if (solid.has(p.model)) circles.push({ x: p.x, z: p.z, radius: data.engine.collision.minPropRadius * p.scale, top: Number.POSITIVE_INFINITY });

  // ----- time & weather -----
  const params = new URLSearchParams(location.search);
  const clock = new GameClock(data.engine.time, Number(params.get('hour') ?? data.engine.time.startHour));
  const weather = new WeatherSystem(data.engine.weather, params.get('weather') ?? undefined);
  const rainTexture = await loader.texture(data.engine.weather.rainTexture).catch(() => null);
  const sky = new SkyWeather(scene, materials, data.engine.weather, rainTexture, Math.max(zone.terrainMeters.width, zone.terrainMeters.depth));
  const white = Color3.White();
  const nightTint = Color3.Lerp(white, Color3.FromHexString(data.palette[data.engine.time.nightTint] ?? '#000000'), data.engine.time.nightStrength);

  const halfW = zone.terrainMeters.width / 2 + water.swimMargin;
  const halfD = zone.terrainMeters.depth / 2 + water.swimMargin;
  const env: PlayerEnv = {
    terrainHeight: ground,
    waterLevel,
    bounds: { minX: -halfW, maxX: halfW, minZ: -halfD, maxZ: halfD },
    circles,
    boxes,
  };

  // ----- player -----
  const playerModel = data.engine.player.model;
  const rig = CharacterRig.instantiate(await loader.model(playerModel), 'player', await toonForModel(loader, materials, playerModel));
  const player = new PlayerAvatar(rig, data.engine, { x: sx, y: field.heightAt(sx, sz), z: sz }, Math.PI);
  for (const key of player.missingClips) state.missing.push(`${playerModel}#${key}`);

  // ----- camera -----
  const cam = data.engine.camera;
  const orbit = createOrbit(cam, Math.PI);
  // Dev aid: ?cam=yaw,pitch,distance (radians, radians, meters) to frame screenshots; distance is not clamped.
  const camParam = params.get('cam')?.split(',').map(Number);
  if (camParam?.length === 3 && camParam.every(Number.isFinite)) {
    [orbit.yaw, orbit.pitch, orbit.distance] = camParam as [number, number, number];
    orbit.current = orbit.distance;
  }
  const camera = new TargetCamera('camera', new Vector3(0, 5, -5), scene);
  camera.minZ = 0.1;
  camera.maxZ = 400;
  camera.fov = 0.9;
  scene.activeCamera = camera;
  const target = { x: sx, y: 0, z: sz };

  // ----- input & UI -----
  const input = new InputManager(data.controls, canvas, settings.keys);
  const applyInputSettings = (s: Settings) => {
    input.look = { sensitivity: s.lookSensitivity, invertY: s.invertY };
    hud.setDebugVisible(s.showDebug);
  };
  applyInputSettings(settings);
  const coarse = matchMedia('(pointer: coarse)').matches;
  const touch = new TouchControls(uiHost, data.ui, manifest, input);
  touch.visible = coarse;
  const panel = new SettingsPanel(uiHost, data.ui, manifest, input, settings, (s) => {
    settings = s;
    applySettings(s);
    applyInputSettings(s);
    hud.relabel();
    void saveSettings(s);
  });
  hud.settingsButton.addEventListener('click', () => (panel.isOpen ? panel.close() : panel.open()));
  hud.setZone(`zoneName.${zone.id}`);

  await scene.whenReadyAsync();
  const loadMs = Math.round(performance.now() - t0);
  hud.hideLoading();
  hud.showHint(coarse ? 'hint.touch' : 'hint.keyboard');

  state.stats = () => ({ ...stats(), loadMs, cachedAssets: loader.size, colliders: circles.length + boxes.length });
  state.player = () => ({ mode: player.state.mode, x: player.state.pos.x, y: player.state.pos.y, z: player.state.pos.z, anim: player.key, yaw: player.state.yaw });
  state.teleport = (x, z) => {
    player.state.pos = { x, y: Math.max(ground(x, z), Math.min(waterLevel, ground(x, z) + 50)), z };
    player.state.vel = { x: 0, y: 0, z: 0 };
    player.state.mode = 'ground';
    player.state.climb = null;
  };
  state.boxes = () => boxes.map((b) => ({ ...b }));
  state.world = () => ({
    hour: clock.hour,
    day: clock.day,
    daylight: clock.daylight,
    weather: weather.state,
    vegetation: vegetation.visible,
    vegetationDrawCalls: vegetation.drawCalls,
    raining: sky.raining,
  });
  state.setHour = (h) => (clock.hour = h);
  state.setWeather = (w) => weather.set(w);
  bus.on('time:period', (e) => state.events.push(`period:${e.period}`));
  bus.on('weather:changed', (e) => state.events.push(`weather:${e.state}`));
  state.ready = true;
  bus.emit('zone:ready', { zone: zone.id });

  let lastHud = 0;
  let last = performance.now();
  engine.runRenderLoop(() => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;

    const frame = input.frame(dt);
    if (frame.menuPressed) panel.isOpen ? panel.close() : panel.open();
    if (frame.device === 'touch') touch.visible = true;
    applyLook(orbit, cam, frame.lookYaw, frame.lookPitch, frame.zoom);

    const move = cameraRelative(orbit.yaw, frame.stickX, frame.stickY);
    const events = player.update(
      { moveX: move.x, moveZ: move.z, stickX: frame.stickX, stickY: frame.stickY, run: frame.run, jumpPressed: frame.jumpPressed, jumpHeld: frame.jumpHeld, dive: frame.dive },
      env,
      dt,
    );
    for (const e of events) {
      if (e.type !== 'step') state.events.push(e.type);
      if (e.type === 'hardLand') impact('medium');
      else if (e.type === 'jump' || e.type === 'climbStart' || e.type === 'land') impact('light');
    }
    if (state.events.length > 50) state.events.splice(0, state.events.length - 50);

    // Camera follows a smoothed target at chest height.
    const p = player.state.pos;
    const k = 1 - Math.exp(-cam.followSharpness * dt);
    target.x += (p.x - target.x) * k;
    target.y += (p.y + cam.targetHeight - target.y) * k;
    target.z += (p.z - target.z) * k;
    const cp = updateOrbit(target, orbit, cam, env, dt);
    camera.position.set(cp.x, cp.y, cp.z);
    camera.setTarget(new Vector3(target.x, target.y, target.z));

    // World: clock, weather, lighting, vegetation streaming.
    const period = clock.advance(dt);
    if (period) bus.emit('time:period', { period, day: clock.day });
    const changed = weather.update(dt);
    if (changed) bus.emit('weather:changed', { state: changed });
    const sun = clock.sunDirection;
    const lighting = { time: now / 1000, daylight: clock.daylight, sunDir: sun, nightTint, weatherLight: weather.mix.light, wind: weather.mix.wind };
    materials.update(lighting);
    const tm = terrain.material;
    tm.setFloat('time', lighting.time);
    tm.setFloat('daylight', lighting.daylight);
    tm.setFloat('weatherLight', lighting.weatherLight);
    tm.setColor3('nightTint', nightTint);
    tm.setVector3('lightDir', new Vector3(sun.x, sun.y, sun.z));
    vegetation.update(camera.position.x, camera.position.z);
    sky.update(dt, weather.mix, camera.position);
    hud.setClock(clock.label, `weather.${weather.state}`);
    scene.render();

    hud.setMode(player.state.mode);
    if (settings.showDebug && now - lastHud > 500) {
      lastHud = now;
      const s = stats();
      hud.debug.textContent = `${t('debug.fps')} ${s.fps} · ${t('debug.drawCalls')} ${s.drawCalls}/${data.engine.render.drawCallBudget} · ${t('debug.missing')} ${state.missing.length} · ${t('debug.dataIssues')} ${state.dataIssues}`;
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
