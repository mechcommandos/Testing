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
import { Capacitor } from '@capacitor/core';
import { createEntitlements, MockPurchaseService, type EntitlementService } from '../core/store';
import type { MockBehavior } from '../core/store/mockPurchases';
import { ParentalGate, StorePanel } from '../ui/storeUi';
import { SettingsPanel } from '../ui/settingsPanel';
import { defaultSettings, loadSettings, saveSettings, type Settings } from '../core/settings';
import { cancelHaptics, haptic, setHaptics } from '../core/haptics';
import { initPlatform } from '../core/platform';
import { getLang } from '../core/i18n';
import { WorldMaterials } from '../game/world/materials';
import { CharacterRig } from '../game/player/rig';
import { PlayerAvatar } from '../game/player/player';
import type { CircleCollider, PlayerEnv, PlayerEvent } from '../game/player/controller';
import { applyLook, cameraRelative, createOrbit, updateOrbit, viewTarget, type OrbitState } from '../game/camera/followCamera';
import { circleFor } from '../game/world/colliders';
import { InputManager } from '../game/input/input';
import { Hud } from '../ui/hud';
import { TouchControls } from '../ui/touchControls';
import type { CameraSettings, EngineSettings } from '../data/schemas';
import { BuzzEngine, type PlanetPhysics } from '../data/buzzSchemas';
import buzzEngineJson from '../data/game/buzz-engine.json';
import buzzFeedbackJson from '../data/game/buzz-feedback.json';
import buzzSoundJson from '../data/game/buzz-sound.json';
import { BuzzFeedback, Feedback, SoundPack, loopLengths, soundPackEntries, type CueName } from './feedback';
import { parseData } from '../data/parse';
import { loadBuzzData, type BuzzData } from './data';
import { PlanetStreamer } from './planetStreamer';
import { buildPlanetScene, materialFor, type PlanetScene } from './planetScene';
import { movementFor } from './movement';
import { BOARD_DISTANCE, buildShipExterior, buildShipInterior, parkingSpot, type ShipExterior, type ShipInterior } from './ship';
import { addDerivedClips } from './derivedClips';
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
import { Collection } from './collection';
import { Friends } from './friends';
import { ShipDecor } from './decor';
import { SpaceWardrobe } from './outfit';
import { createVertexToon } from '../game/world/bridge';
import { shipCabin } from './planetAssets';
import { buildGround, groundLooks, type PlanetGround } from './planetGround';
import { PlanetZones } from './planetZones';
import { Curve } from './curve';
import { wrap } from './surface';
import { Park, RIDE_RADIUS, inaugurated, minigameOf } from './park';
import { MinigamePanel, type MiniResult } from './minigames/panel';
import { PuzzleRun, gesturePuzzle, nextProps, planetPuzzle, puzzleKind, type Outcome } from './puzzles';
import { Guide, guideGoal, type Goal } from './guide';
import { SpeechVoice } from '../core/voice';
import { GearPanel, PuzzleWorld } from './puzzleWorld';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { PlanetDressing, skyBodies } from './dressing';
import { Celebration, type Party } from './celebrate';
import { dayIndex, localDay } from './daily';
import { AdaptiveResolution, cappedFps, resolveLevel, type QualityLevel } from '../core/quality';
import { ColorVisionFilter } from '../game/world/colorVision';
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { pickTarget, type Target } from '../game/interaction/targets';
import { HULL_RADIUS } from './ship';
import { planetPickups, type PickupSpot } from './items';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';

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

