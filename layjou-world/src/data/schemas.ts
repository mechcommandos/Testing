import { z } from 'zod';

/**
 * Zod schemas for every pipeline-generated file (public/assets/manifest.json and src/data/*.json).
 * Schemas are strict: an unknown key means the pipeline changed and the code must be reviewed.
 * Cross-file references (item ids, npc ids, asset ids) are checked in references.ts.
 */

const assetId = (prefix: string) =>
  z.string().regex(new RegExp(`^${prefix.replace('.', '\\.')}[a-z0-9-]+(\\.(ogg|aac))?$`), `expected ${prefix}<id>`);

export const ModelId = assetId('model.');
export const IconId = assetId('icon.');
export const AudioId = assetId('audio.');
export const TextureId = assetId('texture.');
export const UiId = assetId('ui.');
export const Slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'expected kebab-case id');
export const Vec3 = z.tuple([z.number(), z.number(), z.number()]);

export const BiomeId = z.enum(['beach', 'forest', 'mountain', 'park', 'festival']);
export type BiomeId = z.infer<typeof BiomeId>;

// ---------- manifest ----------
export const AssetType = z.enum(['model', 'icon', 'texture', 'ui']);
export type AssetType = z.infer<typeof AssetType>;

export const ManifestAsset = z.strictObject({
  id: z.string().min(1),
  path: z.string().min(1),
  type: AssetType,
  bytes: z.number().int().nonnegative(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  biome: z.union([BiomeId, z.literal('shared')]),
  triangleBudget: z.number().int().nonnegative(),
  dependencies: z.array(z.string()),
});
export type ManifestAsset = z.infer<typeof ManifestAsset>;

export const Manifest = z.strictObject({
  version: z.number().int().positive(),
  base: z.string(),
  initialZone: BiomeId,
  zones: z.record(BiomeId, z.array(z.string())),
  assets: z.array(ManifestAsset),
});
export type Manifest = z.infer<typeof Manifest>;

// ---------- shared shapes ----------
const Presentation = {
  model: ModelId,
  icon: IconId,
  sound: AudioId,
};

// ---------- gameplay data ----------
/** `kind` is missing on 6 beach collectibles (shell, starfish, bucket, lantern, crate, pebbles): see docs/AUDIT.md. */
export const ItemKind = z.enum(['food', 'clothes', 'tool', 'fish', 'butterfly']);
export const Item = z.strictObject({ id: Slug, kind: ItemKind.optional(), ...Presentation });
export const Items = z.array(Item);
export type Item = z.infer<typeof Item>;

export const Recipe = z.strictObject({
  id: Slug,
  inputs: z.array(z.strictObject({ item: Slug, count: z.number().int().positive() })).min(1),
  result: Slug,
  ...Presentation,
});
export const Recipes = z.array(Recipe);
export type Recipe = z.infer<typeof Recipe>;

export const Fish = z.strictObject({
  id: Slug,
  biome: BiomeId,
  minLengthCm: z.number().positive(),
  maxLengthCm: z.number().positive(),
  ...Presentation,
}).refine((f) => f.maxLengthCm >= f.minLengthCm, 'maxLengthCm < minLengthCm');
export const FishList = z.array(Fish);
export type Fish = z.infer<typeof Fish>;

export const Bug = z.strictObject({
  id: Slug,
  biome: BiomeId,
  time: z.enum(['dawn', 'day', 'dusk', 'night', 'any']),
  ...Presentation,
});
export const Bugs = z.array(Bug);
export type Bug = z.infer<typeof Bug>;

export const Garment = z.strictObject({
  id: Slug,
  socket: z.enum(['head', 'body', 'leg-left', 'leg-right', 'arm-left', 'arm-right']),
  offset: Vec3,
  dyeAttribute: z.literal('COLOR_0'),
  ...Presentation,
});
export const Clothes = z.array(Garment);
export type Garment = z.infer<typeof Garment>;

export const FurnitureVariant = z.strictObject({ color: Slug, ...Presentation });
export const Furniture = z.strictObject({ id: Slug, ...Presentation, variants: z.array(FurnitureVariant).min(1) });
export const FurnitureList = z.array(Furniture);
export type Furniture = z.infer<typeof Furniture>;

export const CabinPart = z.strictObject({
  model: ModelId,
  position: Vec3,
  yaw: z.number(),
  scale: Vec3.optional(),
});
export const Cabin = z.strictObject({
  id: Slug,
  gridMeters: z.number().positive(),
  widthMeters: z.number().positive(),
  depthMeters: z.number().positive(),
  ...Presentation,
  parts: z.array(CabinPart).min(1),
});
export const Cabins = z.array(Cabin);
export type Cabin = z.infer<typeof Cabin>;

export const Npc = z.strictObject({
  id: Slug,
  name: z.string().min(1),
  shape: z.string(),
  biome: BiomeId,
  species: z.string(),
  personality: z.string(),
  colors: z.array(z.string()),
  likes: z.array(z.string()),
  favoriteGifts: z.array(Slug),
  ...Presentation,
  dialogue: Slug,
});
export const Npcs = z.array(Npc);
export type Npc = z.infer<typeof Npc>;

export const Character = Npc.omit({ model: true, icon: true, sound: true, dialogue: true });
export const Characters = z.array(Character);

export const Quest = z.strictObject({
  id: Slug,
  giver: Slug,
  item: Slug,
  quantity: z.number().int().positive(),
  reward: Slug,
  ...Presentation,
});
export const Quests = z.array(Quest);
export type Quest = z.infer<typeof Quest>;

export const GameEvent = z.strictObject({ id: Slug, quest: Slug, dialogue: Slug, ...Presentation });
export const GameEvents = z.array(GameEvent);
export type GameEvent = z.infer<typeof GameEvent>;

export const DialogueLine = z.strictObject({ id: Slug, speaker: Slug, text: z.string().min(1), ...Presentation });
export const Dialogues = z.array(DialogueLine);
export type DialogueLine = z.infer<typeof DialogueLine>;

export const ParkRestoration = z.array(
  z.strictObject({
    id: Slug,
    ruin: z.strictObject(Presentation),
    restored: z.strictObject(Presentation),
  }),
);

export const Track = z.strictObject({
  id: Slug,
  sound: AudioId,
  fallback: AudioId,
  tempo: z.number().positive(),
  key: z.string(),
  bars: z.number().int().positive(),
  seconds: z.number().positive(),
  loopSamples: z.tuple([z.number().int().nonnegative(), z.number().int().positive()]),
  masterLUFS: z.number(),
  biome: BiomeId,
  period: z.enum(['day', 'night']),
  contexts: z.array(z.string()),
});
export const Music = z.array(Track);
export type Track = z.infer<typeof Track>;

export const Soundscape = z.strictObject({ effects: z.array(AudioId), ambiences: z.array(AudioId) });

// 1.7: sounds made by the game itself (core/sound). Effects ("cues") are layers of soft tones and
// filtered noise; tunes are composed while they play; ambience beds are drawn at random.
// The bounds keep every sound gentle: no instant edge (click), no shrill pitch, no loud peak.
const ToneFilter = z.strictObject({
  type: z.enum(['lowpass', 'bandpass', 'highpass']),
  hz: z.number().min(40).max(9000),
  q: z.number().positive().max(12).optional(),
  to: z.number().min(40).max(9000).optional(),
});
const CueLayer = z
  .strictObject({
    wave: z.enum(['sine', 'triangle', 'pluck', 'bell', 'noise']),
    dur: z.number().min(0.015).max(2),
    at: z.number().min(0).max(2).optional(),
    gain: z.number().positive().max(1).optional(),
    hz: z.number().min(60).max(5500).optional(),
    degree: z.number().int().min(-5).max(12).optional(),
    bend: z.number().min(0.25).max(4).optional(),
    attack: z.number().min(0.003).max(1).optional(),
    hold: z.number().min(0).max(2).optional(),
    pan: z.number().min(-1).max(1).optional(),
    filter: ToneFilter.optional(),
  })
  .refine((l) => l.wave === 'noise' || (l.hz === undefined) !== (l.degree === undefined), { message: 'a tone needs either hz or degree' })
  .refine((l) => (l.attack ?? 0.006) + (l.hold ?? 0) < l.dur, { message: 'attack and hold must fit inside dur' });
const SoundCue = z.strictObject({
  layers: z.array(CueLayer).min(1).max(8),
  gain: z.number().positive().max(1).optional(),
  vary: z.strictObject({ cents: z.number().min(0).max(300).optional(), gain: z.number().min(0).max(0.5).optional(), pan: z.number().min(0).max(1).optional() }).optional(),
  space: z.number().min(0).max(1).optional(),
  gap: z.number().positive().max(2).optional(),
  run: z.strictObject({ window: z.number().positive().max(5), degrees: z.array(z.number().int().min(0).max(9)).min(2) }).optional(),
  /** Vibration that goes with the sound (controls.json > haptics.cues): what is heard is what is felt. */
  haptic: z.string().min(1).optional(),
});
const Score = z.strictObject({
  key: z.enum(['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']),
  tempo: z.number().min(40).max(140),
  meter: z.union([z.literal(3), z.literal(4)]),
  lead: z.enum(['sine', 'triangle', 'pluck', 'bell']),
  register: z.number().int().min(55).max(79),
  density: z.number().min(0).max(1),
  rest: z.number().min(0).max(0.8),
  sparkle: z.number().min(0).max(1),
  pulse: z.number().min(0).max(0.3),
  brightness: z.number().min(400).max(3000),
  ninth: z.boolean(),
  levels: z.strictObject({ pad: z.number().min(0).max(0.5), bass: z.number().min(0).max(0.5), lead: z.number().min(0).max(0.5), sparkle: z.number().min(0).max(0.5) }),
});
const Feel = z.strictObject({ cue: z.string().min(1).optional(), haptic: z.string().min(1).optional(), delay: z.number().positive().max(2).optional() });
export const Sound = z.strictObject({
  /** false: the pipeline files play as before (one switch to go back). */
  enabled: z.boolean(),
  master: z.strictObject({
    limiter: z.strictObject({ threshold: z.number().min(-40).max(0), knee: z.number().min(0).max(40), ratio: z.number().min(1).max(20), attack: z.number().min(0).max(1), release: z.number().min(0).max(1) }),
    reverb: z.strictObject({ seconds: z.number().min(0.3).max(4), level: z.number().min(0).max(1) }),
    /** Notes are written this far ahead of the clock, every `tick` seconds. */
    lookahead: z.number().min(0.2).max(3),
    tick: z.number().min(0.03).max(0.5),
    /** MIDI note the tuned effects sit around; their key follows the music. */
    tonic: z.number().int().min(60).max(79),
    stopFade: z.number().min(0.02).max(2),
  }),
  /** Pipeline effect id -> cue played in its place. */
  remap: z.record(AudioId, z.string().min(1)),
  cues: z.record(z.string().min(1), SoundCue),
  music: z.strictObject({
    bars: z.union([z.literal(4), z.literal(8), z.literal(16)]),
    progressions: z.array(z.array(z.number().int().min(0).max(5)).length(4)).min(2),
    cells: z.record(z.string(), z.array(z.array(z.number().min(0)).min(1)).min(1)),
    endings: z.record(z.string(), z.array(z.array(z.number().min(0)).min(1)).min(1)),
    steps: z.array(z.number().int().min(-3).max(3)).min(2),
    range: z.tuple([z.number().int().min(-5).max(0), z.number().int().min(1).max(9)]),
  }),
  /** Pipeline music id -> tune composed in its place. */
  scores: z.record(AudioId, Score),
  /** Pipeline ambience id -> procedural bed. */
  beds: z.record(AudioId, z.enum(['waves', 'wind', 'birds', 'crickets', 'rain'])),
  /** Footsteps: cue by zone id (`default` for the others), on bridges and floors, and in shallow water. */
  steps: z.strictObject({
    volume: z.number().positive().max(1),
    zones: z.record(z.string(), z.string().min(1)).refine((s) => 'default' in s, { message: 'steps needs a default' }),
    structure: z.string().min(1),
    wet: z.string().min(1),
    /** Meters above the terrain from which the player stands on something built. */
    lift: z.number().positive().max(2),
  }),
  /** Game moment (core/sound/feel.ts) -> its cue; `haptic` replaces the cue's own vibration, or stands alone. */
  feel: z.record(z.string().min(1), Feel),
});
export type Sound = z.infer<typeof Sound>;

/** Messages for a child who does not read yet (1.8): pictures, the narrator's turn-taking, first-time help. */
const NoticeKindRule = z.strictObject({
  /** Emoji shown as the picture of the message ('' when the thing's own icon says it all). */
  picture: z.string().max(8),
  /** The narrator reads the message aloud. */
  say: z.boolean(),
  /** Moment of sound.json > feel played when the message came without a sound of its own. */
  feel: z.string().min(1).optional(),
  /** Seconds before the same words are read again (default: narration.repeatAfter). */
  repeatAfter: z.number().positive().max(120).optional(),
});
export const Notices = z.strictObject({
  narration: z.strictObject({
    pending: z.number().int().min(1).max(5),
    repeatAfter: z.number().positive().max(120),
    lead: z.number().positive().max(10),
    perChar: z.number().positive().max(1),
    gap: z.number().min(0).max(3),
  }),
  toast: z.strictObject({ seconds: z.number().min(1).max(10), max: z.number().int().min(1).max(6) }),
  /** A message's own sound is skipped when the player's action was heard less than this many seconds ago. */
  quiet: z.number().min(0).max(2),
  /** Stuck game (core/safety.ts): seconds and frames of failure in a row, and seconds of lost graphics, before the card with its button appears. */
  safety: z.strictObject({
    seconds: z.number().min(1).max(60),
    frames: z.number().int().min(1).max(600),
    contextLostSeconds: z.number().min(1).max(60),
  }),
  /** Break reminder (game/progress/rest.ts): the choices an adult is offered (minutes, 0 = none) and the warning time before the break. */
  rest: z.strictObject({
    options: z.array(z.number().int().min(0).max(240)).min(2).max(8),
    warnSeconds: z.number().min(0).max(600),
  }),
  /** Message kind (core/notices.ts) -> how it is shown and heard. */
  kinds: z.record(z.string().min(1), NoticeKindRule),
  /** First-time help (game/progress/coach.ts): seconds before the first hint, between two hints, on screen; times a hint is offered; things in the bag before the bag is shown. */
  hints: z.strictObject({
    firstDelay: z.number().min(0).max(120),
    gap: z.number().min(1).max(600),
    show: z.number().min(2).max(60),
    tries: z.number().int().min(1).max(10),
    bagItems: z.number().int().min(1).max(50),
  }),
});
export type Notices = z.infer<typeof Notices>;

const NineSlice = z.strictObject({ texture: UiId, slices: z.tuple([z.number(), z.number(), z.number(), z.number()]) });
export const Interface = z.strictObject({
  panel: NineSlice,
  button: NineSlice,
  joystick: UiId,
  thumb: UiId,
  bar: UiId,
  fill: UiId,
  cursor: UiId,
  inventory: UiId,
});
export type Interface = z.infer<typeof Interface>;

/**
 * `yaw` (radians) and `scale` are optional: without them a prop turns by the golden-angle spread
 * of its index and keeps the size of its model (1.10: the park rides are placed by hand).
 */
export const ZoneProp = z.strictObject({
  ...Presentation,
  position: Vec3,
  yaw: z.number().optional(),
  scale: z.number().min(0.25).max(4).optional(),
});
export const Zone = z.strictObject({
  id: BiomeId,
  atlas: TextureId,
  heightmap: TextureId,
  splat: TextureId,
  splatChannels: z.tuple([z.string(), z.string(), z.string(), z.string()]),
  music: AudioId,
  nightMusic: AudioId,
  ambience: AudioId,
  step: AudioId.optional(),
  water: AudioId.optional(),
  props: z.array(ZoneProp),
  npcs: z.array(z.strictObject({ npc: Slug, ...Presentation, position: Vec3 })),
  pointsOfInterest: z.array(z.strictObject({ id: Slug, ...Presentation, position: Vec3 })),
  triggers: z.array(z.strictObject({ event: Slug, position: Vec3, radius: z.number().positive() })),
  terrainMeters: z.strictObject({ width: z.number().positive(), depth: z.number().positive(), height: z.number().positive() }),
  placementHeight: z.literal('offset-from-terrain'),
});
export type Zone = z.infer<typeof Zone>;

/**
 * Engine settings authored by the dev team (not by the asset pipeline).
 * Every value here is provisional until the pipeline provides it; see MISSING_ASSETS.md.
 */
const Positive = z.number().positive();
const PaletteKey = z.string().regex(/^[a-z]+$/);

export const MovementSettings = z.strictObject({
  radius: Positive,
  walkSpeed: Positive,
  runSpeed: Positive,
  acceleration: Positive,
  airControl: z.number().min(0).max(1),
  turnSpeed: Positive,
  gravity: Positive,
  jumpSpeed: Positive,
  coyoteTime: z.number().min(0),
  jumpBuffer: z.number().min(0),
  stepHeight: z.number().min(0),
  maxFallSpeed: Positive,
  glide: z.strictObject({ fallSpeed: Positive, speed: Positive, minHeight: z.number().min(0) }),
  swim: z.strictObject({
    speed: Positive,
    depthToSwim: Positive,
    floatDepth: z.number().min(0),
    diveSpeed: Positive,
    buoyancy: Positive,
    jumpSpeed: Positive,
  }),
  climb: z.strictObject({ speed: Positive, mantleSpeed: Positive, pushOffSpeed: Positive, attachAngle: z.number().min(0).max(1) }),
  hardLandingSpeed: Positive,
});
export type MovementSettings = z.infer<typeof MovementSettings>;

/** Procedural plant id (src/game/world/floraIds.ts), for plants the pipeline does not ship yet. */
export const FloraModelId = z.string().regex(/^proc\.[a-z0-9-]+$/, 'expected proc.<id>');
export const VegetationRule = z.strictObject({
  models: z.array(z.union([ModelId, FloraModelId])).min(1),
  /** Splat channel name the plants grow on, and the minimum weight of that channel. */
  channel: z.string(),
  minWeight: z.number().min(0).max(1),
  /** Plants per square meter where the channel is fully present. */
  density: z.number().min(0),
  scale: z.tuple([Positive, Positive]),
  /** Minimum height above the water level (meters). */
  aboveWater: z.number(),
  wind: z.boolean(),
  /** Free radius kept around each plant and away from colliders (meters). */
  clearance: z.number().min(0).optional(),
  /** Groves and meadows: plants only where a smooth noise of this size (meters) passes the threshold. */
  cluster: z.strictObject({ size: Positive, threshold: z.number().min(0).max(1), invert: z.boolean().optional(), seed: z.number().int().optional() }).optional(),
  /** Maximum ground slope (rise over run); trees do not grow on cliffs. */
  maxSlope: Positive.optional(),
  /** Maximum height above the water (meters). */
  maxAboveWater: z.number().optional(),
  /** Floats on the water (lily pads): placed where the ground is 0.1 to `floatDepth` meters under the surface. */
  floatDepth: Positive.optional(),
  /** Grows on the sea floor: where the water is between these depths (meters). */
  depth: z.tuple([z.number().min(0), Positive]).optional(),
});
export type VegetationRule = z.infer<typeof VegetationRule>;

export const WeatherState = z.strictObject({
  weight: z.number().min(0),
  clouds: z.number().min(0).max(1),
  rain: z.number().min(0).max(1),
  wind: z.number().min(0),
  light: z.number().min(0).max(1),
});
export type WeatherState = z.infer<typeof WeatherState>;
const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'expected #rrggbb');
/** Painted sky and round sea (src/game/world/skyDome.ts, environment.ts). */
export const SkySettings = z.strictObject({
  dayZenith: Hex,
  dayHorizon: Hex,
  sunsetHorizon: Hex,
  sunsetGlow: Hex,
  nightZenith: Hex,
  nightHorizon: Hex,
  overcast: Hex,
  sun: Hex,
  moon: Hex,
  sunSize: Positive,
  moonSize: Positive,
  crescentOffset: z.tuple([z.number(), z.number()]),
  cloudBase: z.number().min(0).max(1),
  cloudScale: Positive,
  cloudSpeed: z.number().min(0),
  starDensity: z.number().min(0).max(1),
  seaRadius: Positive,
  seaFade: z.tuple([Positive, Positive]),
  skyRadius: Positive,
});
export type SkySettings = z.infer<typeof SkySettings>;

