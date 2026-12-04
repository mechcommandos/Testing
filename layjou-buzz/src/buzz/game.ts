import '@babylonjs/core/Animations/animatable';
import '@babylonjs/core/Culling/ray';
import { TargetCamera } from '@babylonjs/core/Cameras/targetCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Engine } from '@babylonjs/core/Engines/engine';
import type { Scene } from '@babylonjs/core/scene';
import { loadGameData, type GameData } from '../data/index';
import { EventBus, type GameEvents } from '../core/events';
import { ManifestIndex } from '../core/manifest';
import { AssetLoader, configureDraco } from '../core/loader';
import { createEngine } from '../core/engine';
import { detectLang, setLang, t } from '../core/i18n';
import { WorldMaterials } from '../game/world/materials';
import { CharacterRig } from '../game/player/rig';
import { PlayerAvatar } from '../game/player/player';
import type { CircleCollider, PlayerEnv, PlayerEvent } from '../game/player/controller';
import { applyLook, cameraRelative, createOrbit, updateOrbit, type OrbitState } from '../game/camera/followCamera';
import { circleFor } from '../game/world/colliders';
import { InputManager } from '../game/input/input';
import { Hud } from '../ui/hud';
import { TouchControls } from '../ui/touchControls';
import type { CameraSettings } from '../data/schemas';
import { BuzzEngine, type PlanetPhysics } from '../data/buzzSchemas';
import buzzEngineJson from '../data/game/buzz-engine.json';
import { parseData } from '../data/parse';
import { loadBuzzData, type BuzzData } from './data';
import { PlanetStreamer } from './planetStreamer';
import { buildPlanetScene, materialFor, type PlanetScene } from './planetScene';
import { movementFor } from './movement';

export interface GameHooks {
  placeholders: string[];
  /** Animation keys the rig lacks (resolved to a fallback clip through engine.json animationMap). */
  missingClips: string[];
  events: string[];
}

/** Player events become hook events (e2e) and, later, sounds and haptics. */
type Listener = (e: PlayerEvent) => void;

/**
 * Layjou Buzz orchestrator: owns the Babylon scene, the planet streamer, the player and the UI.
 * Every subsystem it wires comes from Layjou World (fork, decision D1); only the planet logic is new.
 */
