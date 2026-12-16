import { z } from 'zod';

/**
 * Layjou Buzz — zod schemas for the Codex pipeline catalogs (Step 0 draft).
 *
 * Sources of truth (asset drop "Layjou-Buzz-Assets", 2026-12-04):
 *   public/assets/buzz/universe.json            -> Universe
 *   public/assets/buzz/manifest.json            -> PackManifest (one per pack: buzz, prairie, cristallis, ...)
 *   public/assets/buzz/catalog.json             -> pack "buzz" (Pastelia slice, ship, Bulbine, Tournelle)
 *   public/assets/buzz/<pack>/catalog.json      -> one catalog per planet pack
 *
 * Rules, same as Layjou World's src/data/schemas.ts:
 *   - objects are strict: an unknown key means the pipeline changed and the code must be reviewed;
 *   - ids are matched by prefix, never invented; cross-file references are checked separately
 *     (see references() at the bottom), against the union of manifest asset ids and catalog ids.
 *
 * Fork (D1 = B): lives with the game data; validated in tests/unit/buzzData.test.ts.
 */

// ---------- ids ----------
const prefixed = (prefix: string) =>
  z.string().regex(new RegExp(`^${prefix}[a-z0-9_]+$`), `expected ${prefix}<id>`);

export const PlanetId = prefixed('planet_');
export const ZoneId = prefixed('zone_');
export const NpcId = prefixed('npc_');
export const QuestId = prefixed('quest_');
export const ItemId = prefixed('item_');
export const EventId = prefixed('event_');
export const SpeciesId = prefixed('species_');
export const PuzzleId = prefixed('puzzle_');
export const MinigameId = prefixed('minigame_');
export const CosmeticId = prefixed('cosmetic_');
export const RideId = z.string().regex(/^(attraction|ride_preview)_[a-z0-9_]+$/);
export const LineId = prefixed('line_');
export const MusicId = prefixed('score_');
/** Buzz assets use `<kind>_<pack>_<name>`; World assets keep their `model.` / `icon.` dotted ids. */
export const ModelRef = z.string().regex(/^(model\.[a-z0-9-]+|(alien|prop_space|creature|ride|ship|terrain|wear_space|cosmetic_model)_[a-z0-9_]+)$/);
export const IconRef = z.string().regex(/^(icon\.[a-z0-9-]+|icon_[a-z0-9_]+)$/);
export const AudioRef = z.string().regex(/^(audio\.[a-z0-9-]+|audio_[a-z0-9_]+)$/);
export const TextureRef = z.string().regex(/^texture_[a-z0-9_]+$/);
/** Keys of tools/assets/palette.json (World). Checked against the palette at runtime, not here. */
export const PaletteKey = z.string().regex(/^[a-z]+$/);
export const Vec3 = z.tuple([z.number(), z.number(), z.number()]);
export const Sha256 = z.string().regex(/^[0-9a-f]{64}$/);

// ---------- manifests ----------
export const PackAssetType = z.enum(['model', 'icon', 'audio', 'texture', 'ui', 'data']);
export const PackAsset = z.strictObject({
  id: z.string().min(1),
  path: z.string().min(1),
  type: PackAssetType,
  planet: PlanetId,
  sha256: Sha256,
  bytes: z.number().int().nonnegative(),
  triangleBudget: z.number().int().nonnegative(),
  dependencies: z.array(z.string()),
});
export type PackAsset = z.infer<typeof PackAsset>;

export const PackManifest = z.strictObject({
  version: z.literal(1),
  base: z.string(),
  initialZone: PlanetId.optional(),
  zones: z.record(PlanetId, z.array(z.string())),
  assets: z.array(PackAsset),
});
export type PackManifest = z.infer<typeof PackManifest>;

export const PackRef = z.strictObject({ path: z.string(), sha256: Sha256, bytes: z.number().int().positive() });

export const UniversePlanet = z.strictObject({
  id: PlanetId,
  name: z.string().min(1),
  zone: ZoneId,
  requiresEvent: EventId.nullable(),
  packs: z.array(z.string().min(1)).min(1),
});
export const Universe = z.strictObject({
  version: z.literal(1),
  initialPlanet: PlanetId,
  initialPacks: z.array(z.string()).min(1),
  planets: z.array(UniversePlanet).length(6),
  atlas: z.strictObject({
    columns: z.number().int().positive(),
    rows: z.number().int().positive(),
    surfaceRowFromTop: z.number().int().nonnegative(),
    surfaces: z.array(z.string()),
  }),
  /** Maps gameplay roles to materials.js effect names (not asset ids). */
  effects: z.record(z.string(), z.string()),
  manifests: z.record(z.string(), PackRef),
});
export type Universe = z.infer<typeof Universe>;

