import '@babylonjs/core/Animations/animatable';
import '@babylonjs/core/Culling/ray';
import { TargetCamera } from '@babylonjs/core/Cameras/targetCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Engine } from '@babylonjs/core/Engines/engine';
import type { Scene } from '@babylonjs/core/scene';
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture';
import { loadGameData, type GameData } from '../data/index';
import { EventBus, type GameEvents } from '../core/events';
import { ManifestIndex } from '../core/manifest';
import { AssetLoader, configureDraco } from '../core/loader';
import { createEngine } from '../core/engine';
import { detectLang, setLang, t } from '../core/i18n';
import { preferencesStore } from '../core/save';
import { WorldMaterials } from '../game/world/materials';
import { CharacterRig } from '../game/player/rig';
import { PlayerAvatar } from '../game/player/player';
import type { CircleCollider, PlayerEnv, PlayerEvent } from '../game/player/controller';
import { applyLook, cameraRelative, createOrbit, updateOrbit, type OrbitState } from '../game/camera/followCamera';
import { circleFor } from '../game/world/colliders';
import { InputManager } from '../game/input/input';
import { Hud } from '../ui/hud';
import { TouchControls } from '../ui/touchControls';
import type { CameraSettings, EngineSettings } from '../data/schemas';
import { BuzzEngine, type PlanetPhysics } from '../data/buzzSchemas';
import buzzEngineJson from '../data/game/buzz-engine.json';
import { parseData } from '../data/parse';
import { loadBuzzData, type BuzzData } from './data';
import { PlanetStreamer } from './planetStreamer';
import { buildPlanetScene, materialFor, type PlanetScene } from './planetScene';
import { movementFor } from './movement';
import { BOARD_DISTANCE, CONSOLE_DISTANCE, buildShipExterior, buildShipInterior, parkingSpot, type ShipExterior, type ShipInterior } from './ship';
import { Hyperspace } from './hyperspace';
import { StarMapPanel } from './starMapUi';
import { canTravel, starMap } from './progress';
import { BuzzSaveStore, newBuzzSave, type BuzzSave } from './save';
import { GameClock } from '../game/world/clock';
import { WeatherSystem } from '../game/world/weather';
import { AudioSystem } from '../core/audio';
import { periodOf, planetTime, planetWeather, type DayPeriod } from './ambience';
import { PlanetWeatherFx } from './planetWeather';
import { Soundscape } from './soundscape';

export interface GameHooks {
  placeholders: string[];
  /** Animation keys the rig lacks (resolved to a fallback clip through engine.json animationMap). */
  missingClips: string[];
  events: string[];
}

/** Player events become hook events (e2e) and, later, sounds and haptics. */
type Listener = (e: PlayerEvent) => void;

/** Where the player is: walking on a planet, or inside the parked ship. */
export type Place = 'planet' | 'ship';

/** The story event that repairs the ship (quest_space_bulbine, events.json): the hull looks restored after it. */
const SHIP_REPAIRED = 'event_space_first_seed';

export interface TripReport {
  from: string;
  to: string;
  ms: number;
  released: number;
  failed: string[];
  cacheBefore: number;
  cacheAfter: number;
}

/**
 * Layjou Buzz orchestrator: owns the Babylon scene, the planet streamer, the player, the ship and the UI.
 * Every subsystem it wires comes from Layjou World (fork, decision D1); the planet and ship logic is new.
 */