/** Fallback for a puzzle with no sound of its own in buzz-engine.json (a pipeline id, replaced by Galaxy's pack). */
const SOUNDS = { scan: 'audio_prairie_scan' } as const;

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
  /** Sounds and vibrations of every game moment (D38, buzz-feedback.json). */
  readonly feedback: Feedback;
  private readonly feedbackData: BuzzFeedback;
  private jetTimer = 0;
  private jetOn = false;
  private panelWasOpen = false;
  readonly soundscape: Soundscape;
  private readonly nightTint: Color3;
  readonly collection: Collection;
  readonly friends: Friends;
  readonly wardrobe: SpaceWardrobe;
  decor: ShipDecor | null = null;
  ground: PlanetGround | null = null;
  park: Park | null = null;
  dressing: PlanetDressing | null = null;
  /** The rest of the planet around the modelled centre, streamed by zones (D28). */
  zones: PlanetZones | null = null;
  /** Bends the closed planet into a sphere when drawn (D28). */
  private readonly curve: Curve;
  readonly party: Celebration;
  /** Read-aloud voice and the wordless guide (D26). */
  readonly speech: SpeechVoice;
  readonly guide: Guide;
  private readonly bodyToon: ShaderMaterial;
  /** Ground cover of the planets (D30): vertex colours, thin instances, both faces drawn. */
  private readonly coverToon: ShaderMaterial;
  readonly minigames: MinigamePanel;
  /** Rides restored, best stars per mini-game, keepsakes won (D20). */
  readonly playora: { rides: string[]; scores: Record<string, { best: number; plays: number }>; cosmetics: string[] };
  /** Seconds left of the coaster's panoramic ride. */
  private panorama = 0;

  get panoramaActive(): boolean {
    return this.panorama > 0;
  }
  private readonly ramp: Texture;
  /** World puzzles (D21): solved ids, the runs started, the one of the current planet and Ferraille's panel. */
  private readonly puzzles: { solved: Set<string>; runs: Map<string, PuzzleRun> };
  puzzle: PuzzleWorld | null = null;
  readonly gears: GearPanel;
  readonly ent: EntitlementService;
  readonly gate: ParentalGate;
  readonly shop: StorePanel;
  readonly settingsPanel: SettingsPanel;
  prefs!: Settings;
  /** Graphics level in use (settings: auto picks it from the device) and the adaptive resolution on phones. */
  quality: QualityLevel = 'high';
  private adaptive: AdaptiveResolution | null = null;
  private readonly colorVision: ColorVisionFilter;
  /** Last rendered frame (the 30 fps cap skips frames in between). */
  private lastFrame = 0;
  private debugAt = 0;
  /** Pickup props of the current planet, by key (hidden while taken). */
  private pickupNodes = new Map<string, { spot: PickupSpot; node: TransformNode }>();
  private target: Target | null = null;
  private respawnTimer = 0;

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
    private readonly uiHost: HTMLElement,
    data: { world: GameData; buzz: BuzzData; engine: BuzzEngine; save: BuzzSave; ramp: BaseTexture; ent: EntitlementService; settings: Settings },
  ) {
    this.world = data.world;
    this.buzz = data.buzz;
    this.engineSettings = data.engine;
    this.save = data.save;
    this.settings = { ...data.world.engine, movement: { ...data.world.engine.movement } };
    const time = data.world.engine.time;
    this.nightTint = Color3.Lerp(Color3.White(), Color3.FromHexString(data.world.palette[time.nightTint] ?? '#000000'), time.nightStrength);
    this.audio = new AudioSystem(index);
    // D38: Galaxy's own sound pack plays in place of the pipeline's sounds (music, ambiences, effects).
    this.feedbackData = parseData('game/buzz-feedback.json', BuzzFeedback, buzzFeedbackJson);
    this.audio.setAliases(this.feedbackData.replace);
    this.audio.setLoopLengths(loopLengths(parseData('game/buzz-sound.json', SoundPack, buzzSoundJson)));
    this.feedback = new Feedback(this.feedbackData, {
      play: (id, volume, rate) => this.audio.play(id, volume, rate),
      haptic: (pattern) => void haptic(pattern),
      now: () => performance.now(),
      random: Math.random,
    });
    this.soundscape = new Soundscape(this.audio);
    const shipMusic = data.buzz.interface.shipMusic;
    this.soundscape.setShipMusic(index.has(shipMusic) ? shipMusic : null);
    this.ramp = data.ramp as Texture;
    const hex = (k: string) => data.world.palette[k] ?? '#ffffff';
    this.party = new Celebration(uiHost, [hex('candy'), hex('butter'), hex('lagoon'), hex('lavender'), hex('sky')], this.reducedMotion);
    // Every button answers the finger: a soft tick and a light tap (D25).
    uiHost.addEventListener('click', (e) => (e.target as HTMLElement | null)?.closest?.('button') && this.feedback.cue('tap'), true);
    this.curve = new Curve(scene);
    this.bodyToon = materials.register(createVertexToon(scene, data.ramp as Texture));
    // The planet's sky bodies stay in the sky (not bent with the ground).
    this.bodyToon.metadata = { flat: true };
    this.coverToon = materials.register(createVertexToon(scene, data.ramp as Texture));
    this.coverToon.backFaceCulling = false;
    this.hyperspace = new Hyperspace(scene, materials, uiHost, data.ramp);
    this.map = new StarMapPanel(uiHost, data.world.ui, index, input);
    this.collection = new Collection(uiHost, data.world, data.buzz, index, input, this.audio, data.save, data.engine.pickups.respawnHours);
    this.collection.onChange = () => void this.persist({});
    this.collection.onRefused = () => this.feedback.cue('nope');
    this.collection.onCrafted = () => this.feedback.cue('craft');
    this.friends = new Friends(uiHost, data.world, data.buzz, index, input, this.audio, this.collection.inventory, this.collection.hud, data.save);
    this.friends.onChange = () => void this.persist({});
    this.friends.onEvent = (e) => void this.recordEvent(e);
    this.friends.onParty = (kind, badge) => this.celebrate(kind, badge);
    // D26: every friend has a voice of its own (pitch and pace), and a narrator reads the hints.
    const voice = data.world.gameplay.voice;
    const profiles = Object.fromEntries(data.buzz.aliens.map((a, i) => [a.id, { pitch: 1.15 + (i % 4) * 0.12, rate: 0.9 + (i % 3) * 0.04 }]));
    this.speech = new SpeechVoice({ ...voice, profiles: { ...profiles, narrator: { pitch: 1.08, rate: 0.9 } } }, [...data.buzz.aliens.map((a) => a.id), 'narrator']);
    this.speech.onSpeaking = (on) => this.audio.duck(on ? voice.duck : null, on ? 0.3 : 0.8);
    this.friends.onSpeak = (npc, text) => void this.speech.speak(npc, text, getLang());
    this.friends.onQuiet = () => this.speech.stop();
    this.guide = new Guide(scene, uiHost, hex('butter'), hex('ink'));
    this.wardrobe = new SpaceWardrobe(uiHost, data.world.ui, index, input, data.buzz, loader, materials.register(createVertexToon(scene, data.ramp as Texture)), data.engine.wardrobe.dyes, this.audio, {
      skin: data.save.skin,
      outfit: data.save.outfit,
    }, data.world.clothes);
    this.wardrobe.unlocked = () => this.friends.wardrobe;
    this.wardrobe.onWear = () => this.feedback.cue('equip', { quiet: true });
    // ----- Step 10 (D22): the shop sells accessory packs only, behind the parental gate -----
    this.ent = data.ent;
    this.gate = new ParentalGate(uiHost);
    this.shop = new StorePanel(uiHost, data.world.ui, index, input, data.ent, this.gate, (url) => void window.open(url, '_blank', 'noopener'));
    this.shop.onMessage = (text) => this.tell(text);
    this.shop.onPurchased = () => this.celebrate('big', '🎁');
    this.gate.onWrong = () => this.feedback.cue('nope');
    const garments = new Map(data.world.clothes.map((g) => [g.id, g]));
    this.shop.contents = (p) =>
      (p.unlocks.clothes ?? []).flatMap((id) => {
        const g = garments.get(id);
        return g && index.has(g.icon) ? [{ id, icon: index.get(g.icon).url, label: t(`item.${id}`) }] : [];
      });
    this.wardrobe.shop = (id) => data.ent.unlocked('clothes', id);
    this.wardrobe.onLocked = (id) => {
      if (!data.ent.productsFor('clothes', id).length) return;
      this.wardrobe.panel.close();
      this.openShop();
    };
    data.ent.onChange(() => {
      this.wardrobe.recheck();
      this.hooks.events.push(`entitlements:${[...data.ent.catalog.products].filter((p) => data.ent.ownsProduct(p)).map((p) => p.id).join(',')}`);
    });
    hud.storeButton.addEventListener('click', () => this.openShop());
    // ----- Step 11: World's settings, with the options Buzz applies (D23) -----
    this.settingsPanel = new SettingsPanel(uiHost, data.world.ui, index, input, data.settings, (s) => this.applySettings(s, true));
    this.settingsPanel.hidden = new Set(['saves']);
    this.colorVision = new ColorVisionFilter(camera);
    // Escape closes the settings wherever the focus is (the sheet only heard it with the focus inside).
    window.addEventListener('keydown', (e) => e.key === 'Escape' && !input.captureKey && this.settingsPanel.isOpen && this.settingsPanel.close());
    hud.settingsButton.addEventListener('click', () => {
      if (this.settingsPanel.isOpen) return this.settingsPanel.close();
      if (this.modalOpen || this.decor?.active) return;
      this.settingsPanel.open();
    });
    this.applySettings(data.settings, false);
    // Back from the background (a purchase approved by a parent, a refund): ask the store again.
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void data.ent.refresh());
    this.playora = { rides: [...(data.save.rides ?? [])], scores: structuredClone(data.save.minigames ?? {}), cosmetics: [...(data.save.cosmetics ?? [])] };
    this.wardrobe.earned = () => this.playora.cosmetics;
    if (data.save.outfit) this.wardrobe.setOutfit(data.save.outfit);
    const pal = (k: string) => data.world.palette[k] ?? '#ffffff';
    this.minigames = new MinigamePanel(uiHost, data.world.ui, index, input, {
      candy: pal('candy'),
      sky: pal('sky'),
      butter: pal('butter'),
      lagoon: pal('lagoon'),
      lavender: pal('lavender'),
      cream: pal('cream'),
      ink: pal('ink'),
      porcelain: pal('porcelain'),
    });
    this.minigames.onEvent = (e) => {
      this.feedback.cue(e === 'good' ? 'catch' : e === 'beat' ? 'beat' : e === 'done' ? 'fanfare' : 'miss');
      this.hooks.events.push(`minigame:${e}`);
    };
    this.minigames.won = (id) => {
      const reward = this.buzz.minigames.find((m) => m.id === id)?.reward;
      return !!reward && this.playora.cosmetics.includes(reward);
    };
    this.minigames.onResult = (r) => this.minigameDone(r);
    const saved = data.save.puzzles;
    this.puzzles = { solved: new Set(saved?.solved ?? []), runs: new Map() };
    for (const [id, state] of Object.entries(saved?.progress ?? {})) {
      const p = data.buzz.puzzles.find((x) => x.id === id);
      if (p) this.puzzles.runs.set(id, new PuzzleRun(p, state, this.puzzles.solved.has(id)));
    }
    // Playora's puzzle is the park (D20): its gesture waits for the six rides restored.
    this.friends.solved = (id) => {
      const zone = [...data.buzz.zones.values()].find((z) => z.puzzle === id);
      const p = data.buzz.puzzles.find((x) => x.id === id);
      if (zone && p && !puzzleKind(p)) return inaugurated(data.buzz, zone.planet, this.playora.rides);
      return this.puzzles.solved.has(id);
    };
    this.gears = new GearPanel(uiHost, data.world.ui, index, input);
    this.gears.onOutcome = (o) => this.puzzleOutcome(o);
    this.wardrobe.onChange = () => void this.persist({});
    this.wardrobe.onSkin = async (skin, model) => {
      const next = CharacterRig.instantiate(await this.loader.model(model), 'player', await materialFor(this.loader, this.materials, model));
      addDerivedClips(next, this.engineSettings.derivedClips, this.scene);
      const old = this.player.rig;
      this.player.setRig(next);
      old.dispose();
      this.hooks.events.push(`skin:${skin}`);
      return next;
    };
    hud.wardrobeButton.addEventListener('click', () => {
      if (this.wardrobe.panel.isOpen) return this.wardrobe.panel.close();
      if (this.modalOpen || this.decor?.active) return;
      this.wardrobe.open();
    });
    this.collection.indexPacks = async () => {
      await Promise.allSettled(Object.keys(data.buzz.universe.manifests).map((p) => this.streamer.ensurePack(p)));
    };
    this.map.onChoose = (planet) => {
      this.map.close();
      void this.travelTo(planet);
    };
  }

  static async start(canvas: HTMLCanvasElement, uiHost: HTMLElement, hooks: GameHooks): Promise<BuzzGame> {
    const world0 = loadGameData();
    const settings = await loadSettings(defaultSettings(detectLang(), world0.controls.hapticsDefault));
    setLang(settings.lang);
    document.documentElement.lang = getLang();
    const world = world0;
    const buzz = loadBuzzData();
    const engineSettings = parseData('game/buzz-engine.json', BuzzEngine, buzzEngineJson);
    const assetsBase = new URL('assets/', document.baseURI).href;
    configureDraco(document.baseURI);
    const index = await ManifestIndex.fetch(new URL('manifest.json', assetsBase).href);
    // Galaxy's own sounds (D38): indexed with the game, they replace the pipeline's (buzz-feedback.json).
    index.addPack('galaxy-sound', soundPackEntries(parseData('game/buzz-sound.json', SoundPack, buzzSoundJson)));
    const { engine, scene, stats } = createEngine(canvas, world.engine, world.palette.ink ?? '#1d2350');
    const bus = new EventBus<GameEvents>();
    const hud = new Hud(uiHost, world.ui, index);
    bus.on('load:progress', (p) => hud.progress(`zoneName.${p.zone}`, p.loaded, p.total, p.total ? p.loaded / p.total : 1));
    bus.on('load:error', (e) => hooks.events.push(`load:error:${e.id}`));
    const loader = new AssetLoader(index, scene, bus);
    const save0 = await new BuzzSaveStore(preferencesStore).load();
    const skinId = save0?.skin ?? buzz.pilot.defaultSkin;
    const skinModel = buzz.wardrobe.find((w) => w.id === skinId)?.model ?? buzz.wardrobe.find((w) => w.id === buzz.pilot.defaultSkin)?.model ?? world.engine.player.model;
    const streamer = new PlanetStreamer(buzz, index, loader, assetsBase, undefined, [skinModel, world.engine.render.toonRamp]);
    // Pack manifests are small JSON indexes (nothing is loaded): the wardrobe and the bag need the ids of every pack.
    await Promise.allSettled(Object.keys(buzz.universe.manifests).map((p) => streamer.ensurePack(p)));
    const ramp = await loader.texture(world.engine.render.toonRamp);
    const materials = new WorldMaterials(scene, ramp, world.palette);
    const input = new InputManager(world.controls, canvas, settings.keys);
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
    const ent = createEntitlements(
      world.store,
      {
        platform: Capacitor.getPlatform(),
        forced: import.meta.env.VITE_STORE as string | undefined,
        keys: { ios: import.meta.env.VITE_REVENUECAT_IOS_KEY as string | undefined, android: import.meta.env.VITE_REVENUECAT_ANDROID_KEY as string | undefined },
      },
      preferencesStore,
      () => navigator.language || getLang(),
    );
    if (ent.service instanceof MockPurchaseService) {
      // Test store controls: `?owned=pack_star` (an account that already owns it), `?store=pending|cancel|fail|offline`.
      const params = new URLSearchParams(location.search);
      const owned = params.get('owned');
      if (owned) {
        await ent.service.init();
        await ent.service.grant(owned.split(',').filter(Boolean));
      }
      const behavior = params.get('store');
      if (behavior) ent.service.behavior = behavior as MockBehavior;
    }
    // The store answers within a few seconds, or the cached entitlements decide (offline start).
    await Promise.race([ent.start(), new Promise((r) => setTimeout(r, 4000))]);
    const game = new BuzzGame(engine, scene, stats, index, loader, streamer, materials, hud, input, touch, camera, hooks, uiHost, { world, buzz, engine: engineSettings, save, ramp, ent, settings });
    await game.init(skinModel);
    // Background: silence and save; Android's back button closes the open panel before leaving the game.
    void initPlatform((active) => game.setActive(active), () => game.closeTop());
    return game;
  }

  private async init(skinModel: string): Promise<void> {
    await this.enterPlanet(this.save.planet);
    const rig = CharacterRig.instantiate(await this.loader.model(skinModel), 'player', await materialFor(this.loader, this.materials, skinModel));
    addDerivedClips(rig, this.engineSettings.derivedClips, this.scene);
    const landing = this.landing(this.save.planet);
    this.player = new PlayerAvatar(rig, this.settings, { x: landing.x, y: this.env.terrainHeight(landing.x, landing.z), z: landing.z }, Math.PI);
    for (const key of this.player.missingClips) this.hooks.missingClips.push(`${skinModel}#${key}`);
    await this.wardrobe.dress(rig).catch((e: unknown) => console.warn('wardrobe', e));
    this.cameraSettings = { ...this.world.engine.camera };
    this.orbit = createOrbit(this.cameraSettings, Math.PI);
    this.useCamera('planet');
    if (this.save.aboard) await this.boardShip();
    // On a touch screen the hand and the narrator show the way (D26): no long text to read.
    if (!this.touch.visible) this.hud.showHint('hint.buzz.keyboard');
    this.hud.hideLoading();
    this.dailyGift();

    let last = performance.now();
    const start = last;
    const horizon = Color3.FromHexString(this.world.palette.sky ?? '#9fd8f2');
    const white = Color3.White();
    this.engine.runRenderLoop(() => {
      const now = performance.now();
      // 30 fps cap (settings): less heat, longer battery. A small margin keeps a steady 30 on 60 Hz screens.
      if (this.prefs.fpsCap === 30 && now - this.lastFrame < 1000 / 30 - 4) return;
      this.lastFrame = now;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const fps = this.engine.getFps();
      const ratio = this.adaptive?.sample(this.prefs.fpsCap === 30 ? cappedFps(fps, 30, this.world.engine.render.quality.adaptive) : fps, dt);
      if (ratio) this.engine.setHardwareScalingLevel(1 / ratio);
      const t0 = performance.now();
      this.tick(dt);
      this.tickMs += (performance.now() - t0 - this.tickMs) * 0.05;
      // Settings → debug: what a parent or tester reads on a real device (fps, draw calls, logic time).
      if (!this.hud.debug.hidden && now - this.debugAt > 500) {
        this.debugAt = now;
        const st = this.stats();
        this.hud.debug.textContent = `${t('debug.fps')} ${Math.round(st.fps)} · ${t('debug.drawCalls')} ${st.drawCalls} · ${this.tickMs.toFixed(2)} ms · ${t('debug.missing')} ${this.hooks.placeholders.length}`;
      }
      const inside = this.place === 'ship';
      const outside = this.place === 'planet' && !this.hyperspace.active;
      this.materials.update({
        time: (now - start) / 1000,
        daylight: inside ? 1 : this.clock.daylight,
        sunDir: inside ? { x: -0.4, y: 0.85, z: 0.35 } : this.clock.sunDirection,
        nightTint: inside ? white : this.nightTint,
        weatherLight: inside ? 1 : this.weather.mix.light,
        wind: this.weather.mix.wind,
        // On a planet, distant things melt into that planet's own horizon colour (D30).
        horizon: outside && this.dressing ? this.dressing.horizon : horizon,
        eye: this.camera.position,
        haze: outside ? this.engineSettings.look.haze : undefined,
        shootingStars: !this.reducedMotion,
      });
      const light = {
        time: (now - start) / 1000,
        daylight: this.clock.daylight,
        sunDir: this.clock.sunDirection,
        nightTint: this.nightTint,
        weatherLight: this.weather.mix.light,
        eye: this.camera.position,
        horizon: this.dressing?.horizon,
        groundHaze: this.engineSettings.look.groundHaze,
      };
      this.ground?.update(light);
      this.zones?.updateLighting(light);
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
    const bag = this.collection ? this.collection.snapshot() : {};
    const social = this.friends ? this.friends.snapshot() : {};
    const puzzles = this.puzzles
      ? { puzzles: { solved: [...this.puzzles.solved], progress: Object.fromEntries([...this.puzzles.runs].map(([id, r]) => [id, [...r.state]])) } }
      : {};
    const park = this.playora ? { rides: [...this.playora.rides], minigames: structuredClone(this.playora.scores), cosmetics: [...this.playora.cosmetics] } : {};
    const look = this.wardrobe ? { skin: this.wardrobe.skin, outfit: this.wardrobe.accessories.current } : {};
    const layout = this.decor ? { layout: structuredClone(this.decor.layout.state) } : {};
    this.save = { ...this.save, ...(clock ? { clock } : {}), ...bag, ...social, ...look, ...layout, ...park, ...puzzles, ...patch, savedAt: new Date().toISOString() };
    await this.saves.write(this.save);
  }

  /** Records a story event (quests call this from Step 6); the planets it unlocks appear on the star map. */
  async recordEvent(eventId: string): Promise<void> {
    if (this.save.events.includes(eventId)) return;
    await this.persist({ events: [...this.save.events, eventId] });
    this.hooks.events.push(`event:${eventId}`);
    // A story event that opens a planet (or repairs the ship) is a big moment.
    if (eventId === SHIP_REPAIRED || this.buzz.universe.planets.some((p) => p.requiresEvent === eventId)) this.celebrate('big', '🚀');
    if (eventId === SHIP_REPAIRED && this.planet) await this.parkShip();
  }

  /** Everything the player bumps into on the planet: modelled props, streamed zones and the parked hull. */
  private planetCircles(): CircleCollider[] {
    return [...this.planetColliders(), ...(this.zones?.colliders() ?? []), ...(this.hull ? [this.hull.collider] : [])];
  }

  private planetColliders(): CircleCollider[] {
    const circles: CircleCollider[] = [];
    if (!this.planet) return circles;
    const c = this.world.engine.collision;
    circles.push(...(this.park?.colliders() ?? []));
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
    const b = ground.hub;
    const m = this.physics.edgeMargin;
    const spot = parkingSpot(this.landing(this.planet.planet), obstacles, { minX: b.minX + m, maxX: b.maxX - m, minZ: b.minZ + m, maxZ: b.maxZ - m });
    const restored = this.save.events.includes(SHIP_REPAIRED);
    this.hull = await buildShipExterior(this.scene, this.buzz, this.loader, this.materials, this.world.palette, spot, ground.heightAt(spot.x, spot.z), restored, (id) =>
      this.hooks.placeholders.push(id),
    );
    this.hull.root.parent = this.planet.root;
    if (this.place === 'planet') this.env.circles = this.planetCircles();
  }

  /** Planet ground, water, edges, glide, jetpack and colliders (with the parked hull). */
  private planetEnv(): void {
    const physics = this.physics!;
    const ground = this.planet!.ground;
    this.env.terrainHeight = (x, z) => ground.heightAt(x, z);
    this.env.waterLevel = physics.waterLevel;
    // No edge: the planet goes all the way round (the player is brought back into one period, see tick).
    const far = ground.period * 2;
    this.env.bounds = { minX: -far, maxX: far, minZ: -far, maxZ: far };
    this.env.canGlide = physics.glide;
    this.env.jetpack = this.engineSettings.jetpack;
    this.env.circles = this.planetCircles();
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
    this.ground?.dispose();
    this.ground = null;
    this.park?.dispose();
    this.park = null;
    this.dressing?.dispose();
    this.dressing = null;
    this.puzzle?.dispose();
    this.puzzle = null;
    this.zones?.dispose();
    this.zones = null;
    this.planet?.dispose();
    const world = this.engineSettings.world;
    const water = this.engineSettings.planets[planetId]?.waterLevel ?? -10;
    this.planet = await buildPlanetScene(this.scene, this.buzz, planetId, this.loader, this.materials, this.world.palette, {
      onPlaceholder: (id) => this.hooks.placeholders.push(id),
      world: { period: world.period, hills: world.hills, band: world.band, floor: water > -5 ? water + 0.15 : undefined },
    });
    await this.setupGround(planetId);
    const planet = this.planet;
    this.park = await Park.build(this.scene, this.buzz, planetId, this.loader, this.materials, this.world.palette, this.playora.rides, (x, z) => planet.ground.heightAt(x, z), planet.root, (id) =>
      this.hooks.placeholders.push(id),
    );
    await this.setupPuzzle(planetId);
    await this.setupDressing(planetId);
    await this.setupZones(planetId);
    this.alienYaw.clear();
    this.greeted.clear();
    const physics = this.engineSettings.planets[planetId];
    if (!physics) throw new Error(`No physics for ${planetId} in buzz-engine.json`);
    this.physics = physics;
    this.place = 'planet';
    this.soundscape.aboard = false;
    this.cabin?.root.setEnabled(false);
    await this.parkShip();
    await this.setupAmbience(planetId);
    this.setupPickups(planetId);
    const landing = this.landing(planetId);
    // The zones around the landing point are there before the player appears (no pop-in).
    (this.zones as PlanetZones | null)?.loadAround(landing.x, landing.z);
    this.planetEnv();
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
    this.weatherFx = new PlanetWeatherFx(this.scene, particle, this.world.palette, this.quality === 'low' ? 0.5 : 1);
    this.weatherFx.set(this.engineSettings.weather.states[this.weather.state]!);
    const has = (id: string | undefined | null) => (id && this.index.has(id) ? id : null);
    this.soundscape.setPlanet({ day: zone.music, night: has(zone.nightMusic ?? ext?.nightMusic), ambience: has(zone.ambience ?? ext?.ambience) });
    this.period = null;
    this.updateWildlife();
  }

  private sfx(id: string): void {
    if (this.index.has(id)) this.audio.play(id);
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

  /** Pickups of the current planet with their state (tests, debug). */
  pickupList(): { key: string; item: string; x: number; z: number; available: boolean }[] {
    return [...this.pickupNodes.values()].map(({ spot, node }) => ({ key: spot.key, item: spot.item, x: spot.x, z: spot.z, available: node.isEnabled() }));
  }

  get targetId(): string | null {
    return this.target?.id ?? null;
  }

  /** In-game hours since the first day, for pickup respawns. */
  private get nowHours(): number {
    return (this.clock.day - 1) * 24 + this.clock.hour;
  }

  /** Links the planet's pickup props to their item and hides the ones still taken. */
  private setupPickups(planetId: string): void {
    this.pickupNodes.clear();
    if (!this.planet) return;
    for (const spot of this.collection.pickups(planetId)) {
      const node = this.planet.props[spot.prop];
      if (!node) continue;
      this.pickupNodes.set(spot.key, { spot, node });
      node.setEnabled(this.collection.available(spot, this.nowHours));
    }
  }

  private cabinCircles: CircleCollider[] = [];

  /**
   * A Playora ride (D20): showing a ticket repairs it (the ticket is kept), a restored ride opens
   * its mini-game, the coaster gives a panoramic ride. All six restored: the park reopens.
   */
  async useRide(id: string): Promise<void> {
    const ride = this.park?.rides.find((r) => r.id === id);
    if (!ride || !this.park) return;
    if (!this.playora.rides.includes(id)) {
      if (!this.collection.inventory.has(ride.repairItem, 1)) {
        this.tell(t('park.needToken', { item: t(`item.${ride.repairItem}`) }), ride.repairItem);
        return;
      }
      this.playora.rides.push(id);
      await this.park.restore(id);
      const opened = !!this.planet && inaugurated(this.buzz, this.planet.planet, this.playora.rides);
      // One jingle for the moment: the ticket punch, or the fair's flourish when the last ride reopens.
      this.feedback.cue(opened ? 'fanfare' : 'ticket');
      this.tell(t('park.restored', { ride: t(`ride.${id}`) }), ride.repairItem);
      this.hooks.events.push(`ride:${id}`);
      this.celebrate('big', '🎟', false);
      if (opened) {
        this.tell(t('park.inaugurated'));
        this.hooks.events.push('park:inaugurated');
        this.celebrate('big', '🎉', false);
      }
      await this.persist({});
      return;
    }
    const game = minigameOf(this.buzz, id);
    if (game) {
      await this.collection.indexPacks();
      this.minigames.open(game);
      this.hooks.events.push(`minigame:open:${game.id}`);
    } else {
      this.tell(t('park.panorama'));
      this.feedback.cue('ride');
      this.panorama = this.reducedMotion ? 0 : this.engineSettings.park.panoramaSeconds;
      this.hooks.events.push(`panorama:${id}`);
    }
  }

  private minigameDone(r: MiniResult): void {
    const game = this.buzz.minigames.find((m) => m.id === r.minigame);
    if (!game) return;
    const score = this.playora.scores[r.minigame] ?? { best: r.stars, plays: 0 };
    this.playora.scores[r.minigame] = { best: Math.max(score.best, r.stars), plays: score.plays + 1 };
    // The first completed game gives the keepsake shown at the start (whatever the level and stars).
    if (!this.playora.cosmetics.includes(game.reward)) {
      this.playora.cosmetics.push(game.reward);
      this.tell(t('minigame.newReward', { item: t(`item.${game.reward}`) }));
      this.hooks.events.push(`keepsake:${game.reward}`);
    }
    this.hooks.events.push(`minigame:result:${r.minigame}:${r.stars}`);
    // The fair's flourish already plays (the game's last event): confetti and a buzz, no second jingle.
    this.celebrate('big', '★'.repeat(Math.max(1, r.stars)), false);
    void this.persist({});
  }

  /** World's splat terrain shader on the planet ground (D19); Aquarion too since D34: its see-through jelly melted into the sky. */
  private async setupGround(planetId: string): Promise<void> {
    const zone = this.buzz.zones.get(planetId);
    if (!zone || !this.planet) return;
    const meshes = this.planet.terrain.getChildMeshes().filter((m) => m.getTotalVertices() > 0);
    try {
      this.ground = await buildGround(this.scene, this.index, meshes, zone, this.engineSettings.ground, this.world.engine.terrain, this.world.palette, this.ramp);
    } catch (e) {
      console.warn('ground', e);
      this.hooks.events.push(`ground:error:${planetId}`);
    }
  }

  /** The rest of the planet, streamed by zones around the player (D28). */
  private async setupZones(planetId: string): Promise<void> {
    const zone = this.buzz.zones.get(planetId);
    const planet = this.planet;
    if (!zone || !planet) return;
    const looks = groundLooks(this.engineSettings.ground, planetId);
    if (!looks) return;
    const p = planetPuzzle(this.buzz, planetId);
    const items = [...new Map(planetPickups(this.buzz, planetId).map((s) => [s.item, { item: s.item, model: zone.props[s.prop]!.model }])).values()];
    const mean = this.ground?.mean;
    const terrain = planet.terrain.getChildMeshes().filter((m) => m.getTotalVertices() > 0);
    try {
      this.zones = await PlanetZones.create(this.scene, {
        planet: planetId,
        parent: planet.root,
        surface: planet.ground,
        world: this.engineSettings.world,
        seed: planet.ground.seed,
        loader: this.loader,
        materials: this.materials,
        palette: this.world.palette,
        looks,
        // The whole planet keeps the mix of grounds of its modelled centre (D32).
        weights: mean ? looks.map((_l, i) => mean[i] ?? 0) : [1, 0, 0, 0],
        hub: terrain,
        ground: this.engineSettings.ground,
        terrain: this.world.engine.terrain,
        ramp: this.ramp,
        models: zone.props.map((pr) => pr.model),
        exclude: new Set(p ? [...('mirrors' in p ? p.mirrors.flatMap((m) => [m.model, m.receiver]) : [...p.items, p.target, p.result])] : []),
        items,
        collision: this.world.engine.collision,
        cover: this.richScene ? { colors: this.coverColors(looks), material: this.coverToon } : undefined,
        hooks: {
          pickups: (added, removed) => {
            for (const key of removed) this.pickupNodes.delete(key);
            for (const { spot, node } of added) {
              this.pickupNodes.set(spot.key, { spot, node });
              node.setEnabled(this.collection.available(spot, this.nowHours));
            }
          },
          colliders: () => {
            if (this.place === 'planet' && this.planet === planet) this.env.circles = this.planetCircles();
          },
          shadows: (group, spots) => this.dressing?.setShadows(group, spots),
        },
      });
    } catch (e) {
      console.warn('zones', e);
      this.hooks.events.push(`zones:error:${planetId}`);
    }
  }

  /** Ground cover in the planet's own colours: blades in its first shade, flowers in its accent, pebbles in its rock. */
  private coverColors(looks: readonly { base: string; shade: string; accent: string }[]): { blade: [number, number, number]; flower: [number, number, number]; heart: [number, number, number]; pebble: [number, number, number] } {
    const rgb = (name: string | undefined, fallback: string): [number, number, number] => {
      const c = Color3.FromHexString(this.world.palette[name ?? ''] ?? fallback);
      return [c.r, c.g, c.b];
    };
    return { blade: rgb(looks[0]?.shade, '#5fae8a'), flower: rgb(looks[0]?.accent, '#f7a8c8'), heart: rgb('butter', '#f7d77a'), pebble: rgb(looks[3]?.base, '#b9a7e8') };
  }

  /** The planet's round body, rim rocks, neighbour planets in the sky and soft shadows (D25). */
  private async setupDressing(planetId: string): Promise<void> {
    const zone = this.buzz.zones.get(planetId);
    if (!zone || !this.planet) return;
    const pal = (k: string | undefined, fallback: string) => this.world.palette[k ?? ''] ?? fallback;
    const looks = (id: string) => this.engineSettings.ground.planets[id];
    const blend = (key: 'base' | 'shade'): string => {
      const edge = this.ground?.edge ?? (looks(planetId) ?? []).slice(0, 1).map((look) => ({ look, weight: 1 }));
      const c = new Color3(0, 0, 0);
      for (const e of edge) c.addInPlace(Color3.FromHexString(pal(e.look[key], '#9fd8b4')).scale(e.weight));
      return edge.length ? c.toHexString() : '#9fd8b4';
    };
    const planets = this.buzz.universe.planets.map((p) => ({ id: p.id, color: pal(looks(p.id)?.[0]?.base, '#b9a7e8'), band: pal(looks(p.id)?.[1]?.base ?? looks(p.id)?.[0]?.shade, '#ffffff') }));
    const p = planetPuzzle(this.buzz, planetId);
    try {
      this.dressing = await PlanetDressing.build(this.scene, this.planet, this.loader, this.materials, this.world.palette, this.bodyToon, zone.props, {
        ground: blend('base'),
        shade: blend('shade'),
        horizon: pal('lavender', '#b9a7e8'),
        bodies: skyBodies(planets, planetId),
        exclude: new Set(p ? [...('mirrors' in p ? p.mirrors.flatMap((m) => [m.model, m.receiver]) : [...p.items, p.target, p.result])] : []),
        rich: this.richScene,
        skyTexture: await this.loader.texture(zone.sky).catch(() => null),
        round: true,
      });
      for (const r of this.park?.rides ?? []) this.dressing.addShadow(r.position[0], r.position[2], RIDE_RADIUS * 0.85);
    } catch (e) {
      console.warn('dressing', e);
      this.hooks.events.push(`dressing:error:${planetId}`);
    }
  }

  /** Rim rocks and sky planets: skipped on the low quality preset. */
  private get richScene(): boolean {
    return this.quality !== 'low';
  }

  /** Quality preset: render resolution now, scenery richness at the next landing; colour aid filter. */
  private applyQuality(s: Settings): void {
    const q = this.world.engine.render.quality;
    const coarse = matchMedia('(pointer: coarse)').matches;
    const level = resolveLevel(s.quality, { memoryGb: (navigator as { deviceMemory?: number }).deviceMemory, cores: navigator.hardwareConcurrency, coarse });
    const max = Math.min(globalThis.devicePixelRatio || 1, q.presets[level].pixelRatio);
    if (level !== this.quality || !this.qualityApplied) {
      this.engine.setHardwareScalingLevel(1 / max);
      this.qualityApplied = true;
    }
    this.quality = level;
    // Adaptive resolution is for phones in automatic mode (never under automated tests: software rendering).
    const adapt = s.quality === 'auto' && coarse && !navigator.webdriver;
    if (adapt && !this.adaptive) this.adaptive = new AdaptiveResolution(q.adaptive, max);
    else if (!adapt) this.adaptive = null;
    this.colorVision?.set(s.colorVision);
  }

  private qualityApplied = false;

  /** Language, text size, volumes, frame cap and controls; saved when changed in the panel. */
  private applySettings(s: Settings, save: boolean): void {
    setLang(s.lang);
    document.documentElement.lang = s.lang;
    document.documentElement.style.setProperty('--lw-scale', String(s.textScale));
    const before = this.prefs as Settings | undefined;
    this.prefs = s;
    setHaptics(s.haptics);
    this.audio.setVolumes(s.musicVolume, s.sfxVolume, s.ambienceVolume);
    // The parent hears and feels what the setting does: a sample at the new volume, a buzz when vibrations come on.
    if (save && before && s.sfxVolume !== before.sfxVolume) this.feedback.cue('catch', { strength: 0.8 });
    if (save && before && s.haptics && !before.haptics) haptic('success');
    this.input.look = { sensitivity: s.lookSensitivity, invertY: s.invertY };
    this.applyQuality(s);
    this.speech.enabled = s.readDialogues;
    if (!s.readDialogues) this.speech.stop();
    this.hud.setDebugVisible(s.showDebug);
    this.hud.relabel();
    this.collection.hud.relabel();
    if (save) {
      void saveSettings(s);
      this.hooks.events.push('settings');
    }
  }

  /** A message for the child: shown, and read aloud by the narrator (D26). */
  private tell(text: string, item?: string): void {
    this.collection.hud.toast(text, item);
    void this.speech.speak('narrator', text, getLang());
  }

  /** What the guide points at now (D26): the next step of the quests of this planet. */
  private currentGoal(): Goal | null {
    const s = this.player.state;
    const has = (item: string, count: number) => this.collection.inventory.has(item, count);
    const visited = new Set(this.save.visited);
    const canExplore = starMap(this.buzz.universe, new Set(this.save.events)).some((e) => e.status === 'open' && !visited.has(e.planet));
    if (this.place === 'ship') {
      return guideGoal({ place: 'ship', aliens: [], pickups: [], puzzle: null, hull: null, console: this.cabin ? { x: this.cabin.console.x, z: this.cabin.console.z } : null, canExplore, player: s.pos });
    }
    const aliens = [...(this.planet?.aliens ?? [])].map(([id, rig]) => {
      const quest = this.friends.quests.questOf(id);
      const q = quest ? this.friends.quests.get(quest) : null;
      const status = quest ? this.friends.quests.status(quest, has) : 'done';
      const waits = q && quest && status === 'gestures' ? gesturePuzzle(q, this.friends.quests.nextGesture(quest) ?? 0) : null;
      return {
        id,
        name: this.buzz.aliens.find((a) => a.id === id)?.name ?? '',
        x: rig.root.position.x,
        z: rig.root.position.z,
        quest: q ? { status, item: q.item, puzzle: waits && !this.puzzles.solved.has(waits) ? waits : null } : null,
      };
    });
    const run = this.puzzle?.run;
    const next = run ? new Set(nextProps(run).map((m) => `puzzle:${m}`)) : null;
    return guideGoal({
      place: 'planet',
      aliens,
      pickups: [...this.pickupNodes.values()].filter((p) => p.node.isEnabled()).map((p) => ({ item: p.spot.item, x: p.spot.x, z: p.spot.z })),
      puzzle: run && next && this.puzzle ? { id: run.puzzle.id, targets: this.puzzle.targets().filter((x) => x.enabled && next.has(x.id)) } : null,
      hull: this.hull ? { x: this.hull.spot.x, z: this.hull.spot.z } : null,
      console: null,
      canExplore,
      player: s.pos,
    });
  }

  private guideSaid = '';
  private guideWait = 0;
  private handWalk = -1;

  /** The marker, the edge arrow, the first-steps hand and the narrator's line when the goal changes. */
  private tickGuide(dt: number): void {
    const s = this.player.state;
    const quiet = this.busy || this.modalOpen || !!this.decor?.active || !!this.cine || this.panorama > 0;
    this.guide.visible = !quiet;
    // First steps: a hand shows the joystick until the child has walked a little.
    if (this.handWalk < 0) this.handWalk = Object.keys(this.friends.talks).length === 0 && this.save.visited.length <= 1 ? 0 : 99;
    if (this.handWalk < 1.5) {
      this.handWalk += Math.hypot(s.vel.x, s.vel.z) * dt;
      const show = this.touch.visible && !quiet && this.handWalk < 1.5;
      if (show && !this.guide.handShown) this.tell(t('guide.move'));
      this.guide.showHand(show);
      if (this.touch.visible && this.handWalk < 1.5) return this.guide.hide();
    }
    const goal = quiet ? null : this.currentGoal();
    const c = this.camera.position;
    const y = goal ? (this.place === 'ship' ? (this.cabin?.floorY ?? 0) : this.env.terrainHeight(goal.x, goal.z)) : 0;
    this.guide.update(dt, goal, y, c, { x: s.pos.x - c.x, z: s.pos.z - c.z }, s.pos);
    // The narrator says the goal once it has been the same for a moment, and again after a long while.
    this.guideWait -= dt;
    if (!goal || this.speech.busy) return;
    if (goal.id !== this.guideSaid && this.guideWait > 1.2) this.guideWait = 1.2;
    if (this.guideWait > 0) return;
    this.guideSaid = goal.id;
    this.guideWait = 75;
    this.tell(t(`guide.${goal.kind}`, { name: goal.name ?? '', item: goal.item ? t(`item.${goal.item}`) : '' }), goal.item);
    this.hooks.events.push(`guide:${goal.id}`);
  }

  /** Opens (or closes) the shop; not over another panel. */
  openShop(): void {
    if (this.shop.isOpen) return this.shop.close();
    if (this.modalOpen || this.decor?.active || this.gate.isOpen) return;
    this.shop.open();
    this.hooks.events.push('shop:open');
  }

  get modalOpen(): boolean {
    return this.settingsPanel?.isOpen || this.shop.isOpen || this.gate.isOpen || this.friends.isOpen || this.collection.anyOpen || this.wardrobe.panel.isOpen || this.minigames.isOpen || this.gears.isOpen;
  }

  /** The planet puzzle in the world (D21), with its saved state. */
  private async setupPuzzle(planetId: string): Promise<void> {
    const p = planetPuzzle(this.buzz, planetId);
    if (!p || !this.planet) return;
    let run = this.puzzles.runs.get(p.id);
    if (!run) {
      run = new PuzzleRun(p, undefined, this.puzzles.solved.has(p.id));
      this.puzzles.runs.set(p.id, run);
    }
    const carry = this.engineSettings.puzzles[p.id]?.carry;
    const has = carry && this.index.has(carry.model) ? carry : undefined;
    this.puzzle = await PuzzleWorld.build(this.scene, this.buzz, run, this.planet, this.loader, this.materials, this.world.palette, has);
  }

  /** A gesture on a puzzle prop: sound, hint, and the first solve (Cristallis gives its reward item). */
  private puzzleTouch(model: string): void {
    const w = this.puzzle;
    if (!w) return;
    const out = w.touch(model);
    if (out === 'panel') {
      this.gears.open(w);
      this.hooks.events.push(`puzzle:panel:${w.run.puzzle.id}`);
      return;
    }
    this.puzzleOutcome(out);
  }

  private puzzleOutcome(out: Outcome): void {
    const w = this.puzzle;
    if (!w || out === 'none') return;
    const p = w.run.puzzle;
    const sounds = this.engineSettings.puzzles[p.id];
    this.hooks.events.push(`puzzle:${out}:${p.id}`);
    if (out === 'solved' && !this.puzzles.solved.has(p.id)) {
      this.puzzles.solved.add(p.id);
      this.feedback.cue('puzzleSolved');
      this.tell(t(`puzzle.${p.id}.solved`));
      this.celebrate('big', '★', false);
      if ('reward' in p && this.collection.inventory.add(p.reward, 1)) this.tell(t('puzzle.reward', { item: t(`item.${p.reward}`) }), p.reward);
    } else {
      const match = out === 'match' || out === 'deliver';
      this.sfx(match ? (sounds?.solved ?? SOUNDS.scan) : (sounds?.step ?? SOUNDS.scan));
      this.feedback.cue(match ? 'puzzleMatch' : 'puzzleStep');
      const { done, total } = w.run.progress;
      this.tell(t(`puzzle.${w.run.kind}.${out}`, { done, total }));
      if (out === 'match' || out === 'deliver' || out === 'take') this.celebrate('small');
    }
    void this.persist({});
  }

  /** The cabin decoration (D18), created with the cabin, with the saved furniture. */
  private async setupDecor(cabin: ShipInterior): Promise<void> {
    if (this.decor) return;
    const d = this.engineSettings.decor;
    const has = (id: string) => this.index.has(id);
    const decor = new ShipDecor(this.scene, this.loader, this.materials, this.index, this.uiHost, this.world.furniture, d.catalog, cabin, d.gridStep, this.audio, {
      place: has(this.feedbackData.decor.place) ? this.feedbackData.decor.place : null,
      fail: has(this.feedbackData.decor.fail) ? this.feedbackData.decor.fail : null,
    }, this.save.layout, shipCabin(this.buzz).id);
    this.decor = decor;
    await decor.restore().catch((e: unknown) => console.warn('decor', e));
    decor.onFail = () => this.feedback.cue('nope', { quiet: true });
    decor.onChange = () => {
      this.feedback.cue('place');
      if (this.place === 'ship') this.env.circles = [...this.cabinCircles, ...decor.colliders()];
      void this.persist({});
    };
    decor.onEnter = () => {
      this.input.releasePointer();
      this.input.enabled = false;
      this.decorTouch = this.touch.visible;
      this.touch.visible = false;
      this.feedback.cue('door');
      this.hooks.events.push('decor:enter');
    };
    decor.onExit = () => {
      this.input.enabled = true;
      this.touch.visible = this.decorTouch;
      this.feedback.cue('door');
      this.hooks.events.push('decor:exit');
    };
  }

  private decorTouch = false;

  /** Interaction targets of the place: hull, pickups and visible wildlife outside; console and workbench aboard. */
  private targets(): Target[] {
    const out: Target[] = [];
    if (this.place === 'planet') {
      if (this.hull) out.push({ id: 'hull', kind: 'travel', x: this.hull.spot.x, z: this.hull.spot.z, radius: HULL_RADIUS, verb: 'prompt.board', label: 'zoneName.ship', enabled: true });
      for (const { spot, node } of this.pickupNodes.values()) {
        out.push({ id: `pickup:${spot.key}`, kind: 'pickup', x: spot.x, z: spot.z, radius: 0.35, verb: 'prompt.pickup', label: `item.${spot.item}`, enabled: node.isEnabled() });
      }
      for (const c of this.planet?.creatures ?? []) {
        const species = (c.metadata as { species?: string } | null)?.species;
        const name = this.buzz.creatures.find((x) => x.id === species)?.name ?? '';
        // The label is the species' proper name: t() returns it unchanged.
        out.push({ id: `creature:${species}`, kind: 'npc', x: c.position.x, z: c.position.z, radius: 0.35, verb: 'prompt.observe', label: name, enabled: c.isEnabled() });
      }
      for (const r of this.park?.rides ?? []) {
        const restored = this.playora.rides.includes(r.id);
        const game = minigameOf(this.buzz, r.id);
        const [x, , z] = r.position;
        const base = { id: `ride:${r.id}`, kind: 'station' as const, x, z, radius: RIDE_RADIUS + 0.3, enabled: true };
        if (!restored) out.push({ ...base, verb: 'prompt.ride', label: `ride.${r.id}` });
        else if (game) out.push({ ...base, verb: 'prompt.play', label: `minigame.${game.id}` });
        else out.push({ ...base, verb: 'prompt.rideDone', label: `ride.${r.id}` });
      }
      out.push(...(this.puzzle?.targets() ?? []));
      for (const [id, rig] of this.planet?.aliens ?? []) {
        const name = this.buzz.aliens.find((a) => a.id === id)?.name ?? '';
        out.push({ id: `npc:${id}`, kind: 'npc', x: rig.root.position.x, z: rig.root.position.z, radius: 0.45, verb: 'prompt.npc', label: name, enabled: true });
      }
    } else if (this.cabin) {
      out.push({ id: 'console', kind: 'station', x: this.cabin.console.x, z: this.cabin.console.z, radius: 0.5, verb: 'prompt.starmap', label: 'zoneName.ship', enabled: true });
      const bench = this.cabin.parts.find((p) => String((p.metadata as { model?: string } | null)?.model).startsWith('model.craft-table'));
      if (bench) out.push({ id: 'workbench', kind: 'station', x: bench.position.x, z: bench.position.z, radius: 0.5, verb: 'prompt.station', label: 'craft.title', enabled: true });
      // The greenhouse pot (bible): a star-seed whose quests are done can be planted there.
      const pot = this.cabin.parts.find((p) => String((p.metadata as { model?: string } | null)?.model).startsWith('model.herb-pot'));
      const bed = this.cabin.parts.find((p) => String((p.metadata as { model?: string } | null)?.model).startsWith('model.daybed'));
      if (bed && this.decor) out.push({ id: 'decor', kind: 'station', x: bed.position.x, z: bed.position.z, radius: 0.6, verb: 'decor.enter', label: 'zoneName.ship', enabled: true });
      if (pot) out.push({ id: 'pot', kind: 'station', x: pot.position.x, z: pot.position.z, radius: 0.45, verb: 'prompt.plant', label: 'plant.title', enabled: !!this.friends.plantable(this.save.events) });
    }
    return out;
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
      this.cabin = await buildShipInterior(
        this.scene,
        this.buzz,
        this.loader,
        this.materials,
        this.world.palette,
        this.engineSettings.ship.edgeMargin,
        (id) => this.hooks.placeholders.push(id),
        this.materials.register(createVertexToon(this.scene, this.ramp)),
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
    this.cabinCircles = cabin.parts
      .filter((p) => p.position.y > 0)
      .map((p) => circleFor(p, c.radiusScale, c.minPropRadius))
      .filter((x): x is CircleCollider => !!x);
    await this.setupDecor(cabin);
    this.env.circles = [...this.cabinCircles, ...(this.decor?.colliders() ?? [])];
    this.setPhysics({ gravity: this.engineSettings.ship.gravity, jumpScale: 1 });
    this.useCamera('ship');
    this.placePlayer(cabin.spawn.x, cabin.spawn.z, cabin.spawn.yaw);
    this.hud.setZone('zoneName.ship');
    this.hooks.events.push('board');
    this.feedback.cue('door');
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
    this.feedback.cue('door');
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
    const warp = this.feedbackData.warp;
    try {
      await this.flyHull(true);
      const result = await this.hyperspace.run(
        this.camera,
        async () => {
          this.cabin?.root.setEnabled(false);
          this.planet?.root.setEnabled(false);
          this.hooks.events.push(`warp:${planetId}`);
          this.feedback.cue('hyperspace');
          // The tunnel hums under the whoosh and holds until the planet is there, however long it loads.
          this.audio.loop(warp.sound, 'sfx', 0);
          this.audio.setLoopLevel(warp.sound, warp.volume, warp.fadeIn);
          this.hud.hideHint();
          return this.enterPlanet(planetId);
        },
        { reducedMotion: this.reducedMotion, minMs: 2600, label: t('warp.to', { zone: t(`zone.${planetId}`) }) },
      );
      this.audio.setLoopLevel(warp.sound, 0, warp.fadeOut);
      this.useCamera('planet');
      // Saved before the landing is shown: closing the app during it keeps the trip.
      const visited = this.save.visited.includes(planetId) ? this.save.visited : [...this.save.visited, planetId];
      await this.persist({ planet: planetId, aboard: false, visited });
      await this.flyHull(false);
      return { from, to: planetId, ms: performance.now() - started, released: result.released, failed: result.failed, cacheBefore, cacheAfter: this.loader.size };
    } finally {
      this.audio.setLoopLevel(warp.sound, 0, warp.fadeOut);
      this.busy = false;
    }
  }

  private interact(): void {
    const target = this.target;
    if (this.busy || !target || this.modalOpen || this.decor?.active) return;
    if (target.id === 'hull') void this.boardShip();
    else if (target.id === 'console') void this.openStarMap();
    else if (target.id === 'workbench') void this.collection.openWorkshop();
    else if (target.id === 'decor') this.decor?.enter();
    else if (target.id.startsWith('puzzle:')) this.puzzleTouch(target.id.slice('puzzle:'.length));
    else if (target.id.startsWith('ride:')) void this.useRide(target.id.slice('ride:'.length));
    else if (target.id === 'pot') {
      const event = this.friends.plant(this.save.events);
      if (event) {
        this.feedback.cue('plant');
        this.hooks.events.push(`plant:${event}`);
      }
    } else if (target.id.startsWith('npc:')) {
      this.friends.day = this.clock.day;
      this.friends.talk(target.id.slice('npc:'.length), this.planet?.aliens.get(target.id.slice('npc:'.length)) ?? null);
      this.feedback.cue('talk');
      this.hooks.events.push(`talk:${target.id.slice('npc:'.length)}`);
    }
    else if (target.id.startsWith('pickup:')) {
      const entry = this.pickupNodes.get(target.id.slice('pickup:'.length));
      if (entry && this.collection.pickUp(entry.spot, this.nowHours)) {
        entry.node.setEnabled(false);
        this.feedback.cue('pickup');
        this.celebrate('small');
      }
    } else if (target.id.startsWith('creature:')) {
      this.collection.observe(target.id.slice('creature:'.length), this.clock.day);
      this.feedback.cue('scan');
      this.hooks.events.push(`observe:${target.id.slice('creature:'.length)}`);
    }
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
    this.respawnTimer += dt;
    if (this.respawnTimer >= 1) {
      this.respawnTimer = 0;
      for (const key of this.collection.due(this.nowHours)) this.pickupNodes.get(key)?.node.setEnabled(true);
    }
  }

  /**
   * One present a day (D25): the first launch of a day gives an item found on the planets already
   * visited. No streak, no countdown, nothing lost by skipping a day.
   */
  private dailyGift(now = new Date()): void {
    const today = localDay(now);
    if (this.save.lastGift === today) return;
    const first = this.save.lastGift === undefined;
    const items = [...new Set([this.save.planet, ...this.save.visited].flatMap((p) => this.collection.pickups(p).map((s) => s.item)))];
    const item = items.length ? items[dayIndex(today, items.length)]! : null;
    // The very first day starts with the story, not with a present.
    if (!first && item && this.collection.inventory.add(item, 1)) {
      this.tell(t('gift.daily', { item: t(`item.${item}`) }), item);
      this.celebrate('big', '🎁');
      this.hooks.events.push(`gift:${item}`);
    }
    void this.persist({ lastGift: today });
  }

  /**
   * Confetti, a happy sound and a tap in the hand (D25). `jingle` false when the moment already
   * has its own sound (a puzzle solved, the fair's flourish): never two jingles at once.
   */
  celebrate(kind: Party, badge = '★', jingle = true): void {
    this.party.burst(kind, badge);
    this.feedback.cue(kind === 'small' ? 'partySmall' : jingle ? 'success' : 'partyBig');
    this.hooks.events.push(`party:${kind}`);
  }

  /** Footsteps, jumps, landings and wings: what the player's body does is heard and felt (D38). */
  private playerFeedback(e: PlayerEvent): void {
    const cue: Partial<Record<PlayerEvent['type'], CueName>> = { step: 'step', jump: 'jump', land: 'land', hardLand: 'thud', glideStart: 'wings', enterWater: 'splash' };
    const name = cue[e.type];
    if (!name) return;
    // A small hop lands softly, a long fall louder.
    const strength = e.type === 'land' ? 0.45 + 0.55 * Math.min(1, (e.speed ?? 0) / this.settings.movement.hardLandingSpeed) : 1;
    this.feedback.cue(name, { strength });
  }

  /** The jetpack: a thrust loop while it lifts, with a light flutter in the hand. */
  private tickJet(thrust: boolean, dt: number): void {
    const jet = this.feedbackData.jet;
    if (thrust && !this.jetOn) this.audio.loop(jet.sound, 'sfx', 0);
    if (thrust !== this.jetOn) this.audio.setLoopLevel(jet.sound, thrust ? jet.volume : 0, thrust ? 0.1 : 0.25);
    this.jetOn = thrust;
    this.jetTimer = thrust ? this.jetTimer + dt * 1000 : jet.everyMs;
    if (thrust && this.jetTimer >= jet.everyMs) {
      this.jetTimer = 0;
      haptic(jet.haptic);
    }
  }

  /** A panel opening or closing has its own soft sound (dialogues keep the friend's voice instead). */
  private tickPanels(): void {
    const open = !!this.settingsPanel?.isOpen || this.shop.isOpen || this.collection.anyOpen || this.wardrobe.panel.isOpen || this.minigames.isOpen || this.gears.isOpen || this.map.isOpen;
    if (open !== this.panelWasOpen) this.feedback.cue(open ? 'open' : 'close');
    this.panelWasOpen = open;
  }

  /** Closes what is open on top (Android back button): true when something closed. */
  closeTop(): boolean {
    const layers: Array<[boolean, () => void]> = [
      [this.gate.isOpen, () => this.gate.cancel()],
      [this.shop.isOpen, () => this.shop.close()],
      [!!this.settingsPanel?.isOpen, () => this.settingsPanel.close()],
      [this.wardrobe.panel.isOpen, () => this.wardrobe.panel.close()],
      [this.minigames.isOpen, () => this.minigames.close()],
      [this.gears.isOpen, () => this.gears.close()],
      [this.map.isOpen, () => this.map.close()],
      [this.collection.anyOpen, () => this.collection.closeAll()],
      [this.friends.isOpen, () => this.friends.close()],
      [!!this.decor?.active, () => void this.decor?.tool('done')],
    ];
    const top = layers.find(([open]) => open);
    top?.[1]();
    return !!top;
  }

  /**
   * The app left the screen (home button, call, lock) or came back: sound, voice and vibrations
   * stop at once and the save is written, since the system may close a background app.
   */
  setActive(active: boolean): void {
    this.audio.setPaused(!active);
    if (active) return;
    cancelHaptics();
    this.speech.stop();
    void this.persist({});
  }

  /** The hull taking off or landing: its height above the ground, eased; the camera watches. */
  private cine: { t: number; dur: number; up: boolean; baseY: number; done: () => void } | null = null;

  private async flyHull(up: boolean): Promise<void> {
    if (this.reducedMotion || !this.hull || !this.planet || !this.player) return;
    this.cabin?.root.setEnabled(false);
    this.planet.root.setEnabled(true);
    this.player.rig.root.setEnabled(false);
    this.feedback.cue(up ? 'ignition' : 'landing');
    const hull = this.hull;
    await new Promise<void>((done) => {
      this.cine = { t: 0, dur: 1.5, up, baseY: hull.root.position.y, done };
    });
    this.player.rig.root.setEnabled(true);
    this.hooks.events.push(up ? 'takeoff' : 'landing');
  }

  private tickCine(dt: number): boolean {
    const c = this.cine;
    if (!c) return false;
    const hull = this.hull;
    c.t += dt;
    const k = Math.min(1, c.t / c.dur);
    if (hull) {
      const h = (c.up ? k * k : (1 - k) * (1 - k)) * 16;
      hull.root.position.y = c.baseY + h;
      hull.root.rotation.z = Math.sin(c.t * 9) * 0.02 * (c.up ? k : 1 - k);
      const s = hull.spot;
      this.camera.position.set(s.x + Math.sin(s.yaw + 0.6) * 8, c.baseY + 2.4, s.z + Math.cos(s.yaw + 0.6) * 8);
      this.camera.setTarget(new Vector3(s.x, c.baseY + 1.4 + h * 0.6, s.z));
    }
    if (k >= 1 || !hull) {
      if (hull) {
        hull.root.position.y = c.baseY;
        hull.root.rotation.z = 0;
      }
      this.cine = null;
      c.done();
    }
    return true;
  }

  /** Side of the conversation camera (kept while the talk lasts). */
  private talkSide = 0;
  private readonly alienYaw = new Map<string, number>();

  /** Friends turn to the player when close, and back to their place when the player leaves. */
  private tickAliens(dt: number): void {
    if (this.place !== 'planet' || !this.planet) return;
    const s = this.player.state;
    for (const [id, rig] of this.planet.aliens) {
      const p = rig.root.position;
      if (!this.alienYaw.has(id)) this.alienYaw.set(id, rig.root.rotation.y);
      const dx = s.pos.x - p.x;
      const dz = s.pos.z - p.z;
      const near = dx * dx + dz * dz < 16;
      const goal = near ? Math.atan2(dx, dz) : this.alienYaw.get(id)!;
      let diff = (goal - rig.root.rotation.y) % (Math.PI * 2);
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      rig.root.rotation.y += diff * Math.min(1, dt * 5);
      // A hello the first time the player comes close (once per visit).
      if (near && !this.greeted.has(id)) {
        this.greeted.add(id);
        if (!this.friends.isOpen && (rig.play('wave', false) || rig.play('happy', false))) {
          const voice = this.buzz.aliens.find((a) => a.id === id)?.sound;
          if (voice) this.sfx(voice);
          setTimeout(() => !this.friends.isOpen && rig.play('idle'), 1600);
        }
        this.hooks.events.push(`greet:${id}`);
      }
    }
  }

  private readonly greeted = new Set<string>();

  /**
   * The round planet (D28): past half a period the player is brought back into the period around the
   * hub (the same ground: nothing changes on screen), the zones follow, and the curve is centred on them.
   */
  private tickRound(dt: number): void {
    const s = this.player.state;
    const planet = this.place === 'planet' ? this.planet : null;
    if (!planet || this.hyperspace.active) {
      this.curve.set(0, 0);
      return;
    }
    const P = planet.ground.period;
    const x = wrap(s.pos.x, P);
    const z = wrap(s.pos.z, P);
    if (x !== s.pos.x || z !== s.pos.z) {
      s.pos.x = x;
      s.pos.z = z;
      this.hooks.events.push('planet:loop');
    }
    this.zones?.update(dt, s.pos, s.vel);
    this.curve.set(this.engineSettings.world.curve, P, s.pos.x, planet.ground.heightAt(s.pos.x, s.pos.z), s.pos.z);
  }

  private tick(dt: number): void {
    if (!this.player) return;
    this.tickPanels();
    const frame = this.input.frame(dt);
    this.tickWorld(dt);
    if (this.hyperspace.active) {
      this.curve.set(0, 0);
      return this.guide.hide();
    }
    if (frame.device === 'touch') this.touch.visible = true;
    applyLook(this.orbit, this.cameraSettings, frame.lookYaw, frame.lookPitch, frame.zoom);
    const move = cameraRelative(this.orbit.yaw, frame.stickX, frame.stickY);
    const events = this.player.update(
      { moveX: move.x, moveZ: move.z, stickX: frame.stickX, stickY: frame.stickY, run: frame.run, jumpPressed: frame.jumpPressed, jumpHeld: frame.jumpHeld, dive: frame.dive },
      this.env,
      dt,
    );
    for (const e of events) {
      this.playerFeedback(e);
      for (const l of this.listeners) l(e);
    }
    const s = this.player.state;
    this.tickJet(!!this.env.jetpack && s.mode === 'glide' && frame.jumpHeld && s.fuel > 0, dt);
    this.tickRound(dt);
    const reach = this.world.gameplay.interaction;
    this.target = pickTarget(this.targets(), { x: s.pos.x, z: s.pos.z, yaw: s.yaw }, reach.radius, reach.facingDot);
    this.focus = this.target?.verb ?? null;
    this.collection.hud.setPrompt(this.focus, this.target?.label ?? '', this.touch.visible ? '' : 'E');
    if (frame.interactPressed && this.target) this.interact();
    if (frame.inventoryPressed) void this.collection.openBag();
    this.hud.setMode(s.mode);
    const airborne = s.mode === 'air' || s.mode === 'glide';
    this.touch.setContext({ verb: this.focus, inWater: s.mode === 'swim' || s.mode === 'dive', airborne, canGlide: this.env.canGlide !== false && airborne, toolIcon: null });
    this.puzzle?.update(dt, s.pos);
    this.dressing?.update(dt, this.camera.position, s.pos, this.place === 'planet');
    this.tickAliens(dt);
    this.tickGuide(dt);
    this.park?.update(dt, this.reducedMotion);
    if (this.tickCine(dt)) return;
    const target = { x: s.pos.x, y: s.pos.y + this.cameraSettings.targetHeight, z: s.pos.z };
    if (this.panorama > 0) {
      // The coaster's panoramic ride: one slow turn above the park.
      const p = this.engineSettings.park;
      this.panorama = Math.max(0, this.panorama - dt);
      const a = (1 - this.panorama / p.panoramaSeconds) * Math.PI * 2;
      this.camera.position.set(Math.sin(a) * p.panoramaRadius, p.panoramaHeight, Math.cos(a) * p.panoramaRadius);
      this.camera.setTarget(new Vector3(0, 0.5, 0));
      return;
    }
    if (this.decor?.active && this.cabin) {
      // Decoration: a high view of the whole floor from the door side (D18).
      const f = this.cabin.floorY;
      this.camera.position.set(0, f + this.engineSettings.decor.cameraHeight, this.cabin.bounds.minZ - 0.2);
      this.camera.setTarget(new Vector3(0, f, 0.25));
      return;
    }
    const talk = this.place === 'planet' ? this.friends.speaking?.rig : null;
    if (talk) {
      // Conversation: a side view of both faces, above the dialogue box.
      const n = talk.root.position;
      const dx = n.x - s.pos.x;
      const dz = n.z - s.pos.z;
      const d = Math.hypot(dx, dz) || 1;
      s.yaw = Math.atan2(dx, dz);
      const mx = (n.x + s.pos.x) / 2;
      const mz = (n.z + s.pos.z) / 2;
      const px = -dz / d;
      const pz = dx / d;
      if (!this.talkSide) this.talkSide = (this.camera.position.x - mx) * px + (this.camera.position.z - mz) * pz >= 0 ? 1 : -1;
      const dist = Math.max(2.8, d * 0.9 + 1.9);
      const gx = mx + px * this.talkSide * dist;
      const gz = mz + pz * this.talkSide * dist;
      const gy = Math.max(this.env.terrainHeight(gx, gz) + 0.5, Math.max(n.y, s.pos.y) + 1.25);
      const k = this.reducedMotion ? 1 : Math.min(1, dt * 4);
      const c = this.camera.position;
      c.set(c.x + (gx - c.x) * k, c.y + (gy - c.y) * k, c.z + (gz - c.z) * k);
      this.camera.setTarget(new Vector3(mx, (n.y + s.pos.y) / 2 + 0.25, mz));
      return;
    }
    this.talkSide = 0;
    const cp = updateOrbit(target, this.orbit, this.cameraSettings, { terrainHeight: this.env.terrainHeight, boxes: this.env.boxes }, dt);
    if (this.place === 'ship' && this.cabin) {
      // Stay inside the cabin walls: the room is smaller than the orbit radius.
      const b = this.cabin.bounds;
      const m = this.engineSettings.ship.edgeMargin;
      cp.x = Math.min(b.maxX + m, Math.max(b.minX - m, cp.x));
      cp.z = Math.min(b.maxZ + m, Math.max(b.minZ - m, cp.z));
    }
    this.camera.position.set(cp.x, cp.y, cp.z);
    // Looking up at the sky: the camera stays above the ground and tilts its view up.
    const look = viewTarget(cp, target, this.orbit, this.cameraSettings);
    this.camera.setTarget(new Vector3(look.x, look.y, look.z));
  }
}