// ---------- planets ----------
export const Planet = z.strictObject({
  id: PlanetId,
  name: z.string().min(1),
  palette: z.array(PaletteKey).length(6),
  zone: ZoneId,
  /** Absent on Pastelia (the starting planet); universe.json carries the same value as null. */
  requiresEvent: EventId.optional(),
});
export const Planets = z.array(Planet);
export type Planet = z.infer<typeof Planet>;

// ---------- aliens ----------
/**
 * Two shapes coexist: the first slice (Bulbine, Tournelle in buzz/catalog.json) has `colors` and
 * no species/personality/likes/planet; later packs have the full record. The game fills the
 * missing fields from the bible (see ASSETS_AUDIT.md, A-07) instead of inventing ids.
 */
export const Alien = z.strictObject({
  id: NpcId,
  name: z.string().min(1),
  model: ModelRef,
  sound: AudioRef,
  icon: IconRef,
  dialogue: LineId,
  quest: QuestId,
  colors: z.array(PaletteKey).optional(),
  species: z.string().optional(),
  personality: z.string().optional(),
  likes: z.array(z.string()).optional(),
  favoriteGifts: z.array(ItemId).optional(),
  planet: PlanetId.optional(),
});
export const Aliens = z.array(Alien);
export type Alien = z.infer<typeof Alien>;

export const DialogueLine = z.strictObject({
  id: LineId,
  speaker: NpcId,
  /** 0 = rencontre, 1 = compagnie, 2 = complicité (bible). The game's 5 friendship levels map onto these 3 tiers (D4). */
  friendshipLevel: z.number().int().min(0).max(2),
  text: z.string().min(1),
  model: ModelRef,
  icon: IconRef,
  sound: AudioRef,
});
export const DialogueLines = z.array(DialogueLine);

// ---------- creatures ----------
export const Creature = z.strictObject({
  id: SpeciesId,
  name: z.string().min(1),
  kind: z.enum(['fauna', 'fish', 'insect']),
  time: z.enum(['morning', 'afternoon', 'evening', 'night']),
  rarity: z.enum(['common', 'uncommon', 'rare']),
  planet: PlanetId,
  model: ModelRef,
  icon: IconRef,
});
export const Creatures = z.array(Creature);

// ---------- Playora: rides, minigames, cosmetics ----------
export const Ride = z.union([
  z.strictObject({ id: RideId, ruin: ModelRef, restored: ModelRef }),
  z.strictObject({
    id: RideId,
    dormant: ModelRef,
    restored: ModelRef,
    manager: NpcId,
    position: Vec3,
    repairItem: ItemId,
  }),
]);
export const Rides = z.array(Ride);

export const MinigameControl = z.enum(['drag_x', 'drag_x_auto_forward', 'tap_ring', 'tap_on_beat', 'drag_or_two_taps']);
export type MinigameControl = z.infer<typeof MinigameControl>;

export const Minigame = z.strictObject({
  id: MinigameId,
  name: z.string().min(1),
  ride: RideId,
  rules: z.string().min(1),
  control: MinigameControl,
  /** Three illustrated difficulty tiers, easiest first. */
  difficulty: z.array(z.string().min(1)).length(3),
  reward: CosmeticId,
  rewardName: z.string().min(1),
  award: z.literal('first_completion'),
  repeat: z.literal('unlimited'),
  /** Kids rules: never any paid randomness. A `true` here fails validation on purpose. */
  paidRandomness: z.literal(false),
});
export const Minigames = z.array(Minigame);
export type Minigame = z.infer<typeof Minigame>;

export const Cosmetic = z.strictObject({
  id: CosmeticId,
  name: z.string().min(1),
  model: ModelRef,
  socket: z.enum(['head', 'body', 'feet']),
});
export const Cosmetics = z.array(Cosmetic);