export const WeatherSettings = z.strictObject({
  seed: z.number().int(),
  minMinutes: Positive,
  maxMinutes: Positive,
  states: z.record(z.string(), WeatherState),
  rainParticles: z.number().int().min(0),
  rainTexture: TextureId,
  rainArea: Positive,
});
export type WeatherSettings = z.infer<typeof WeatherSettings>;

export const AnimationKey = z.enum(['idle', 'walk', 'run', 'jump', 'fall', 'glide', 'swim', 'dive', 'climb']);
export type AnimationKey = z.infer<typeof AnimationKey>;

export const CameraSettings = z.strictObject({
  radius: Positive,
  beta: z.number(),
  minRadius: Positive,
  maxRadius: Positive,
  pitchMin: z.number(),
  pitchMax: z.number(),
  /** Lowest elevation of the camera arm; below it the view tilts up instead. */
  armPitchMin: z.number(),
  targetHeight: z.number(),
  groundClearance: z.number().min(0),
  followSharpness: Positive,
  zoomSharpness: Positive,
});
export type CameraSettings = z.infer<typeof CameraSettings>;

/**
 * Engine settings authored by the dev team (not by the asset pipeline).
 * Every value here is provisional until the pipeline provides it; see MISSING_ASSETS.md.
 */
/** Outfits of the main character (player-skins.json, "Le vestiaire de Layjou"). */
export const PlayerSkin = z.strictObject({
  id: Slug,
  /** French display name from the pipeline; the UI uses i18n `skin.<id>`. */
  name: z.string().min(1),
  model: ModelId,
  icon: IconId,
});
export const PlayerSkins = z.array(PlayerSkin).min(1);
export type PlayerSkin = z.infer<typeof PlayerSkin>;

