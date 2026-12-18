import { TargetCamera } from '@babylonjs/core/Cameras/targetCamera';
import { Matrix, Vector2, Vector3 } from '@babylonjs/core/Maths/math.vector';
import '@babylonjs/core/Animations/animatable';
// scene.pick (decoration taps) is registered by this side-effect import in the tree-shaken build.
import '@babylonjs/core/Culling/ray';
import { loadGameData } from './data/index';
import { checkReferences } from './data/references';
import { EventBus, type GameEvents } from './core/events';
import { ManifestIndex } from './core/manifest';
import { AssetLoader, configureDraco } from './core/loader';
import { createEngine } from './core/engine';
import { detectLang, getLang, setLang, t } from './core/i18n';
import { initPlatform } from './core/platform';
import { defaultSettings, loadSettings, saveSettings, type Settings } from './core/settings';
import { configureHaptics, haptic, hapticLog, hapticsSent, impact, setHaptics } from './core/haptics';
import type { FeelMoment } from './core/sound/feel';
import { decodeHeightmap, createTerrain, createSplatTexture, tintTerrain } from './game/world/terrain';
import { NpcRoutine } from './game/social/routine';
import { pickVisitor, visiting } from './game/home/visitors';
import { SEASONS, SEASON_ICON, seasonOf, type Season } from './game/world/seasons';
import { HeightField, withSeabed } from './game/world/heightfield';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { arrivalPoint, crossedTo, deckProfile, nearCrossing, otherIslands, planBridge, type Axis, type Island } from './game/world/archipelago';
import { buildDistantLandmarks, cabinOrigin } from './game/world/landmarks';
import { buildBridge, createVertexToon } from './game/world/bridge';
import { createFloraMaterial, isUnderwaterFlora } from './game/world/flora';
import { AdaptiveResolution, cappedFps, frameDue, resolveLevel } from './core/quality';
import { HeldTool } from './game/player/heldTool';
import { SpeechVoice, speakable } from './core/voice';
import { Narrator } from './core/narrator';
import type { NoticeKind } from './core/notices';
import { Capacitor } from '@capacitor/core';
import { createEntitlements, MockPurchaseService } from './core/store';
import type { MockBehavior } from './core/store/mockPurchases';
import { ParentalGate, StorePanel } from './ui/storeUi';
import { buildUnderwaterSound } from './core/underwaterSound';
import { LazyLoop, SOUND_MIX, soundMix } from './core/soundMix';
import { PerfRecorder, deviceInfo as reportDevice } from './core/perfReport';
import { version as appVersion } from '../package.json';
import { FishSchools, UnderwaterView } from './game/world/underwater';
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { createEnvironment } from './game/world/environment';
import { ColorVisionFilter } from './game/world/colorVision';
import { WorldMaterials } from './game/world/materials';
import { InkOutlines } from './game/world/ink';
import { placeZone, toonForModel, zoneRequirements } from './game/world/zone';
import { boxFor, circleFor } from './game/world/colliders';
import { CharacterRig } from './game/player/rig';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { GameClock } from './game/world/clock';
import { WeatherSystem, rng } from './game/world/weather';
import { scatter } from './game/world/scatter';
import { Vegetation } from './game/world/vegetation';
import { SkyWeather } from './game/world/sky';
import { Bursts } from './game/world/effects';
import { ZoneGameplay, type Outcome } from './game/interaction/gameplay';
import { placeGardens } from './game/interaction/gardens';
import { createGardenBeds } from './game/world/gardenBeds';
import { AudioSystem, type SoundScene } from './core/audio';
import { ItemsHud, InventoryPanel, CraftPanel } from './ui/itemsUi';
import { WardrobePanel } from './ui/wardrobeUi';
import { Friendship } from './game/social/friendship';
import { QuestLog } from './game/social/quests';
import { conversation } from './game/social/conversation';
import { DialogueBox, QuestTracker } from './ui/dialogueUi';
import { FishingLine } from './game/activities/fishing';
import { CookingGame } from './game/activities/cooking';
import { Album } from './game/activities/album';
import { bugsFor, dayPart, netTarget } from './game/activities/bugs';
import { pickChatter } from './game/social/chatter';
import { speciesHere } from './game/world/habitats';
import { pickPrize, ridePose } from './game/world/rides';
import { STICKER_PAGES, earnedStickers, stickerBook, type StickerSources } from './game/progress/stickers';
import { dailyDone, festivalId, friendGiftsDue, markDaily, surpriseSpot } from './game/progress/daily';
import { createGiftBox } from './game/world/giftBox';
import { GuideArrow } from './game/world/guideArrow';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TUTORIAL_STEPS, stepDone, tutorialFlag, tutorialStep, walkSpot, type TutorialStep } from './game/progress/tutorial';
import { Coach, HINTS, hintFlag, hintTries, type CoachFacts, type HintId } from './game/progress/coach';
import { TitleScreen } from './ui/titleScreen';
import { PARTY_EMOJI, PARTY_GAMES, partyPrize, type Drink, type PartyGame } from './game/activities/party';
import { PartyIsland } from './game/activities/partyScene';
import { PartyHud, PartyMenu } from './ui/partyUi';
import { PhotoMode, composePhoto } from './ui/photoUi';
import { PhotoStore } from './game/photo/photos';
import { HELPER_STEPS, dailyRequests, requestKey, type DailyRequest } from './game/progress/requests';
import { STONE_RATES, padUnder, stepOn, stoneArc, type Pad } from './game/toys/pads';
import { createMushroom, createStone } from './game/toys/padsView';
import { TutorialUi } from './ui/tutorialUi';
import { BugSwarm } from './game/world/bugsSwarm';
import { CookingOverlay, AlbumPanel, BiteIndicator } from './ui/activitiesUi';
import { Accessories, ACCESSORY_SLOTS, NO_ACCESSORIES, type Outfit } from './game/player/accessories';
import { buildCabin, FurnitureView, instance, type BuiltCabin } from './game/home/cabin';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { CabinLayout, interiorOf } from './game/home/layout';
import { DecorUi } from './ui/decorUi';
import { checkRecipe } from './game/items/crafting';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { PlayerAvatar } from './game/player/player';
import type { BoxCollider, CircleCollider, PlayerEnv } from './game/player/controller';
import { Floodlights } from './game/world/floodlights';
import { FerrisWheel } from './game/world/ferrisWheel';
import { Tether } from './game/world/tether';
import { PlayerFace } from './game/player/face';
import { softUniforms } from './shaders/soft';
import { applyLook, cameraRelative, createOrbit, lookDirection, recenterYaw, updateOrbit } from './game/camera/followCamera';
import { InputManager } from './game/input/input';
import { Hud } from './ui/hud';
import { TouchControls } from './ui/touchControls';
import { SettingsPanel, keyLabel } from './ui/settingsPanel';
import { RidePanel, TravelPanel } from './ui/worldUi';
import { BiomeId, type Zone } from './data/schemas';
import { SAVE_VERSION, SaveStore, parseSave, preferencesStore, pruneSave, type SaveData, type SlotIndex } from './core/save';
import { SavesScreen } from './ui/savesUi';
import { BlobShadows } from './game/world/blobShadow';
import { ACTION_SECONDS, actionPose, type ActionKind } from './game/player/actionPose';
import { createGoal, rayToSurface, steer, tappedTarget, type TapGoal } from './game/input/tapMove';
import { BALL_RULES, stepBall, type Ball } from './game/toys/ball';
import { createBallMesh, syncBall } from './game/toys/ballView';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';

import type { PerfReport } from './hooks';
import { closeTop, type Closable } from './ui/closeTop';
import { bindCalm, isCalm } from './ui/motion';
import { RestCard } from './ui/restCard';
import { RestTimer, type RestSignal } from './game/progress/rest';
import { FrameGuard } from './core/safety';
import { errorCard, stuckOverlay } from './ui/errorCard';