// ---------- zones ----------
export const PropPlacement = z.strictObject({
  model: ModelRef,
  position: Vec3,
  yaw: z.number(),
  scale: Vec3.optional(),
});
export const CharacterPlacement = z.strictObject({
  speaker: NpcId,
  model: ModelRef.optional(),
  position: Vec3,
  yaw: z.number().optional(),
});
export const Zone = z.strictObject({
  id: ZoneId,
  planet: PlanetId,
  terrain: ModelRef,
  atlas: TextureRef,
  heightmap: TextureRef,
  splat: TextureRef,
  splatChannels: z.array(z.string()).length(4).optional(),
  sky: TextureRef,
  skyEffect: z.string().optional(),
  particle: TextureRef,
  map: TextureRef.optional(),
  music: AudioRef,
  nightMusic: AudioRef.optional(),
  ambience: AudioRef.optional(),
  surfaceEffect: z.string().optional(),
  props: z.array(PropPlacement).min(1),
  propsByFamily: z.record(z.string(), z.array(ModelRef)).optional(),
  materialOverrides: z.array(z.strictObject({ model: ModelRef, effect: z.string() })).optional(),
  visitors: z.array(NpcId),
  characters: z.array(CharacterPlacement),
  wildlife: z.array(SpeciesId).optional(),
  puzzle: PuzzleId.optional(),
  /** Pastelia only. */
  ship: z.string().regex(/^cabin_[a-z0-9_]+$/).optional(),
  preview: RideId.optional(),
  landing: Vec3.optional(),
});
export type Zone = z.infer<typeof Zone>;

/** The catalog keys this draft validates; the others (items, quests, puzzles...) get schemas in Steps 5-6. */
export const CatalogSlice = z.looseObject({
  planets: Planets.optional(),
  aliens: Aliens.optional(),
  creatures: Creatures.optional(),
  rides: Rides.optional(),
  minigames: Minigames.optional(),
  cosmetics: Cosmetics.optional(),
  'dialogues/fr': DialogueLines.optional(),
  'dialogues/en': DialogueLines.optional(),
});

// ---------- cross-file references ----------
export interface ReferenceInput {
  /** Every asset id from the World manifest plus all pack manifests. */
  assetIds: Set<string>;
  planets: Planet[];
  aliens: Alien[];
  minigames: Minigame[];
  cosmetics: z.infer<typeof Cosmetic>[];
  rides: z.infer<typeof Ride>[];
  questIds: Set<string>;
  itemIds: Set<string>;
  eventIds: Set<string>;
  zoneIds: Set<string>;
  lineIds: Set<string>;
}

/** Returns one message per dangling reference; an empty list means the slice is consistent. */
export function references(r: ReferenceInput): string[] {
  const errors: string[] = [];
  const need = (ok: boolean, msg: string) => { if (!ok) errors.push(msg); };
  for (const p of r.planets) {
    need(r.zoneIds.has(p.zone), `${p.id}.zone ${p.zone}`);
    if (p.requiresEvent) need(r.eventIds.has(p.requiresEvent), `${p.id}.requiresEvent ${p.requiresEvent}`);
  }
  const planetIds = new Set(r.planets.map((p) => p.id));
  for (const a of r.aliens) {
    need(r.assetIds.has(a.model), `${a.id}.model ${a.model}`);
    need(r.assetIds.has(a.icon), `${a.id}.icon ${a.icon}`);
    need(r.assetIds.has(a.sound), `${a.id}.sound ${a.sound}`);
    need(r.questIds.has(a.quest), `${a.id}.quest ${a.quest}`);
    need(r.lineIds.has(a.dialogue), `${a.id}.dialogue ${a.dialogue}`);
    if (a.planet) need(planetIds.has(a.planet), `${a.id}.planet ${a.planet}`);
    for (const g of a.favoriteGifts ?? []) need(r.itemIds.has(g), `${a.id}.favoriteGifts ${g}`);
  }
  const rideIds = new Set(r.rides.map((x) => x.id));
  const cosmeticIds = new Set(r.cosmetics.map((c) => c.id));
  for (const m of r.minigames) {
    need(rideIds.has(m.ride), `${m.id}.ride ${m.ride}`);
    need(cosmeticIds.has(m.reward), `${m.id}.reward ${m.reward}`);
  }
  for (const c of r.cosmetics) need(r.assetIds.has(c.model), `${c.id}.model ${c.model}`);
  return errors;
}

// ---------- items, recipes, quests, events, puzzles (steps 5-9) ----------
const Presentation = { model: ModelRef, icon: IconRef, sound: AudioRef };

export const BuzzItem = z.strictObject({ id: ItemId, name: z.string().optional(), ...Presentation });
export const BuzzItems = z.array(BuzzItem);
export type BuzzItem = z.infer<typeof BuzzItem>;