export class BuzzGame {
  readonly world: GameData;
  readonly buzz: BuzzData;
  readonly engineSettings: BuzzEngine;
  planet: PlanetScene | null = null;
  physics: PlanetPhysics | null = null;
  player!: PlayerAvatar;
  readonly env: PlayerEnv = {
    terrainHeight: () => 0,
    waterLevel: -10,
    bounds: { minX: -11, maxX: 11, minZ: -11, maxZ: 11 },
    circles: [],
    boxes: [],
    canGlide: true,
  };
  private orbit!: OrbitState;
  private cameraSettings!: CameraSettings;
  private readonly listeners: Listener[] = [];
  private travelling = false;
  /** Exponential average of the CPU time of tick() (input, controller, camera), in ms. */
  tickMs = 0;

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
    data: { world: GameData; buzz: BuzzData; engine: BuzzEngine },
  ) {
    this.world = data.world;
    this.buzz = data.buzz;
    this.engineSettings = data.engine;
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
    const materials = new WorldMaterials(scene, await loader.texture(world.engine.render.toonRamp), world.palette);
    const input = new InputManager(world.controls, canvas, {});
    const touch = new TouchControls(uiHost, world.ui, index, input);
    touch.visible = matchMedia('(pointer: coarse)').matches;
    const camera = new TargetCamera('camera', new Vector3(0, 4, -6), scene);
    camera.minZ = 0.05;
    camera.maxZ = 300;
    camera.fov = 0.9;
    scene.activeCamera = camera;
    const game = new BuzzGame(engine, scene, stats, index, loader, streamer, materials, hud, input, touch, camera, hooks, { world, buzz, engine: engineSettings });
    await game.init(skinModel);
    return game;
  }

  private async init(skinModel: string): Promise<void> {
    const first = this.buzz.universe.initialPlanet;
    await this.enterPlanet(first);
    const rig = CharacterRig.instantiate(await this.loader.model(skinModel), 'player', await materialFor(this.loader, this.materials, skinModel));
    const landing = this.buzz.zones.get(first)?.landing ?? [0, 0, 0];
    this.player = new PlayerAvatar(rig, this.movementWorld(), { x: landing[0], y: this.env.terrainHeight(landing[0], landing[2]), z: landing[2] }, Math.PI);
    for (const key of this.player.missingClips) this.hooks.missingClips.push(`${skinModel}#${key}`);
    const c = this.world.engine.camera;
    this.cameraSettings = { ...c, radius: this.engineSettings.camera.radius, minRadius: this.engineSettings.camera.minRadius, maxRadius: this.engineSettings.camera.maxRadius };
    this.orbit = createOrbit(this.cameraSettings, Math.PI);
    this.hud.showHint(this.touch.visible ? 'hint.buzz.touch' : 'hint.buzz.keyboard');
    this.hud.hideLoading();

    let last = performance.now();
    const start = last;
    const horizon = Color3.FromHexString(this.world.palette.sky ?? '#9fd8f2');
    this.engine.runRenderLoop(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const t0 = performance.now();
      this.tick(dt);
      this.tickMs += (performance.now() - t0 - this.tickMs) * 0.05;
      this.materials.update({ time: (now - start) / 1000, daylight: 1, sunDir: { x: -0.4, y: 0.85, z: 0.35 }, nightTint: Color3.White(), weatherLight: 1, wind: 1, horizon });
      this.scene.render();
    });
  }

  /** World engine settings with this planet's movement (gravity, jump) for the PlayerAvatar. */
  private movementWorld() {
    const physics = this.physics ?? { gravity: 1, jumpScale: 1 };
    return { ...this.world.engine, movement: movementFor(this.world.engine.movement, physics) };
  }

  onPlayerEvent(listener: Listener): void {
    this.listeners.push(listener);
  }

  /** Streams the planet in, rebuilds the scene and the collision environment. */
  async enterPlanet(planetId: string): Promise<{ released: number; failed: string[] }> {
    if (this.travelling) throw new Error('already travelling');
    this.travelling = true;
    try {
      const result = await this.streamer.enter(planetId);
      this.planet?.dispose();
      this.planet = await buildPlanetScene(this.scene, this.buzz, planetId, this.loader, this.materials, this.world.palette, {
        onPlaceholder: (id) => this.hooks.placeholders.push(id),
      });
      const physics = this.engineSettings.planets[planetId];
      if (!physics) throw new Error(`No physics for ${planetId} in buzz-engine.json`);
      this.physics = physics;
      const ground = this.planet.ground;
      const b = ground.bounds;
      const m = physics.edgeMargin;
      this.env.terrainHeight = (x, z) => ground.heightAt(x, z);
      this.env.waterLevel = physics.waterLevel;
      this.env.bounds = { minX: b.minX + m, maxX: b.maxX - m, minZ: b.minZ + m, maxZ: b.maxZ - m };
      this.env.canGlide = physics.glide;
      this.env.jetpack = this.engineSettings.jetpack;
      const c = this.world.engine.collision;
      const circles: CircleCollider[] = [];
      for (const prop of this.planet.props) {
        const circle = circleFor(prop, c.radiusScale, c.minPropRadius);
        if (circle) circles.push(circle);
      }
      for (const rig of this.planet.aliens.values()) {
        const p = rig.root.position;
        circles.push({ x: p.x, z: p.z, radius: 0.3, top: p.y + 0.9 });
      }
      this.env.circles = circles;
      if (this.player) {
        // PlayerAvatar keeps a reference to the settings: swap the movement in place.
        Object.assign((this.player as unknown as { settings: { movement: unknown } }).settings, this.movementWorld());
        const landing = this.buzz.zones.get(planetId)?.landing ?? [0, 0, 0];
        const s = this.player.state;
        s.pos.x = landing[0];
        s.pos.z = landing[2];
        s.pos.y = ground.heightAt(landing[0], landing[2]);
        s.vel.x = s.vel.y = s.vel.z = 0;
        s.mode = 'ground';
      }
      this.hud.setZone(`zoneName.${planetId}`);
      this.hooks.events.push(`enter:${planetId}`);
      return { released: result.released, failed: [...result.failed] };
    } finally {
      this.travelling = false;
    }
  }

  private tick(dt: number): void {
    if (!this.player) return;
    const frame = this.input.frame(dt);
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
    this.hud.setMode(s.mode);
    const airborne = s.mode === 'air' || s.mode === 'glide';
    this.touch.setContext({ verb: null, inWater: s.mode === 'swim' || s.mode === 'dive', airborne, canGlide: this.env.canGlide !== false && airborne, toolIcon: null });
    const target = { x: s.pos.x, y: s.pos.y + this.cameraSettings.targetHeight, z: s.pos.z };
    const cp = updateOrbit(target, this.orbit, this.cameraSettings, { terrainHeight: this.env.terrainHeight, boxes: this.env.boxes }, dt);
    this.camera.position.set(cp.x, cp.y, cp.z);
    this.camera.setTarget(new Vector3(target.x, target.y, target.z));
  }

  label(key: string): string {
    return t(key);
  }
}