export class BuzzGame {
  readonly world: GameData;
  readonly buzz: BuzzData;
  readonly engineSettings: BuzzEngine;
  planet: PlanetScene | null = null;
  physics: PlanetPhysics | null = null;
  hull: ShipExterior | null = null;
  cabin: ShipInterior | null = null;
  place: Place = 'planet';
  player!: PlayerAvatar;
  save: BuzzSave;
  /** i18n key of what the interact button would do now (prompt.*), or null. */
  focus: string | null = null;
  readonly env: PlayerEnv = {
    terrainHeight: () => 0,
    waterLevel: -10,
    bounds: { minX: -11, maxX: 11, minZ: -11, maxZ: 11 },
    circles: [],
    boxes: [],
    canGlide: true,
  };
  /** The PlayerAvatar keeps this object: replacing its movement changes the player's physics. */
  readonly settings: EngineSettings;
  readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Exponential average of the CPU time of tick() (input, controller, camera), in ms. */
  tickMs = 0;
  private orbit!: OrbitState;
  private cameraSettings!: CameraSettings;
  private readonly listeners: Listener[] = [];
  private busy = false;
  private readonly hyperspace: Hyperspace;
  private readonly map: StarMapPanel;
  private readonly saves = new BuzzSaveStore(preferencesStore);
  clock!: GameClock;
  weather!: WeatherSystem;
  private weatherFx: PlanetWeatherFx | null = null;
  period: DayPeriod | null = null;
  readonly audio: AudioSystem;
  readonly soundscape: Soundscape;
  private readonly nightTint: Color3;

  private constructor(
    readonly engine: Engine,
    readonly scene: Scene,
    readonly stats: () => { fps: number; drawCalls: number; meshes: number; materials: number; textures: number },
    readonly index: ManifestIndex,
    readonly loader: AssetLoader,
    readonly streamer: PlanetStreamer,
    readonly materials: WorldMaterials,
    readonly hud: Hud,
    readonly input: InputManager,
    readonly touch: TouchControls,
    readonly camera: TargetCamera,
    readonly hooks: GameHooks,
    uiHost: HTMLElement,
    data: { world: GameData; buzz: BuzzData; engine: BuzzEngine; save: BuzzSave; ramp: BaseTexture },
  ) {
    this.world = data.world;
    this.buzz = data.buzz;
    this.engineSettings = data.engine;
    this.save = data.save;
    this.settings = { ...data.world.engine, movement: { ...data.world.engine.movement } };
    const time = data.world.engine.time;
    this.nightTint = Color3.Lerp(Color3.White(), Color3.FromHexString(data.world.palette[time.nightTint] ?? '#000000'), time.nightStrength);
    this.audio = new AudioSystem(index);
    this.soundscape = new Soundscape(this.audio);
    const shipMusic = data.buzz.interface.shipMusic;
    this.soundscape.setShipMusic(index.has(shipMusic) ? shipMusic : null);
    this.hyperspace = new Hyperspace(scene, materials, uiHost, data.ramp);
    this.map = new StarMapPanel(uiHost, data.world.ui, index, input);
    this.map.onChoose = (planet) => {
      this.map.close();
      void this.travelTo(planet);
    };
  }

  static async start(canvas: HTMLCanvasElement, uiHost: HTMLElement, hooks: GameHooks): Promise<BuzzGame> {
    setLang(detectLang());
    const world = loadGameData();
    const buzz = loadBuzzData();
    const engineSettings = parseData('game/buzz-engine.json', BuzzEngine, buzzEngineJson);
    const assetsBase = new URL('assets/', document.baseURI).href;
    configureDraco(document.baseURI);
    const index = await ManifestIndex.fetch(new URL('manifest.json', assetsBase).href);
    const { engine, scene, stats } = createEngine(canvas, world.engine, world.palette.ink ?? '#1d2350');
    const bus = new EventBus<GameEvents>();
    const hud = new Hud(uiHost, world.ui, index);
    bus.on('load:progress', (p) => hud.progress(`zoneName.${p.zone}`, p.loaded, p.total, p.total ? p.loaded / p.total : 1));
    bus.on('load:error', (e) => hooks.events.push(`load:error:${e.id}`));
    const loader = new AssetLoader(index, scene, bus);
    const skinModel = buzz.wardrobe.find((w) => w.id === buzz.pilot.defaultSkin)?.model ?? world.engine.player.model;
    const streamer = new PlanetStreamer(buzz, index, loader, assetsBase, undefined, [skinModel, world.engine.render.toonRamp]);
    const ramp = await loader.texture(world.engine.render.toonRamp);
    const materials = new WorldMaterials(scene, ramp, world.palette);
    const input = new InputManager(world.controls, canvas, {});
    const touch = new TouchControls(uiHost, world.ui, index, input);
    touch.visible = matchMedia('(pointer: coarse)').matches;
    const camera = new TargetCamera('camera', new Vector3(0, 4, -6), scene);
    camera.minZ = 0.05;
    camera.maxZ = 300;
    camera.fov = 0.9;
    scene.activeCamera = camera;
    let save = (await new BuzzSaveStore(preferencesStore).load()) ?? newBuzzSave(buzz.universe.initialPlanet);
    // A save may name a planet that is unknown or locked in this data set: start from the first one.
    if (!canTravel(buzz.universe, new Set(save.events), save.planet)) save = { ...save, planet: buzz.universe.initialPlanet, aboard: false };
    const game = new BuzzGame(engine, scene, stats, index, loader, streamer, materials, hud, input, touch, camera, hooks, uiHost, { world, buzz, engine: engineSettings, save, ramp });
    await game.init(skinModel);
    return game;
  }