export const BuzzRecipe = z.strictObject({
  id: z.string().regex(/^recipe_[a-z0-9_]+$/),
  inputs: z.array(z.strictObject({ item: ItemId, count: z.number().int().positive() })).min(1),
  result: ItemId,
  model: ModelRef.optional(),
  icon: IconRef.optional(),
  sound: AudioRef.optional(),
});
export const BuzzRecipes = z.array(BuzzRecipe);
export type BuzzRecipe = z.infer<typeof BuzzRecipe>;

/** Steps are plain action keys, or `{action, model|puzzle}` objects (Cristallis): see ASSETS_AUDIT A-07. */
export const QuestStep = z.union([
  z.string().regex(/^[a-z_]+$/),
  z.strictObject({ action: z.string().regex(/^[a-z_]+$/), model: ModelRef.optional(), puzzle: PuzzleId.optional() }),
]);
export const BuzzQuest = z.strictObject({
  id: QuestId,
  giver: NpcId,
  item: ItemId,
  quantity: z.number().int().positive(),
  /** An item, or a wearable model (Tournelle rewards `wear_space_helmet`). */
  reward: z.union([ItemId, ModelRef]),
  steps: z.array(QuestStep).length(3),
  puzzle: PuzzleId.optional(),
  model: ModelRef.optional(),
  icon: IconRef.optional(),
  sound: AudioRef.optional(),
});
export const BuzzQuests = z.array(BuzzQuest);
export type BuzzQuest = z.infer<typeof BuzzQuest>;
export type QuestStep = z.infer<typeof QuestStep>;

export const BuzzEvent = z.strictObject({
  id: EventId,
  action: z.enum(['repair', 'restore', 'plant']),
  quest: QuestId.optional(),
  quests: z.array(QuestId).optional(),
  item: ItemId.optional(),
  target: z.string().optional(),
});
export const BuzzEvents = z.array(BuzzEvent);
export type BuzzEvent = z.infer<typeof BuzzEvent>;

export const Mirror = z.strictObject({
  model: ModelRef,
  position: Vec3,
  yaw: z.number(),
  shape: z.string(),
  initial: z.number().int().min(0).max(3),
  target: z.number().int().min(0).max(3),
  receiver: ModelRef,
});
export const Puzzle = z.union([
  z.strictObject({
    id: PuzzleId,
    input: z.literal('tap_to_rotate'),
    turnDegrees: z.number(),
    repeatable: z.boolean(),
    mirrors: z.array(Mirror).min(1),
    onTurn: AudioRef,
    onMatch: AudioRef,
    reward: ItemId,
  }),
  z.strictObject({
    id: PuzzleId,
    control: z.string(),
    goal: z.string(),
    items: z.array(z.string()).min(1),
    target: z.string(),
    result: z.string(),
    breath: z.literal('unlimited').optional(),
    slots: z.array(z.string()).optional(),
    fallRecovery: z.string().optional(),
  }),
]);
export const Puzzles = z.array(Puzzle);
export type Puzzle = z.infer<typeof Puzzle>;

export const MusicTrack = z.strictObject({
  id: MusicId,
  sound: AudioRef,
  loopSamples: z.tuple([z.number().int().nonnegative(), z.number().int().positive()]),
  meter: z.string().optional(),
});
export const MusicTracks = z.array(MusicTrack);

export const SpaceClothes = z.array(z.strictObject({
  id: z.string().regex(/^outfit_space_[a-z0-9_]+$/),
  model: ModelRef,
  socket: z.enum(['head', 'body', 'feet']),
  offset: Vec3,
  dyeAttribute: z.string(),
  skins: z.array(z.string()).optional(),
}));
export const Wardrobe = z.array(z.strictObject({ id: z.string().regex(/^skin-[a-z]+$/), name: z.string(), model: ModelRef, icon: IconRef }));
export const Pilot = z.strictObject({ id: z.string(), defaultSkin: z.string() });
export const ShipCabin = z.strictObject({
  id: z.string().regex(/^cabin_[a-z0-9_]+$/),
  gridMeters: z.number().positive(),
  widthMeters: z.number().positive(),
  depthMeters: z.number().positive(),
  dormant: ModelRef,
  restored: ModelRef,
  parts: z.array(z.strictObject({ model: ModelRef, position: Vec3, yaw: z.number(), scale: Vec3 })),
});
export const ShipCabins = z.array(ShipCabin);
export const SpaceInterface = z.strictObject({
  id: z.string(),
  logo: z.string(),
  title: z.string(),
  frames: z.record(z.string(), z.union([z.string(), z.strictObject({ texture: z.string(), slices: z.tuple([z.number(), z.number(), z.number(), z.number()]) })])),
  menuMusic: AudioRef,
  shipMusic: AudioRef,
});
export const Extensions = z.array(z.strictObject({
  id: z.string(),
  zone: ZoneId,
  map: TextureRef,
  nightMusic: AudioRef,
  ambience: AudioRef,
  wildlife: z.array(SpeciesId),
}));