export const EngineSettings = z.strictObject({
  player: z.strictObject({
    /** Fallback model when no skin can be loaded. */
    model: ModelId,
    /** Outfit worn in a new game (player-skins.json id). */
    defaultSkin: Slug,
    /** 1.5.2: the player's mouth, built in code (src/game/player/face.ts). Colours are palette keys. */
    face: z.strictObject({ colors: z.strictObject({ mouth: z.string(), tongue: z.string() }), width: Positive, height: Positive, y: z.number() }),
    /** Equipped tool shown in the hand (src/game/player/heldTool.ts). */
    heldTools: z.strictObject({
      hand: z.string(),
      grip: z.number().min(0).max(1),
      hiddenIn: z.array(z.string()),
      tools: z.record(z.string(), z.strictObject({ length: Positive, pitch: z.number(), yaw: z.number(), roll: z.number() })),
    }),
    animations: z.array(z.string()).min(1),
    /** Ordered candidates per state: the first clip present in the rig is used. */
    animationMap: z.record(AnimationKey, z.array(z.string()).min(1)),
  }),
  terrain: z.strictObject({
    subdivisions: z.number().int().min(16).max(512),
    /** >1 gives crisper, organic borders between splat channels. */
    blendSharpness: z.number().min(1).max(8),
    patternScale: Positive,
    shoreline: z.strictObject({ wet: PaletteKey, foam: PaletteKey, wetHeight: z.number().min(0), foamWidth: z.number().min(0) }),
    /** Look of each splat channel name used by the zones: palette colors plus procedural pattern amounts. */
    channels: z.record(
      z.string(),
      z.strictObject({
        base: PaletteKey,
        shade: PaletteKey,
        accent: PaletteKey,
        ripple: z.number().min(0).max(1),
        speckle: z.number().min(0).max(1),
      }),
    ),
    /** Realism layer: cliffs, macro tint, snow, seabed, caustics, aerial haze. Zones may override a few keys. */
    realism: z.strictObject({
      cliff: PaletteKey,
      cliffShade: PaletteKey,
      warm: PaletteKey,
      cool: PaletteKey,
      macro: z.number().min(0).max(1),
      snow: PaletteKey,
      deep: PaletteKey,
      caustics: z.number().min(0).max(1),
      haze: PaletteKey,
      hazeDensity: z.number().min(0),
      underwaterHaze: PaletteKey,
      zones: z.partialRecord(
        z.enum(['beach', 'forest', 'mountain', 'park', 'festival']),
        z.strictObject({ cliff: PaletteKey, cliffShade: PaletteKey, warm: PaletteKey, cool: PaletteKey, macro: z.number().min(0).max(1), snowLine: z.number().min(0).max(1) }).partial(),
      ),
    }),
    /** Per-biome overrides of the channel looks (the forest's grass is darker than the beach's). */
    zoneChannels: z.partialRecord(z.enum(['beach', 'forest', 'mountain', 'park', 'festival']), z.record(z.string(), z.strictObject({ base: PaletteKey, shade: PaletteKey, accent: PaletteKey, ripple: z.number().min(0).max(1), speckle: z.number().min(0).max(1) }))).optional(),
  }),
  /**
   * levelRatio: water height as a fraction of terrain height. The pipeline terrains end at height 0,
   * so a sea floor sloping down beyond the terrain edge (seabedSlope m/m, down to seabedDepth m)
   * gives deep water for swimming, within swimMargin meters of the edge.
   */
  water: z.record(
    BiomeId,
    z.strictObject({ levelRatio: z.number().min(0).max(1), swimMargin: z.number().min(0), seabedDepth: z.number().min(0), seabedSlope: Positive }),
  ),
  movement: MovementSettings,
  camera: CameraSettings,
  /** Point-of-interest ids whose bounds can be climbed, per zone. */
  climbable: z.record(BiomeId, z.array(Slug)),
  collision: z.strictObject({ minPropRadius: z.number().min(0), radiusScale: Positive }),
  time: z.strictObject({
    dayLengthMinutes: Positive,
    startHour: z.number().min(0).max(24),
    dawnHour: z.number().min(0).max(24),
    duskHour: z.number().min(0).max(24),
    transitionHours: Positive,
    nightTint: PaletteKey,
    nightStrength: z.number().min(0).max(1),
    sunElevationMax: Positive,
  }),
  weather: WeatherSettings,
  sky: SkySettings,
  /** Step 8+: the archipelago (island grid, bridges between linked islands, horizon impostors). */
  world: z.strictObject({
    spacing: Positive,
    /** 1.6.1: the next island is loaded quietly when the player is this close to the middle of a channel (m). */
    prefetch: z.number().min(0),
    cells: z.partialRecord(BiomeId, z.tuple([z.number().int(), z.number().int()])),
    links: z.array(z.tuple([BiomeId, BiomeId])),
    bridge: z.strictObject({
      width: Positive,
      deckAbove: Positive,
      ramp: Positive,
      lateralRange: z.number().min(0),
      step: Positive,
      /** A landing must be this far above the water. */
      margin: z.number().min(0),
      /** The player arrives this far inside the middle line of the channel. */
      inset: Positive,
      colors: z.strictObject({ planks: z.array(PaletteKey).min(1), posts: PaletteKey, rope: PaletteKey, flags: z.array(PaletteKey).min(1) }),
      lantern: ModelId.optional(),
    }),
    impostor: z.strictObject({ subdivisions: z.number().int().min(8).max(256), vegetationDistance: Positive }),
  }),
  vegetation: z.strictObject({
    chunkSize: Positive,
    maxDistance: Positive,
    /** Sway (m at the tip) of the procedural plants: sea floor (current) and land (times the wind). */
    flora: z.strictObject({ seaSway: Positive, landSway: Positive }),
    zones: z.record(BiomeId, z.array(VegetationRule)),
  }),
  render: z.strictObject({
    maxDevicePixelRatio: z.number().positive(),
    /** Step 9: graphics presets and adaptive resolution (see src/core/quality.ts). */
    quality: z.strictObject({
      presets: z.record(
        z.enum(['low', 'medium', 'high']),
        z.strictObject({ pixelRatio: Positive, vegetationDistance: Positive, horizonVegetation: z.boolean(), fishSchools: z.number().int().min(0), softDetail: z.boolean(), ink: z.number().int().min(0) }),
      ),
      adaptive: z.strictObject({ targetFps: Positive, lowerAfter: Positive, raiseAfter: Positive, headroom: z.number().min(0), step: Positive, minRatio: Positive }),
    }),
    /** 1.5: the soft look (see src/shaders/soft.ts). Colours are palette keys; 0 switches an effect off. */
    soft: z.strictObject({
      bandSoftness: z.number().min(0).max(0.5),
      ambient: z.number().min(0).max(1),
      rim: z.number().min(0).max(1),
      haze: z.number().min(0),
      grounding: z.number().min(0).max(1),
      grade: z.number().min(0).max(1),
      colors: z.strictObject({ sky: z.string(), bounce: z.string(), rim: z.string(), deep: z.string() }),
      vignette: z.number().min(0).max(1),
      water: z.strictObject({ reflection: z.number().min(0).max(1), sparkle: z.number().min(0).max(1) }),
      grassTip: z.number().min(0).max(0.5),
      fireflies: z.strictObject({ count: z.number().int().min(0).max(200), color: z.string(), size: Positive }),
    }),
    /** 1.6: coloured outlines on characters (see src/game/world/ink.ts). */
    ink: z.strictObject({ pixels: z.number().min(0).max(8), push: z.number().min(0).max(1), shade: z.number().min(0).max(1), mix: z.number().min(0).max(1), distance: Positive, minPart: z.number().min(0).max(1) }),
    drawCallBudget: z.number().int().positive(),
    toonRamp: TextureId,
    clearColor: z.string(),
  }),
});
export type EngineSettings = z.infer<typeof EngineSettings>;

