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
 * Step 1 moves this file into the shared data package chosen in docs/DECISIONS.md (D1).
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