// ---------- Buzz engine settings (game-owned, decision D5: no asset id here) ----------
export const PlanetPhysics = z.strictObject({
  /** Multiple of the World gravity (engine.json movement.gravity). */
  gravity: z.number().min(0.2).max(1.5),
  /** Multiple of the World jump speed. */
  jumpScale: z.number().min(0.5).max(1.5),
  glide: z.boolean(),
  /** Sea / jelly level in meters; far below the terrain when the planet has none. */
  waterLevel: z.number(),
  dayLengthMinutes: z.number().positive(),
  weather: z.array(z.string().regex(/^[a-z]+$/)).min(1),
  /** The player is held this far inside the 24 m terrain (decision D9). */
  edgeMargin: z.number().nonnegative(),
});
export type PlanetPhysics = z.infer<typeof PlanetPhysics>;
/** A Buzz weather mood: light, wind and a drift of the zone's particle texture (no rain in space). */
export const BuzzWeatherState = z.strictObject({
  weight: z.number().min(0),
  light: z.number().min(0.5).max(1),
  wind: z.number().min(0),
  /** Particles emitted per second around the player (0 = none). */
  particles: z.number().min(0).max(120),
  size: z.number().positive(),
  /** Vertical speed in m/s: positive rises (dew, bubbles), negative falls (petals, confetti). */
  rise: z.number(),
  /** Palette key tinting the particles. */
  tint: z.string().regex(/^[a-z]+$/),
});
export type BuzzWeatherState = z.infer<typeof BuzzWeatherState>;
/** One limb of a clip written at load: a base pose and a sway around it, in degrees around x, y, z. */
export const DerivedLimb = z.strictObject({
  base: z.tuple([z.number(), z.number(), z.number()]),
  swing: z.tuple([z.number(), z.number(), z.number()]),
  /** Whole sways per loop (0 holds the base pose). */
  cycles: z.number().int().nonnegative(),
  /** Where the sway starts, in turns (0.5 = opposite). */
  phase: z.number(),
});
export type DerivedLimb = z.infer<typeof DerivedLimb>;
export const DerivedClip = z.strictObject({
  seconds: z.number().positive(),
  limbs: z.partialRecord(z.enum(['arm-left', 'arm-right', 'head', 'leg-left', 'leg-right']), DerivedLimb),
});
export type DerivedClip = z.infer<typeof DerivedClip>;
export const BuzzEngine = z
  .strictObject({
  version: z.literal(1),
  planets: z.record(PlanetId, PlanetPhysics),
  /** The day: World's clock (engine.json time) with this start hour and these period starts (wildlife `time`). */
  time: z.strictObject({
    startHour: z.number().min(0).max(24),
    periods: z.strictObject({ morning: z.number(), afternoon: z.number(), evening: z.number(), night: z.number() }),
  }),
  weather: z.strictObject({ seed: z.number().int(), minMinutes: z.number().positive(), maxMinutes: z.number().positive(), states: z.record(z.string().regex(/^[a-z]+$/), BuzzWeatherState) }),
  /** Inside the cabin: gravity, edge margin and a closer camera (the room is 4 m wide). */
  ship: z.strictObject({ gravity: z.number().positive(), edgeMargin: z.number().nonnegative(), cameraRadius: z.number().positive(), cameraMaxRadius: z.number().positive() }),
  camera: z.strictObject({ radius: z.number().positive(), minRadius: z.number().positive(), maxRadius: z.number().positive() }),
  jetpack: z.strictObject({ lift: z.number().positive(), fuelSeconds: z.number().positive(), rechargePerSecond: z.number().positive() }),
  /** Planet props that give an item come back after this many in-game hours (D16). */
  pickups: z.strictObject({ respawnHours: z.number().positive() }),
  /**
   * The whole planet (D28): a closed world around the modelled centre, repeating every `period` m and drawn
   * as a sphere, cut into square zones of `cell` m that are built when the player (or where the player is
   * heading, `lookAhead` seconds ahead) comes within `loadRadius` m and released beyond `unloadRadius` m.
   */
  world: z.strictObject({
    /** The planet repeats every `period` m along x and z (walk straight on: back where you started). */
    period: z.number().int().positive(),
    /** Radius (m) of the sphere the renderer bends the ground into (curve.ts). */
    curve: z.number().positive(),
    cell: z.number().positive(),
    loadRadius: z.number().positive(),
    unloadRadius: z.number().positive(),
    lookAhead: z.number().nonnegative(),
    /** Terrain grid of a zone and of the coarse far ground (m). */
    step: z.number().positive(),
    farStep: z.number().positive(),
    /** Height of the generated hills (m) and width of the blend with the modelled centre (m). */
    hills: z.number().nonnegative(),
    band: z.number().positive(),
    /** Decor props per zone (min, max) and items to pick up per zone. */
    props: z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative()]),
    pickups: z.number().int().nonnegative(),
    /** Ground cover (D30): clumps of blades, flowers and pebbles per zone (none on the low quality preset). */
    cover: z.number().int().nonnegative(),
    /** Time a frame may spend building zones (ms). */
    budgetMs: z.number().positive(),
  }),
  /** Soft look (D30): haze toward the horizon colour on props (from `near` to `far` m) and on the ground (density per m). */
  look: z.strictObject({ haze: z.strictObject({ near: z.number().nonnegative(), far: z.number().positive(), strength: z.number().min(0).max(1) }), groundHaze: z.number().nonnegative() }),
  /** Playora (D20): the coaster's panoramic ride (the fair's sounds are cues of buzz-feedback.json, D38). */
  park: z.strictObject({
    panoramaSeconds: z.number().positive(),
    panoramaRadius: z.number().positive(),
    panoramaHeight: z.number().positive(),
  }),
  /** Planet ground (D19): World's splat terrain shader with 4 channel looks per planet (palette names). */
  ground: z.strictObject({
    /** Splat border sharpness (World: 2.6); higher gives crisp cartoon patches. */
    sharpness: z.number().positive(),
    macro: z.number().min(0).max(1),
    warm: z.string(),
    cool: z.string(),
    planets: z.record(
      z.string(),
      z
        .array(z.strictObject({ name: z.string(), base: z.string(), shade: z.string(), accent: z.string(), ripple: z.number().min(0).max(1), speckle: z.number().min(0).max(1) }))
        .length(4),
    ),
  }),
  /** Step 7 (D18): cabin decoration grid and the World furniture offered in the ship. */
  decor: z.strictObject({ gridStep: z.number().positive(), cameraHeight: z.number().positive(), catalog: z.array(z.string()).min(1) }),
  /** Step 7 (D18): the World dye palette size kept for space wear, and garments won by quests. */
  wardrobe: z.strictObject({ dyes: z.array(z.string().regex(/^#[0-9a-f]{6}$/i)).min(1) }),
  /** Step 9 (D21): world puzzles, per puzzle id: step and solved sounds (audio ids), the bubble or pompom carried. */
  puzzles: z.record(
    PuzzleId,
    z.strictObject({ step: z.string(), solved: z.string(), carry: z.strictObject({ model: z.string(), scale: z.number().positive() }).optional() }),
  ),
  /** Player clips the models lack, written at load (derivedClips.ts): clip name -> limbs. */
  derivedClips: z.record(z.enum(['fall']), DerivedClip),
})
  .superRefine((e, ctx) => {
    for (const [planet, p] of Object.entries(e.planets)) {
      for (const w of p.weather) if (!e.weather.states[w]) ctx.addIssue({ code: 'custom', path: ['planets', planet, 'weather'], message: `unknown weather state ${w}` });
    }
    const w = e.world;
    for (const [k, v] of [['cell', w.cell], ['step', w.step], ['farStep', w.farStep]] as const) {
      if (!Number.isInteger(w.period / v)) ctx.addIssue({ code: 'custom', path: ['world', k], message: `period must be a multiple of ${k}` });
    }
    if (w.unloadRadius <= w.loadRadius) ctx.addIssue({ code: 'custom', path: ['world', 'unloadRadius'], message: 'unloadRadius must exceed loadRadius' });
    const { morning, afternoon, evening, night } = e.time.periods;
    if (!(morning < afternoon && afternoon < evening && evening < night)) ctx.addIssue({ code: 'custom', path: ['time', 'periods'], message: 'periods must be in order' });
  });
export type BuzzEngine = z.infer<typeof BuzzEngine>;