// ---------- controls (dev-authored defaults, remappable at runtime) ----------
export const Action = z.enum(['moveForward', 'moveBack', 'moveLeft', 'moveRight', 'jump', 'run', 'dive', 'interact', 'useTool', 'nextTool', 'inventory', 'menu']);
export type Action = z.infer<typeof Action>;
export const ButtonAction = z.enum(['jump', 'run', 'dive', 'interact', 'useTool', 'nextTool', 'inventory', 'menu']);
export type ButtonAction = z.infer<typeof ButtonAction>;

export const Controls = z.strictObject({
  keyboard: z.record(Action, z.array(z.string().min(1))),
  gamepad: z.record(ButtonAction, z.array(z.number().int().min(0))),
  gamepadAxes: z.strictObject({ moveX: z.number().int(), moveY: z.number().int(), lookX: z.number().int(), lookY: z.number().int() }),
  deadzone: z.number().min(0).max(0.9),
  runThreshold: z.number().min(0).max(1),
  lookSpeed: z.strictObject({ mouse: Positive, touch: Positive, gamepad: Positive }),
  hapticsDefault: z.boolean(),
  /** 1.7: named vibrations. Native: impact / notification / plain vibration; web: a vibrate pattern in ms. */
  haptics: z.strictObject({
    minGapMs: z.number().int().min(0).max(500),
    cues: z.record(
      z.string().min(1),
      z
        .strictObject({
          impact: z.enum(['light', 'medium', 'heavy']).optional(),
          notify: z.enum(['success', 'warning']).optional(),
          vibrate: z.number().int().min(10).max(600).optional(),
          web: z.array(z.number().int().min(1).max(600)).min(1).max(7),
        })
        .refine((c) => [c.impact, c.notify, c.vibrate].filter((v) => v !== undefined).length === 1, { message: 'one of impact, notify or vibrate' }),
    ),
  }),
});
export type Controls = z.infer<typeof Controls>;