  private async init(skinModel: string): Promise<void> {
    await this.enterPlanet(this.save.planet);
    const rig = CharacterRig.instantiate(await this.loader.model(skinModel), 'player', await materialFor(this.loader, this.materials, skinModel));
    const landing = this.landing(this.save.planet);
    this.player = new PlayerAvatar(rig, this.settings, { x: landing.x, y: this.env.terrainHeight(landing.x, landing.z), z: landing.z }, Math.PI);
    for (const key of this.player.missingClips) this.hooks.missingClips.push(`${skinModel}#${key}`);
    this.cameraSettings = { ...this.world.engine.camera };
    this.orbit = createOrbit(this.cameraSettings, Math.PI);
    this.useCamera('planet');
    if (this.save.aboard) await this.boardShip();
    this.hud.showHint(this.touch.visible ? 'hint.buzz.touch' : 'hint.buzz.keyboard');
    this.hud.hideLoading();

    let last = performance.now();
    const start = last;
    const horizon = Color3.FromHexString(this.world.palette.sky ?? '#9fd8f2');
    const white = Color3.White();
    this.engine.runRenderLoop(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const t0 = performance.now();
      this.tick(dt);
      this.tickMs += (performance.now() - t0 - this.tickMs) * 0.05;
      const inside = this.place === 'ship';
      this.materials.update({
        time: (now - start) / 1000,
        daylight: inside ? 1 : this.clock.daylight,
        sunDir: inside ? { x: -0.4, y: 0.85, z: 0.35 } : this.clock.sunDirection,
        nightTint: inside ? white : this.nightTint,
        weatherLight: inside ? 1 : this.weather.mix.light,
        wind: this.weather.mix.wind,
        horizon,
      });
      this.scene.render();
    });
  }

  onPlayerEvent(listener: Listener): void {
    this.listeners.push(listener);
  }

  private landing(planetId: string): { x: number; z: number } {
    const l = this.buzz.zones.get(planetId)?.landing ?? [0, 0, 0];
    return { x: l[0], z: l[2] };
  }

  private setPhysics(p: { gravity: number; jumpScale: number }): void {
    this.settings.movement = movementFor(this.world.engine.movement, p);
  }

  /** The planet camera, or a closer one inside the 4 m cabin. */
  private useCamera(place: Place): void {
    const c = this.world.engine.camera;
    const b = this.engineSettings.camera;
    const s = this.engineSettings.ship;
    this.cameraSettings =
      place === 'ship'
        ? { ...c, radius: s.cameraRadius, minRadius: Math.min(b.minRadius, s.cameraRadius), maxRadius: s.cameraMaxRadius }
        : { ...c, radius: b.radius, minRadius: b.minRadius, maxRadius: b.maxRadius };
    if (this.orbit) {
      this.orbit.distance = this.cameraSettings.radius;
      this.orbit.current = Math.min(this.orbit.current, this.cameraSettings.maxRadius);
    }
  }

  private async persist(patch: Partial<BuzzSave>): Promise<void> {
    const clock = this.clock ? { day: this.clock.day, hour: Math.round(this.clock.hour * 100) / 100 } : this.save.clock;
    this.save = { ...this.save, ...(clock ? { clock } : {}), ...patch, savedAt: new Date().toISOString() };
    await this.saves.write(this.save);
  }

  /** Records a story event (quests call this from Step 6); the planets it unlocks appear on the star map. */
  async recordEvent(eventId: string): Promise<void> {
    if (this.save.events.includes(eventId)) return;
    await this.persist({ events: [...this.save.events, eventId] });
    this.hooks.events.push(`event:${eventId}`);
    if (eventId === SHIP_REPAIRED && this.planet) await this.parkShip();
  }

  private planetColliders(): CircleCollider[] {
    const circles: CircleCollider[] = [];
    if (!this.planet) return circles;
    const c = this.world.engine.collision;
    for (const prop of this.planet.props) {
      const circle = circleFor(prop, c.radiusScale, c.minPropRadius);
      if (circle) circles.push(circle);
    }
    for (const rig of this.planet.aliens.values()) {
      const p = rig.root.position;
      circles.push({ x: p.x, z: p.z, radius: 0.3, top: p.y + 0.9 });
    }
    return circles;
  }

  /** Builds (or rebuilds) the parked hull next to the landing point (D12). */
  private async parkShip(): Promise<void> {
    if (!this.planet || !this.physics) return;
    this.hull?.dispose();
    const ground = this.planet.ground;
    const obstacles = this.planetColliders().map((c) => ({ x: c.x, z: c.z, radius: c.radius }));
    for (const c of this.planet.creatures) obstacles.push({ x: c.position.x, z: c.position.z, radius: 0.6 });
    const b = ground.bounds;
    const m = this.physics.edgeMargin;
    const spot = parkingSpot(this.landing(this.planet.planet), obstacles, { minX: b.minX + m, maxX: b.maxX - m, minZ: b.minZ + m, maxZ: b.maxZ - m });
    const restored = this.save.events.includes(SHIP_REPAIRED);
    this.hull = await buildShipExterior(this.scene, this.buzz, this.loader, this.materials, this.world.palette, spot, ground.heightAt(spot.x, spot.z), restored, (id) =>
      this.hooks.placeholders.push(id),
    );
    this.hull.root.parent = this.planet.root;
    if (this.place === 'planet') this.env.circles = [...this.planetColliders(), this.hull.collider];
  }

  /** Planet ground, water, edges, glide, jetpack and colliders (with the parked hull). */
  private planetEnv(): void {
    const physics = this.physics!;
    const ground = this.planet!.ground;
    const b = ground.bounds;
    const m = physics.edgeMargin;
    this.env.terrainHeight = (x, z) => ground.heightAt(x, z);
    this.env.waterLevel = physics.waterLevel;
    this.env.bounds = { minX: b.minX + m, maxX: b.maxX - m, minZ: b.minZ + m, maxZ: b.maxZ - m };
    this.env.canGlide = physics.glide;
    this.env.jetpack = this.engineSettings.jetpack;
    this.env.circles = this.hull ? [...this.planetColliders(), this.hull.collider] : this.planetColliders();
    this.setPhysics(physics);
  }

  private placePlayer(x: number, z: number, yaw?: number): void {
    if (!this.player) return;
    const s = this.player.state;
    s.pos.x = x;
    s.pos.z = z;
    s.pos.y = this.env.terrainHeight(x, z);
    s.vel.x = s.vel.y = s.vel.z = 0;
    s.mode = 'ground';
    s.fuel = 0;
    if (yaw !== undefined) {
      s.yaw = yaw;
      this.orbit.yaw = yaw;
    }
  }

  /** Streams the planet in, rebuilds the scene, the parked ship and the collision environment. */
  async enterPlanet(planetId: string): Promise<{ released: number; failed: string[] }> {
    const result = await this.streamer.enter(planetId);
    this.hull?.dispose();
    this.hull = null;
    this.planet?.dispose();
    this.planet = await buildPlanetScene(this.scene, this.buzz, planetId, this.loader, this.materials, this.world.palette, {
      onPlaceholder: (id) => this.hooks.placeholders.push(id),
    });
    const physics = this.engineSettings.planets[planetId];
    if (!physics) throw new Error(`No physics for ${planetId} in buzz-engine.json`);
    this.physics = physics;
    this.place = 'planet';
    this.soundscape.aboard = false;
    this.cabin?.root.setEnabled(false);
    await this.parkShip();
    await this.setupAmbience(planetId);
    this.planetEnv();
    const landing = this.landing(planetId);
    this.placePlayer(landing.x, landing.z);
    this.hud.setZone(`zoneName.${planetId}`);
    this.hooks.events.push(`enter:${planetId}`);
    return { released: result.released, failed: [...result.failed] };
  }

  /** Clock (planet day length, same hour), weather moods, particle drift, music and visible wildlife. */
  private async setupAmbience(planetId: string): Promise<void> {
    const hour = this.clock?.hour ?? this.save.clock?.hour;
    const day = this.clock?.day ?? this.save.clock?.day ?? 1;
    this.clock = new GameClock(planetTime(this.world.engine.time, this.engineSettings, planetId), hour);
    this.clock.day = day;
    this.weather = new WeatherSystem(planetWeather(this.engineSettings, planetId, day));
    this.weatherFx?.dispose();
    this.weatherFx = null;
    const zone = this.buzz.zones.get(planetId)!;
    const ext = this.buzz.extensions.find((e) => e.zone === zone.id);
    const particle = await this.loader.texture(zone.particle).catch(() => null);
    this.weatherFx = new PlanetWeatherFx(this.scene, particle, this.world.palette);
    this.weatherFx.set(this.engineSettings.weather.states[this.weather.state]!);
    const has = (id: string | undefined | null) => (id && this.index.has(id) ? id : null);
    this.soundscape.setPlanet({ day: zone.music, night: has(zone.nightMusic ?? ext?.nightMusic), ambience: has(zone.ambience ?? ext?.ambience) });
    this.period = null;
    this.updateWildlife();
  }

  /** Forces a weather mood (scripted scenes, tests). */
  setWeather(state: string): void {
    this.weather.set(state);
    this.weatherFx?.set(this.engineSettings.weather.states[state]!);
    this.hooks.events.push(`weather:${state}`);
  }

  /** Current particle emission (tests). */
  get weatherFxRate(): number {
    return this.weatherFx?.emitRate ?? 0;
  }

  /** Shows the species of the current period only (creatures.json `time`). */
  private updateWildlife(): void {
    const period = periodOf(this.clock.hour, this.engineSettings.time.periods);
    if (period === this.period || !this.planet) return;
    this.period = period;
    for (const node of this.planet.creatures) {
      const species = (node.metadata as { species?: string } | null)?.species;
      const time = this.buzz.creatures.find((c) => c.id === species)?.time;
      node.setEnabled(time === period);
    }
    this.hooks.events.push(`period:${period}`);
  }

  /** Inside the cabin: the planet stays loaded but hidden; flat floor, furniture colliders, no jetpack. */
  async boardShip(): Promise<void> {
    if (!this.cabin) {
      this.cabin = await buildShipInterior(this.scene, this.buzz, this.loader, this.materials, this.world.palette, this.engineSettings.ship.edgeMargin, (id) =>
        this.hooks.placeholders.push(id),
      );
    }
    const cabin = this.cabin;
    this.planet?.root.setEnabled(false);
    cabin.root.setEnabled(true);
    this.place = 'ship';
    this.soundscape.aboard = true;
    const floor = cabin.floorY;
    const c = this.world.engine.collision;
    this.env.terrainHeight = () => floor;
    this.env.waterLevel = -10;
    this.env.bounds = { ...cabin.bounds };
    this.env.canGlide = false;
    this.env.jetpack = undefined;
    // The room shell (at height 0) is the walls: only the furniture collides.
    this.env.circles = cabin.parts
      .filter((p) => p.position.y > 0)
      .map((p) => circleFor(p, c.radiusScale, c.minPropRadius))
      .filter((x): x is CircleCollider => !!x);
    this.setPhysics({ gravity: this.engineSettings.ship.gravity, jumpScale: 1 });
    this.useCamera('ship');
    this.placePlayer(cabin.spawn.x, cabin.spawn.z, cabin.spawn.yaw);
    this.hud.setZone('zoneName.ship');
    this.hooks.events.push('board');
    await this.persist({ aboard: true });
  }

  /** Steps out next to the hull, on the planet the ship is parked on. */
  async leaveShip(): Promise<void> {
    if (!this.planet) return;
    this.cabin?.root.setEnabled(false);
    this.planet.root.setEnabled(true);
    this.place = 'planet';
    this.soundscape.aboard = false;
    this.planetEnv();
    this.useCamera('planet');
    const landing = this.landing(this.planet.planet);
    const spot = this.hull?.spot;
    if (spot) {
      // Between the hull and the landing point, facing away from the ship.
      const dx = landing.x - spot.x;
      const dz = landing.z - spot.z;
      const d = Math.hypot(dx, dz) || 1;
      const out = Math.min(d, BOARD_DISTANCE - 0.3);
      this.placePlayer(spot.x + (dx / d) * out, spot.z + (dz / d) * out, Math.atan2(dx, dz));
    } else this.placePlayer(landing.x, landing.z);
    this.hud.setZone(`zoneName.${this.planet.planet}`);
    this.hooks.events.push('leave');
    await this.persist({ aboard: false });
  }

  async openStarMap(): Promise<void> {
    const entries = starMap(this.buzz.universe, new Set(this.save.events));
    const maps = new Map<string, string>();
    for (const e of entries) {
      const zone = this.buzz.zones.get(e.planet);
      const ext = this.buzz.extensions.find((x) => x.zone === zone?.id);
      const map = zone?.map ?? ext?.map;
      if (map) maps.set(e.planet, map);
    }
    // Thumbnails live in each planet's pack: index the open ones (verified manifests) first.
    const packs = new Set(entries.filter((e) => e.status === 'open').flatMap((e) => this.buzz.universe.planets.find((p) => p.id === e.planet)?.packs ?? []));
    await Promise.allSettled([...packs].map((p) => this.streamer.ensurePack(p)));
    this.map.open(entries, this.planet?.planet ?? this.save.planet, maps);
    this.hooks.events.push('starmap');
  }

  /**
   * From the cockpit: the current planet lands at once; another open planet goes through hyperspace
   * while it streams in, and the previous planet is released.
   */
  async travelTo(planetId: string): Promise<TripReport | null> {
    if (this.busy) return null;
    const from = this.planet?.planet ?? this.save.planet;
    if (!canTravel(this.buzz.universe, new Set(this.save.events), planetId)) return null;
    if (planetId === from) {
      await this.leaveShip();
      return null;
    }
    this.busy = true;
    const started = performance.now();
    const cacheBefore = this.loader.size;
    try {
      const result = await this.hyperspace.run(
        this.camera,
        async () => {
          this.cabin?.root.setEnabled(false);
          this.planet?.root.setEnabled(false);
          this.hooks.events.push(`warp:${planetId}`);
          this.hud.hideHint();
          return this.enterPlanet(planetId);
        },
        { reducedMotion: this.reducedMotion, minMs: 2600, label: t('warp.to', { zone: t(`zone.${planetId}`) }) },
      );
      this.useCamera('planet');
      const visited = this.save.visited.includes(planetId) ? this.save.visited : [...this.save.visited, planetId];
      await this.persist({ planet: planetId, aboard: false, visited });
      return { from, to: planetId, ms: performance.now() - started, released: result.released, failed: result.failed, cacheBefore, cacheAfter: this.loader.size };
    } finally {
      this.busy = false;
    }
  }

  /** What the interact button does here: board the parked ship, or open the star map at the console. */
  private updateFocus(): string | null {
    const s = this.player.state;
    if (this.place === 'planet' && this.hull) {
      const h = this.hull.spot;
      return Math.hypot(s.pos.x - h.x, s.pos.z - h.z) < BOARD_DISTANCE ? 'prompt.board' : null;
    }
    if (this.place === 'ship' && this.cabin) {
      const c = this.cabin.console;
      return Math.hypot(s.pos.x - c.x, s.pos.z - c.z) < CONSOLE_DISTANCE ? 'prompt.starmap' : null;
    }
    return null;
  }

  private interact(): void {
    if (this.busy) return;
    if (this.focus === 'prompt.board') void this.boardShip();
    else if (this.focus === 'prompt.starmap') void this.openStarMap();
  }

  /** Time, weather, wildlife, particles, music and the HUD clock. */
  private tickWorld(dt: number): void {
    this.clock.advance(dt);
    const changed = this.weather.update(dt);
    if (changed) {
      this.weatherFx?.set(this.engineSettings.weather.states[changed]!);
      this.hooks.events.push(`weather:${changed}`);
    }
    this.updateWildlife();
    const s = this.player.state;
    this.weatherFx?.update(dt, { x: s.pos.x, y: s.pos.y, z: s.pos.z }, this.place === 'planet' && !this.hyperspace.active);
    this.soundscape.update(dt, this.clock.daylight);
    this.hud.setClock(this.clock.label, this.place === 'ship' ? 'zoneName.ship' : `weather.${this.weather.state}`);
  }

  private tick(dt: number): void {
    if (!this.player) return;
    const frame = this.input.frame(dt);
    this.tickWorld(dt);
    if (this.hyperspace.active) return;
    if (frame.device === 'touch') this.touch.visible = true;
    applyLook(this.orbit, this.cameraSettings, frame.lookYaw, frame.lookPitch, frame.zoom);
    const move = cameraRelative(this.orbit.yaw, frame.stickX, frame.stickY);
    const events = this.player.update(
      { moveX: move.x, moveZ: move.z, stickX: frame.stickX, stickY: frame.stickY, run: frame.run, jumpPressed: frame.jumpPressed, jumpHeld: frame.jumpHeld, dive: frame.dive },
      this.env,
      dt,
    );
    for (const e of events) for (const l of this.listeners) l(e);
    const s = this.player.state;
    const focus = this.updateFocus();
    if (focus !== this.focus) {
      this.focus = focus;
      if (!this.touch.visible) {
        if (focus) this.hud.showHint(focus === 'prompt.board' ? 'hint.buzz.board' : 'hint.buzz.starmap', 4000);
        else this.hud.hideHint();
      }
    }
    if (frame.interactPressed && this.focus) this.interact();
    this.hud.setMode(s.mode);
    const airborne = s.mode === 'air' || s.mode === 'glide';
    this.touch.setContext({ verb: this.focus, inWater: s.mode === 'swim' || s.mode === 'dive', airborne, canGlide: this.env.canGlide !== false && airborne, toolIcon: null });
    const target = { x: s.pos.x, y: s.pos.y + this.cameraSettings.targetHeight, z: s.pos.z };
    const cp = updateOrbit(target, this.orbit, this.cameraSettings, { terrainHeight: this.env.terrainHeight, boxes: this.env.boxes }, dt);
    this.camera.position.set(cp.x, cp.y, cp.z);
    this.camera.setTarget(new Vector3(target.x, target.y, target.z));
  }
}