async function boot(): Promise<void> {
  const state: NonNullable<Window['__layjou']> = { ready: false, missing: [], dataIssues: 0, events: [] };
  window.__layjou = state;
  /** Set once the world runs: pauses everything in the background, resumes on return. */
  let onActive: (active: boolean) => void = () => undefined;
  /** The Android back button: closes the topmost panel; false when nothing is open (the app then goes to the background). */
  let onBack: () => boolean = () => false;
  void initPlatform((active) => onActive(active), () => onBack());

  const data = loadGameData();
  let settings: Settings = await loadSettings(defaultSettings(detectLang(), data.controls.hapticsDefault));
  // Calm animations: the setting, or the device's own "reduce motion" choice.
  const setCalm = bindCalm(settings.reduceMotion);
  const applySettings = (s: Settings) => {
    setLang(s.lang);
    setCalm(s.reduceMotion);
    document.documentElement.lang = s.lang;
    document.documentElement.style.setProperty('--lw-scale', String(s.textScale));
    setHaptics(s.haptics);
    audio?.setVolumes(s.musicVolume, s.sfxVolume, s.ambienceVolume);
    onQualitySetting(s);
    onColorVision(s.colorVision);
  };
  /** Set once the camera exists (step 8b colour aid). */
  let onColorVision: (mode: Settings['colorVision']) => void = () => undefined;
  let onQualitySetting: (s: Settings) => void = () => undefined;
  let audio: AudioSystem | null = null;
  applySettings(settings);

  const base = document.baseURI;
  const manifest = await ManifestIndex.fetch(new URL('assets/manifest.json', base).href);
  audio = new AudioSystem(data.sound);
  // 1.7: what is heard is what is felt. A cue carries its own vibration (sound.json > cues > haptic).
  configureHaptics(data.controls.haptics);
  audio.onHaptic = (name) => void haptic(name);
  /** One game moment that has no pipeline sound: the cue sound.json > feel gives it, and its vibration. */
  const feel = (moment: FeelMoment, volume = 1, felt = true): void => {
    const f = data.sound.feel[moment];
    if (!f) return;
    const go = () => {
      if (f.haptic && felt) haptic(f.haptic);
      if (f.cue) audio.cue(f.cue, volume, 1, felt && !f.haptic);
    };
    // A moment that follows another sound waits for it (a friendship level after the gift chime).
    if (f.delay) window.setTimeout(go, f.delay * 1000);
    else go();
  };
  state.haptics = () => hapticLog();
  // Every button answers the finger: a soft tick and a tiny pulse, unless its own action already made a sound.
  window.addEventListener(
    'click',
    (e) => {
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>('button, [role="button"], input[type="checkbox"], select, summary') : null;
      if (!el || (el as HTMLButtonElement).disabled) return;
      const before = audio.count;
      const felt = hapticsSent();
      window.setTimeout(() => {
        // Silent action: the tick. It only vibrates when the action did not already.
        if (audio.count === before) feel('button', 1, hapticsSent() === felt);
      }, 0);
    },
    true,
  );
  const renderSound = async (scene: SoundScene, seconds: number, pcm: boolean) => {
    const buf = await AudioSystem.render(data.sound, scene, seconds);
    const l = buf.getChannelData(0);
    const r = buf.getChannelData(1);
    let peak = 0;
    let sum = 0;
    let crossings = 0;
    for (let i = 0; i < l.length; i++) {
      const v = (l[i]! + r[i]!) / 2;
      peak = Math.max(peak, Math.abs(l[i]!), Math.abs(r[i]!));
      sum += v * v;
      if (i > 0 && v >= 0 !== (l[i - 1]! + r[i - 1]!) / 2 >= 0) crossings++;
    }
    let samples: string | undefined;
    if (pcm) {
      // Interleaved 16-bit PCM in base64 (preview files are written from it).
      const bytes = new Uint8Array(l.length * 4);
      const view = new DataView(bytes.buffer);
      for (let i = 0; i < l.length; i++) {
        view.setInt16(i * 4, Math.max(-1, Math.min(1, l[i]!)) * 32767, true);
        view.setInt16(i * 4 + 2, Math.max(-1, Math.min(1, r[i]!)) * 32767, true);
      }
      let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      samples = btoa(bin);
    }
    return { peak, rms: Math.sqrt(sum / l.length), crossingsPerSecond: crossings / buf.duration, sampleRate: buf.sampleRate, samples };
  };
  // Tests and previews: any cue, tune or ambience bed rendered off line through the game's own desk.
  state.sound = {
    names: () => ({ cues: Object.keys(data.sound.cues), scores: Object.keys(data.sound.scores), beds: Object.keys(data.sound.beds) }),
    source: (id) => audio.source(id),
    tonic: () => audio.tonic,
    count: () => audio.count,
    render: (kind, id, seconds, pcm = false) => renderSound(kind === 'cue' ? { cue: id } : kind === 'score' ? { score: id } : { bed: data.sound.beds[id] }, seconds, pcm),
    // A moment of the game: a tune, its ambience and effects on a timeline, at the player's volumes.
    scene: (scene, seconds, pcm = false) =>
      renderSound(
        { score: scene.score, bed: scene.bed ? data.sound.beds[scene.bed] : undefined, events: scene.events, mix: { music: settings.musicVolume, sfx: settings.sfxVolume, ambience: settings.ambienceVolume, bed: SOUND_MIX.ambience } },
        seconds,
        pcm,
      ),
  };
  audio.setVolumes(settings.musicVolume, settings.sfxVolume, settings.ambienceVolume);
  const issues = checkReferences(data, manifest.manifest);
  state.dataIssues = issues.length;
  for (const issue of issues) console.warn(`[data] ${issue.severity} ${issue.file}: ${issue.message}`);

  const uiHost = document.getElementById('ui') ?? document.body;
  // No browser menu (Copy, Select all…) on a long press or right click, except in typing fields.
  const typing = (t: EventTarget | null) => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement;
  document.addEventListener('contextmenu', (e) => {
    if (!typing(e.target)) e.preventDefault();
  });
  document.addEventListener('selectstart', (e) => {
    if (!typing(e.target)) e.preventDefault();
  });
  const hud = new Hud(uiHost, data.ui, manifest);
  // The parental gate exists from the start: erasing a game on the launch screen asks it too.
  const gate = new ParentalGate(uiHost);
  gate.onAnswer = (ok) => feel(ok ? 'gateRight' : 'gateWrong');
  // ----- 1.9: break reminder. An adult picks the time in the settings (behind the gate); the child is told it is coming, then a card holds the game until an adult lets it go on -----
  const rest = new RestTimer(data.notices.rest);
  const restCard = new RestCard(uiHost);
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const clearHex = data.palette[data.engine.render.clearColor] ?? '#b4deef';
  const { engine, scene, stats } = createEngine(canvas, data.engine, clearHex);
  // ----- step 9: graphics quality (preset + adaptive resolution in auto mode) -----
  const dpr = globalThis.devicePixelRatio || 1;
  const deviceInfo = {
    memoryGb: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
    cores: navigator.hardwareConcurrency,
    coarse: matchMedia('(pointer: coarse)').matches,
  };
  const qualityRules = data.engine.render.quality;
  let qualityLevel = resolveLevel(settings.quality, deviceInfo);
  const ceilingRatio = () => Math.min(dpr, qualityRules.presets[qualityLevel].pixelRatio, data.engine.render.maxDevicePixelRatio);
  const adaptive = new AdaptiveResolution(qualityRules.adaptive, ceilingRatio());
  const setRatio = (r: number) => engine.setHardwareScalingLevel(1 / r);
  setRatio(adaptive.ratio);
  /** Applies the preset to the world (vegetation radius, horizon trees, fish); set once the world exists. */
  let applyWorldQuality: () => void = () => undefined;
  let lastQuality = settings.quality;
  onQualitySetting = (s) => {
    if (s.quality === lastQuality) return;
    lastQuality = s.quality;
    qualityLevel = resolveLevel(s.quality, deviceInfo);
    adaptive.reset(ceilingRatio());
    setRatio(adaptive.ratio);
    applyWorldQuality();
  };
  state.quality = () => ({ setting: settings.quality, level: qualityLevel, ratio: adaptive.ratio });
  configureDraco(base);

  const bus = new EventBus<GameEvents>();
  const loader = new AssetLoader(manifest, scene, bus);
  // ----- step 8: the save picks the zone and restores progress -----
  const params = new URLSearchParams(location.search);
  // 0.14: several games live inside the app (slots). With two or more, the launch asks which one,
  // unless this load is the game reloading itself (travel, switching game, new game).
  const saves = new SaveStore(preferencesStore);
  const savesUi = new SavesScreen(uiHost);
  const seasonIcon = (day: number) => SEASON_ICON[seasonOf(day, data.gameplay.seasons.daysPerSeason)];
  const RESUME_FLAG = 'layjou.resume';
  /** Same key as the inline script of index.html. */
  const CROSSING_KEY = 'lw-crossing';
  let resuming = false;
  try {
    resuming = sessionStorage.getItem(RESUME_FLAG) === '1';
    sessionStorage.removeItem(RESUME_FLAG);
  } catch {
    /* no session storage: always offer the choice */
  }
  /** 1.6.1: crossing to the next island (see `travel` and index.html). */
  let crossingShot: ((img: string | null) => void) | null = null;
  const dropCrossing = () => {
    try {
      sessionStorage.removeItem(CROSSING_KEY);
    } catch {
      /* nothing stored */
    }
    const curtain = document.querySelector<HTMLElement>('.lw-crossing');
    if (curtain) {
      curtain.classList.add('gone');
      window.setTimeout(() => curtain.remove(), 600);
    }
    window.setTimeout(() => document.getElementById('launch-screen')?.classList.remove('crossing'), 600);
  };
  const prefetched = new Set<string>();
  /** Warms the browser cache with the files of an island, one at a time, at low priority. */
  const prefetchZone = (id: string) => {
    const z = data.zones[id as BiomeId];
    if (!z) return;
    const urls = new Set<string>();
    for (const a of zoneRequirements(z, data.engine)) {
      if (!manifest.has(a)) continue;
      const entry = manifest.get(a);
      urls.add(entry.url);
      for (const d of entry.dependencies) if (manifest.has(d)) urls.add(manifest.get(d).url);
    }
    const list = [...urls];
    let i = 0;
    const next = () => {
      const url = list[i++];
      if (!url) {
        state.events.push(`prefetch:${id}`);
        return;
      }
      void fetch(url, { priority: 'low' })
        .catch(() => undefined)
        .finally(() => window.setTimeout(next, 30));
    };
    next();
  };
  /** Reloads the page into the selected slot without showing the picker again. */
  const reloadIntoGame = (query = '') => {
    try {
      sessionStorage.setItem(RESUME_FLAG, '1');
    } catch {
      /* the picker will show, which is harmless */
    }
    location.replace(location.pathname + query);
  };
  const deleteSlot = async (id: string): Promise<SlotIndex | null> => {
    if (!(await gate.ask())) return null;
    await saves.remove(id);
    void preferencesStore().then((kv) => kv.remove({ key: `layjou.photos.${id}` })).catch(() => undefined);
    return saves.slots();
  };
  savesUi.onDelete = deleteSlot;
  const slotIndex = await saves.slots();
  saves.slot = slotIndex.current;
  let freshGame = params.has('newgame');
  if (!freshGame && !resuming && slotIndex.slots.length >= 2) {
    const choice = await savesUi.choose(slotIndex, seasonIcon);
    if (choice === 'new') freshGame = true;
    else await saves.select(choice);
  }
  if (freshGame && (await saves.create()) === null) await saves.clear();
  const loaded = freshGame ? ({ ok: false, reason: 'empty' } as const) : await saves.load();
  if (params.has('newgame')) {
    // One-shot: a later refresh must load the save again.
    params.delete('newgame');
    history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : ''));
  }
  if (!loaded.ok && loaded.reason !== 'empty') console.warn(`[save] unreadable (${loaded.reason}): ${loaded.detail ?? ''}`);
  const saved = loaded.ok
    ? pruneSave(loaded.save, {
        items: new Set(data.items.map((i) => i.id)),
        quests: new Set(data.quests.map((q) => q.id)),
        furniture: new Set(data.furniture.map((f) => f.id)),
        zones: new Set(Object.keys(data.zones)),
        fallbackZone: manifest.manifest.initialZone,
        skins: new Set(data.skins.map((s) => s.id)),
        clothes: new Set(data.clothes.map((c) => c.id)),
      })
    : null;
  const puzzleState: SaveData['puzzles'] = saved ? structuredClone(saved.puzzles) : { solved: [], progress: {} };
  state.saveInfo = { loaded: loaded.ok, migratedFrom: loaded.ok ? loaded.migratedFrom : null, fromBackup: 'fromBackup' in loaded && !!loaded.fromBackup };
  // ----- step 9 (v2): store, entitlements and content locks -----
  const ent = createEntitlements(
    data.store,
    {
      platform: Capacitor.getPlatform(),
      forced: import.meta.env.VITE_STORE as string | undefined,
      keys: { ios: import.meta.env.VITE_REVENUECAT_IOS_KEY as string | undefined, android: import.meta.env.VITE_REVENUECAT_ANDROID_KEY as string | undefined },
    },
    preferencesStore,
    () => navigator.language || getLang(),
  );
  if (ent.service instanceof MockPurchaseService) {
    // Test store controls: `?owned=full_game` (account already owning it), `?store=pending|cancel|fail|offline`.
    const owned = params.get('owned');
    if (owned) {
      await ent.service.init();
      await ent.service.grant(owned.split(',').filter(Boolean));
    }
    const behavior = params.get('store');
    if (behavior) ent.service.behavior = behavior as MockBehavior;
  }
  // The store answers within a few seconds or the cached entitlements decide (offline start).
  await Promise.race([ent.start(), new Promise((r) => setTimeout(r, 4000))]);
  const zoneParam = params.get('zone');
  const zoneId = BiomeId.catch(BiomeId.parse(manifest.manifest.initialZone)).parse(zoneParam ?? saved?.zone ?? manifest.manifest.initialZone);
  const zone = data.zones[zoneId];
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
  // 1.6: coloured outlines around every character built from now on (see world/ink.ts).
  const ink = new InkOutlines(materials, data.engine.render.ink);
  CharacterRig.onCreate = (rig) => ink.add(rig.root);
  // 1.5: soft look. The low graphics preset drops the rim light and the haze on props.
  const softRules = data.engine.render.soft;
  const applySoft = () => materials.setSoft(softUniforms(softRules, (k) => data.palette[k] ?? '#ffffff', data.engine.terrain.realism.hazeDensity, qualityRules.presets[qualityLevel].softDetail));
  applySoft();
  if (softRules.vignette > 0 && !uiHost.querySelector('.lw-vignette')) {
    const v = document.createElement('div');
    v.className = 'lw-vignette';
    const ink = data.palette['ink'] ?? '#123c61';
    v.style.cssText = `position:fixed;inset:0;z-index:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 58%,${ink}${Math.round(softRules.vignette * 255).toString(16).padStart(2, '0')} 100%)`;
    uiHost.prepend(v);
  }
  const water = data.engine.water[zone.id] ?? { levelRatio: 0, swimMargin: 0, seabedDepth: 0, seabedSlope: 1 };
  const waterLevel = water.levelRatio * zone.terrainMeters.height;
  const splat = createSplatTexture(scene, await loader.bytes(zone.splat), zone);
  const terrain = createTerrain(scene, zone, field, { splat: splat.texture, ramp }, data.engine, data.palette, waterLevel);
  const seabed = withSeabed(field, water.seabedSlope, water.seabedDepth);

  // ----- archipelago: the other islands on the horizon, bridges to the linked ones -----
  const worldRules = data.engine.world;
  const spacing = worldRules.spacing;
  const others = otherIslands(worldRules, zone.id);
  const waterOf = (z: Zone) => (data.engine.water[z.id]?.levelRatio ?? 0) * z.terrainMeters.height;
  const islands = await Promise.all(
    others.map(async (o) => {
      const oz = data.zones[o.zone as BiomeId];
      const [hb, sb] = await Promise.all([loader.bytes(oz.heightmap), loader.bytes(oz.splat)]);
      return { o, zone: oz, field: decodeHeightmap(hb, oz), splat: createSplatTexture(scene, sb, oz), water: waterOf(oz) };
    }),
  );
  const bridgeRules = worldRules.bridge;
  interface PlacedBridge { axis: Axis; lateral: number; start: number; end: number; deckAt(t: number): number; a: string; b: string; walkable: boolean }
  const bridges: PlacedBridge[] = [];
  // Every island in this island's frame (us at 0, 0), for bridges near and far.
  const world = new Map<string, { island: Island; offset: { x: number; z: number }; water: number }>([
    [zone.id, { island: { heightAt: (x, z) => field.heightAt(x, z), waterLevel, half: zone.terrainMeters.width / 2 }, offset: { x: 0, z: 0 }, water: waterLevel }],
    ...islands.map((d) => [d.zone.id, { island: { heightAt: (x: number, z: number) => d.field.heightAt(x, z), waterLevel: d.water, half: d.zone.terrainMeters.width / 2 }, offset: d.o.offset, water: d.water }] as const),
  ]);
  for (const [na, nb] of worldRules.links) {
    const A = world.get(na);
    const B = world.get(nb);
    if (!A || !B) continue;
    const dx = B.offset.x - A.offset.x;
    const dz = B.offset.z - A.offset.z;
    if (Math.abs(dx) + Math.abs(dz) !== spacing) continue;
    const axis: Axis = dx !== 0 ? 'x' : 'z';
    const [low, high] = (axis === 'x' ? dx : dz) > 0 ? [A, B] : [B, A];
    const plan = planBridge(low.island, high.island, axis, spacing, bridgeRules);
    if (!plan) continue;
    // Plan coordinates are in the low island's frame: shift into ours.
    const shiftAlong = axis === 'x' ? low.offset.x : low.offset.z;
    const shiftLat = axis === 'x' ? low.offset.z : low.offset.x;
    const start = plan.from + shiftAlong;
    const end = plan.to + shiftAlong;
    const lateral = plan.lateral + shiftLat;
    const at = (along: number) => (axis === 'z' ? { x: lateral, z: along } : { x: along, z: lateral });
    const heightIn = (w: { island: Island; offset: { x: number; z: number }; water: number }, p: { x: number; z: number }) =>
      w.island.heightAt(p.x - w.offset.x, p.z - w.offset.z) - w.water + waterLevel;
    const g0 = heightIn(low, at(start));
    const g1 = heightIn(high, at(end));
    const length = end - start;
    bridges.push({
      axis,
      lateral,
      start,
      end,
      deckAt: (t) => deckProfile(t, length, g0, g1, waterLevel + bridgeRules.deckAbove, bridgeRules.ramp),
      a: na,
      b: nb,
      walkable: na === zone.id || nb === zone.id,
    });
  }
  const halfDeck = bridgeRules.width / 2;
  const deckAt = (x: number, z: number): number => {
    for (const b of bridges) {
      if (!b.walkable) continue;
      const lat = b.axis === 'z' ? x : z;
      const along = b.axis === 'z' ? z : x;
      if (Math.abs(lat - b.lateral) <= halfDeck && along >= b.start && along <= b.end) return b.deckAt((along - b.start) / (b.end - b.start));
    }
    return -Infinity;
  };
  /** Walkable height: terrain, seabed beyond the edge, and the bridge decks. */
  const ground = (x: number, z: number) => Math.max(seabed(x, z), deckAt(x, z));
  const stepRules = data.sound.steps;
  const zoneStep = stepRules.zones[zone.id] ?? stepRules.zones.default!;
  /** Footstep under the player: the island's ground, timber on bridges and built floors, a slosh in shallow water. */
  const stepCue = (p: { x: number; y: number; z: number }): string => {
    const earth = seabed(p.x, p.z);
    if (deckAt(p.x, p.z) > earth || p.y > earth + stepRules.lift) return stepRules.structure;
    return earth < waterLevel ? stepRules.wet : zoneStep;
  };
  const env3d = createEnvironment(scene, zone, waterLevel, materials, atlas, data.engine.sky, data.engine.sky);
  // 1.4: the guests of the festival island are characters the party games move, not scenery.
  const guestPois = zone.pointsOfInterest.filter((p) => p.id.startsWith('guest-'));
  const vertexToon = materials.register(createVertexToon(scene, ramp));
  const pal = (k: string) => data.palette[k] ?? '#ffffff';
  // 1.10: the park's Ferris wheel is built in code, so its rims can turn and its bulbs can light up.
  const wheelRide = data.parkRestoration.find((r) => r.id === 'wheel');
  const wheel = zone.id === data.gameplay.park.zone && wheelRide ? new FerrisWheel(scene, vertexToon, pal, isCalm) : null;
  const builders = new Map<string, () => TransformNode>();
  if (wheel && wheelRide) builders.set(wheelRide.ruin.model, () => wheel.root);
  const placed = await placeZone(scene, guestPois.length ? { ...zone, pointsOfInterest: zone.pointsOfInterest.filter((p) => !p.id.startsWith('guest-')) } : zone, field, loader, materials, builders);
  state.missing.push(...placed.placeholders);

  // ----- colliders from the real geometry -----
  const climbable = new Set(data.engine.climbable[zone.id] ?? []);
  // Garlands hang overhead: nothing to bump into.
  const boxes: BoxCollider[] = [...placed.pois].filter(([id]) => !id.startsWith('bunting-')).map(([id, node]) => boxFor(id, node, climbable.has(id)));
  const obstacles = new Map<TransformNode, CircleCollider>();
  for (const node of [...placed.props, ...[...placed.npcs.values()].map((rig) => rig.root)]) {
    const circle = circleFor(node, data.engine.collision.radiusScale, data.engine.collision.minPropRadius);
    if (circle) obstacles.set(node, circle);
  }
  const circles = [...obstacles.values()];
  // ----- step 7: the player's cabin, built from cabins.json parts -----
  const homeRules = data.gameplay.home;
  const homeCabin = data.cabins.find((c) => c.id === homeRules.cabin)!;
  let home: (BuiltCabin & { interior: ReturnType<typeof interiorOf> }) | null = null;
  if (homeRules.zone === zone.id) {
    const [hx, hz] = homeRules.position;
    const walls = interiorOf(homeCabin, 0);
    const built = await buildCabin(loader, materials, homeCabin, cabinOrigin(homeCabin, homeRules.position, field), homeRules.roof);
    built.root.parent = placed.root;
    home = { ...built, interior: interiorOf(homeCabin, homeRules.wallMargin) };
    boxes.push({ id: 'home', minX: hx + walls.minX, maxX: hx + walls.maxX, minZ: hz + walls.minZ, maxZ: hz + walls.maxZ, minY: built.root.position.y - 1, maxY: built.root.position.y + 2.6, climbable: false });
  }

  // Bridge meshes (one merged mesh each), rails, lanterns at our end.
  // Procedural plants (kelp, corals, alpine tufts): sway with the current under water, with the wind on land.
  const floraRules = data.engine.vegetation.flora;
  const floraSea = materials.register(createFloraMaterial(scene, ramp, true, floraRules.seaSway));
  const floraLand = materials.register(createFloraMaterial(scene, ramp, false, floraRules.landSway));
  floraSea.setColor3('underwaterColor', Color3.FromHexString(pal(data.engine.terrain.realism.underwaterHaze)));
  floraLand.setColor3('underwaterColor', Color3.FromHexString(pal(data.engine.terrain.realism.underwaterHaze)));
  const floraMaterial = (id: string) => (isUnderwaterFlora(id) ? floraSea : floraLand);
  // 1.4: stadium floodlights around the party field, on at night.
  const floodlights = zone.id === 'festival' ? new Floodlights(scene, data.story.party.floodlights, ground, vertexToon, pal, placed.root) : null;
  if (floodlights) boxes.push(...floodlights.colliders);
  const bridgePickups: Array<{ key: string; model: string; node: TransformNode }> = [];
  const bridgeKeepClear: Array<{ x: number; z: number; radius: number }> = [];
  for (const b of bridges) {
    const pair = [b.a, b.b].sort().join('+');
    const built = buildBridge(
      scene,
      {
        ...b,
        width: bridgeRules.width,
        groundAt: seabed,
        colors: { planks: bridgeRules.colors.planks.map(pal), posts: pal(bridgeRules.colors.posts), rope: pal(bridgeRules.colors.rope), flags: bridgeRules.colors.flags.map(pal) },
        seed: [...pair].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7),
      },
      vertexToon,
      `bridge-${pair}`,
    );
    built.mesh.parent = placed.root;
    if (!b.walkable) continue;
    boxes.push(...built.rails);
    for (let a = b.start; a <= b.end; a += 1.5) bridgeKeepClear.push({ ...(b.axis === 'z' ? { x: b.lateral, z: a } : { x: a, z: b.lateral }), radius: halfDeck + 0.8 });
    if (bridgeRules.lantern) {
      // Lanterns on our landing (the end closest to the island center).
      const landing = Math.abs(b.start) < Math.abs(b.end) ? b.start : b.end;
      for (const side of [-1, 1]) {
        const lx = b.axis === 'z' ? b.lateral + side * (halfDeck + 0.45) : landing;
        const lz = b.axis === 'z' ? landing : b.lateral + side * (halfDeck + 0.45);
        const lantern = await instance(loader, materials, bridgeRules.lantern, `bridge-lantern-${pair}`).catch(() => null);
        if (!lantern) continue;
        lantern.parent = placed.root;
        lantern.position.set(lx, field.heightAt(lx, lz), lz);
        const circle = { x: lx, z: lz, radius: 0.2, top: lantern.position.y + 1 };
        circles.push(circle);
        obstacles.set(lantern, circle);
        bridgePickups.push({ key: `bridge:${pair}:${side}`, model: bridgeRules.lantern, node: lantern });
      }
    }
  }

  const impostorTerrainsEarly: ShaderMaterial[] = [];
  // Seabed between the islands (the terrains stop at their edge): one low-poly mesh, terrain shader.
  {
    const seabedOf = [
      { f: seabed, ox: 0, oz: 0, dy: 0 },
      ...islands.map((d) => {
        const wb = data.engine.water[d.zone.id];
        return { f: withSeabed(d.field, wb?.seabedSlope ?? 0.6, wb?.seabedDepth ?? 3.5), ox: d.o.offset.x, oz: d.o.offset.z, dy: waterLevel - d.water };
      }),
    ];
    const reach = spacing * 1.5;
    // Centered on the archipelago (the centroid of all islands in our frame).
    const ccx = seabedOf.reduce((a, sb) => a + sb.ox, 0) / seabedOf.length;
    const ccz = seabedOf.reduce((a, sb) => a + sb.oz, 0) / seabedOf.length;
    const n = 97;
    const heights = new Float32Array(n * n);
    let lo = Infinity;
    let hi = -Infinity;
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        const x = (c / (n - 1) - 0.5) * reach * 2 + ccx;
        const z = (r / (n - 1) - 0.5) * reach * 2 + ccz;
        // Each island's own seabed, blended by how far the point is from each island's square;
        // under a terrain (distance 0) the mesh hides just below it.
        let sum = 0;
        let wsum = 0;
        const half = zone.terrainMeters.width / 2;
        for (const sb of seabedOf) {
          const out = Math.hypot(Math.max(0, Math.abs(x - sb.ox) - half), Math.max(0, Math.abs(z - sb.oz) - half));
          const w = 1 / Math.pow(out + 0.5, 4);
          sum += (sb.f(x - sb.ox, z - sb.oz) + sb.dy) * w;
          wsum += w;
        }
        const h = sum / wsum - 0.12;
        heights[r * n + c] = h;
        lo = Math.min(lo, h);
        hi = Math.max(hi, h);
      }
    for (let i = 0; i < heights.length; i++) heights[i] = heights[i]! - lo;
    // Samples are already in meters: scale them by range/range (maxValue = height), not by the range again.
    const range = Math.max(0.01, hi - lo);
    const sbField = new HeightField(heights, n, n, { width: reach * 2, depth: reach * 2, height: range }, range);
    const sand = RawTexture.CreateRGBATexture(new Uint8Array([255, 0, 0, 0]), 1, 1, scene, false, false);
    const sbTerrain = createTerrain(scene, zone, sbField, { splat: sand, ramp }, { ...data.engine, terrain: { ...data.engine.terrain, subdivisions: n - 1 } }, data.palette, waterLevel);
    sbTerrain.mesh.position.set(ccx, lo, ccz);
    sbTerrain.mesh.isPickable = false;
    sbTerrain.mesh.freezeWorldMatrix();
    sbTerrain.material.setVector2('origin', new Vector2(0, 0));
    impostorTerrainsEarly.push(sbTerrain.material);
  }

  // Horizon impostors: the other islands' terrain (one draw call each) and their trees and rocks.
  const impostorTerrains: ShaderMaterial[] = [...impostorTerrainsEarly];
  const impostorVegetation: Vegetation[] = [];
  const impostorEngine = { ...data.engine, terrain: { ...data.engine.terrain, subdivisions: worldRules.impostor.subdivisions } };
  const restoredModels = new Map(data.parkRestoration.filter(r => puzzleState.solved.includes('park:' + r.id))
    .map(r => [r.ruin.model, r.restored.model]));
  for (const d of islands) {
    const tr = createTerrain(scene, d.zone, d.field, { splat: d.splat.texture, ramp }, impostorEngine, data.palette, waterLevel);
    tr.mesh.position.set(d.o.offset.x, waterLevel - d.water, d.o.offset.z);
    tr.mesh.isPickable = false;
    tr.mesh.freezeWorldMatrix();
    tr.material.setVector2('origin', new Vector2(d.o.offset.x, d.o.offset.z));
    const snowRatio = data.engine.terrain.realism.zones[d.zone.id]?.snowLine;
    if (snowRatio !== undefined) tr.material.setFloat('snowLine', snowRatio * d.zone.terrainMeters.height + waterLevel - d.water);
    impostorTerrains.push(tr.material);
    await buildDistantLandmarks(loader, materials, d.zone, d.field,
      { ...d.o.offset, y: waterLevel - d.water }, restoredModels,
      d.zone.id === homeRules.zone ? { cabin: homeCabin, position: homeRules.position, roof: homeRules.roof } : null,
      saved?.respawns ?? {});

    // Trees and rocks only: sea-floor plants are invisible from that far.
    const rules = (data.engine.vegetation.zones[d.zone.id] ?? []).filter((r) => !r.wind && !r.depth);
    if (!rules.length) continue;
    const far = scatter(
      rules,
      {
        width: d.zone.terrainMeters.width,
        depth: d.zone.terrainMeters.depth,
        heightAt: (x, z) => d.field.heightAt(x, z),
        channelWeight: (ch, x, z) => d.splat.map.weight(ch, x, z),
        waterLevel: d.water,
        circles: d.zone.props.map((p) => ({ x: p.position[0], z: p.position[2], radius: 0.6, top: 0 })),
        boxes: [],
        keepClear: d.zone.npcs.map((n) => ({ x: n.position[0], z: n.position[2], radius: 1.5 })),
      },
      data.engine.weather.seed,
    ).map((p) => ({ ...p, x: p.x + d.o.offset.x, y: p.y + waterLevel - d.water, z: p.z + d.o.offset.z }));
    impostorVegetation.push(await Vegetation.create(loader, materials, rules, far, { chunkSize: 32, maxDistance: worldRules.impostor.vegetationDistance, flora: floraMaterial }, (id) => state.missing.push(id)));
  }

  // ----- step 8: the trail sign (travel between biomes) -----
  const travelRules = data.gameplay.travel;
  let signAt: { x: number; z: number } | null = null;
  const signIndex = zone.props.findIndex((p) => p.model === travelRules.sign);
  if (signIndex >= 0 && placed.props[signIndex]) signAt = { x: placed.props[signIndex].position.x, z: placed.props[signIndex].position.z };
  else if (travelRules.signs[zone.id]) {
    const [x, z] = travelRules.signs[zone.id]!;
    const sign = await instance(loader, materials, travelRules.sign, 'travel-sign');
    sign.parent = placed.root;
    sign.position.set(x, field.heightAt(x, z), z);
    circles.push({ x, z, radius: 0.25, top: sign.position.y + 2 });
    signAt = { x, z };
  }

  // ----- vegetation (deterministic scatter, thin instances) -----
  // On the festival island the first NPC stands behind the counter: start on the party field instead.
  const spawn: readonly [number, number, number] = zone.id === 'festival' ? [3, 0, -1.1] : (zone.npcs[0]?.position ?? [0, 0, 0]);
  const sx = spawn[0] - 1.5;
  const sz = spawn[2] + 1.5;
  const vegRules = data.engine.vegetation.zones[zone.id] ?? [];
  const collectibleModels = new Set(data.items.filter((item) => !item.kind || item.kind === 'food').map((item) => item.model));
  // Vegetable plots first, on clear gentle ground: the vegetation then keeps away from them.
  const npcClear = zone.npcs.map((n) => ({ x: n.position[0], z: n.position[2], radius: 1.5 }));
  const gardens = placeGardens(data.gameplay.gardens, zone.id, {
    width: zone.terrainMeters.width,
    depth: zone.terrainMeters.depth,
    waterLevel,
    heightAt: (x, z) => field.heightAt(x, z),
    blocked: (x, z, r) =>
      boxes.some((b) => x > b.minX - r - 1 && x < b.maxX + r + 1 && z > b.minZ - r - 1 && z < b.maxZ + r + 1) ||
      circles.some((c) => Math.hypot(c.x - x, c.z - z) < c.radius + r + 0.5) ||
      [{ x: sx, z: sz, radius: 2 }, ...npcClear, ...bridgeKeepClear].some((k) => Math.hypot(k.x - x, k.z - z) < k.radius + r + 0.5),
  });
  createGardenBeds(scene, materials, gardens, data.gameplay.gardens, (x, z) => field.heightAt(x, z));
  const placements = scatter(
    vegRules.filter((r) => !r.depth),
    {
      width: zone.terrainMeters.width,
      depth: zone.terrainMeters.depth,
      heightAt: (x, z) => field.heightAt(x, z),
      channelWeight: (ch, x, z) => splat.map.weight(ch, x, z),
      waterLevel,
      circles,
      boxes,
      keepClear: [{ x: sx, z: sz, radius: 2 }, ...npcClear, ...bridgeKeepClear, ...gardens.map((g) => ({ x: g.x, z: g.z, radius: g.radius + 0.3 }))],
    },
    data.engine.weather.seed,
  );
  // Sea-floor plants (corals, kelp, sea grass) grow on the seabed around the island, out to the
  // middle of the channels (the island's heightmap itself is only a shallow shelf).
  placements.push(
    ...scatter(
      vegRules.filter((r) => r.depth),
      {
        width: spacing,
        depth: spacing,
        heightAt: (x, z) => seabed(x, z),
        channelWeight: () => 1,
        waterLevel,
        circles: [],
        boxes: [],
        keepClear: bridgeKeepClear,
      },
      data.engine.weather.seed + 1,
    ),
  );
  const vegetation = await Vegetation.create(loader, materials, vegRules, placements, { ...data.engine.vegetation, flora: floraMaterial }, (id) => state.missing.push(id));
  // Rigid vegetation (no wind sway: trees) blocks the player with a trunk-sized cylinder.
  const solid = new Set(vegRules.filter((r) => !r.wind && !r.depth).flatMap((r) => r.models));
  for (const p of placements) if (solid.has(p.model) && !collectibleModels.has(p.model)) circles.push({ x: p.x, z: p.z, radius: data.engine.collision.minPropRadius * p.scale, top: Number.POSITIVE_INFINITY });

  // ----- time & weather -----
  const clock = new GameClock(data.engine.time, Number(params.get('hour') ?? saved?.clock.hour ?? data.engine.time.startHour));
  if (saved) clock.day = saved.clock.day;
  const weather = new WeatherSystem(data.engine.weather, params.get('weather') ?? undefined);
  const rainTexture = await loader.texture(data.engine.weather.rainTexture).catch(() => null);
  const leafTexture = manifest.has('texture.leaf') ? await loader.texture('texture.leaf').catch(() => null) : null;
  const flyRules = data.engine.render.soft.fireflies;
  const sky = new SkyWeather(scene, data.engine.weather, rainTexture, leafTexture, { ...flyRules, color: data.palette[flyRules.color] ?? '#f8d773' });
  const white = Color3.White();
  const nightTint = Color3.Lerp(white, Color3.FromHexString(data.palette[data.engine.time.nightTint] ?? '#000000'), data.engine.time.nightStrength);

  // ----- step 4: interactions, inventory, tools, crafting -----
  const gameplay = new ZoneGameplay(data, zone, {
    waterLevel,
    heightAt: (x, z) => ground(x, z), // includes the seabed beyond the terrain edge
    channelWeight: (ch, x, z) => splat.map.weight(ch, x, z),
    vegetation: placements,
    gardens,
  });
  if (saved) {
    Object.assign(gameplay.inventory.state, structuredClone(saved.inventory));
    Object.assign(gameplay.respawns.taken, saved.respawns);
  }
  placed.props.forEach((node, i) => gameplay.addPropPickup(String(i), zone.props[i]!.model, node, obstacles.get(node)));
  for (const { key, model, node } of bridgePickups) gameplay.addPropPickup(key, model, node, obstacles.get(node));
  for (const p of placements) {
    if (!collectibleModels.has(p.model)) continue;
    const key = `scatter:${p.model}:${p.x.toFixed(5)}:${p.z.toFixed(5)}`;
    gameplay.addPickup(key, p.model, p.x, p.z, (visible) => vegetation.setPlacementVisible(p, visible));
  }
  gameplay.hideTaken();
  gameplay.addStations(new Map(boxes.map((b) => [b.id, { x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2, radius: Math.max(b.maxX - b.minX, b.maxZ - b.minZ) / 2 }])));
  if (home) {
    const door = homeCabin.parts.find((p) => p.model.endsWith('cabin-door'));
    const stairs = homeCabin.parts.find((p) => p.model.endsWith('cabin-stairs')) ?? door;
    if (stairs) gameplay.addHome(home.root.position.x + stairs.position[0], home.root.position.z + stairs.position[2] - 0.4);
  }
  if (signAt && travelRules.order.includes(zone.id)) gameplay.addTravel(signAt.x, signAt.z);
  // Park rides (step 8 puzzle): ruins from park-restoration.json, swapped for the restored model once repaired.
  const parkRules = data.gameplay.park;
  const rideDefs = new Map(data.parkRestoration.map((r) => [r.id, r]));
  const rideNodes = new Map<string, TransformNode>();
  const restoreRide = async (id: string) => {
    const ruin = rideNodes.get(id);
    if (!ruin) return;
    // The wheel is built in code: the same node turns from broken to repaired.
    if (id === 'wheel' && wheel) return wheel.restore();
    const node = await instance(loader, materials, rideDefs.get(id)!.restored.model, `ride-${id}`);
    node.parent = ruin.parent;
    node.position.copyFrom(ruin.position);
    node.rotation.y = ruin.rotation.y;
    node.scaling.copyFrom(ruin.scaling);
    ruin.setEnabled(false);
    rideNodes.set(id, node);
  };
  if (parkRules.zone === zone.id) {
    for (const [id, def] of rideDefs) {
      const i = zone.props.findIndex((p) => p.model === def.ruin.model);
      const node = placed.props[i];
      if (!node) continue;
      rideNodes.set(id, node);
      const c = circles.find((cc) => Math.hypot(cc.x - node.position.x, cc.z - node.position.z) < 0.01);
      const solved = puzzleState.solved.includes(`park:${id}`);
      gameplay.setRide(id, node.position.x, node.position.z, Math.max(0.5, c?.radius ?? 1), solved);
      if (solved) await restoreRide(id);
    }
  }
  // 1.10: the balloon is tied to a stake on the ground; the rope stretches when it rises.
  const tetherTop = (n: TransformNode) => ({ x: n.position.x, y: n.position.y + 0.1 * n.scaling.y, z: n.position.z });
  let tether: Tether | null = null;
  const tied = rideNodes.get('balloon');
  if (tied) {
    const ax = tied.position.x + 2.0;
    const az = tied.position.z + 0.7;
    tether = new Tether(scene, vertexToon, placed.root, new Vector3(ax, field.heightAt(ax, az), az), { rope: pal('dune'), stake: pal('wood') });
    tether.update(tetherTop(tied));
  }
  for (const [npc, rig] of placed.npcs) {
    gameplay.addNpc(npc, data.npcs.find((n) => n.id === npc)?.name ?? npc, rig.root.position.x, rig.root.position.z);
  }
  const bursts = new Bursts(scene);
  const loadTex = (id: string) => (manifest.has(id) ? loader.texture(id).catch(() => null) : Promise.resolve(null));
  bursts.add('pickup', await loadTex('texture.star'), data.palette.butter ?? '#ffe08a', 2);
  bursts.add('dig', await loadTex('texture.spark'), data.palette.sand ?? '#e8c98f', 9);
  bursts.add('shake', await loadTex('texture.leaf'), data.palette.mint ?? '#7fd6a4', 3);
  // Under the sea: turquoise view, surface from below, bubbles, fish schools.
  const uwRules = data.gameplay.underwater;
  const underwater = new UnderwaterView(scene, waterLevel, (spacing + zone.terrainMeters.width) * 2.4, { shallow: pal(uwRules.colors.shallow), bright: pal(uwRules.colors.bright) }, await loadTex('texture.bubble'));
  const fishSchools = new FishSchools(loader, materials, uwRules, data.fish, rng(data.engine.weather.seed + 303), ground, waterLevel);
  // Step 8b: three buses. Ambience (waves, wind, rain, crickets) has its own volume; day and
  // night music cross-fade with the light; each track is decoded only while it can be heard.
  if (zone.ambience) audio.loop(zone.ambience, 'ambience', SOUND_MIX.ambience);
  const rainLoop = new LazyLoop(audio, 'audio.rain.ogg', 'ambience');
  const nightLayer = new LazyLoop(audio, 'audio.crickets.ogg', 'ambience');
  const dayMusic = zone.music ? new LazyLoop(audio, zone.music, 'music', 30) : null;
  const nightMusic = zone.nightMusic && zone.nightMusic !== zone.music ? new LazyLoop(audio, zone.nightMusic, 'music', 30) : null;
  // Under water: procedural ambience, the zone ambience ducks and every sound is muffled.
  const uwSound = data.gameplay.underwater.sound;
  let underwaterNow = false;
  const underwaterSound = audio.synth(buildUnderwaterSound(uwSound, () => underwaterNow));

  const halfW = zone.terrainMeters.width / 2 + water.swimMargin;
  const halfD = zone.terrainMeters.depth / 2 + water.swimMargin;
  const env: PlayerEnv = {
    terrainHeight: ground,
    waterLevel,
    // Toward a linked island the channel can be crossed up to its middle line (then we travel).
    bounds: {
      minX: others.some((o) => o.linked && o.offset.x < 0) ? -spacing / 2 - 1 : -halfW,
      maxX: others.some((o) => o.linked && o.offset.x > 0) ? spacing / 2 + 1 : halfW,
      minZ: others.some((o) => o.linked && o.offset.z < 0) ? -spacing / 2 - 1 : -halfD,
      maxZ: others.some((o) => o.linked && o.offset.z > 0) ? spacing / 2 + 1 : halfD,
    },
    circles,
    boxes,
    canGlide: true,
  };

  // ----- player -----
  // The main character wears an outfit from the wardrobe (player-skins.json); the base model is the fallback.
  const skinModel = (id: string) => data.skins.find((s) => s.id === id)?.model ?? data.engine.player.model;
  const loadRig = async (model: string) => CharacterRig.instantiate(await loader.model(model), 'player', await toonForModel(loader, materials, model));
  let skinId = saved?.skin ?? data.engine.player.defaultSkin;
  let playerModel = skinModel(skinId);
  const rig = await loadRig(playerModel).catch(async () => {
    state.missing.push(playerModel);
    playerModel = data.engine.player.model;
    return loadRig(playerModel);
  });
  const startAt = saved?.player && saved.zone === zone.id ? saved.player : { x: sx, z: sz, yaw: Math.PI };
  const player = new PlayerAvatar(rig, data.engine, { x: startAt.x, y: ground(startAt.x, startAt.z), z: startAt.z }, startAt.yaw);
  for (const key of player.missingClips) state.missing.push(`${playerModel}#${key}`);

  // ----- camera -----
  const cam = data.engine.camera;
  const orbit = createOrbit(cam, startAt.yaw);
  // Dev aid: ?cam=yaw,pitch,distance (radians, radians, meters) to frame screenshots; distance is not clamped.
  const camParam = params.get('cam')?.split(',').map(Number);
  if (camParam?.length === 3 && camParam.every(Number.isFinite)) {
    [orbit.yaw, orbit.pitch, orbit.distance] = camParam as [number, number, number];
    orbit.current = orbit.distance;
  }
  const camera = new TargetCamera('camera', new Vector3(0, 5, -5), scene);
  const colorVision = new ColorVisionFilter(camera);
  onColorVision = (mode) => colorVision.set(mode);
  onColorVision(settings.colorVision);
  state.colorVision = () => colorVision.mode;
  camera.minZ = 0.1;
  camera.maxZ = 400;
  camera.fov = 0.9;
  scene.activeCamera = camera;
  const target = { x: startAt.x, y: 0, z: startAt.z };

  // ----- input & UI -----
  const input = new InputManager(data.controls, canvas, settings.keys);
  const applyInputSettings = (s: Settings) => {
    input.look = { sensitivity: s.lookSensitivity, invertY: s.invertY };
    hud.setDebugVisible(s.showDebug);
    touch.setLayout({ leftHanded: s.leftHanded, bigButtons: s.bigButtons });
  };
  const coarse = matchMedia('(pointer: coarse)').matches;
  const touch = new TouchControls(uiHost, data.ui, manifest, input);
  applyInputSettings(settings);
  touch.visible = coarse;
  touch.onNextTool = () => equip(inv.cycleTool(inHand));
  // The panel edits the settings object in place: the previous value is kept apart.
  let hapticsWere = settings.haptics;
  const panel = new SettingsPanel(uiHost, data.ui, manifest, input, settings, (s) => {
    const hapticsOn = s.haptics && !hapticsWere;
    hapticsWere = s.haptics;
    // A new break time counts from now.
    if (s.playBreak !== settings.playBreak) rest.reset();
    settings = s;
    applySettings(s);
    // Turning vibrations on shows at once what they feel like.
    if (hapticsOn) feel('hapticsOn');
    applyInputSettings(s);
    hud.relabel();
    itemsHud.relabel();
    void saveSettings(s);
  });
  panel.confirmAdult = () => gate.ask();
  panel.breakOptions = data.notices.rest.options;
  hud.settingsButton.addEventListener('click', () => (panel.isOpen ? panel.close() : panel.open()));
  const sfx = data.gameplay.sounds;
  const itemsHud = new ItemsHud(uiHost, data.items, manifest);
  const bag = new InventoryPanel(uiHost, data.ui, manifest, input, data.items, gameplay.inventory);
  const crafting = new CraftPanel(uiHost, data.ui, manifest, input, data.items, gameplay.inventory);
  const inv = gameplay.inventory;
  // Passive tools work just by being owned (the leaf glider: jump, then press jump again in the air): no button, not in hand.
  const inHand = (tool: string) => data.gameplay.tools[tool]?.action !== 'glide';
  const hotbarTools = () => inv.tools().filter(inHand);
  const equip = (tool: string | null) => {
    if (!inv.equip(tool)) return false;
    audio.play(sfx.equip);
    if (tool) learned('tool');
    itemsHud.setTools(hotbarTools(), inv.state.equipped);
    return true;
  };
  itemsHud.onEquip = equip;
  // The equipped tool in the player's hand (synced every frame: equip, cycling, loading a save, using up).
  const held = new HeldTool(loader, materials, rig, data.engine.player.heldTools, (id) => itemMap.get(id)?.model);
  let heldWanted: string | null | undefined;
  bag.onEquip = equip;
  // Wardrobe: swap the outfit live (same pose, same animation, the tool stays in hand).
  const wardrobe = new WardrobePanel(uiHost, data.ui, manifest, input, data.skins, data.clothes, data.gameplay.wardrobe.dyes);
  wardrobe.current = skinId;
  // ----- step 8b: accessories (clothes.json), dyed, some sold in shop packs -----
  const accessories = new Accessories(new Map(data.clothes.map((g) => [g.id, g])), (m) => loader.model(m), vertexToon);
  /** Only what the player may wear: a refunded pack takes its accessories off (progress stays). */
  const allowed = (o: Outfit): Outfit =>
    Object.fromEntries(ACCESSORY_SLOTS.map((slot) => [slot, o[slot] && ent.unlocked('clothes', o[slot].id) ? o[slot] : null])) as Outfit;
  let outfit: Outfit = allowed(saved?.accessories ?? NO_ACCESSORIES);
  wardrobe.outfit = outfit;
  wardrobe.available = (id) => ent.unlocked('clothes', id);
  void accessories.attach(rig);
  // 1.5.2: a mouth one can see (the player models have none of their own colour).
  const face = new PlayerFace(scene, vertexToon, data.engine.player.face, pal);
  face.attach(rig);
  state.mouth = () => face.current;
  void accessories.apply(outfit);
  wardrobe.onAccessories = (next) => {
    audio.play(sfx.equip);
    outfit = allowed(next);
    state.events.push('accessories');
    void accessories.apply(outfit).then(() => saveNow('wardrobe'));
  };
  wardrobe.onLocked = () => {
    wardrobe.close();
    openShop();
  };
  ent.onChange(() => {
    const kept = allowed(outfit);
    if (JSON.stringify(kept) !== JSON.stringify(outfit)) {
      outfit = kept;
      wardrobe.outfit = kept;
      void accessories.apply(kept);
    }
    if (wardrobe.isOpen) wardrobe.render();
  });
  state.accessories = () => ({ outfit: accessories.current, meshes: rig.root.getScene().meshes.filter((m) => m.name.includes('-worn-')).length });
  let wearing: Promise<void> = Promise.resolve();
  const wear = (id: string): Promise<void> =>
    (wearing = wearing
      .then(async () => {
        if (id === skinId || !data.skins.some((s) => s.id === id)) return;
        const model = skinModel(id);
        const next = await loadRig(model);
        const old = player.rig;
        player.setRig(next);
        held.attach(next);
        await accessories.attach(next);
        face.attach(next);
        old.dispose();
        skinId = id;
        playerModel = model;
        wardrobe.current = id;
        void saveNow('wardrobe');
      })
      .catch((e: unknown) => console.warn('wardrobe', e)));
  wardrobe.onWear = (id) => {
    audio.play(sfx.equip);
    void wear(id);
  };
  wardrobe.onClose = () => audio.play(sfx.menuClose);
  hud.wardrobeButton.addEventListener('click', () => {
    if (wardrobe.isOpen) return wardrobe.close();
    if (bag.isOpen || crafting.isOpen || panel.isOpen || dialogue.isOpen) return;
    audio.play(sfx.menuOpen);
    wardrobe.open();
  });
  const openBag = () => {
    if (crafting.isOpen || panel.isOpen) return;
    if (bag.isOpen) return bag.close();
    audio.play(sfx.menuOpen);
    bag.open();
    learned('bag');
  };
  itemsHud.onBag = openBag;
  bag.onClose = () => audio.play(sfx.menuClose);
  crafting.onClose = bag.onClose;
  // ----- step 6: cooking mini-game, fishing, bugs, album -----
  const album = new Album(saved ? structuredClone(saved.album) : undefined);
  const itemMap = new Map(data.items.map((i) => [i.id, i]));
  const cookingRules = data.gameplay.cooking;
  const cookStation = (recipeId: string) =>
    Object.entries(data.gameplay.stations).find(([id, st]) => cookingRules.stations.includes(id) && st.recipes.includes(recipeId));
  const dishes = [...new Set(Object.entries(data.gameplay.stations).filter(([id]) => cookingRules.stations.includes(id)).flatMap(([, st]) => st.recipes))]
    .map((r) => data.recipes.find((x) => x.id === r)!.result);
  const cookingUi = new CookingOverlay(uiHost, data.ui, manifest, input, itemMap);
  cookingUi.roundsTotal = cookingRules.rounds;
  cookingUi.onPress = (r) => audio.play(r === 'hit' ? cookingRules.sounds.hit : cookingRules.sounds.miss);
  const albumUi = new AlbumPanel(uiHost, data.ui, manifest, input, itemMap, album, { fish: data.fish, bugs: data.bugs, dishes });
  itemsHud.onAlbum = () => {
    if (bag.isOpen || crafting.isOpen || panel.isOpen || dialogue.isOpen) return;
    if (albumUi.isOpen) return albumUi.close();
    audio.play(sfx.menuOpen);
    albumUi.open();
  };
  albumUi.onClose = () => audio.play(sfx.menuClose);
  const bite = new BiteIndicator(uiHost);
  // ----- step 9 (v2): shop and parental gate -----
  const openLink = (url: string) => void window.open(url, '_blank', 'noopener');
  const shop = new StorePanel(uiHost, data.ui, manifest, input, ent, gate, openLink);
  shop.onPurchased = () => feel('purchase');
  shop.onMessage = (text) => notice('parent', text);
  const garmentById = new Map(data.clothes.map((g) => [g.id, g]));
  shop.contents = (p) =>
    (p.unlocks.clothes ?? []).flatMap((id) => {
      const g = garmentById.get(id);
      return g ? [{ id, icon: manifest.get(g.icon).url, label: t(`item.${id}`) }] : [];
    });
  shop.onClose = () => audio.play(sfx.menuClose);
  const openShop = () => {
    if (bag.isOpen || crafting.isOpen || panel.isOpen || dialogue.isOpen || wardrobe.isOpen || albumUi.isOpen) return;
    if (shop.isOpen) return shop.close();
    audio.play(sfx.menuOpen);
    shop.open();
  };
  hud.storeButton.addEventListener('click', () => openShop());
  // ----- step 8: travel panel and park rides -----
  const travelUi = new TravelPanel(uiHost, data.ui, manifest, input);
  travelUi.onClose = () => audio.play(sfx.menuClose);
  travelUi.onTravel = (to) => void travel(to);
  /** Saves with the new zone and reloads: the old zone's assets and GPU memory are released all at once. */
  let travelling = false;
  /**
   * `at`: where the player appears (island frame); null = the island's usual spawn point.
   * `crossing`: walked or swum over (bridge, sea): no loading screen, the last frame stays on screen
   * while the next island loads (index.html), and it fades away once the island is there.
   */
  const travel = async (to: string, at: { x: number; z: number; yaw: number } | null = null, crossing = false) => {
    if (travelling) return;
    travelling = true;
    if (crossing) {
      const img = await new Promise<string | null>((resolve) => (crossingShot = resolve));
      try {
        if (img) sessionStorage.setItem(CROSSING_KEY, JSON.stringify({ img, zone: to, t: Date.now() }));
      } catch {
        /* no room or no session storage: the usual splash shows */
      }
    } else {
      audio.play(travelRules.sound);
      travelUi.close();
      hud.showTravel(to);
    }
    state.events.push(`travel:${to}`);
    const savedDestination = saveNow('travel', { ...snapshot(), zone: to, player: at });
    wiping = true;
    if (!await savedDestination) {
      wiping = false;
      travelling = false;
      dropCrossing();
      hud.hideLoading();
      hud.showHint('loading.travelFailed');
      return;
    }
    bus.emit('zone:released', { zone: zone.id });
    if (document.visibilityState === 'visible') await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    reloadIntoGame();
  };
  // 0.18: a repaired ride takes the player for a turn; the booth gives one small prize a day.
  const prizeRandom = rng(Math.floor(performance.now()) + 77);
  let riding: {
    id: string;
    t: number;
    facing: number;
    spin0: number;
    back: { x: number; y: number; z: number; yaw: number };
    /** Car of the Ferris wheel the rider sits in. */
    car: number;
    /** Where the ride's node stood on the ground, and how high it is lifted now (balloon). */
    baseY: number;
    lift: number;
    /** Set when a jump gets off a lift early: 0..1 of the gentle way back down, and the height it starts from. */
    landing: number | null;
    landFrom: number;
  } | null = null;
  const startRide = (id: string) => {
    const def = data.story.rides[id];
    const node = rideNodes.get(id)!;
    if (!def || riding) {
      notice('ride', t('ride.thanks', { ride: t(`ride.${id}`) }));
      bursts.emit('heart', node.position.x, node.position.y + 1.5, node.position.z, 10);
      return;
    }
    if (def.motion === 'prize') {
      const today = dailyDone(quests.state.seen, `prize:${id}`, clock.day);
      const prize = pickPrize(def.prizes ?? [], prizeRandom());
      if (today || !def.prizes?.length) return notice('later', t('ride.prizeLater'));
      if (!inv.add(prize, 1)) return notice('full', t('inventory.full'));
      markDaily(quests.state.seen, `prize:${id}`, clock.day);
      audio.play(social.giftSound);
      player.act('cheer');
      bursts.emit('pickup', node.position.x, node.position.y + 1.4, node.position.z, 18);
      notice('gift', t('ride.prize', { item: t(`item.${prize}`) }), prize);
      bus.emit('item:collected', { item: prize, count: 1, source: 'ride' });
      state.events.push(`ride:prize:${prize}`);
      return;
    }
    const ps = player.state;
    riding = {
      id,
      t: 0,
      facing: Math.atan2(ps.pos.x - node.position.x, ps.pos.z - node.position.z),
      spin0: node.rotation.y,
      back: { x: ps.pos.x, y: ps.pos.y, z: ps.pos.z, yaw: ps.yaw },
      car: def.motion === 'wheel' && wheel ? wheel.beginRide() : -1,
      baseY: node.position.y,
      lift: 0,
      landing: null,
      landFrom: 0,
    };
    audio.play(rideDefs.get(id)!.restored.sound);
    notice('ride', t('ride.go'));
    state.events.push(`ride:start:${id}`);
  };
  /** Moves the rider along the ride; a jump gets off early. */
  const stepRide = (dt: number, off: boolean) => {
    const r = riding;
    if (!r) return;
    const def = data.story.rides[r.id]!;
    const node = rideNodes.get(r.id)!;
    // A jump gets off early; the balloon comes down gently first, the others stop at once.
    if (def.motion === 'lift' && off && r.landing === null && r.t < 1) {
      r.landing = 0;
      r.landFrom = r.lift;
    }
    if (r.landing !== null) r.landing += dt / 1.2;
    else r.t += dt / Math.max(0.1, def.seconds);
    if (r.landing !== null ? r.landing >= 1 : off || r.t >= 1) {
      node.rotation.y = r.spin0;
      node.position.y = r.baseY;
      wheel?.endRide();
      if (def.motion === 'lift') tether?.update(tetherTop(node));
      player.hold({ x: r.back.x, y: r.back.y, z: r.back.z }, r.back.yaw);
      riding = null;
      player.act('cheer');
      bursts.emit('heart', node.position.x, node.position.y + 1.5, node.position.z, 10);
      notice('ride', t('ride.end'));
      state.events.push(`ride:end:${r.id}`);
      return;
    }
    const pose = ridePose(def, r.t, r.facing);
    if (def.motion === 'spin') node.rotation.y = r.spin0 + pose.spin;
    if (def.motion === 'wheel' && wheel) {
      // The rims turn and carry the rider's car with them.
      wheel.rideSpin(pose.spin);
      const seat = wheel.seatWorld(r.car);
      player.hold({ x: seat.x, y: seat.y, z: seat.z }, node.rotation.y);
      return;
    }
    if (def.motion === 'lift') {
      // The whole balloon rises with the rider standing in its basket, tied to the ground by the rope.
      const smooth = (x: number) => x * x * (3 - 2 * x);
      r.lift = r.landing === null ? pose.y - 0.6 : r.landFrom * (1 - smooth(Math.min(1, r.landing)));
      node.position.y = r.baseY + r.lift;
      tether?.update(tetherTop(node));
      player.hold({ x: node.position.x, y: node.position.y + (def.seat ?? 0) * node.scaling.y, z: node.position.z }, pose.yaw);
      return;
    }
    player.hold({ x: node.position.x + pose.x, y: field.heightAt(node.position.x, node.position.z) + pose.y, z: node.position.z + pose.z }, pose.yaw);
  };
  const ridePanel = new RidePanel(uiHost, data.ui, manifest, input, itemMap);
  ridePanel.onClose = () => audio.play(sfx.menuClose);
  let rideOpen: string | null = null;
  const openRide = (id: string) => {
    const def = rideDefs.get(id)!;
    if (puzzleState.solved.includes(`park:${id}`)) return startRide(id);
    rideOpen = id;
    audio.play(sfx.menuOpen);
    ridePanel.open(id, def.ruin.icon, parkRules.rides[id]!.needs, inv);
  };
  ridePanel.onRepair = () => void repairRide();
  const repairRide = async () => {
    const id = rideOpen;
    if (!id) return;
    const needs = parkRules.rides[id]!.needs;
    if (!needs.every((n) => inv.has(n.item, n.count))) return audio.play(parkRules.fail);
    for (const n of needs) inv.remove(n.item, n.count);
    ridePanel.close();
    rideOpen = null;
    await restoreRide(id);
    const node = rideNodes.get(id)!;
    puzzleState.solved.push(`park:${id}`);
    const done = [...rideDefs.keys()].filter((r) => puzzleState.solved.includes(`park:${r}`)).length;
    puzzleState.progress.park = done;
    gameplay.setRide(id, node.position.x, node.position.z, gameplay.allTargets().find((tg) => tg.id === `ride:${id}`)?.radius ?? 1, true);
    audio.play(rideDefs.get(id)!.restored.sound);
    bursts.emit('pickup', node.position.x, node.position.y + 1.2, node.position.z, 30);
    player.act('cheer');
    notice('repaired', t('ride.repaired', { ride: t(`ride.${id}`), done, total: rideDefs.size }));
    itemsHud.setTools(hotbarTools(), inv.state.equipped);
    bus.emit('puzzle:solved', { puzzle: `park:${id}` });
    state.events.push(`ride:${id}`);
    if (done === rideDefs.size && !puzzleState.solved.includes('park')) {
      puzzleState.solved.push('park');
      inv.add(parkRules.reward.item, parkRules.reward.count);
      notice('gift', t('park.complete'), parkRules.reward.item);
      feel('parkComplete');
      bus.emit('puzzle:solved', { puzzle: 'park' });
    }
  };
  const fishRandom = rng(data.engine.weather.seed + 101);
  let fishingSpeed = 1;
  // Island fish first; islands without their own species fish the archipelago's sea (all species).
  // 0.18: which species live here depends on the island and the season (story.json > habitats).
  const fishPool: typeof data.fish = [];
  let bugPool: typeof data.bugs = [];
  const refreshSpecies = (now: Season) => {
    const fishHere = speciesHere(data.fish, data.story.habitats.fish, zone.id, now);
    fishPool.splice(0, fishPool.length, ...(fishHere.length ? fishHere : data.fish));
    bugPool = speciesHere(data.bugs, data.story.habitats.bugs, zone.id, now).map((b) => ({ ...b, biome: zone.id }));
  };
  const line = new FishingLine(data.gameplay.fishing, fishPool, fishRandom);
  const bobber = CreateSphere('bobber', { diameter: 0.18, segments: 8 }, scene);
  bobber.material = Object.assign(new StandardMaterial('bobber', scene), { diffuseColor: Color3.FromHexString(data.palette.candy ?? '#f268ac'), specularColor: Color3.Black() });
  bobber.isPickable = false;
  bobber.setEnabled(false);
  let bobberDip = 0;
  const swarm = new BugSwarm(loader, materials, data.gameplay.bugs, rng(data.engine.weather.seed + 202), (x, z) => field.heightAt(x, z), (x, z) =>
    field.heightAt(x, z) > waterLevel + 0.2 && !boxes.some((b) => x > b.minX - 1 && x < b.maxX + 1 && z > b.minZ - 1 && z < b.maxZ + 1));
  const fishName = (id: string) => t(`item.${id}`);
  const endLine = (reason = 'done') => {
    state.events.push(`line:${reason}`);
    line.reset();
    bobber.setEnabled(false);
    bite.visible = false;
  };
  const pullLine = () => {
    const ev = line.pull();
    const fs = data.gameplay.fishing.sounds;
    if (ev === 'caught' && line.catch) {
      const c = line.catch;
      if (!inv.add(c.fish, 1)) {
        audio.play(sfx.fail);
        notice('full', t('inventory.full'));
      } else {
        audio.play(fs.catch);
        player.act('cheer');
        const rec = album.record('fish', c.fish, clock.day, { cm: c.lengthCm });
        notice('caught', t('fish.caught', { fish: fishName(c.fish), cm: c.lengthCm }), c.fish);
        if (rec.isNew) notice('new', t('fish.new'));
        else if (rec.isRecord) notice('record', t('fish.record'));
        bus.emit('item:collected', { item: c.fish, count: 1, source: 'fishing' });
      }
    } else if (ev === 'tooEarly') {
      audio.play(fs.escape);
      notice('miss', t('fish.tooEarly'));
    }
    endLine();
  };
  const swingNet = () => {
    const p = player.state.pos;
    const i = netTarget(swarm.live, { x: p.x, z: p.z, yaw: player.state.yaw }, data.gameplay.tools['tool-net']?.range ?? 1.5);
    if (i < 0) {
      feel('netMiss');
      return notice('miss', t('net.miss'));
    }
    const f = swarm.live[i]!;
    if (!inv.add(f.bug, 1)) return notice('full', t('inventory.full'));
    swarm.remove(i);
    audio.play(data.bugs.find((b) => b.id === f.bug)?.sound ?? data.gameplay.pickups.sound);
    const rec = album.record('bugs', f.bug, clock.day);
    notice('caught', t('net.caught', { bug: t(`item.${f.bug}`) }), f.bug);
    if (rec.isNew) notice('new', t('fish.new'));
    bus.emit('item:collected', { item: f.bug, count: 1, source: 'net' });
  };

  // ----- step 7: decoration mode -----
  const furnitureMap = new Map(data.furniture.map((f) => [f.id, f]));
  const decorUi = new DecorUi(uiHost, data.furniture, manifest);
  const view = home ? new FurnitureView(loader, materials, furnitureMap, home, homeRules.gridStep) : null;
  const layout = home && view ? new CabinLayout(home.interior, homeRules.gridStep, view.size, saved?.layout ? { ...structuredClone(saved.layout), cabin: homeCabin.id } : { cabin: homeCabin.id, items: [], nextUid: 1 }) : null;
  if (layout && view && layout.state.items.length) {
    for (const id of new Set(layout.state.items.map((i) => i.furniture))) await view.measure(id);
    await view.sync(layout);
  }
  const decor = { active: false, pick: null as string | null, selected: null as number | null, touchWasVisible: false };
  const fname = (id: string) => t(`furniture.${id}`);
  const decorStatus = () => {
    const sel = decor.selected !== null ? layout?.get(decor.selected) : undefined;
    decorUi.setStatus(decor.pick ? t('decor.placeHint', { item: fname(decor.pick) }) : sel ? t('decor.selected', { item: fname(sel.furniture) }) : t('decor.pick'));
    decorUi.highlight(decor.pick);
  };
  const enterDecor = () => {
    if (!home || decor.active) return;
    decor.active = true;
    input.releasePointer();
    input.enabled = false;
    for (const r of home.roof) r.setEnabled(false);
    decor.touchWasVisible = touch.visible;
    touch.visible = false;
    document.body.classList.add('lw-decorating');
    decorUi.active = true;
    audio.play(homeRules.sounds.enter);
    decorStatus();
    bus.emit('home:enter', {});
  };
  const exitDecor = () => {
    if (!home || !decor.active) return;
    decor.active = false;
    decor.pick = null;
    decor.selected = null;
    input.enabled = true;
    for (const r of home.roof) r.setEnabled(true);
    touch.visible = decor.touchWasVisible;
    document.body.classList.remove('lw-decorating');
    decorUi.active = false;
    audio.play(homeRules.sounds.enter);
  };
  const failDecor = () => {
    audio.play(homeRules.sounds.fail);
    decorUi.setStatus(t('decor.blocked'));
  };
  /** A tap at cabin-space (x, z), optionally on a piece of furniture. */
  const decorTap = async (x: number, z: number, onUid?: number): Promise<boolean> => {
    if (!layout || !view) return false;
    if (decor.pick) {
      await view.measure(decor.pick);
      const it = layout.place(decor.pick, 0, x, z);
      if (!it) return (failDecor(), false);
      decor.selected = it.uid;
      decor.pick = null;
      await view.sync(layout);
      audio.play(furnitureMap.get(it.furniture)?.sound ?? data.gameplay.pickups.sound);
      bus.emit('home:changed', {});
    } else if (onUid !== undefined && onUid !== decor.selected) {
      decor.selected = onUid;
    } else if (decor.selected !== null) {
      if (!layout.move(decor.selected, x, z)) return (failDecor(), false);
      await view.sync(layout);
      audio.play(furnitureMap.get(layout.get(decor.selected)!.furniture)?.sound ?? data.gameplay.pickups.sound, 0.6);
      bus.emit('home:changed', {});
    } else {
      const hit = layout.at(x, z);
      if (hit) decor.selected = hit.uid;
    }
    decorStatus();
    return true;
  };
  const decorTool = async (tool: 'rotate' | 'color' | 'store' | 'done') => {
    if (tool === 'done') return exitDecor();
    if (!layout || !view || decor.selected === null) return;
    const it = layout.get(decor.selected);
    if (!it) return;
    if (tool === 'rotate') {
      if (!layout.rotate(it.uid)) return failDecor();
      audio.play(homeRules.sounds.rotate);
    } else if (tool === 'color') {
      it.variant = (it.variant + 1) % (furnitureMap.get(it.furniture)?.variants.length ?? 1);
      audio.play(sfx.equip);
    } else {
      layout.remove(it.uid);
      decor.selected = null;
      audio.play(homeRules.sounds.store);
    }
    await view.sync(layout);
    bus.emit('home:changed', {});
    decorStatus();
  };
  decorUi.onPick = (id) => {
    decor.pick = decor.pick === id ? null : id;
    decor.selected = null;
    decorStatus();
  };
  decorUi.onTool = (tool) => void decorTool(tool);
  decorUi.onNudge = (dx, dz) => {
    const it = decor.selected !== null ? layout?.get(decor.selected) : undefined;
    if (it) void decorTap(it.x + dx * homeRules.gridStep, it.z + dz * homeRules.gridStep);
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (!decor.active || !home || !view) return;
    const floors = new Set(home.floors);
    const hit = scene.pick(e.offsetX, e.offsetY, (m) => floors.has(m) || view.byMesh.has(m));
    if (!hit?.hit || !hit.pickedPoint || !hit.pickedMesh) return;
    void decorTap(hit.pickedPoint.x - home.root.position.x, hit.pickedPoint.z - home.root.position.z, view.byMesh.get(hit.pickedMesh));
  });

  crafting.onCraft = (recipe) => {
    if (cookStation(recipe.id)) {
      const check = checkRecipe(recipe, inv);
      if (!check.ok) {
        audio.play(sfx.fail);
        return notice(check.reason === 'full' ? 'full' : 'missing', t(check.reason === 'full' ? 'craft.full' : 'craft.missing'));
      }
      crafting.close();
      audio.play(cookingRules.sounds.start);
      cookingUi.start(recipe, new CookingGame(cookingRules, rng(Math.floor(performance.now()))), (stars) => {
        if (!gameplay.craft(recipe).ok) return notice('full', t('craft.full'));
        const station = cookStation(recipe.id);
        audio.play(station?.[1].sound ?? sfx.equip);
        album.record('dishes', recipe.result, clock.day, { stars });
        notice('made', `${t('craft.done', { item: t(`item.${recipe.result}`) })} ${'★'.repeat(stars)}`, recipe.result, { say: t('craft.done', { item: t(`item.${recipe.result}`) }) });
        bus.emit('item:crafted', { recipe: recipe.id, item: recipe.result });
      });
      return;
    }
    const res = gameplay.craft(recipe);
    if (res.ok) {
      const station = Object.entries(data.gameplay.stations).find(([, st]) => st.recipes.includes(recipe.id));
      audio.play(station?.[1].sound ?? sfx.equip);
      notice('made', t('craft.done', { item: t(`item.${recipe.result}`) }), recipe.result);
      bus.emit('item:crafted', { recipe: recipe.id, item: recipe.result });
    } else {
      audio.play(sfx.fail);
      notice(res.reason === 'full' ? 'full' : 'missing', t(res.reason === 'full' ? 'craft.full' : 'craft.missing'));
    }
  };
  itemsHud.setTools(hotbarTools(), inv.state.equipped);

  // ----- step 5: NPCs, dialogues, friendship, quests -----
  const social = data.gameplay.social;
  const friendship = new Friendship(social, data.items, Object.fromEntries(data.npcs.map((n) => [n.id, n.favoriteGifts])), saved ? structuredClone(saved.friendship) : undefined);
  const quests = new QuestLog(data.quests, saved ? structuredClone(saved.quests) : undefined);
  const dialogue = new DialogueBox(uiHost, data.ui, manifest, input, data.items);
  const tracker = new QuestTracker(uiHost);
  const heartTex = await loadTex('texture.heart');
  bursts.add('heart', heartTex, data.palette.candy ?? '#f268ac', -0.5);
  const npcById = new Map(data.npcs.map((n) => [n.id, n]));
  const giftable = () => {
    const out: Array<{ item: string; count: number }> = [];
    for (const sl of inv.state.slots) {
      if (!sl || data.items.find((i) => i.id === sl.item)?.kind === 'tool') continue;
      const o = out.find((x) => x.item === sl.item);
      if (o) o.count += sl.count;
      else out.push({ ...sl });
    }
    return out;
  };
  const faceEachOther = (npcId: string) => {
    const rig = placed.npcs.get(npcId);
    if (!rig) return;
    const p = player.state.pos;
    const n = rig.root.position;
    rig.root.rotationQuaternion = null;
    rig.root.rotation.y = Math.atan2(p.x - n.x, p.z - n.z);
    player.state.yaw = Math.atan2(n.x - p.x, n.z - p.z);
  };
  quests.markSeen(`visited:${zone.id}`);
  /** A friend gives a present for each friendship level reached (kept for later if the bag is full). */
  const claimFriendGifts = (npcId: string) => {
    for (const g of friendGiftsDue(friendship.level(npcId), data.story.friendGifts[npcId] ?? [], (l) => quests.state.seen.includes(`gift:${npcId}:${l}`))) {
      if (!inv.add(g.item, 1)) break;
      quests.state.seen.push(`gift:${npcId}:${g.level}`);
      audio.play(social.giftSound);
      notice('gift', t('friend.gift', { name: nameOf(npcId), item: t(`item.${g.item}`) }), g.item);
      state.events.push(`friendgift:${npcId}:${g.level}`);
    }
  };
  /** Today's festival ("spring:0"), or null on an ordinary day. */
  const festival = () => festivalId(clock.day, data.gameplay.seasons.daysPerSeason);
  const levelToast = (npcId: string, gained: number) => {
    if (gained <= 0) return;
    const rig = placed.npcs.get(npcId);
    if (rig) bursts.emit('heart', rig.root.position.x, rig.root.position.y + 1.6, rig.root.position.z, 12);
    npcAct(npcId, 'cheer');
    feel('levelUp');
    notice('friend', `${npcById.get(npcId)?.name ?? npcId} · ${t('friend.level', { level: friendship.level(npcId) + 1 })}`);
  };
  const chatCount = new Map<string, number>();
  const nameOf = (id: string) => npcById.get(id)?.name ?? id;
  const ridesRepaired = () => puzzleState.solved.filter((k) => k.startsWith('park:')).length;
  const questCtx = () => ({ inventory: inv, ridesRepaired: ridesRepaired() });
  // 0.19: the sticker book, read from what the save already knows.
  const iconOf = (id: string) => itemMap.get(id)?.icon ?? '';
  const stickerSources: StickerSources = {
    fish: data.fish.map((f) => ({ id: f.id, icon: iconOf(f.id) })),
    bugs: data.bugs.map((b) => ({ id: b.id, icon: iconOf(b.id) })),
    dishes: dishes.map((d) => ({ id: d, icon: iconOf(d) })),
    npcs: data.npcs.map((n) => ({ id: n.id, icon: n.icon, name: n.name })),
    zones: travelRules.order,
    rides: data.parkRestoration.map((r) => ({ id: r.id, icon: r.restored.icon })),
    quests: data.quests,
    helper: HELPER_STEPS,
    party: PARTY_GAMES.map((g) => ({ id: g, emoji: PARTY_EMOJI[g] })),
    play: [
      { id: 'ball', emoji: '⚽' },
      { id: 'stones', emoji: '🎵' },
      { id: 'mushroom', emoji: '🍄' },
      { id: 'photo', emoji: '📷' },
      { id: 'surprise', emoji: '🎁' },
    ],
  };
  const stickerDefs = stickerBook(stickerSources);
  const stickersNow = () =>
    earnedStickers(stickerSources, {
      fish: Object.keys(album.state.fish),
      bugs: Object.keys(album.state.bugs),
      dishes: Object.keys(album.state.dishes),
      friendLevel: (n) => friendship.level(n),
      visited: quests.state.seen.filter((k) => k.startsWith('visited:')).map((k) => k.slice(8)),
      rides: puzzleState.solved.filter((k) => k.startsWith('park:')).map((k) => k.slice(5)),
      questsDone: quests.state.done,
      helped: puzzleState.progress['count:helped'] ?? 0,
      did: quests.state.seen.filter((k) => k.startsWith('did:')).map((k) => k.slice(4)),
      partyWon: quests.state.seen.filter((k) => k.startsWith('won:')).map((k) => k.slice(4)),
    });
  const stickerName = (d: (typeof stickerDefs)[number]) => t(d.label, d.params);
  let stickersKnown = stickersNow();
  let stickerClock = 0;
  /** Once a second: a toast for each sticker just earned. */
  const checkStickers = (dt: number) => {
    stickerClock += dt;
    if (stickerClock < 1) return;
    stickerClock = 0;
    const now = stickersNow();
    if (now.size === stickersKnown.size) return;
    for (const d of stickerDefs) {
      if (!now.has(d.id) || stickersKnown.has(d.id)) continue;
      audio.play(social.questSound, 0.5);
      notice('new', t('sticker.new', { name: stickerName(d) }), d.group === 'fish' || d.group === 'bugs' || d.group === 'dishes' ? d.id.slice(d.id.indexOf(':') + 1) : undefined);
      state.events.push(`sticker:${d.id}`);
    }
    stickersKnown = now;
  };
  albumUi.stickers = () => {
    const now = stickersNow();
    albumUi.pages = STICKER_PAGES.map((pg) => ({ group: pg.group, emoji: pg.emoji, title: t(`sticker.page.${pg.group}`) }));
    return stickerDefs.map((d) => ({ id: d.id, group: d.group, src: d.icon && manifest.has(d.icon) ? manifest.get(d.icon).url : null, emoji: d.emoji, label: stickerName(d), earned: now.has(d.id) }));
  };
  state.stickers = () => [...stickersNow()];
  state.festival = () => festival();
  // ----- 1.2: requests of the day (drawn from the day number, nothing to write) -----
  let requestsDay = -1;
  let requestsToday: DailyRequest[] = [];
  const todaysRequests = () => {
    if (requestsDay !== clock.day) {
      requestsDay = clock.day;
      requestsToday = dailyRequests(clock.day, data.npcs.map((n) => n.id), data.story.requests);
    }
    return requestsToday;
  };
  const openRequests = () => todaysRequests().filter((r) => !dailyDone(quests.state.seen, requestKey(r.npc), clock.day));
  const askedToday = new Set<string>();
  let requestLine = '';
  /** Hands the thing in when the child has it. True when the NPC talks about it. */
  const handRequest = (npcId: string): boolean => {
    const req = openRequests().find((r) => r.npc === npcId);
    if (!req || !inv.has(req.item, req.count)) return false;
    {
      inv.remove(req.item, req.count);
      if (!inv.add(req.reward, 1)) {
        inv.add(req.item, req.count);
        requestLine = t('inventory.full');
        return true;
      }
      markDaily(quests.state.seen, requestKey(npcId), clock.day);
      puzzleState.progress['count:helped'] = (puzzleState.progress['count:helped'] ?? 0) + 1;
      levelToast(npcId, friendship.questDone(npcId));
      audio.play(social.giftSound);
      npcAct(npcId, 'cheer');
      player.act('cheer');
      notice('gift', t('toast.got', { count: 1, item: t(`item.${req.reward}`) }), req.reward, { say: t(`item.${req.reward}`) });
      requestLine = t('request.thanks', { item: t(`item.${req.item}`) });
      state.events.push(`request:done:${npcId}`);
      saveSoon();
      return true;
    }
  };
  /** The first talk of the day with a friend who wants something: they say what. */
  const askRequest = (npcId: string): boolean => {
    const req = openRequests().find((r) => r.npc === npcId);
    if (!req) return false;
    const key = `${npcId}:${clock.day}`;
    if (askedToday.has(key)) return false;
    askedToday.add(key);
    requestLine = t('request.ask', { count: req.count, item: t(`item.${req.item}`) });
    return true;
  };
  state.requests = () => todaysRequests().map((r) => ({ ...r, done: dailyDone(quests.state.seen, requestKey(r.npc), clock.day) }));
  const talkTo = (npcId: string, opening?: string) => {
    const npc = npcById.get(npcId);
    if (!npc) return;
    faceEachOther(npcId);
    if (!dialogue.isOpen) audio.play(npc.sound);
    levelToast(npcId, friendship.talk(npcId, clock.day));
    claimFriendGifts(npcId);
    const fest = festival();
    let first = opening;
    let chatter: string | null = null;
    if (!first) {
      // A message carried for a friend, then the next step of this NPC's chain, then small talk.
      const delivered = quests.deliverMessages(npcId);
      const next = delivered.length ? null : quests.offer(npcId);
      if (delivered.length) {
        audio.play(social.questSound, 0.6);
        npcAct(npcId, 'cheer');
        first = t('talk.meetDelivered', { name: nameOf(delivered[0]!.giver) });
        state.events.push(`quest:met:${delivered[0]!.id}`);
      } else if (next && quests.start(next.id)) {
        audio.play(social.questSound, 0.6);
        notice('quest', t('quest.new', { quest: t(`quest.${next.id}`) }), next.item);
        bus.emit('quest:started', { quest: next.id });
        first = t(`questIntro.${next.id}`);
      } else if (handRequest(npcId)) {
        first = requestLine;
      } else if (fest && !quests.state.seen.includes(`festival:${fest}:${npcId}`) && inv.add(data.story.festivals[currentSeason()].item, 1)) {
        // Festival day: every friend has a treat, once.
        const treat = data.story.festivals[currentSeason()].item;
        quests.state.seen.push(`festival:${fest}:${npcId}`);
        audio.play(social.giftSound);
        npcAct(npcId, 'cheer');
        notice('gift', t('toast.got', { count: 1, item: t(`item.${treat}`) }), treat, { say: t(`item.${treat}`) });
        first = t(`festival.hello.${currentSeason()}`);
        state.events.push(`festival:${npcId}`);
      } else if (askRequest(npcId)) {
        first = requestLine;
      } else {
        const n = chatCount.get(npcId) ?? 0;
        chatCount.set(npcId, n + 1);
        chatter = pickChatter(data.story.chatter[npcId] ?? [], { part: dayPart(clock.hour, data.engine.time), season: currentSeason(), weather: weather.state, level: friendship.level(npcId) }, n);
      }
    }
    dialogue.show(npc, friendship.level(npcId), conversation(npc, { friendship, quests, inventory: inv, opening: first, chatter, ridesRepaired: ridesRepaired(), nameOf }));
  };
  dialogue.onChoice = (id, questId) => {
    const npcId = dialogue.current;
    const npc = npcId ? npcById.get(npcId) : undefined;
    if (!npc) return;
    if (id === 'bye') return dialogue.close();
    if (id === 'gift') {
      return dialogue.pickGift(npc, friendship.level(npc.id), giftable(), () => talkTo(npc.id));
    }
    if (id === 'give' && questId) {
      const q = quests.get(questId);
      if (!quests.complete(questId, questCtx())) {
        audio.play(sfx.fail);
        notice('full', t('inventory.full'));
        return;
      }
      audio.play(social.questSound);
      celebrate(npc.id);
      notice('done', t('quest.done', { quest: t(`quest.${questId}`) }), q.reward);
      bus.emit('quest:completed', { quest: questId });
      levelToast(npc.id, friendship.questDone(npc.id));
      itemsHud.setTools(hotbarTools(), inv.state.equipped);
      dialogue.say(npc, friendship.level(npc.id), { key: 'talk.questThanks', params: { reward: `item.${q.reward}` } }, () => talkTo(npc.id));
    }
  };
  dialogue.onGift = (item) => {
    const npcId = dialogue.current;
    const npc = npcId ? npcById.get(npcId) : undefined;
    if (!npc) return;
    const { reaction, levelUp } = friendship.gift(npc.id, item, clock.day);
    if (reaction !== 'already') {
      inv.remove(item, 1);
      audio.play(social.giftSound);
      const rig = placed.npcs.get(npc.id);
      if (rig) bursts.emit('heart', rig.root.position.x, rig.root.position.y + 1.4, rig.root.position.z, reaction === 'favorite' ? 16 : 6);
      bus.emit('npc:gift', { npc: npc.id, item, reaction });
      levelToast(npc.id, levelUp);
    }
    dialogue.say(npc, friendship.level(npc.id), { key: `talk.gift.${reaction}`, params: { item: `item.${item}` } }, () => talkTo(npc.id));
  };
  // Spoken dialogues: each NPC reads its lines with its own voice (platform text-to-speech).
  const speech = new SpeechVoice(data.gameplay.voice, data.npcs.map((n) => n.id));
  // NPC voices are spoken by the device: music and ambience step down while a line is read.
  speech.onSpeaking = (on) => audio.duck(on ? data.gameplay.voice.duck : null, on ? 0.3 : 0.8);
  state.ducking = () => audio.ducking;
  dialogue.onSpeak = (npc, text) => {
    speech.enabled = settings.readDialogues;
    if (speech.enabled) void speech.speak(npc, text, getLang());
  };
  dialogue.onClose = () => {
    speech.stop();
    audio.play(sfx.menuClose);
  };
  state.voice = () => speech.last;
  bus.on('npc:talk', (e) => (party && e.npc === 'pibou' ? openParty() : talkTo(e.npc)));

  // ----- step 8b: NPC daily routines, cabin visitors, seasons -----
  const npcCircles = new Map<string, CircleCollider>();
  for (const [id, rig] of placed.npcs) {
    const c = obstacles.get(rig.root);
    if (c) npcCircles.set(id, c);
  }
  const otherNpcCircles = new Set(npcCircles.values());
  /** Dry land, inside the island, out of buildings and props (other NPCs do not block a stroll). */
  const walkable = (x: number, z: number) =>
    Math.abs(x) < zone.terrainMeters.width / 2 - 2 &&
    Math.abs(z) < zone.terrainMeters.depth / 2 - 2 &&
    ground(x, z) > waterLevel + 0.25 &&
    !boxes.some((b) => x > b.minX - 0.5 && x < b.maxX + 0.5 && z > b.minZ - 0.5 && z < b.maxZ + 0.5) &&
    !circles.some((c) => !otherNpcCircles.has(c) && Math.hypot(c.x - x, c.z - z) < c.radius + 0.4);
  const routineRules = data.gameplay.npcRoutine;
  const routines = new Map(
    // Pibou keeps the stand on the festival island: no stroll, no bedtime.
    (zone.id === 'festival' ? [] : [...placed.npcs]).map(([id, rig], i) => [id, new NpcRoutine({ x: rig.root.position.x, z: rig.root.position.z }, routineRules, walkable, data.engine.weather.seed * 31 + i * 101)]),
  );
  // 0.17: NPC gestures (wave when the player comes by, cheer on a new heart or a finished quest).
  const npcActions = new Map<string, { kind: ActionKind; t: number }>();
  const lastWave = new Map<string, number>();
  const npcAct = (id: string, kind: ActionKind) => {
    if (placed.npcs.has(id)) npcActions.set(id, { kind, t: 0 });
  };
  /** Plays the NPC's gesture if one is running; true while it owns the pose. */
  const npcGesture = (id: string, rig: CharacterRig, dt: number): boolean => {
    const a = npcActions.get(id);
    if (!a) return false;
    a.t += dt;
    if (a.t >= ACTION_SECONDS[a.kind]) {
      npcActions.delete(id);
      rig.resetLimbs();
      rig.standUp();
      return false;
    }
    const f = actionPose(a.kind, a.t / ACTION_SECONDS[a.kind]);
    rig.stopClip();
    rig.lean(f.pitch, f.lift, f.pose, 1);
    return true;
  };
  /** A quest is done, a ride repaired: the player and the friend cheer in a shower of stars. */
  const celebrate = (npcId?: string) => {
    player.act('cheer');
    const p = player.state.pos;
    bursts.emit('pickup', p.x, p.y + 1.4, p.z, 26);
    if (npcId) npcAct(npcId, 'cheer');
  };
  const updateRoutines = (dt: number) => {
    const hour = clock.hour;
    const p = player.state.pos;
    for (const [id, r] of routines) {
      const rig = placed.npcs.get(id);
      if (!rig) continue;
      r.update(dt, hour, decor.active ? null : p, dialogue.isOpen && dialogue.current === id);
      rig.root.position.x = r.x;
      rig.root.position.z = r.z;
      rig.root.position.y = ground(r.x, r.z);
      rig.root.rotationQuaternion = null;
      rig.root.rotation.y = r.yaw;
      // A friendly wave when the player walks up (not while strolling, not more than twice a minute).
      const near = Math.hypot(p.x - r.x, p.z - r.z) < 4.5;
      const nowS = performance.now() / 1000;
      if (near && !r.moving && !dialogue.isOpen && !npcActions.has(id) && nowS - (lastWave.get(id) ?? -99) > 30) {
        lastWave.set(id, nowS);
        npcAct(id, 'wave');
      }
      if (!npcGesture(id, rig, dt) && !rig.play(r.moving ? 'walk' : 'idle')) rig.play('idle');
      const c = npcCircles.get(id);
      if (c) {
        c.x = r.x;
        c.z = r.z;
      }
      gameplay.moveNpc(id, r.x, r.z);
    }
  };

  // Visitor: today's friend waits by the cabin door; in decoration mode it looks at the furniture inside.
  const visitorRules = data.gameplay.visitors;
  const visitor = { day: 0, id: null as string | null, rig: null as CharacterRig | null, loading: false, greeted: false, circle: null as CircleCollider | null };
  const furnitureColors = () =>
    (layout?.state.items ?? []).map((i) => furnitureMap.get(i.furniture)?.variants[i.variant]?.color).filter((c): c is string => !!c);
  const doorSpot = () => {
    const door = homeCabin.parts.find((p) => p.model.endsWith('cabin-stairs')) ?? homeCabin.parts.find((p) => p.model.endsWith('cabin-door'));
    if (!home || !door) return null;
    const x = home.root.position.x + door.position[0] + 1.1;
    const z = home.root.position.z + door.position[2] - 1.3;
    return { x, z, y: ground(x, z), yaw: Math.PI };
  };
  /** A free floor cell inside, near the middle, facing the room. */
  const insideSpot = () => {
    if (!home || !layout) return null;
    const r = home.interior;
    const cx = (r.minX + r.maxX) / 2;
    const cz = (r.minZ + r.maxZ) / 2;
    const step = homeRules.gridStep;
    const cells: Array<{ x: number; z: number }> = [];
    for (let x = r.minX + 0.4; x <= r.maxX - 0.4; x += step) for (let z = r.minZ + 0.4; z <= r.maxZ - 0.4; z += step) cells.push({ x, z });
    cells.sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz));
    const free = cells.find((c) => !layout.at(c.x, c.z) && !layout.at(c.x + 0.3, c.z) && !layout.at(c.x - 0.3, c.z) && !layout.at(c.x, c.z + 0.3) && !layout.at(c.x, c.z - 0.3));
    if (!free) return null;
    return { x: home.root.position.x + free.x, z: home.root.position.z + free.z, y: home.root.position.y + home.floorTop, yaw: Math.atan2(cx - free.x, cz - free.z) + Math.PI };
  };
  const updateVisitor = () => {
    if (!home || !layout) return;
    if (visitor.day !== clock.day) {
      visitor.day = clock.day;
      visitor.greeted = false;
      const candidates = data.npcs
        .filter((n) => !routines.has(n.id))
        .map((n) => ({ id: n.id, colors: n.colors, hearts: friendship.level(n.id) }));
      const next = pickVisitor(clock.day, furnitureColors(), candidates, visitorRules);
      if (next !== visitor.id) {
        visitor.rig?.dispose();
        if (visitor.id) placed.npcs.delete(visitor.id);
        visitor.rig = null;
        visitor.id = next;
      }
    }
    const here = !!visitor.id && visiting(clock.hour, visitorRules);
    if (here && !visitor.rig && !visitor.loading && visitor.id) {
      const npc = npcById.get(visitor.id);
      if (!npc) return;
      visitor.loading = true;
      const id = visitor.id;
      void (async () => {
        try {
          const rig = CharacterRig.instantiate(await loader.model(npc.model), `visitor-${id}`, await toonForModel(loader, materials, npc.model));
          if (visitor.id !== id) return rig.dispose();
          rig.root.parent = placed.root;
          rig.play('idle');
          visitor.rig = rig;
          placed.npcs.set(id, rig);
          gameplay.addNpc(id, npc.name, 0, 0);
          if (!visitor.circle) {
            visitor.circle = { x: 0, z: 0, radius: 0.45, top: 1.2 };
            circles.push(visitor.circle);
          }
        } catch {
          state.missing.push(npc.model);
        } finally {
          visitor.loading = false;
        }
      })();
      return;
    }
    if (!visitor.rig || !visitor.id) return;
    const spot = here ? (decor.active ? insideSpot() : doorSpot()) : null;
    visitor.rig.root.setEnabled(!!spot);
    if (!spot) {
      gameplay.moveNpc(visitor.id, 0, 0, false);
      if (visitor.circle) visitor.circle.radius = 0;
      return;
    }
    const talking = dialogue.isOpen && dialogue.current === visitor.id;
    visitor.rig.root.position.set(spot.x, spot.y, spot.z);
    if (!talking) {
      visitor.rig.root.rotationQuaternion = null;
      visitor.rig.root.rotation.y = spot.yaw;
    }
    gameplay.moveNpc(visitor.id, spot.x, spot.z, !decor.active);
    if (visitor.circle) Object.assign(visitor.circle, { x: spot.x, z: spot.z, radius: decor.active ? 0 : 0.45 });
    if (!visitor.greeted && !decor.active && Math.hypot(player.state.pos.x - spot.x, player.state.pos.z - spot.z) < 14) {
      visitor.greeted = true;
      notice('visitor', t('visitor.came', { name: npcById.get(visitor.id)?.name ?? visitor.id }));
    }
  };

  // Seasons: grass, land plants, weather odds and drifting petals, leaves or snow follow the saved day.
  const seasonRules = data.gameplay.seasons;
  let season: Season | null = null;
  const applySeason = (next: Season, announce: boolean) => {
    if (next === season) return;
    const first = season === null;
    season = next;
    refreshSpecies(next);
    const look = seasonRules.looks[next];
    const tint = Color3.FromHexString(look.grass);
    for (const tm of [terrain.material, ...impostorTerrains]) tintTerrain(tm, ['grass'], tint, look.amount);
    floraLand.setColor3('seasonTint', tint);
    floraLand.setFloat('seasonAmount', look.amount);
    weather.scale = look.weather;
    sky.setSeason(look.drift, look.snow);
    if (announce && !first) notice('season', t('season.new', { season: t(`season.${next}`) }));
  };
  const forcedSeason = params.get('season');
  const currentSeason = (): Season => (forcedSeason && (SEASONS as readonly string[]).includes(forcedSeason) ? (forcedSeason as Season) : seasonOf(clock.day, seasonRules.daysPerSeason));
  applySeason(currentSeason(), false);
  const updateLife = (dt: number) => {
    updateRoutines(dt);
    updateVisitor();
    applySeason(currentSeason(), true);
  };
  state.life = () => ({
    season: season!,
    visitor: visitor.id,
    visitorShown: !!visitor.rig?.root.isEnabled(),
    snowing: sky.snowing,
    walkable: (x: number, z: number) => walkable(x, z),
    talking: dialogue.isOpen ? dialogue.current : null,
    npcs: [...routines].map(([id, r]) => ({ id, x: r.x, z: r.z, moving: r.moving, home: r.home })),
  });
  state.setDay = (d: number) => {
    clock.day = d;
  };
  // Encounter triggers (zones/*.json > triggers, events.json): once per save, start the quest and play the dialogue.
  const encounters = new Map(data.events.map((e) => [e.id, e]));
  const checkTriggers = () => {
    if (dialogue.isOpen || player.state.mode !== 'ground') return;
    // The lesson comes first: friends wait for its last step ("say hello") before they speak up.
    if (tutoOn && tuto?.step !== 'talk') return;
    const p = player.state.pos;
    for (const tr of zone.triggers) {
      if (Math.hypot(p.x - tr.position[0], p.z - tr.position[2]) > tr.radius || quests.state.seen.includes(tr.event)) continue;
      const ev = encounters.get(tr.event);
      if (!ev) continue;
      quests.markSeen(tr.event);
      const line = data.dialogues[getLang()].find((d) => d.id === ev.dialogue) ?? data.dialogues.fr.find((d) => d.id === ev.dialogue);
      if (quests.start(ev.quest)) {
        audio.play(social.questSound, 0.6);
        notice('quest', t('quest.new', { quest: t(`quest.${ev.quest}`) }), quests.get(ev.quest).item);
        bus.emit('quest:started', { quest: ev.quest });
      }
      if (line) talkTo(line.speaker, line.text);
    }
  };
  const updateTracker = () =>
    tracker.set(quests.state.active.map((id) => {
      const q = quests.get(id);
      const { have, need } = quests.progress(id, questCtx());
      const name = t(`quest.${id}`);
      if (q.kind === 'meet') {
        const who = have >= need ? q.giver : (q.target ?? q.giver);
        const icon = npcById.get(who)?.icon;
        return { quest: id, icon: icon && manifest.has(icon) ? manifest.get(icon).url : null, text: t(have >= need ? 'quest.trackerBack' : 'quest.trackerMeet', { quest: name, name: nameOf(who) }), have, need };
      }
      const icon = q.item ? itemMap.get(q.item)?.icon : undefined;
      return { quest: id, icon: icon && manifest.has(icon) ? manifest.get(icon).url : null, text: name, have, need };
    }).concat(openRequests().map((r) => {
      const icon = itemMap.get(r.item)?.icon;
      return { quest: `request:${r.npc}`, icon: icon && manifest.has(icon) ? manifest.get(icon).url : null, text: `→ ${nameOf(r.npc)}`, have: Math.min(inv.count(r.item), r.count), need: r.count };
    })));

  const nowHours = () => clock.day * 24 + clock.hour;
  const showOutcome = (o: Outcome | null) => {
    if (!o) return;
    switch (o.type) {
      case 'got': {
        const y = field.heightAt(o.at.x, o.at.z) + (o.effect === 'shake' ? 2.5 : 0.2);
        bursts.emit(o.effect, o.at.x, y, o.at.z);
        player.act(o.effect === 'pickup' ? 'pickup' : 'swing');
        if (o.effect === 'pickup') audio.play(data.gameplay.pickups.sound);
        else audio.play(data.gameplay.pickups.sound, 0.7);
        notice('got', t('toast.got', { count: o.count, item: t(`item.${o.item}`) }), o.item);
        bus.emit('item:collected', { item: o.item, count: o.count, source: o.effect });
        break;
      }
      case 'full':
        audio.play(sfx.fail);
        notice('full', t('inventory.full'));
        break;
      case 'nothing':
      case 'again':
        notice(o.type === 'again' ? 'later' : 'empty', t(o.type === 'again' ? 'tool.again' : 'tool.nothing'));
        break;
      case 'soon':
        notice('later', t('tool.soon'), o.tool);
        break;
      case 'glider':
        notice('how', t('tool.glider'), 'tool-leaf-glider');
        break;
      case 'station':
        audio.play(sfx.menuOpen);
        crafting.open(o.recipes);
        break;
      case 'npc':
        bus.emit('npc:talk', { npc: o.npc });
        break;
      case 'cast':
        if (!line.cast()) break;
        player.act('swing');
        bobber.position.set(o.at.x, waterLevel, o.at.z);
        bobber.setEnabled(true);
        audio.play(data.gameplay.fishing.sounds.cast);
        notice('how', t('fish.cast'), 'tool-rod');
        break;
      case 'home':
        enterDecor();
        break;
      case 'travel':
        audio.play(sfx.menuOpen);
        travelUi.open(travelRules.order, zone.id);
        break;
      case 'ride':
        openRide(o.ride);
        break;
      case 'watered':
        audio.play(data.gameplay.tools[o.tool]?.sound ?? sfx.equip);
        player.act('swing');
        bursts.emit('pickup', o.at.x, field.heightAt(o.at.x, o.at.z) + 0.4, o.at.z, 14);
        notice('watered', t(o.regrown ? 'tool.watered' : 'tool.wateredFresh'), o.tool);
        state.events.push(`watered:${o.regrown}`);
        break;
      case 'net':
        audio.play(data.gameplay.tools['tool-net']?.sound ?? sfx.equip);
        player.act('swing');
        swingNet();
        break;
    }
  };
  hud.setZone(`zoneName.${zone.id}`);

  // ----- 0.17: round shadows, tap to walk, a ball to kick -----
  const shadows = new BlobShadows(scene, ground);
  const playerShadow = shadows.create('player');
  const npcShadows = new Map<string, ReturnType<BlobShadows['create']>>();
  const updateShadows = () => {
    const ps = player.state;
    const wet = ps.mode === 'swim' || ps.mode === 'dive' || ground(ps.pos.x, ps.pos.z) < waterLevel - 0.05;
    shadows.place(playerShadow, ps.pos.x, ps.pos.y, ps.pos.z, 1.2, !wet && !decor.active);
    for (const [id, rig] of placed.npcs) {
      let sh = npcShadows.get(id);
      if (!sh) npcShadows.set(id, (sh = shadows.create(id)));
      const n = rig.root.position;
      shadows.place(sh, n.x, n.y, n.z, 1.15, rig.root.isEnabled() && !decor.active && ground(n.x, n.z) > waterLevel - 0.05);
    }
    for (const [id, sh] of npcShadows) if (!placed.npcs.has(id)) sh.setEnabled(false);
  };
  let goal: TapGoal | null = null;
  const marker = CreateTorus('tap-marker', { diameter: 0.75, thickness: 0.07, tessellation: 24 }, scene);
  marker.material = Object.assign(new StandardMaterial('tap-marker', scene), { emissiveColor: Color3.FromHexString(data.palette.cream ?? '#fff8eb'), disableLighting: true, alpha: 0.85 });
  marker.isPickable = false;
  marker.setEnabled(false);
  const clearGoal = () => {
    goal = null;
    marker.setEnabled(false);
  };
  const panelOpen = () =>
    restCard.isOpen || dialogue.isOpen || bag.isOpen || crafting.isOpen || panel.isOpen || wardrobe.isOpen || albumUi.isOpen || shop.isOpen || travelUi.isOpen || cookingUi.isOpen || savesUi.isOpen || gate.isOpen || ridePanel.isOpen;
  const setGoal = (x: number, z: number, plain = false) => {
    const tg = plain ? null : tappedTarget(gameplay.allTargets(), x, z, 1.1);
    goal = tg ? createGoal(tg.x, tg.z, tg.id, tg.radius + data.gameplay.interaction.radius * 0.7) : createGoal(x, z, null, 0.35);
    marker.position.set(goal.x, Math.max(ground(goal.x, goal.z), waterLevel) + 0.1, goal.z);
    marker.setEnabled(true);
    impact('light');
  };
  const tapAt = (clientX: number, clientY: number) => {
    if (!settings.tapToMove || decor.active || panelOpen() || !input.enabled) return;
    const rect = canvas.getBoundingClientRect();
    const ray = scene.createPickingRay(clientX - rect.left, clientY - rect.top, null, camera);
    const hit = rayToSurface(ray.origin, ray.direction, (x, z) => Math.max(ground(x, z), waterLevel));
    if (hit) setGoal(hit.x, hit.z);
  };
  touch.onTap = tapAt;
  state.tap = tapAt;
  state.tapGoal = setGoal;
  state.goal = () => (goal ? { x: goal.x, z: goal.z, target: goal.target } : null);
  state.shadows = () => [playerShadow, ...npcShadows.values()].filter((sh) => sh.isEnabled()).length;
  state.gesture = () => player.acting;
  state.camera = () => ({ yaw: orbit.yaw, pitch: orbit.pitch });
  // The ball: on dry land near where the game starts on this island.
  const toyRules = data.gameplay.toys.ball;
  let ball: Ball | null = null;
  let ballMesh: ReturnType<typeof createBallMesh> | null = null;
  let ballShadow: ReturnType<BlobShadows['create']> | null = null;
  for (const [ox, oz] of [[2.5, 1], [-2.5, 1], [1, 3.5], [1, -3], [4, 4], [-4, -4]] as const) {
    const bx = sx + ox;
    const bz = sz + oz;
    if (ground(bx, bz) < waterLevel + 0.3 || boxes.some((b) => bx > b.minX - 0.5 && bx < b.maxX + 0.5 && bz > b.minZ - 0.5 && bz < b.maxZ + 0.5)) continue;
    ball = { x: bx, y: ground(bx, bz) + BALL_RULES.radius, z: bz, vx: 0, vy: 0, vz: 0, roll: 0, heading: 0 };
    ballMesh = createBallMesh(scene, vertexToon, BALL_RULES.radius, toyRules.colors.map(pal));
    ballShadow = shadows.create('ball');
    break;
  }
  const ballWorld = { ground, waterLevel, half: zone.terrainMeters.width / 2 - 1 };
  // 0.19: the daily surprise, a wrapped present somewhere new on each island every day.
  const surpriseRules = data.story.surprise;
  const giftMesh = createGiftBox(scene, vertexToon, 0.5, pal(surpriseRules.colors[0]), pal(surpriseRules.colors[1]));
  giftMesh.setEnabled(false);
  const giftShadow = shadows.create('surprise');
  let surprise: { x: number; y: number; z: number } | null = null;
  let surpriseFull = 0;
  const placeSurprise = () => {
    surprise = null;
    giftMesh.setEnabled(false);
    if (dailyDone(quests.state.seen, `surprise:${zone.id}`, clock.day)) return;
    const half = zone.terrainMeters.width / 2 - 4;
    const spot = surpriseSpot(clock.day, data.engine.weather.seed + travelRules.order.indexOf(zone.id) * 17, { x: sx, z: sz }, (x, z) =>
      Math.abs(x) < half && Math.abs(z) < half && ground(x, z) > waterLevel + 0.4 && Math.abs(ground(x + 0.6, z) - ground(x - 0.6, z)) < 0.5 && Math.abs(ground(x, z + 0.6) - ground(x, z - 0.6)) < 0.5 &&
      !boxes.some((b) => x > b.minX - 1 && x < b.maxX + 1 && z > b.minZ - 1 && z < b.maxZ + 1));
    if (!spot) return;
    surprise = { x: spot.x, y: ground(spot.x, spot.z), z: spot.z };
    giftMesh.setEnabled(true);
  };
  const updateSurprise = (dt: number, seconds: number) => {
    shadows.place(giftShadow, surprise?.x ?? 0, surprise?.y ?? 0, surprise?.z ?? 0, 0.8, !!surprise && !decor.active);
    if (!surprise) return;
    giftMesh.position.set(surprise.x, surprise.y + 0.45 + Math.sin(seconds * 2.4) * 0.08, surprise.z);
    giftMesh.rotation.y += dt * 1.2;
    surpriseFull = Math.max(0, surpriseFull - dt);
    const ps = player.state;
    if (ps.mode !== 'ground' || Math.hypot(ps.pos.x - surprise.x, ps.pos.z - surprise.z) > 1.1 || Math.abs(ps.pos.y - surprise.y) > 1.5) return;
    const item = pickPrize(surpriseRules.items, prizeRandom());
    if (!inv.add(item, 1)) {
      if (surpriseFull <= 0) notice('full', t('inventory.full'));
      surpriseFull = 4;
      return;
    }
    markDaily(quests.state.seen, `surprise:${zone.id}`, clock.day);
    audio.play(social.giftSound);
    player.act('cheer');
    bursts.emit('pickup', surprise.x, surprise.y + 0.8, surprise.z, 26);
    notice('gift', t('surprise.found', { item: t(`item.${item}`) }), item);
    quests.markSeen('did:surprise');
    bus.emit('item:collected', { item, count: 1, source: 'surprise' });
    state.events.push(`surprise:${item}`);
    surprise = null;
    giftMesh.setEnabled(false);
  };
  let dayShown = -1;
  /** Things that change with the day: the surprise moves, a festival is announced once. */
  const checkDay = () => {
    if (clock.day === dayShown) return;
    dayShown = clock.day;
    placeSurprise();
    if (festival() && !dailyDone(quests.state.seen, 'festival', clock.day)) {
      markDaily(quests.state.seen, 'festival', clock.day);
      notice('party', t(`festival.${currentSeason()}`));
    }
  };
  state.surprise = () => (surprise ? { x: surprise.x, z: surprise.z } : null);
  const updateBall = (dt: number) => {
    if (!ball || !ballMesh) return;
    const ps = player.state;
    for (const ev of stepBall(ball, dt, ballWorld, { x: ps.pos.x, y: ps.pos.y, z: ps.pos.z, speed: Math.hypot(ps.vel.x, ps.vel.z) })) {
      // The ball keeps bouncing on its own: only the kick is felt.
      audio.play(toyRules.sounds[ev], ev === 'bounce' ? 0.5 : 0.9, 1, ev === 'kick');
      if (ev === 'kick') {
        state.events.push('ball:kick');
        quests.markSeen('did:ball');
      }
    }
    syncBall(ballMesh, ball);
    if (ballShadow) shadows.place(ballShadow, ball.x, ball.y - BALL_RULES.radius, ball.z, 0.7, ground(ball.x, ball.z) > waterLevel);
  };
  state.ball = () => (ball ? { x: ball.x, y: ball.y, z: ball.z, speed: Math.hypot(ball.vx, ball.vy, ball.vz) } : null);
  let lookIdle = 0;

  // ----- 1.1: title screen, narrator, first-minute lesson, "it is here" arrow -----
  const title = new TitleScreen(uiHost);
  // The narrator reads one line at a time and never over an NPC line (core/narrator.ts).
  const narrator = new Narrator(
    data.notices.narration,
    (line) => speech.speak('narrator', line, getLang(), false),
    () => (speech.enabled = settings.readDialogues) && !dialogue.isOpen,
  );
  /** Reads a short text aloud with the narrator's voice. */
  const narrate = (text: string, repeatAfter?: number) => void narrator.say(speakable(text.replace(/\s*·\s*/g, ', ')), repeatAfter);
  state.narration = () => speech.lastNarration;
  const noticeLog: NoticeKind[] = [];
  let noticeSounds = 0;
  /**
   * A message for a child who does not read yet: a picture, the narrator's voice, and a sound when
   * the action made none. The words on screen are for the grown-up. `say` replaces the words read
   * aloud (null: nothing is read); `picture` replaces the picture of the kind.
   */
  const notice = (kind: NoticeKind, text: string, item?: string, opts: { say?: string | null; picture?: string } = {}): void => {
    const rule = data.notices.kinds[kind]!;
    itemsHud.toast(text, item, opts.picture ?? rule.picture, data.notices.toast.seconds, data.notices.toast.max);
    const say = opts.say === undefined ? (rule.say ? text : null) : opts.say;
    if (say) narrate(say, rule.repeatAfter);
    const moment = rule.feel as FeelMoment | undefined;
    // Its own small sound, unless what the child just did makes one (a catch, a gift chime): checked
    // once the caller is done, because that sound is often asked right after the message.
    if (moment)
      window.setTimeout(() => {
        if (performance.now() - audio.heardAt <= data.notices.quiet * 1000) return;
        feel(moment);
        noticeSounds++;
      }, 0);
    noticeLog.push(kind);
    if (noticeLog.length > 30) noticeLog.shift();
  };
  state.notices = () => ({ kinds: noticeLog.slice(), reading: narrator.reading, waiting: narrator.pending.slice(), sounds: noticeSounds });
  tracker.onRead = (text) => narrate(text, 0);
  const saidItems = new Set<string>();
  bus.on('item:collected', (e) => {
    // The name of each new thing is said once per session: words to learn, nothing to read.
    if (saidItems.has(e.item)) return;
    saidItems.add(e.item);
    narrate(t(`item.${e.item}`));
  });
  /** A point of the world in CSS pixels, or null when it is off screen or behind the camera. */
  const toScreen = (x: number, y: number, z: number): { x: number; y: number } | null => {
    const w = engine.getRenderWidth();
    const h = engine.getRenderHeight();
    const p = Vector3.Project(new Vector3(x, y, z), Matrix.IdentityReadOnly, scene.getTransformMatrix(), camera.viewport.toGlobal(w, h));
    if (p.z < 0 || p.z > 1) return null;
    const rect = canvas.getBoundingClientRect();
    const px = rect.left + (p.x / w) * rect.width;
    const py = rect.top + (p.y / h) * rect.height;
    if (px < rect.left + 30 || px > rect.right - 30 || py < rect.top + 70 || py > rect.bottom - 90) return null;
    return { x: px, y: py };
  };
  const guide = new GuideArrow(scene, vertexToon, pal('butter'), pal('candy'));
  const tutoUi = new TutorialUi(uiHost, TUTORIAL_STEPS.length);
  // A game started before the lesson existed has nothing left to learn.
  if (!quests.state.seen.includes('tutorial:on')) {
    if (saved) for (const st of TUTORIAL_STEPS) quests.markSeen(tutorialFlag(st));
    quests.markSeen('tutorial:on');
  }
  let tutoOn = tutorialStep(quests.state.seen) !== null;
  let tuto: { step: TutorialStep; spot: { x: number; z: number } | null; picked: boolean; talked: boolean } | null = null;
  let tutoWait = 0.8;
  bus.on('item:collected', () => tuto && (tuto.picked = true));
  bus.on('npc:talk', () => tuto && (tuto.talked = true));
  const nearestTarget = (kind: 'pickup' | 'npc') => {
    const ps = player.state.pos;
    let best: { x: number; z: number } | null = null;
    let bestD = Infinity;
    for (const tg of gameplay.allTargets()) {
      if (!tg.enabled || tg.kind !== kind) continue;
      const d = Math.hypot(tg.x - ps.x, tg.z - ps.z);
      if (d < bestD) [best, bestD] = [tg, d];
    }
    return best;
  };
  const edge = zone.terrainMeters.width / 2 - 3;
  const tutoFree = (x: number, z: number) =>
    Math.abs(x) < edge && Math.abs(z) < edge && ground(x, z) > waterLevel + 0.3 && !boxes.some((b) => x > b.minX - 0.7 && x < b.maxX + 0.7 && z > b.minZ - 0.7 && z < b.maxZ + 0.7);
  const beginStep = () => {
    const step = tutorialStep(quests.state.seen);
    tutoUi.setStep(step, step ? TUTORIAL_STEPS.indexOf(step) : 0);
    if (!step) {
      tutoOn = false;
      tuto = null;
      return;
    }
    tuto = { step, spot: null, picked: false, talked: false };
    narrate(t(`tutorial.${step}`));
    state.events.push(`tutorial:${step}`);
  };
  const endTutorial = () => {
    for (const st of TUTORIAL_STEPS) quests.markSeen(tutorialFlag(st));
    for (const h of HINTS) quests.markSeen(hintFlag(h));
    tutoOn = false;
    tuto = null;
    tutoUi.setStep(null, 0);
    guide.place(null);
  };
  const updateTutorial = (dt: number) => {
    if (!tutoOn || title.isOpen) return;
    if (!tuto) {
      tutoWait -= dt;
      if (tutoWait <= 0) beginStep();
      return;
    }
    const ps = player.state.pos;
    let at: { x: number; z: number; above: number } | null = null;
    if (tuto.step === 'move') {
      // Straight ahead of the view, so the spot is on screen from the start.
      tuto.spot ??= walkSpot(ps, { x: ps.x + Math.sin(orbit.yaw) * 20, z: ps.z + Math.cos(orbit.yaw) * 20 }, 5, tutoFree);
      if (tuto.spot) at = { ...tuto.spot, above: 0.5 };
    } else {
      const tg = nearestTarget(tuto.step === 'pick' ? 'pickup' : 'npc');
      if (tg) at = { x: tg.x, z: tg.z, above: tuto.step === 'pick' ? 0.9 : 2 };
      if (tuto.step === 'talk' && dialogue.isOpen) tuto.talked = true;
    }
    // Nothing to show on this island (no friend here): the step is not held against the child.
    const done = !at || stepDone(tuto.step, { toSpot: Math.hypot(at.x - ps.x, at.z - ps.z), picked: tuto.picked, talked: tuto.talked });
    if (!done && at) {
      const y = Math.max(ground(at.x, at.z), waterLevel);
      guide.place({ x: at.x, y, z: at.z }, at.above);
      const on = toScreen(at.x, y + 0.25, at.z);
      tutoUi.point(goal || panelOpen() || !input.enabled ? null : on);
      // Out of view: the camera turns towards it by itself (a small child does not look around).
      if (!on && lookIdle > 0.6 && !goal) orbit.yaw = recenterYaw(orbit.yaw, Math.atan2(at.x - ps.x, at.z - ps.z), dt);
      return;
    }
    quests.markSeen(tutorialFlag(tuto.step));
    state.events.push(`tutorial:${tuto.step}:done`);
    const last = tutorialStep(quests.state.seen) === null;
    if (at) {
      tutoUi.bravo(last ? '🎉' : '⭐');
      audio.play(social.questSound, 0.8);
      bursts.emit('pickup', ps.x, ps.y + 1.3, ps.z, 22);
      narrate(t(last ? 'tutorial.done' : 'tutorial.bravo'));
    }
    guide.place(null);
    tutoUi.point(null);
    tuto = null;
    tutoWait = at ? 1.6 : 0;
    saveSoon();
  };
  state.tutorial = () => ({ on: tutoOn, step: tuto?.step ?? null, spot: tuto?.spot ?? null });
  state.endTutorial = endTutorial;
  // ----- 1.8: first-time help. After the lesson, one button the child has not tried yet is shown at a time -----
  const coach = new Coach(data.notices.hints);
  const HINT_TARGET: Record<HintId, string> = {
    jump: '.lw-bubble[data-action=jump]',
    glide: '.lw-bubble[data-action=jump]',
    use: '.lw-bubble[data-action=useTool]',
    swim: '.lw-bubble[data-action=dive]',
    tool: '.lw-hotbar .lw-slot',
    bag: '.lw-hotbar .lw-bag',
  };
  const hintSpot = (id: HintId) => {
    const r = uiHost.querySelector<HTMLElement>(HINT_TARGET[id])?.getBoundingClientRect();
    return r && r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
  };
  const coachFacts = (): CoachFacts => {
    const mode = player.state.mode;
    return {
      // Buttons are only shown on a touch screen; nothing else may be asking for the child's attention.
      calm: touch.visible && !tutoOn && !title.isOpen && !panelOpen() && input.enabled && !riding && !line.active && !decor.active && !party?.game,
      onGround: mode === 'ground',
      inWater: mode === 'swim' || mode === 'dive',
      hasTools: hotbarTools().length > 0,
      toolInHand: !!inv.state.equipped,
      bagItems: inv.state.slots.filter((sl) => sl && itemMap.get(sl.item)?.kind !== 'tool').length,
      canGlide: !!env.canGlide,
    };
  };
  /** The child did the thing, with or without the hint: it is never shown again. */
  const learned = (id: HintId) => {
    if (!quests.markSeen(hintFlag(id))) return;
    state.events.push(`hint:${id}:done`);
    if (coach.did(id)) {
      tutoUi.point(null);
      tutoUi.bravo('⭐');
      feel('hintDone');
      narrate(t('tutorial.bravo'));
    }
    saveSoon();
  };
  let coachTick = 0;
  const updateCoach = (dt: number) => {
    coachTick += dt;
    if (coachTick < 0.25) return;
    const seen = quests.state.seen;
    const change = coach.update(coachTick, seen, coachFacts());
    coachTick = 0;
    if (change.hide) {
      tutoUi.point(null);
      if (change.offered) {
        quests.markSeen(`${hintFlag(change.hide)}#${hintTries(seen, change.hide) + 1}`);
        saveSoon();
      }
    }
    if (change.show) {
      notice('how', t(`coach.${change.show}`), undefined, { picture: '👆' });
      state.events.push(`hint:${change.show}`);
    }
    if (coach.current) tutoUi.point(hintSpot(coach.current));
  };
  state.hints = {
    state: () => ({ current: coach.current, done: HINTS.filter((h) => quests.state.seen.includes(hintFlag(h))), hand: !!uiHost.querySelector('.lw-tuto-hand:not([hidden])') }),
    restart: () => {
      const seen = quests.state.seen;
      for (let i = seen.length - 1; i >= 0; i--) if (seen[i]!.startsWith('hint:')) seen.splice(i, 1);
      tutoUi.point(null);
      coach.restart();
      coachTick = 1;
    },
  };
  // After the lesson the arrow shows who to go and see: a quest to hand in, a message to carry, a new request.
  let guideNpc: string | null = null;
  let guideCheck = 0;
  const questGuide = (): string | null => {
    for (const id of quests.state.active) {
      const q = quests.get(id);
      const { have, need } = quests.progress(id, questCtx());
      const who = have >= need ? q.giver : q.kind === 'meet' ? (q.target ?? q.giver) : null;
      if (who && placed.npcs.get(who)?.root.isEnabled()) return who;
    }
    for (const [id, rig] of placed.npcs) if (rig.root.isEnabled() && quests.offer(id)) return id;
    for (const r of openRequests()) if (inv.has(r.item, r.count) && placed.npcs.get(r.npc)?.root.isEnabled()) return r.npc;
    // Festival island: Pibou's stand, as long as a game has not been won today.
    if (party && !party.game && placed.npcs.has('pibou') && PARTY_GAMES.some((g) => !dailyDone(quests.state.seen, `party:${g}`, clock.day))) return 'pibou';
    return null;
  };
  const updateGuide = (dt: number, seconds: number) => {
    updateTutorial(dt);
    if (!tutoOn) {
      guideCheck -= dt;
      if (guideCheck <= 0) {
        guideCheck = 0.5;
        guideNpc = questGuide();
      }
      const rig = guideNpc && !dialogue.isOpen && !decor.active && !title.isOpen ? placed.npcs.get(guideNpc) : null;
      guide.place(rig ? { x: rig.root.position.x, y: rig.root.position.y, z: rig.root.position.z } : null, 2);
    }
    guide.spin(seconds);
  };
  state.guide = () => (guide.shown ? { x: guide.mesh.position.x, z: guide.mesh.position.z, npc: tutoOn ? null : guideNpc } : null);

  // ----- 1.2: toys with no goal (singing stones, bouncy mushroom) and photo mode -----
  const padRules = data.gameplay.toys;
  const stonePads: Pad[] = [];
  const stoneMeshes: Mesh[] = [];
  let mushroom: (Pad & { mesh: Mesh; squash: number }) | null = null;
  const flat = (x: number, z: number, r: number) =>
    [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([ox, oz]) => tutoFree(x + ox!, z + oz!) && Math.abs(ground(x + ox!, z + oz!) - ground(x, z)) < 0.45);
  const toySpots = [[6, -2], [-6, -2], [0, 7], [7, 5], [-7, 5], [0, -8], [9, 0], [-9, 0], [10, 8], [-10, 8], [4, -10], [-4, 11]] as const;
  for (const [ox, oz] of zone.id === 'festival' ? [] : toySpots) {
    const arc = stoneArc({ x: sx + ox, z: sz + oz }, padRules.stones.count, padRules.stones.spacing, Math.atan2(ox, oz));
    if (!arc.every((s) => flat(s.x, s.z, padRules.stones.radius))) continue;
    arc.forEach((s, i) => {
      const mesh = createStone(scene, vertexToon, padRules.stones.radius, pal(padRules.stones.colors[i % padRules.stones.colors.length]!), pal(padRules.stones.rim));
      mesh.position.set(s.x, ground(s.x, s.z), s.z);
      stonePads.push({ x: s.x, z: s.z, radius: padRules.stones.radius });
      stoneMeshes.push(mesh);
    });
    break;
  }
  for (const [ox, oz] of zone.id === 'festival' ? [] : [...toySpots].reverse()) {
    const mx = sx + ox;
    const mz = sz + oz;
    if (!flat(mx, mz, padRules.mushroom.radius + 0.6) || stonePads.some((s) => Math.hypot(s.x - mx, s.z - mz) < 3.5)) continue;
    const mesh = createMushroom(scene, vertexToon, padRules.mushroom.radius, pal(padRules.mushroom.colors.cap), pal(padRules.mushroom.colors.dots), pal(padRules.mushroom.colors.stem));
    mesh.position.set(mx, ground(mx, mz), mz);
    mushroom = { x: mx, z: mz, radius: padRules.mushroom.radius, mesh, squash: 0 };
    break;
  }
  let lastStone = -1;
  let bounceNext = 0;
  const stonesSung = new Set<number>();
  const stonePulse: number[] = stonePads.map(() => 0);
  const updatePads = (dt: number) => {
    const ps = player.state;
    const grounded = ps.mode === 'ground' && !riding;
    const step = stepOn(lastStone, padUnder(stonePads, ps.pos, grounded));
    lastStone = step.last;
    if (step.play >= 0) {
      audio.play(padRules.stones.sound, 0.9, STONE_RATES[step.play % STONE_RATES.length]);
      stonePulse[step.play] = 1;
      const st = stonePads[step.play]!;
      bursts.emit('pickup', st.x, ground(st.x, st.z) + 0.4, st.z, 6);
      state.events.push(`stone:${step.play}`);
      stonesSung.add(step.play);
      if (stonesSung.size === stonePads.length) quests.markSeen('did:stones');
    }
    stoneMeshes.forEach((m, i) => {
      stonePulse[i] = Math.max(0, stonePulse[i]! - dt * 3);
      m.scaling.y = 1 - stonePulse[i] * 0.45;
      const w = 1 + stonePulse[i] * 0.12;
      m.scaling.x = m.scaling.z = w;
    });
    if (mushroom) {
      if (padUnder([mushroom], ps.pos, grounded) === 0) {
        bounceNext = padRules.mushroom.jump;
        mushroom.squash = 1;
        audio.play(padRules.mushroom.sound, 0.9, 0.75);
        state.events.push('mushroom:bounce');
        quests.markSeen('did:mushroom');
      }
      mushroom.squash = Math.max(0, mushroom.squash - dt * 2.5);
      // Squashed flat, then a wobble back up.
      mushroom.mesh.scaling.y = 1 - Math.sin(mushroom.squash * Math.PI) * 0.35 * mushroom.squash;
    }
  };
  state.toys = () => ({ stones: stonePads.map((s) => ({ x: s.x, z: s.z })), mushroom: mushroom ? { x: mushroom.x, y: ground(mushroom.x, mushroom.z), z: mushroom.z } : null });

  const photos = new PhotoStore(preferencesStore, `layjou.photos.${saves.slot}`);
  void photos.load();
  const photoUi = new PhotoMode(uiHost);
  const photoCanvas = document.createElement('canvas');
  let photoWanted = false;
  let photoYaw = 0;
  let poseIndex = 0;
  const openPhoto = () => {
    if (photoUi.isOpen || panelOpen() || decor.active || riding || title.isOpen || player.state.mode !== 'ground') return;
    clearGoal();
    photoYaw = orbit.yaw;
    // The character turns to the camera: a portrait, not a back.
    orbit.yaw = player.state.yaw + Math.PI;
    input.enabled = false;
    document.exitPointerLock?.();
    photoUi.open();
    audio.play(sfx.menuOpen);
    state.events.push('photo:open');
  };
  const closePhoto = () => {
    if (!photoUi.isOpen) return;
    photoUi.close();
    orbit.yaw = photoYaw;
    input.enabled = true;
    audio.play(sfx.menuClose);
  };
  photoUi.onClose = closePhoto;
  photoUi.onPose = () => {
    const poses = padRules.photo.poses;
    player.act(poses[poseIndex++ % poses.length]!);
  };
  photoUi.onShoot = () => (photoWanted = true);
  hud.photoButton.addEventListener('pointerdown', (e) => e.stopPropagation());
  hud.photoButton.addEventListener('click', (e) => {
    e.stopPropagation();
    openPhoto();
  });
  const takePhoto = () => {
    const src = composePhoto(canvas, photoUi.frame, photoCanvas);
    photoUi.flash(src);
    audio.play(padRules.photo.sound);
    if (!src) return;
    void photos.add({ src, zone: zone.id, day: clock.day });
    quests.markSeen('did:photo');
    state.events.push('photo:taken');
  };
  albumUi.photos = () => photos.list;
  albumUi.onRead = (text) => narrate(text, 0);
  state.photos = () => photos.list.length;

  // ----- 1.4: the festival island. Pibou keeps the stand, ten guests play four party games -----
  const partyRules = data.story.party;
  const partyMenu = new PartyMenu(uiHost, data.ui, manifest, input);
  const partyHud = new PartyHud(uiHost);
  let party: PartyIsland | null = null;
  const guestShadows: Array<{ rig: CharacterRig; shadow: ReturnType<BlobShadows['create']> }> = [];
  const guestCircles: Array<{ circle: CircleCollider; radius: number }> = [];
  const wonToday = () => new Set(PARTY_GAMES.filter((g) => dailyDone(quests.state.seen, `party:${g}`, clock.day)));
  const partyWins = (g: PartyGame) => puzzleState.progress[`count:party:${g}`] ?? 0;
  const openParty = () => {
    if (!party || partyMenu.isOpen) return;
    faceEachOther('pibou');
    audio.play(npcById.get('pibou')?.sound ?? sfx.menuOpen);
    partyMenu.open(wonToday(), partyWins);
    narrate(t('party.pick'));
    state.events.push('party:menu');
  };
  const startParty = (game: PartyGame) => {
    if (!party) return;
    clearGoal();
    party.start(game);
    notice('party', t(`party.rule.${game}`), undefined, { picture: PARTY_EMOJI[game] });
  };
  partyMenu.onPick = startParty;
  partyMenu.onTalk = () => talkTo('pibou');
  partyMenu.onRead = (text) => narrate(text, 0);
  partyHud.onQuit = () => {
    party?.stop();
    audio.play(sfx.menuClose);
  };
  if (zone.id === 'festival' && guestPois.length) {
    const crate = (drink: Drink) => {
      const p = zone.pointsOfInterest.find((q) => q.id === `festival-${drink}-box`)?.position ?? [0, 0, 0];
      return { x: p[0], z: p[2] };
    };
    const kiosk = zone.pointsOfInterest.find((q) => q.id === 'festival-kiosk')?.position ?? [0, 0, -4];
    const guests: Array<{ id: string; rig: CharacterRig; home: { x: number; z: number } }> = [];
    await Promise.all(
      guestPois.map(async (p) => {
        try {
          const rig = CharacterRig.instantiate(await loader.model(p.model), p.id, await toonForModel(loader, materials, p.model));
          rig.root.parent = placed.root;
          guests.push({ id: p.id.slice(6), rig, home: { x: p.position[0], z: p.position[2] } });
          guestShadows.push({ rig, shadow: shadows.create(p.id) });
        } catch {
          state.missing.push(p.model);
        }
      }),
    );
    // The same order as the data, whatever finished loading first.
    guests.sort((a, b) => guestPois.findIndex((p) => p.id.slice(6) === a.id) - guestPois.findIndex((p) => p.id.slice(6) === b.id));
    // Guests are solid, like every other character: one circle each, moved with them every frame.
    for (const g of guests) {
      const c = circleFor(g.rig.root, data.engine.collision.radiusScale, data.engine.collision.minPropRadius) ?? { x: 0, z: 0, radius: data.engine.collision.minPropRadius, top: Number.POSITIVE_INFINITY };
      const circle = { x: g.home.x, z: g.home.z, radius: c.radius, top: Number.POSITIVE_INFINITY };
      guestCircles.push({ circle, radius: c.radius });
      circles.push(circle);
    }
    // Pibou stands behind the counter: the child talks to him across it.
    gameplay.moveNpc('pibou', kiosk[0], kiosk[2] + 0.95);
    party = new PartyIsland({
      scene,
      material: vertexToon,
      rules: partyRules,
      guests,
      crates: { berry: crate('berry'), mint: crate('mint'), citrus: crate('citrus') },
      stand: { x: kiosk[0], z: kiosk[2] },
      ground,
      free: tutoFree,
      color: pal,
      play: (sound, volume, rate, felt) => audio.play(sound, volume, rate, felt),
      burst: (kind, x, y, z, count) => bursts.emit(kind, x, y, z, count),
      onProgress: () => undefined,
      onEvent: (name) => state.events.push(name),
      onWin: (game) => {
        const ps = player.state.pos;
        const first = !dailyDone(quests.state.seen, `party:${game}`, clock.day);
        markDaily(quests.state.seen, `party:${game}`, clock.day);
        quests.markSeen(`won:${game}`);
        puzzleState.progress[`count:party:${game}`] = partyWins(game) + 1;
        player.act('cheer');
        tutoUi.bravo('🎉');
        bursts.emit('pickup', ps.x, ps.y + 1.6, ps.z, 40);
        bursts.emit('heart', ps.x, ps.y + 1.2, ps.z, 16);
        narrate(t('party.win'));
        // The first win of the day at each game has a prize; on a season festival, the season's treat too.
        const gifts = first ? [partyPrize(partyRules.prizes, game, clock.day)] : [];
        const fest = festival();
        if (fest && !quests.state.seen.includes(`festival:${fest}:party`)) {
          quests.state.seen.push(`festival:${fest}:party`);
          gifts.push(data.story.festivals[currentSeason()].item);
        }
        for (const item of gifts) {
          if (inv.add(item, 1)) notice('gift', t('toast.got', { count: 1, item: t(`item.${item}`) }), item, { say: t(`item.${item}`) });
          else notice('full', t('inventory.full'));
        }
        if (!gifts.length) notice('party', t('party.win'));
        saveSoon();
      },
    });
  }
  const updateParty = (dt: number, seconds: number) => {
    if (!party) return;
    const ps = player.state;
    party.update(dt, seconds, { x: ps.pos.x, y: ps.pos.y, z: ps.pos.z, grounded: ps.mode === 'ground' });
    const tray = party.game === 'drinks' ? { color: party.tray.drink ? pal(partyRules.colors[party.tray.drink]) : null, left: party.tray.left, size: partyRules.tray } : undefined;
    partyHud.set(decor.active ? null : party.game, party.done, party.total, tray);
    guestCircles.forEach((g, i) => {
      const body = party.guestBody(i);
      if (!body) return;
      g.circle.x = body.x;
      g.circle.z = body.z;
      // No radius = nothing to bump into (conga line).
      g.circle.radius = body.solid ? g.radius : 0;
    });
    for (const g of guestShadows) {
      const n = g.rig.root.position;
      shadows.place(g.shadow, n.x, ground(n.x, n.z), n.z, 1.05, ground(n.x, n.z) > waterLevel - 0.05);
    }
  };
  state.party = () => party?.snapshot() ?? null;
  state.guestCircles = () => guestCircles.map((g) => ({ ...g.circle }));
  state.ink = () => ({ outlined: ink.outlined, hulls: ink.hulls, parts: ink.parts.slice() });
  state.floodlights = () => (floodlights ? { power: [...floodlights.power], pools: floodlights.pools.map((p) => ({ x: p.x, z: p.z, strength: p.strength })), colliders: floodlights.colliders.length } : null);
  state.partyStart = (game) => startParty(game as PartyGame);
  state.partyCrates = () => (party ? Object.fromEntries((['berry', 'mint', 'citrus'] as const).map((k) => [k, zone.pointsOfInterest.find((q) => q.id === `festival-${k}-box`)!.position])) : null);

  await scene.whenReadyAsync();
  const loadMs = Math.round(performance.now() - t0);
  hud.hideLoading();
  // Arrived by bridge or swimming: the last frame of the previous island fades into this one.
  dropCrossing();
  if (resuming) feel('arrive');
  // Launch screen: on a real start only (not when the game reloads itself to change island).
  // Automated runs skip it unless they ask for it (?title).
  if (!resuming && (!navigator.webdriver || params.has('title'))) {
    input.enabled = false;
    void title.show().then(() => {
      input.enabled = true;
      audio.play(sfx.menuOpen);
      narrate(t(`zoneName.${zone.id}`));
    });
  }
  if (!coarse) hud.showHint('hint.keyboard');

  state.renderedOrigins = (model) => vegetation.renderedOrigins(model);
  state.meshes = () =>
    scene.meshes.map((m) => {
      const { min, max } = m.getHierarchyBoundingVectors(true);
      return { name: m.name, enabled: m.isEnabled() && m.isVisible, material: m.material?.name ?? '', box: [min.x, min.y, min.z, max.x, max.y, max.z].map((v) => Math.round(v)) };
    });
  state.gardens = () => gardens.map((g) => ({ ...g }));
  state.sky = () => ({ horizon: env3d.sky.horizon.asArray(), moon: env3d.sky.moon.asArray() });
  state.showMesh = (name, on) => scene.meshes.filter((m) => m.name === name).forEach((m) => m.setEnabled(on));
  state.stats = () => ({ ...stats(), loadMs, cachedAssets: loader.size, colliders: circles.length + boxes.length });
  state.player = () => ({ mode: player.state.mode, x: player.state.pos.x, y: player.state.pos.y, z: player.state.pos.z, anim: player.key, yaw: player.state.yaw, diveBlend: player.diveBlend });
  state.teleport = (x, z) => {
    player.state.pos = { x, y: Math.max(ground(x, z), Math.min(waterLevel, ground(x, z) + 50)), z };
    player.state.vel = { x: 0, y: 0, z: 0 };
    player.state.mode = 'ground';
    player.state.climb = null;
  };
  state.boxes = () => boxes.map((b) => ({ ...b }));
  state.world = () => ({
    zone: zone.id,
    hour: clock.hour,
    day: clock.day,
    daylight: clock.daylight,
    weather: weather.state,
    vegetation: vegetation.visible,
    vegetationDrawCalls: vegetation.drawCalls,
    raining: sky.raining,
  });
  state.bridges = () => bridges.map(({ a, b, axis, lateral, start, end, walkable }) => ({ a, b, axis, lateral, start, end, walkable }));
  state.setHour = (h) => (clock.hour = h);
  state.setWeather = (w) => weather.set(w);
  bus.on('time:period', (e) => state.events.push(`period:${e.period}`));
  bus.on('weather:changed', (e) => state.events.push(`weather:${e.state}`));
  bus.on('item:collected', (e) => state.events.push(`collected:${e.item}`));
  bus.on('item:crafted', (e) => state.events.push(`crafted:${e.item}`));
  bus.on('npc:talk', (e) => state.events.push(`talk:${e.npc}`));
  state.inventory = () => JSON.parse(JSON.stringify(inv.state)) as ReturnType<NonNullable<typeof state.inventory>>;
  state.give = (item, count) => {
    const ok = inv.add(item, count);
    itemsHud.setTools(hotbarTools(), inv.state.equipped);
    return ok;
  };
  state.equip = equip;
  state.heldTool = () => ({ item: held.current, visible: held.visible });
  state.skin = () => ({ skin: skinId, model: playerModel });
  state.wear = wear;
  state.focus = () => (gameplay.focus ? { id: gameplay.focus.id, kind: gameplay.focus.kind } : null);
  state.targets = () => gameplay.allTargets().map(({ id, kind, x, z, enabled }) => ({ id, kind, x, z, enabled }));
  state.face = (x, z) => (player.state.yaw = Math.atan2(x - player.state.pos.x, z - player.state.pos.z));
  state.sounds = () => audio.played.slice();
  state.quests = () => JSON.parse(JSON.stringify(quests.state)) as { active: string[]; done: string[]; seen: string[] };
  state.friendship = (npc) => ({ points: friendship.points(npc), level: friendship.level(npc) });
  state.species = () => ({ fish: fishPool.map((f) => f.id), bugs: bugPool.map((b) => b.id) });
  state.riding = () => riding?.id ?? null;
  state.wheel = () => (wheel ? { angle: wheel.angle, restored: wheel.restored, riding: wheel.riding, glow: wheel.glow, cars: wheel.shape.cars } : null);
  state.balloon = () => {
    const n = rideNodes.get('balloon');
    return n && tether ? { lift: n.position.y - (riding?.id === 'balloon' ? riding.baseY : n.position.y), y: n.position.y, rope: tether.length, scale: n.scaling.y } : null;
  };
  state.fishing = () => ({ phase: line.phase });
  state.fishingSpeed = (f) => (fishingSpeed = Math.max(1, f));
  state.ground = (x, z) => ground(x, z);
  state.waterLevel = waterLevel;
  state.album = () => JSON.parse(JSON.stringify(album.state)) as unknown;
  state.cooking = () => cookingUi.state;
  state.decor = () => ({ active: decor.active, items: structuredClone(layout?.state.items ?? []), selected: decor.selected });
  state.enterDecor = enterDecor;
  state.decorTap = (x, z) => decorTap(x, z);
  state.decorTool = decorTool;
  state.decorPick = (f) => decorUi.onPick(f);
  state.skipEncounters = () => {
    zone.triggers.forEach((tr) => quests.markSeen(tr.event));
    state.endTutorial?.();
  };
  state.npcs = () => [...placed.npcs].map(([id, r]) => ({ id, x: r.root.position.x, z: r.root.position.z }));
  bus.on('quest:started', (e) => state.events.push(`quest-start:${e.quest}`));
  bus.on('quest:completed', (e) => state.events.push(`quest-done:${e.quest}`));
  bus.on('npc:gift', (e) => state.events.push(`gift:${e.npc}:${e.reaction}`));
  const shakeable = new Set(Object.values(data.gameplay.tools).flatMap((t) => t.targets ?? []));
  state.trees = () => placements.filter((p) => shakeable.has(p.model)).map((p) => ({ x: p.x, z: p.z }));
  // ----- step 8: snapshot, autosave, export / import -----
  const saveRules = data.gameplay.save;
  const snapshot = (): SaveData => ({
    version: SAVE_VERSION,
    savedAt: new Date().toISOString(),
    zone: zone.id,
    player: { x: player.state.pos.x, z: player.state.pos.z, yaw: player.state.yaw },
    clock: { day: clock.day, hour: clock.hour },
    inventory: structuredClone(inv.state),
    respawns: { ...gameplay.respawns.taken },
    friendship: structuredClone(friendship.state),
    quests: structuredClone(quests.state),
    album: structuredClone(album.state),
    layout: layout ? structuredClone(layout.state) : (saved?.layout ?? null),
    puzzles: structuredClone(puzzleState),
    skin: skinId,
    accessories: structuredClone(outfit),
  });
  // Thumbnail for the "Mes parties" card: a small JPEG of the last frame, taken at most every 30 s
  // (one small read-back of the canvas, right after a render while the frame is still there).
  let thumb: string | null = null;
  let thumbWanted = false;
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = 192;
  thumbCanvas.height = 108;
  const captureThumb = () => {
    const ctx = thumbCanvas.getContext('2d');
    if (!ctx || !canvas.width || !canvas.height) return;
    // Centre crop to 16:9.
    const w = Math.min(canvas.width, (canvas.height * 16) / 9);
    const h = (w * 9) / 16;
    try {
      ctx.drawImage(canvas, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h, 0, 0, thumbCanvas.width, thumbCanvas.height);
      thumb = thumbCanvas.toDataURL('image/jpeg', 0.72);
    } catch {
      /* canvas not readable: the card shows a plain picture */
    }
  };
  /** The last frame before a crossing, screen-sized but light (JPEG, at most 960 px wide). */
  const captureCrossing = (): string | null => {
    if (!canvas.width || !canvas.height) return null;
    const scale = Math.min(1, 960 / canvas.width);
    const out = document.createElement('canvas');
    out.width = Math.round(canvas.width * scale);
    out.height = Math.round(canvas.height * scale);
    try {
      out.getContext('2d')?.drawImage(canvas, 0, 0, out.width, out.height);
      return out.toDataURL('image/jpeg', 0.7);
    } catch {
      return null;
    }
  };
  window.setTimeout(() => (thumbWanted = true), 2500);
  window.setInterval(() => (thumbWanted = true), 30_000);
  let saveTimer: number | null = null;
  let saving: Promise<boolean> = Promise.resolve(true);
  let wiping = false;
  const saveNow = (reason: string, data_?: SaveData): Promise<boolean> => {
    if (saveTimer !== null) clearTimeout(saveTimer);
    if (wiping) return Promise.resolve(false);
    data_ ??= snapshot();
    saveTimer = null;
    saving = saving.then(() => saves.write(data_, thumb ?? undefined)).then((ok) => {
      state.events.push(`save:${reason}:${ok ? 'ok' : 'failed'}`);
      return ok;
    });
    return saving;
  };
  const saveSoon = () => {
    if (saveTimer === null) saveTimer = window.setTimeout(() => void saveNow('auto'), saveRules.debounceSeconds * 1000);
  };
  for (const ev of saveRules.triggers) bus.on(ev, saveSoon);
  window.setInterval(() => void saveNow('timer'), saveRules.autosaveSeconds * 1000);
  window.addEventListener('pagehide', () => void saveNow('hidden'));
  /** A new game goes in a new slot (the others stay); the game reloads on the first zone. */
  const newGame = async () => {
    await saveNow('switch');
    wiping = true;
    await saving;
    if ((await saves.create()) === null) await saves.clear();
    reloadIntoGame();
  };
  /** Plays another saved game: this one is saved first, then the page reloads into the other. */
  const switchSlot = async (id: string) => {
    if (id === saves.slot) return closeSaves();
    await saveNow('switch');
    wiping = true;
    await saving;
    await saves.select(id);
    reloadIntoGame();
  };
  /** Tests and tools: validates (and migrates) a save; on success it replaces the current slot and the game reloads. */
  const importSave = async (text: string): Promise<boolean> => {
    const res = parseSave(text);
    if (!res.ok) return false;
    wiping = true;
    await saving;
    await saves.write(res.save);
    reloadIntoGame();
    return true;
  };
  const closeSaves = () => {
    savesUi.close();
  };
  const openSaves = async () => {
    panel.close();
    input.releasePointer();
    input.enabled = false;
    await saveNow('slots');
    savesUi.open(await saves.slots(), { launch: false, playing: saves.slot, seasonIcon });
    audio.play(sfx.menuOpen);
  };
  savesUi.onPick = (id) => void switchSlot(id);
  savesUi.onNew = () => void newGame();
  savesUi.onClose = () => {
    input.enabled = true;
    audio.play(sfx.menuClose);
  };
  // The technical report is for grown-ups: behind the parental gate. The saved games are not.
  panel.onSaveAction = (action) => {
    if (action === 'slots') void openSaves();
    else void gate.ask().then((ok) => ok && void copyPerfReport());
  };
  /** The report is copied (Android WebView cannot download a file); a grown-up pastes it in a message. */
  const copyPerfReport = async () => {
    const text = JSON.stringify(state.perf?.() ?? {}, null, 1);
    try {
      await navigator.clipboard.writeText(text);
      notice('parent', t('perf.copied'));
    } catch {
      notice('parent', t('perf.failed'));
    }
  };
  state.snapshot = snapshot;
  state.save = () => saveNow('manual');
  state.slots = () => saves.slots();
  state.slot = () => saves.slot;
  state.openSaves = openSaves;
  state.importSave = importSave;
  state.newGame = newGame;
  if (saved && loaded.ok && (loaded.migratedFrom !== null || ('fromBackup' in loaded && loaded.fromBackup))) void saveNow('migrated');

  ent.onChange(() => state.events.push(`store:${ent.service.kind}`));
  state.store = () => ({
    kind: ent.service.kind,
    synced: ent.synced,
    active: ent.catalog.products.filter((p) => ent.ownsProduct(p)).map((p) => p.entitlement),
    pending: [...ent.pending],
  });
  state.storeOpen = () => openShop();
  if (ent.service instanceof MockPurchaseService) {
    const mock = ent.service;
    state.mockStore = (b) => void (mock.behavior = b as MockBehavior);
    state.approvePending = () => mock.approvePending();
    state.refund = (e) => mock.refund(e);
    state.gateAnswer = () => gate.answerForTests();
  }

  state.ready = true;
  bus.emit('zone:ready', { zone: zone.id });

  let lastHud = 0;
  let freeCam: number[] | null = null;
  state.freeCam = (c) => (freeCam = c);
  applyWorldQuality = () => {
    const p = qualityRules.presets[qualityLevel];
    // The room reverb is the one costly part of the sound desk: modest phones play dry.
    audio.setSpace(p.softDetail);
    vegetation.setMaxDistance(p.vegetationDistance);
    for (const v of impostorVegetation) v.setEnabled(p.horizonVegetation);
    fishSchools.maxSchools = p.fishSchools;
    ink.setMax(p.ink);
    applySoft();
  };
  applyWorldQuality();
  state.music = () => ({
    day: dayMusic ? { id: dayMusic.id, active: dayMusic.active, level: audio.loopLevel(dayMusic.id) } : null,
    night: nightMusic ? { id: nightMusic.id, active: nightMusic.active, level: audio.loopLevel(nightMusic.id) } : null,
    buses: audio.busVolumes,
  });
  state.underwater = () => ({ view: underwater.active, fish: fishSchools.count, species: [...new Set(fishSchools.schools.map((sc) => sc.fish.id))], sound: underwaterSound.level });
  /**
   * Closes the topmost open panel (listed from the top down). Shared by the Escape key and the Android
   * back button; the back button also leaves decoration mode. True when something was closed.
   */
  const closeTopPanel = (withDecor: boolean): boolean => {
    const layers: Closable[] = [
      gate,
      { isOpen: photoUi.isOpen, close: closePhoto },
      partyMenu,
      { isOpen: savesUi.dismissable, close: closeSaves },
      dialogue,
      shop,
      travelUi,
      ridePanel,
      cookingUi,
      wardrobe,
      albumUi,
      bag,
      crafting,
      panel,
      { isOpen: withDecor && decor.active, close: exitDecor },
    ];
    return closeTop(layers);
  };
  onBack = () => closeTopPanel(true);
  state.back = () => closeTopPanel(true);
  /** The break: everything open is closed, the card holds the game until an adult answers the gate. */
  const showRest = () => {
    for (let i = 0; i < 12 && closeTopPanel(true); i++);
    clearGoal();
    input.releasePointer();
    input.enabled = false;
    restCard.open(t('rest.title'), t('rest.text'), t('rest.continue'));
    narrate(t('rest.text'));
    state.events.push('rest:now');
    saveSoon();
  };
  restCard.onContinue = () => {
    void gate.ask().then((ok) => {
      if (!ok) return;
      restCard.close();
      input.enabled = true;
      rest.reset();
      state.events.push('rest:over');
    });
  };
  const onRestSignal = (signal: RestSignal) => {
    if (signal === 'soon') notice('rest', t('rest.soon'));
    else if (signal === 'now') showRest();
  };
  state.rest = { seconds: () => rest.seconds, card: () => restCard.isOpen, play: (seconds) => onRestSignal(rest.update(seconds, settings.playBreak)) };
  state.calm = isCalm;
  // ----- step 9: the game never freezes quietly. A game whose frames keep failing (or whose graphics
  // are lost for good) shows a card with a button instead of a still picture.
  const guard = new FrameGuard(data.notices.safety);
  let stuckCard: HTMLElement | null = null;
  const showStuck = () => {
    if (stuckCard) return;
    input.enabled = false;
    input.releasePointer();
    stuckCard = stuckOverlay(
      uiHost,
      { title: t('error.stuckTitle'), text: t('error.stuck'), button: t('error.resume') },
      () => location.reload(),
    );
    state.events.push('crash:shown');
  };
  let failNext = 0;
  state.safety = {
    failFrames: (n) => {
      failNext = n;
    },
    stuck: () => stuckCard !== null,
  };
  let contextTimer: number | undefined;
  canvas.addEventListener('webglcontextlost', () => {
    window.clearTimeout(contextTimer);
    contextTimer = window.setTimeout(showStuck, data.notices.safety.contextLostSeconds * 1000);
    state.events.push('gl:lost');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    window.clearTimeout(contextTimer);
    state.events.push('gl:restored');
  });
  let last = performance.now();
  const frame = () => {
    if (failNext > 0) {
      failNext--;
      throw new Error('test: simulated failure');
    }
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;

    // Auto quality: lower the resolution while the frame rate stays under target, raise it back later.
    if (settings.quality === 'auto') {
      const r = adaptive.sample(cappedFps(renderedFps, settings.fpsCap, qualityRules.adaptive), dt);
      if (r !== null) setRatio(r);
    }
    const frame = input.frame(dt);
    // The parental gate answers Escape itself (cancel); with nothing open, Escape opens the settings.
    if (frame.menuPressed && !restCard.isOpen && !gate.isOpen && !closeTopPanel(false)) panel.open();
    if (frame.inventoryPressed) openBag();
    if (frame.device === 'touch' && !decor.active) touch.visible = true;
    applyLook(orbit, cam, frame.lookYaw, frame.lookPitch, frame.zoom);
    if (title.isOpen) orbit.yaw += dt * 0.12;

    let move = cameraRelative(orbit.yaw, frame.stickX, frame.stickY);
    let run = frame.run;
    let tapUse: string | null = null;
    if (goal) {
      // The joystick, a jump, a wall or a menu takes over from the tapped goal.
      if (Math.hypot(frame.stickX, frame.stickY) > 0.25 || frame.jumpPressed || player.state.mode === 'climb' || decor.active || !input.enabled) clearGoal();
      else {
        const st = steer(goal, player.state.pos, dt);
        if (st.state === 'moving') {
          move = { x: st.x, z: st.z };
          run = st.run;
          marker.rotation.y += dt * 2;
          const pulse = 1 + Math.sin(now / 140) * 0.12;
          marker.scaling.set(pulse, 1, pulse);
        } else {
          if (st.state === 'arrived' && goal.target) {
            tapUse = goal.target;
            player.state.yaw = Math.atan2(goal.x - player.state.pos.x, goal.z - player.state.pos.z);
          }
          clearGoal();
        }
      }
    }
    // Automatic camera (touch): after a moment without steering it, the view settles behind the walk.
    lookIdle = frame.lookYaw !== 0 || frame.lookPitch !== 0 ? 0 : lookIdle + dt;
    if (settings.autoCamera && (frame.device === 'touch' || goal) && lookIdle > 1.2 && Math.hypot(player.state.vel.x, player.state.vel.z) > 0.8 && player.state.mode !== 'climb')
      orbit.yaw = recenterYaw(orbit.yaw, player.state.yaw, dt);
    // On a ride the player is carried; the jump that gets off must not also jump.
    const carried = !!riding;
    if (carried) stepRide(dt, frame.jumpPressed);
    const events = carried ? [] : player.update(
      { moveX: move.x, moveZ: move.z, stickX: frame.stickX, stickY: frame.stickY, run, jumpPressed: frame.jumpPressed, jumpHeld: frame.jumpHeld, dive: frame.dive, bounce: bounceNext },
      env,
      dt,
    );
    bounceNext = 0;
    updatePads(dt);
    // Past the middle of a channel (bridge or swimming): the next island takes over.
    const crossed = crossedTo(player.state.pos, others, spacing);
    if (crossed && !travelling) {
      const arrive = arrivalPoint(player.state.pos, crossed, spacing, bridgeRules.inset);
      void travel(crossed.zone, { ...arrive, yaw: player.state.yaw }, true);
    }
    // Heading into a channel: the next island's files are fetched quietly, one at a time.
    const ahead = nearCrossing(player.state.pos, others, spacing, worldRules.prefetch);
    if (ahead && !prefetched.has(ahead.zone)) {
      prefetched.add(ahead.zone);
      prefetchZone(ahead.zone);
    }
    // Interactions and tools (step 4).
    env.canGlide = inv.has('tool-leaf-glider');
    if (inv.state.equipped !== heldWanted) {
      heldWanted = inv.state.equipped;
      void held.set(heldWanted);
    }
    held.setMode(player.state.mode);
    const ps = player.state;
    const canAct = ps.mode === 'ground' && !riding;
    let focus = canAct ? gameplay.updateFocus({ x: ps.pos.x, z: ps.pos.z, yaw: ps.yaw }) : (gameplay.focus = null);
    if (tapUse && canAct) {
      // Arrived at the tapped thing: it is the one used, whatever else is around.
      const tapped = gameplay.allTargets().find((tg) => tg.id === tapUse && tg.enabled);
      if (tapped) focus = gameplay.focus = tapped;
      else tapUse = null;
    }
    // The key is named only for a keyboard player: on a touch screen the picture is the button.
    const keyFor = (action: 'interact' | 'useTool') => (frame.device === 'keyboard' && !touch.visible ? keyLabel(input.bindings.keysFor(action)[0] ?? '') : '');
    const plot = canAct && !focus ? gameplay.gardenAhead({ x: ps.pos.x, z: ps.pos.z, yaw: ps.yaw }) : null;
    if (plot) itemsHud.setPrompt('prompt.dig', `item.${plot.crop}`, keyFor('useTool'), 'useTool');
    else itemsHud.setPrompt(focus?.verb ?? null, focus?.label, keyFor('interact'));
    if (touch.visible) {
      const tool = inv.state.equipped ? itemMap.get(inv.state.equipped) : undefined;
      touch.setContext({
        verb: line.active ? 'prompt.pull' : (focus?.verb ?? null),
        inWater: ps.mode === 'swim' || ps.mode === 'dive',
        airborne: ps.mode === 'air' || ps.mode === 'glide',
        canGlide: env.canGlide,
        toolIcon: tool && manifest.has(tool.icon) ? manifest.get(tool.icon).url : null,
        toolReady: !!plot && !!tool && data.gameplay.tools[tool.id]?.action === 'dig',
      });
    }
    // Fishing: any action pulls the line; moving away reels it in.
    if (line.active) {
      const ev = line.update(line.phase === 'bite' ? dt : dt * fishingSpeed);
      const fs = data.gameplay.fishing.sounds;
      if (ev === 'nibble') {
        audio.play(fs.nibble);
        bobberDip = 1;
      } else if (ev === 'bite') {
        audio.play(fs.bite);
        bite.visible = true;
      } else if (ev === 'escaped') {
        notice('miss', t('fish.escaped'));
        feel('fishEscaped');
        endLine('escaped');
      }
      bobberDip = Math.max(0, bobberDip - dt * 3);
      bobber.position.y = waterLevel - (line.phase === 'bite' ? 0.12 : 0.05 * bobberDip) + Math.sin(now / 300) * 0.015;
      if (frame.useToolPressed || frame.interactPressed) {
        pullLine();
        frame.useToolPressed = frame.interactPressed = false;
      } else if (Math.hypot(frame.stickX, frame.stickY) > 0.3 || goal) endLine('moved');
      else if (ps.mode !== 'ground') endLine(`mode-${ps.mode}`);
    }
    if ((frame.interactPressed || tapUse) && canAct) showOutcome(gameplay.interact(nowHours()));
    if (frame.useToolPressed && canAct) {
      if (inv.state.equipped) learned('use');
      showOutcome(gameplay.useTool({ x: ps.pos.x, z: ps.pos.z, yaw: ps.yaw }, now / 1000, nowHours()));
    }
    if (frame.nextToolPressed) equip(inv.cycleTool(inHand));
    gameplay.tick(nowHours());
    checkTriggers();
    swarm.update(dt, now / 1000, bugsFor(bugPool, zone.id, dayPart(clock.hour, data.engine.time)), ps.pos);
    updateTracker();

    for (const e of events) {
      if (e.type === 'step') {
        audio.cue(stepCue(player.state.pos), stepRules.volume, 1, false);
        continue;
      }
      state.events.push(e.type);
      if (e.type === 'jump') learned('jump');
      else if (e.type === 'diveStart') learned('swim');
      else if (e.type === 'glideStart') learned('glide');
      // A small hop lands softly, a long fall lands with weight.
      feel(e.type, e.type === 'land' ? Math.min(1, 0.45 + (e.speed ?? 0) / data.engine.movement.hardLandingSpeed) : 1);
    }
    if (state.events.length > 50) state.events.splice(0, state.events.length - 50);

    // Camera follows a smoothed target at chest height.
    const p = player.state.pos;
    const k = 1 - Math.exp(-cam.followSharpness * dt);
    target.x += (p.x - target.x) * k;
    target.y += (p.y + cam.targetHeight - target.y) * k;
    target.z += (p.z - target.z) * k;
    if (decor.active && home) {
      // Dollhouse view: roof hidden, looking down into the cabin from the door side.
      const i = home.interior;
      const c = home.root.position;
      const cx = c.x + (i.minX + i.maxX) / 2;
      const cz = c.z + (i.minZ + i.maxZ) / 2;
      const span = Math.max(i.maxX - i.minX, i.maxZ - i.minZ);
      // Aimed a little in front of the middle, so the floor sits above the decoration bar.
      camera.position.set(cx, c.y + span * 1.55, cz - span * 1.05);
      camera.setTarget(new Vector3(cx, c.y + 0.3, cz - span * 0.18));
    } else if (freeCam) {
      const [cx, cy, cz, tx, ty, tz] = freeCam as [number, number, number, number, number, number];
      camera.position.set(cx, cy, cz);
      camera.setTarget(new Vector3(tx, ty, tz));
    } else {
      const cp = updateOrbit(target, orbit, cam, env, dt);
      // Diving: the camera follows the player under the surface.
      if (player.state.mode === 'dive') cp.y = Math.min(cp.y, waterLevel - 0.3);
      camera.position.set(cp.x, cp.y, cp.z);
      if (orbit.pitch < cam.armPitchMin) {
        // Looking up: the camera stays above the ground and the view tilts towards the sky.
        const look = lookDirection(orbit);
        camera.setTarget(new Vector3(cp.x + look.x * orbit.current, cp.y + look.y * orbit.current, cp.z + look.z * orbit.current));
      } else camera.setTarget(new Vector3(target.x, target.y, target.z));
    }

    // World: clock, weather, lighting, vegetation streaming.
    const period = clock.advance(dt);
    updateLife(dt);
    updateBall(dt);
    checkDay();
    updateSurprise(dt, now / 1000);
    checkStickers(dt);
    updateShadows();
    updateParty(dt, now / 1000);
    updateGuide(dt, now / 1000);
    updateCoach(dt);
    // The break is counted while the game is played: not on the title screen, not while the card is up.
    if (!title.isOpen && !restCard.isOpen) onRestSignal(rest.update(dt, settings.playBreak));
    if (restCard.isOpen && input.enabled) input.enabled = false;
    if (period) bus.emit('time:period', { period, day: clock.day });
    const changed = weather.update(dt);
    if (changed) bus.emit('weather:changed', { state: changed });
    const sun = clock.sunDirection;
    // Painted sky first: its horizon color is shared by the far sea, the island haze and the clear color.
    env3d.sky.update(now / 1000, clock.daylight, sun, weather.mix.clouds);
    const horizon = env3d.sky.horizon;
    scene.clearColor.set(horizon.r, horizon.g, horizon.b, 1);
    const lighting = { time: now / 1000, daylight: clock.daylight, sunDir: sun, nightTint, weatherLight: weather.mix.light, wind: weather.mix.wind, horizon, eye: camera.position };
    if (floodlights) {
      floodlights.update(dt, clock.daylight, camera.position);
      materials.setLamps(floodlights.pools);
    }
    wheel?.update(dt, clock.daylight);
    materials.update(lighting);
    for (const tm of [terrain.material, ...impostorTerrains]) {
      tm.setFloat('time', lighting.time);
      tm.setFloat('daylight', lighting.daylight);
      tm.setFloat('weatherLight', lighting.weatherLight);
      tm.setColor3('nightTint', nightTint);
      tm.setColor3('hazeColor', horizon);
      tm.setVector3('lightDir', new Vector3(sun.x, sun.y, sun.z));
      tm.setVector3('eye', camera.position);
      tm.setFloat('underwater', camera.position.y < waterLevel ? 1 : 0);
      materials.applyLamps(tm);
    }
    for (const fm of [floraSea, floraLand]) {
      fm.setVector3('eye', camera.position);
      fm.setFloat('underwater', camera.position.y < waterLevel ? 1 : 0);
    }
    const pm = player.state.mode;
    underwater.update(camera.position.y, waterLevel, player.state.pos, pm === 'dive', lighting.time, lighting.daylight);
    if (underwater.active !== underwaterNow) {
      underwaterNow = underwater.active;
      underwaterSound.setLevel(underwaterNow ? uwSound.level : 0, 0.6);
      audio.setMuffle(underwaterNow ? uwSound.muffleHz : null);
      if (zone.ambience) audio.setLoopLevel(zone.ambience, underwaterNow ? uwSound.duckAmbience : SOUND_MIX.ambience);
    }
    fishSchools.update(dt, lighting.time, player.state.pos, pm === 'swim' || pm === 'dive');
    vegetation.update(camera.position.x, camera.position.z);
    ink.update(camera.position);
    // The line is a fixed number of CSS pixels: render size times the hardware scaling level.
    const scaling = engine.getHardwareScalingLevel();
    materials.setInkScreen(engine.getRenderWidth() * scaling, engine.getRenderHeight() * scaling);
    for (const v of impostorVegetation) v.update(camera.position.x, camera.position.z);
    face.update(dt, pm === 'air' || pm === 'glide' || pm === 'dive' ? 'wow' : 'smile');
    sky.update(weather.mix, camera.position);
    // Fireflies: on land, on clear nights, and not on the low graphics preset.
    sky.updateFireflies({ x: player.state.pos.x, y: ground(player.state.pos.x, player.state.pos.z), z: player.state.pos.z }, clock.daylight, weather.mix.rain, qualityRules.presets[qualityLevel].softDetail && player.state.mode === 'ground');
    state.fireflyRate = sky.fireflyRateNow;
    hud.setClock(season ? `${festival() ? '🎉' : SEASON_ICON[season]} ${clock.label}` : clock.label, sky.snowing ? 'weather.snow' : `weather.${weather.state}`);
    const mix = soundMix({ daylight: clock.daylight, underwater: underwaterNow, rain: weather.mix.rain });
    rainLoop.update(mix.rain, dt, 1.5);
    if (zone.ambience !== nightLayer.id) nightLayer.update(mix.night, dt);
    dayMusic?.update(nightMusic ? mix.dayMusic : 1, dt);
    nightMusic?.update(mix.nightMusic, dt);
    scene.render();
    if (photoWanted) {
      photoWanted = false;
      takePhoto();
    }
    if (thumbWanted) {
      thumbWanted = false;
      captureThumb();
    }
    if (crossingShot) {
      const done = crossingShot;
      crossingShot = null;
      done(captureCrossing());
    }

    hud.setMode(player.state.mode);
    if (settings.showDebug && now - lastHud > 500) {
      lastHud = now;
      const s = stats();
      hud.debug.textContent = `${t('debug.fps')} ${s.fps} · ${t('debug.drawCalls')} ${s.drawCalls}/${data.engine.render.drawCallBudget} · ${t('debug.missing')} ${state.missing.length} · ${t('debug.dataIssues')} ${state.dataIssues}`;
    }
  };
  // Safety net: a bug in one system must never freeze the whole game (the loop would stop for good).
  // The frame is still drawn, the fishing line is reset, and each distinct error is reported once.
  const reported = new Set<string>();
  // Frame-rate cap (settings: 30 i/s saves heat and battery) and the rate actually drawn.
  let lastDrawn = 0;
  let renderedFps = 60;
  // Step 10: frame timings for the technical report (settings, behind the parental gate).
  const perf = new PerfRecorder();
  const perfReport = (): PerfReport => ({
    ...perf.snapshot(),
    version: appVersion,
    zone: zone.id,
    quality: settings.quality,
    level: qualityLevel,
    resolution: Math.round(adaptive.ratio * 100) / 100,
    fpsCap: settings.fpsCap,
    drawCalls: stats().drawCalls,
    loadMs: Math.round(loadMs),
    device: reportDevice(),
  });
  state.perf = perfReport;
  state.perfClear = () => perf.clear();
  const loop = () => {
    const now = performance.now();
    if (!frameDue(now, lastDrawn, settings.fpsCap)) return;
    if (lastDrawn) renderedFps += (Math.min(120, 1000 / Math.max(1, now - lastDrawn)) - renderedFps) * 0.1;
    lastDrawn = now;
    try {
      frame();
      guard.ok();
      perf.record(now, performance.now() - now);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (!reported.has(msg)) {
        reported.add(msg);
        console.error('[frame]', e);
      }
      if (guard.fail(now)) showStuck();
      if (line.active || line.phase !== 'idle') endLine('error');
      scene.render();
    }
  };
  // ----- step 8b: app lifecycle. In the background: save, no sound, no rendering at all
  // (the GPU and the battery rest); back in front: resume, and ask the store again (a purchase
  // approved meanwhile, a refund, a restore on another device).
  let paused = false;
  let pauses = 0;
  onActive = (active) => {
    if (active === !paused) return;
    paused = !active;
    audio?.setPaused(paused);
    if (paused) {
      pauses++;
      void saveNow('hidden');
      engine.stopRenderLoop(loop);
      perf.reset();
    } else {
      last = performance.now();
      lastDrawn = 0;
      engine.runRenderLoop(loop);
      void ent.refresh();
    }
    state.events.push(paused ? 'app:pause' : 'app:resume');
  };
  state.lifecycle = () => ({ paused, pauses, loops: engine.activeRenderLoops.length, fps: Math.round(renderedFps), cap: settings.fpsCap });
  engine.runRenderLoop(loop);
}

// Errors outside the frame loop (a promise nobody awaited, a callback) are reported once each; the game goes on.
const seen = new Set<string>();
const report = (kind: string, reason: unknown) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  if (seen.has(message)) return;
  seen.add(message);
  console.error(`[${kind}]`, reason);
};
window.addEventListener('error', (e) => report('error', e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => report('promise', e.reason));

boot().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(error);
  if (window.__layjou) window.__layjou.error = message;
  const ui = document.getElementById('ui');
  const splash = ui?.querySelector('#launch-screen');
  // The child sees a cloud and one button; the technical message stays small, for the adult.
  const card = errorCard(
    { title: t('error.title'), text: t('error.load'), button: t('error.retry'), details: message },
    () => location.reload(),
  );
  if (splash) {
    // An error is shown in full, even after a crossing.
    splash.classList.remove('hidden', 'crossing');
    document.querySelector('.lw-crossing')?.remove();
    const status = splash.querySelector('.lw-loading-status');
    if (status) status.replaceWith(card);
    else splash.append(card);
  } else (ui ?? document.body).replaceChildren(card);
});