// ----- Gameplay (step 4, dev-authored and provisional until the pipeline provides it) -----
export const LootEntry = z.strictObject({ item: Slug, weight: Positive, min: z.number().int().positive(), max: z.number().int().positive() })
  .refine((l) => l.max >= l.min, 'max < min');
export const ToolAction = z.enum(['dig', 'shake', 'net', 'cast', 'water', 'glide']);
export type ToolAction = z.infer<typeof ToolAction>;
export const ToolSettings = z.strictObject({
  action: ToolAction,
  /** Reach in meters in front of the player. */
  range: Positive,
  /** Seconds between two uses. */
  cooldown: z.number().min(0),
  loot: Slug.optional(),
  /** Models the tool acts on (vegetation or props). */
  targets: z.array(ModelId).optional(),
  sound: AudioId.optional(),
});
export type ToolSettings = z.infer<typeof ToolSettings>;
const SeasonLook = z.strictObject({
  grass: z.string().regex(/^#[0-9a-f]{6}$/i),
  amount: z.number().min(0).max(1),
  weather: z.record(z.string(), z.number().min(0)),
  drift: z.strictObject({ color: z.string().regex(/^#[0-9a-f]{6}$/i), rate: z.number().min(0) }).nullable(),
  snow: z.boolean(),
});

export const Gameplay = z.strictObject({
  $comment: z.string().optional(),
  /** Accessories (clothes.json): the dye colours offered in the wardrobe (multiply COLOR_0). */
  wardrobe: z.strictObject({ dyes: z.array(z.string().regex(/^#[0-9a-f]{6}$/i)).min(2) }),
  /** Step 8b: NPC daily strolls on waypoints around their spot. */
  npcRoutine: z.strictObject({
    radius: Positive,
    speed: Positive,
    pause: z.tuple([z.number().min(0), z.number().min(0)]),
    wakeHour: z.number().min(0).max(24),
    sleepHour: z.number().min(0).max(24),
    stopRadius: Positive,
  }),
  /** Step 8b: a friend visits the cabin, chosen by the furniture colours and friendship. */
  visitors: z.strictObject({
    minFurniture: z.number().int().min(0),
    minHearts: z.number().int().min(0),
    fromHour: z.number().min(0).max(24),
    toHour: z.number().min(0).max(24),
  }),
  /** Step 8b: seasons follow the saved day (day 1 = first day of spring). */
  seasons: z.strictObject({
    daysPerSeason: z.number().int().positive(),
    looks: z.strictObject({ spring: SeasonLook, summer: SeasonLook, autumn: SeasonLook, winter: SeasonLook }),
  }),
  inventory: z.strictObject({
    slots: z.number().int().positive(),
    stackSize: z.number().int().positive(),
    unstackable: z.array(ItemKind),
  }),
  startInventory: z.array(z.strictObject({ item: Slug, count: z.number().int().positive() })),
  interaction: z.strictObject({
    radius: Positive,
    /** Minimum cos(angle) between the player's facing and the target (0 = 90°). */
    facingDot: z.number().min(-1).max(1),
  }),
  /** Zone props whose model is an item's model can be picked up; they come back after respawnHours (game time). */
  pickups: z.strictObject({ respawnHours: Positive, sound: AudioId }),
  dig: z.strictObject({ channels: z.array(z.string()).min(1), minWeight: z.number().min(0).max(1), cellSize: Positive, respawnHours: Positive }),
  /** Vegetable plots (src/game/interaction/gardens.ts): the shovel finds the plot's crop. */
  gardens: z.strictObject({
    seed: z.number().int(),
    radius: z.tuple([Positive, Positive]),
    minSpacing: Positive,
    perZone: z.record(BiomeId, z.number().int().min(0)),
    crops: z.record(Slug, z.strictObject({ leaf: z.string().regex(/^#[0-9a-fA-F]{6}$/), top: z.string().regex(/^#[0-9a-fA-F]{6}$/) })),
    cropShare: z.number().min(0).max(1),
    count: z.tuple([z.number().int().positive(), z.number().int().positive()]),
    margin: z.number().min(0),
    maxSlope: Positive,
    minHeight: z.number().min(0),
  }),
  harvest: z.strictObject({ respawnHours: Positive }),
  tools: z.record(Slug, ToolSettings),
  loot: z.record(Slug, z.array(LootEntry).min(1)),
  /** Crafting stations (tool items) and the recipes each one makes. */
  stations: z.record(Slug, z.strictObject({ recipes: z.array(Slug).min(1), sound: AudioId })),
  /** Where stations stand: point of interest id per biome. */
  stationPlacements: z.record(BiomeId, z.array(z.strictObject({ station: Slug, poi: Slug }))),
  sounds: z.strictObject({ equip: AudioId, menuOpen: AudioId, menuClose: AudioId, fail: AudioId }),
  /** Step 5: friendship (5 levels) and how many points each action gives. */
  social: z.strictObject({
    levels: z.array(z.number().int().min(0)).length(5),
    points: z.strictObject({ talk: z.number().int(), favorite: z.number().int(), liked: z.number().int(), neutral: z.number().int(), quest: z.number().int() }),
    likedKinds: z.array(ItemKind),
    questSound: AudioId,
    giftSound: AudioId,
  }),
  /** Step 6: fishing with the rod (fish come from fish.json, filtered by biome). */
  fishing: z.strictObject({
    waitSeconds: z.tuple([Positive, Positive]),
    nibbles: z.tuple([z.number().int().min(0), z.number().int().min(0)]),
    nibbleSeconds: Positive,
    biteWindow: Positive,
    minDepth: Positive,
    /** Relative chance per fish id (missing = 1). */
    weights: z.record(Slug, Positive),
    sounds: z.strictObject({ cast: AudioId, nibble: AudioId, bite: AudioId, catch: AudioId, escape: AudioId }),
  }),
  /** Step 6: butterflies and other bugs caught with the net (bugs.json, by biome and time of day). */
  bugs: z.strictObject({ maxActive: z.number().int().min(0), spawnRadius: z.tuple([Positive, Positive]), height: z.tuple([z.number(), z.number()]), speed: Positive, respawnSeconds: Positive }),
  /** Step 7: the player's cabin (built from cabins.json parts) and its decoration grid. */
  home: z.strictObject({
    zone: BiomeId,
    cabin: Slug,
    /** Cabin origin (first floor cell) in world space; y is taken from the terrain. */
    position: z.tuple([z.number(), z.number()]),
    gridStep: Positive,
    wallMargin: z.number().min(0),
    /**
     * Two-sided roof built over the whole cabin (ridge from the door side to the back), replacing the
     * one-sided cabin-roof modules: rise of the ridge above the wall tops, eave overhang, thickness (m).
     */
    roof: z.strictObject({ rise: Positive, overhang: z.number().min(0), thickness: Positive }).optional(),
    sounds: z.strictObject({ enter: AudioId, rotate: AudioId, store: AudioId, fail: AudioId }),
  }),
  /** Step 8: travel between biomes from a trail sign (one per zone; spawned where the zone has none). */
  travel: z.strictObject({
    sign: ModelId,
    /** Where to stand a sign in zones whose props have none, [x, z] in meters. */
    signs: z.partialRecord(BiomeId, z.tuple([z.number(), z.number()])),
    order: z.array(BiomeId).min(1),
    sound: AudioId,
  }),
  /** Step 8: park restoration puzzle. Each ride (park-restoration.json) needs items to be repaired. */
  park: z.strictObject({
    zone: BiomeId,
    rides: z.record(Slug, z.strictObject({ needs: z.array(z.strictObject({ item: Slug, count: z.number().int().positive() })).min(1) })),
    reward: z.strictObject({ item: Slug, count: z.number().int().positive() }),
    fail: AudioId,
  }),
  /** Step 8+: fish schools seen while swimming and diving (fish.json species, scaled from their real length). */
  underwater: z.strictObject({
    schools: z.number().int().min(0),
    schoolSize: z.tuple([z.number().int().positive(), z.number().int().positive()]),
    spawnRadius: z.tuple([Positive, Positive]),
    minDepth: Positive,
    /** Species at least this long swim alone or in pairs. */
    bigFishCm: Positive,
    /** Visual exaggeration of the real length, so a 10 cm fish reads on a phone screen. */
    sizeScale: Positive,
    speed: Positive,
    fleeRadius: Positive,
    /** Yaw that turns the model's head toward +Z. */
    modelYaw: z.number(),
    colors: z.strictObject({ shallow: z.string(), bright: z.string() }),
    /** Procedural ambience under water; other sounds go through a low-pass at muffleHz. */
    sound: z.strictObject({ level: z.number().min(0).max(1), muffleHz: Positive, duckAmbience: z.number().min(0).max(1), rumbleHz: Positive, bubblesPerSecond: z.number().min(0) }),
    /** Random behaviour: mood changes (pause / cruise / burst), sharp turns, individual detours (m). */
    wander: z.strictObject({
      moodSeconds: z.tuple([Positive, Positive]),
      pauseChance: z.number().min(0).max(1),
      burstChance: z.number().min(0).max(1),
      burstSpeed: Positive,
      sharpTurnChance: z.number().min(0).max(1),
      turnJitter: z.number().min(0),
      individual: z.number().min(0),
    }),
  }),
  /** Spoken dialogues (src/core/voice.ts): voice-name hints and a pitch/rate per NPC. */
  voice: z.strictObject({
    femaleHints: z.array(z.string()),
    maleHints: z.array(z.string()),
    profiles: z.record(z.string(), z.strictObject({ pitch: z.number().min(0.5).max(2), rate: z.number().min(0.5).max(2) })),
    fallback: z.strictObject({ pitch: z.number().min(0.5).max(2), rate: z.number().min(0.5).max(2) }),
    /** Music and ambience level (×) while an NPC speaks, so the voice stays clear. */
    duck: z.number().min(0).max(1),
  }),
  /** Step 8: automatic save (debounced after these events, plus a periodic save). */
  save: z.strictObject({ autosaveSeconds: Positive, debounceSeconds: Positive, triggers: z.array(z.string()) }),
  /** 0.17: toys with no goal. The ball is built in code (striped sphere); colours are palette keys. */
  toys: z.strictObject({
    ball: z.strictObject({ colors: z.array(z.string()).min(2), sounds: z.strictObject({ kick: AudioId, bounce: AudioId, splash: AudioId }) }),
    /** 1.2: singing stones (one note each) and a bouncy mushroom, both built in code. */
    stones: z.strictObject({ count: z.number().int().min(2).max(6), radius: Positive, spacing: Positive, colors: z.array(z.string()).min(2), rim: z.string(), sound: AudioId }),
    mushroom: z.strictObject({ radius: Positive, jump: Positive, colors: z.strictObject({ cap: z.string(), dots: z.string(), stem: z.string() }), sound: AudioId }),
    photo: z.strictObject({ sound: AudioId, poses: z.array(z.enum(['wave', 'cheer'])).min(1) }),
  }),
  /** Step 6: cooking mini-game at the cooking stations. */
  cooking: z.strictObject({
    stations: z.array(Slug),
    rounds: z.number().int().positive(),
    cursorSpeed: Positive,
    zoneWidth: z.number().gt(0).lt(1),
    sounds: z.strictObject({ hit: AudioId, miss: AudioId, start: AudioId }),
  }),
});
export type Gameplay = z.infer<typeof Gameplay>;

// ----- story.json: hand-kept story content (0.18) -----
const SeasonName = z.enum(['spring', 'summer', 'autumn', 'winter']);
export const StoryQuest = z
  .strictObject({
    id: Slug,
    giver: Slug,
    /** The quest of the same giver that must be done first. */
    after: Slug,
    kind: z.enum(['deliver', 'meet', 'repair']),
    item: Slug.optional(),
    quantity: z.number().int().positive().optional(),
    target: Slug.optional(),
    reward: Slug,
  })
  .refine((q) => (q.kind === 'deliver' ? !!q.item && !!q.quantity : q.kind === 'meet' ? !!q.target : !!q.quantity), 'quest fields do not match its kind');
export const ChatterLine = z.strictObject({
  key: z.string().min(1),
  part: z.enum(['dawn', 'day', 'dusk', 'night']).optional(),
  season: SeasonName.optional(),
  weather: z.string().optional(),
  minLevel: z.number().int().min(0).max(4).optional(),
});
export const Habitat = z.strictObject({ zone: BiomeId, seasons: z.array(SeasonName).min(1).optional() });
export const RideDef = z.strictObject({
  motion: z.enum(['wheel', 'spin', 'lift', 'prize']),
  seconds: z.number().min(0),
  radius: z.number().min(0),
  height: z.number().min(0),
  turns: z.number().min(0),
  /** Lift: height above the ride's base where the rider stands, at scale 1 (the balloon's basket). */
  seat: z.number().min(0).optional(),
  prizes: z.array(z.strictObject({ item: Slug, weight: Positive })).min(1).optional(),
});
export const Story = z.strictObject({
  $comment: z.string().optional(),
  quests: z.array(StoryQuest),
  /** Small talk per NPC: the texts are in src/i18n (key), the conditions here. */
  chatter: z.record(Slug, z.array(ChatterLine).min(1)),
  /** Where fish and butterflies live (island and seasons); a missing species keeps its pipeline biome. */
  habitats: z.strictObject({ fish: z.record(Slug, z.array(Habitat).min(1)), bugs: z.record(Slug, z.array(Habitat).min(1)) }),
  /** Extra recipes (the model, icon and sound are the result item's). */
  recipes: z.array(z.strictObject({ id: Slug, inputs: z.array(z.strictObject({ item: Slug, count: z.number().int().positive() })).min(1), result: Slug })),
  /** What a repaired park ride does when the player uses it. */
  rides: z.record(Slug, RideDef),
  /** 0.19: the present each friend gives at friendship levels 1, 2, 3 and 4. */
  friendGifts: z.record(Slug, z.array(Slug).min(1).max(4)),
  /** The treat every friend hands out on the first day of a season. */
  festivals: z.record(SeasonName, z.strictObject({ item: Slug })),
  /** The wrapped present that waits somewhere new on each island every day. */
  surprise: z.strictObject({ colors: z.tuple([z.string(), z.string()]), items: z.array(z.strictObject({ item: Slug, weight: Positive })).min(1) }),
  /** 1.2: what friends may ask for each day, and what they give back. */
  /** 1.4: the party games of the festival island (rules, colours, sounds, prizes). */
  party: z.strictObject({
    tray: z.number().int().positive(),
    reach: Positive,
    crateReach: Positive,
    hide: z.strictObject({ count: z.number().int().positive(), findRadius: Positive }),
    conga: z.strictObject({ gap: Positive, floor: z.tuple([z.number(), z.number()]), floorRadius: Positive }),
    bubbles: z.strictObject({ goal: z.number().int().positive(), max: z.number().int().positive(), every: Positive, reach: Positive, fieldRadius: Positive }),
    colors: z.strictObject({ berry: z.string(), mint: z.string(), citrus: z.string() }),
    bubbleColors: z.array(z.string()).min(1),
    sounds: z.strictObject({ serve: AudioId, wrong: AudioId, refill: AudioId, found: AudioId, giggle: AudioId, join: AudioId, pop: AudioId, win: AudioId, start: AudioId }),
    prizes: z.array(Slug).min(1),
    /** Stadium floodlights around the party field: on at night (palette keys for the colours). */
    floodlights: z.strictObject({
      spots: z.array(z.tuple([z.number(), z.number()])).min(1).max(4),
      aims: z.array(z.tuple([z.number(), z.number()])).min(1).max(4),
      height: Positive,
      radius: Positive,
      strength: Positive,
      colors: z.strictObject({ mast: z.string(), head: z.string(), base: z.string(), light: z.string() }),
      onBelow: z.number().min(0).max(1),
      stagger: z.number().min(0),
      fade: Positive,
      beam: z.number().min(0).max(1),
    }).refine((f) => f.spots.length === f.aims.length, { message: 'one aim per floodlight' }),
  }),
  requests: z.strictObject({ perDay: z.number().int().positive(), wants: z.array(z.strictObject({ item: Slug, count: z.number().int().positive() })).min(1), rewards: z.array(Slug).min(1) }),
});
export type Story = z.infer<typeof Story>;

// ----- store.json: in-app purchases (step 9) -----
/** Store product or entitlement id (snake or kebab case, as App Store Connect / Play Console accept). */
export const ProductId = z.string().regex(/^[a-z0-9]+([_-][a-z0-9]+)*$/, 'expected snake_case or kebab-case id');
/** Platform product id: lowercase letters, digits, dots and underscores (valid on both stores). */
export const PlatformProductId = z.string().regex(/^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/, 'expected a reverse-DNS product id');
export const LocalText = z.strictObject({ fr: z.string().min(1), en: z.string().min(1) });
/** The whole game is free: the shop only sells accessory packs (cosmetics, non-consumable). */
export const StoreProductKind = z.enum(['cosmetic_pack']);
/** Accessories a pack unlocks; every id is checked against the other data files (references.ts). */
export const StoreUnlocks = z
  .strictObject({
    furniture: z.array(Slug).optional(),
    clothes: z.array(Slug).optional(),
    skins: z.array(Slug).optional(),
  })
  .refine((u) => Object.values(u).some((ids) => ids && ids.length), { message: 'a pack unlocks at least one accessory' });
export const StoreProduct = z.strictObject({
  id: ProductId,
  kind: StoreProductKind,
  /** RevenueCat entitlement granted by the purchase (non-consumable). */
  entitlement: ProductId,
  storeProductIds: z.strictObject({ ios: PlatformProductId, android: PlatformProductId }),
  /**
   * Price target used to configure the stores only. The game never displays it: prices shown
   * to players are the localized ones returned by the store.
   */
  targetPrice: z.strictObject({ amount: z.number().positive(), currency: z.literal('EUR') }),
  title: LocalText,
  description: LocalText,
  icon: IconId.optional(),
  preview: ModelId.optional(),
  unlocks: StoreUnlocks,
});
export const StoreCatalog = z
  .strictObject({
    revenueCat: z.strictObject({ offering: ProductId }),
    /** Privacy policy page, opened behind the parental gate (required in-app by Apple and Google). */
    links: z.strictObject({ privacy: z.url({ protocol: /^https$/ }) }),
    products: z.array(StoreProduct),
  })
  .superRefine((c, ctx) => {
    const ids = c.products.map((p) => p.id);
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: 'custom', message: 'duplicate product id' });
    for (const os of ['ios', 'android'] as const) {
      const platform = c.products.map((p) => p.storeProductIds[os]);
      if (new Set(platform).size !== platform.length) ctx.addIssue({ code: 'custom', message: `duplicate ${os} product id` });
    }
  });
export type StoreCatalog = z.infer<typeof StoreCatalog>;
export type StoreProduct = z.infer<typeof StoreProduct>;
