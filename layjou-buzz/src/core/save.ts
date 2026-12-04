import { z } from 'zod';

/**
 * The game save: everything the player earned, as plain JSON. Versioned; older saves are
 * upgraded step by step through MIGRATIONS, then validated. Settings are stored separately.
 */
const Slot = z.object({ item: z.string(), count: z.number().int().positive() }).nullable();
const AlbumEntry = z.object({ count: z.number().int().nonnegative(), firstDay: z.number(), bestCm: z.number().optional(), bestStars: z.number().optional() });
const AlbumBook = z.record(z.string(), AlbumEntry);
const Rot = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);

export const SaveV1 = z.object({
  version: z.literal(1),
  savedAt: z.string(),
  zone: z.string(),
  player: z.object({ x: z.number(), z: z.number(), yaw: z.number() }).nullable(),
  clock: z.object({ day: z.number().int().positive(), hour: z.number().min(0).max(24) }),
  inventory: z.object({ slots: z.array(Slot), equipped: z.string().nullable() }),
  respawns: z.record(z.string(), z.number()),
  friendship: z.object({
    points: z.record(z.string(), z.number()),
    lastTalkDay: z.record(z.string(), z.number()),
    lastGiftDay: z.record(z.string(), z.number()),
  }),
  quests: z.object({ active: z.array(z.string()), done: z.array(z.string()), seen: z.array(z.string()) }),
  album: z.object({ fish: AlbumBook, bugs: AlbumBook, dishes: AlbumBook }),
  layout: z
    .object({
      cabin: z.string(),
      items: z.array(z.object({ uid: z.number().int(), furniture: z.string(), variant: z.number().int().nonnegative(), x: z.number(), z: z.number(), rot: Rot })),
      nextUid: z.number().int().positive(),
    })
    .nullable(),
});
/** V2 (step 8, puzzles): restored park rides and solved puzzles. */
export const SaveV2 = SaveV1.extend({
  version: z.literal(2),
  puzzles: z.object({ solved: z.array(z.string()), progress: z.record(z.string(), z.number()) }),
});
/** V3 (0.9.2, wardrobe): the outfit the player wears (null = the default skin). */
export const SaveV3 = SaveV2.extend({
  version: z.literal(3),
  skin: z.string().nullable(),
});
/** Accessories worn per slot: garment id and dye colour (#rrggbb). */
export const WornAccessory = z.object({ id: z.string(), dye: z.string().regex(/^#[0-9a-f]{6}$/i) });
/** V4 (0.11.0, accessories): what the player wears on the head, the body and the feet. */
export const SaveV4 = SaveV3.extend({
  version: z.literal(4),
  accessories: z.object({ head: WornAccessory.nullable(), body: WornAccessory.nullable(), feet: WornAccessory.nullable() }),
});
export const SAVE_VERSION = 4;
export type SaveData = z.infer<typeof SaveV4>;

type Raw = Record<string, unknown> & { version?: unknown };
/** MIGRATIONS[n] upgrades a version-n save to version n + 1. Never edit a published migration. */
export const MIGRATIONS: Record<number, (s: Raw) => Raw> = {
  1: (s) => ({ ...s, version: 2, puzzles: { solved: [], progress: {} } }),
  2: (s) => ({ ...s, version: 3, skin: null }),
  3: (s) => ({ ...s, version: 4, accessories: { head: null, body: null, feet: null } }),
};

export type LoadResult = { ok: true; save: SaveData; migratedFrom: number | null } | { ok: false; reason: 'empty' | 'json' | 'version' | 'invalid'; detail?: string };

/** Parses any stored save (string or object): migrates it to SAVE_VERSION, then validates it. */
export function parseSave(input: unknown): LoadResult {
  if (input === null || input === undefined || input === '') return { ok: false, reason: 'empty' };
  let raw: unknown = input;
  if (typeof input === 'string') {
    try {
      raw = JSON.parse(input);
    } catch (e) {
      return { ok: false, reason: 'json', detail: String(e) };
    }
  }
  if (!raw || typeof raw !== 'object') return { ok: false, reason: 'invalid' };
  let s = raw as Raw;
  const from = s.version;
  if (typeof from !== 'number' || !Number.isInteger(from) || from < 1 || from > SAVE_VERSION) return { ok: false, reason: 'version', detail: String(from) };
  for (let v = from; v < SAVE_VERSION; v++) s = MIGRATIONS[v]!(s);
  const parsed = SaveV4.safeParse(s);
  if (!parsed.success) return { ok: false, reason: 'invalid', detail: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') };
  return { ok: true, save: parsed.data, migratedFrom: from === SAVE_VERSION ? null : from };
}

/** Drops references to ids the current data no longer has (removed items, quests, furniture…). */
export function pruneSave(save: SaveData, known: { items: Set<string>; quests: Set<string>; furniture: Set<string>; zones: Set<string>; fallbackZone: string; skins?: Set<string>; clothes?: Set<string> }): SaveData {
  const s: SaveData = structuredClone(save);
  s.inventory.slots = s.inventory.slots.map((slot) => (slot && known.items.has(slot.item) ? slot : null));
  if (s.inventory.equipped && !s.inventory.slots.some((slot) => slot?.item === s.inventory.equipped)) s.inventory.equipped = null;
  s.quests.active = s.quests.active.filter((q) => known.quests.has(q));
  s.quests.done = s.quests.done.filter((q) => known.quests.has(q));
  if (s.skin && known.skins && !known.skins.has(s.skin)) s.skin = null;
  if (known.clothes) for (const slot of ['head', 'body', 'feet'] as const) if (s.accessories[slot] && !known.clothes.has(s.accessories[slot].id)) s.accessories[slot] = null;
  if (s.layout) s.layout.items = s.layout.items.filter((it) => known.furniture.has(it.furniture));
  if (!known.zones.has(s.zone)) {
    s.zone = known.fallbackZone;
    s.player = null;
  }
  return s;
}

export const SAVE_KEY = 'layjou.save';
export const SAVE_BACKUP_KEY = 'layjou.save.previous';

export interface KeyValueStore {
  get(o: { key: string }): Promise<{ value: string | null }>;
  set(o: { key: string; value: string }): Promise<void>;
  remove(o: { key: string }): Promise<void>;
}

/** Capacitor Preferences on device (SharedPreferences / UserDefaults), localStorage on the web. */
export async function preferencesStore(): Promise<KeyValueStore> {
  const { Preferences } = await import('@capacitor/preferences');
  // Wrapped: Capacitor plugin proxies answer "then", so they cannot be returned from an async function.
  return { get: (o) => Preferences.get(o), set: (o) => Preferences.set(o), remove: (o) => Preferences.remove(o) };
}

/** One saved game ("Partie N"): what the picker shows without reading the whole save. */
export const SlotMeta = z.object({
  id: z.string().regex(/^[1-9][0-9]*$/),
  createdAt: z.string(),
  savedAt: z.string(),
  zone: z.string(),
  day: z.number().int().positive(),
  hour: z.number().min(0).max(24),
  thumb: z.string().startsWith('data:image/').optional(),
});
export type SlotMeta = z.infer<typeof SlotMeta>;
export const SlotIndex = z.object({ current: z.string(), slots: z.array(SlotMeta) });
export type SlotIndex = z.infer<typeof SlotIndex>;
export const SLOTS_KEY = 'layjou.slots';
export const MAX_SLOTS = 6;

/** Slot 1 keeps the historical keys, so saves from before 0.14 are slot 1 without copying anything. */
export function slotKeys(id: string): { main: string; backup: string } {
  return id === '1' ? { main: SAVE_KEY, backup: SAVE_BACKUP_KEY } : { main: `${SAVE_KEY}.${id}`, backup: `${SAVE_KEY}.${id}.previous` };
}

export function slotMeta(id: string, save: SaveData, createdAt = save.savedAt, thumb?: string): SlotMeta {
  return { id, createdAt, savedAt: save.savedAt, zone: save.zone, day: save.clock.day, hour: save.clock.hour, ...(thumb ? { thumb } : {}) };
}

/** Next free id: one more than the highest, so a deleted slot's number is not reused while others exist. */
export function nextSlotId(index: SlotIndex): string {
  return String(index.slots.reduce((m, s) => Math.max(m, Number(s.id)), 0) + 1);
}

/**
 * Reads, writes and backs up the saves, inside the app only (Capacitor Preferences on device).
 * Several games live side by side in slots; `slot` is the one being played. The previous write of
 * each slot is kept as a fallback if the latest is unreadable.
 */
export class SaveStore {
  slot = '1';
  constructor(private readonly store: () => Promise<KeyValueStore>) {}

  /** The slot list. Built from the save on first run after an update (legacy save = slot 1). */
  async slots(): Promise<SlotIndex> {
    try {
      const kv = await this.store();
      const raw = (await kv.get({ key: SLOTS_KEY })).value;
      if (raw) {
        const parsed = SlotIndex.safeParse(JSON.parse(raw));
        if (parsed.success) return parsed.data;
      }
      // No (or broken) index: rebuild it from the saves that exist, slot 1 first.
      const slots: SlotMeta[] = [];
      const ids = new Set(['1']);
      if (raw) {
        try {
          for (const s of (JSON.parse(raw) as { slots?: { id?: unknown }[] }).slots ?? []) if (typeof s.id === 'string' && /^[1-9][0-9]*$/.test(s.id)) ids.add(s.id);
        } catch {
          /* unreadable index: slot 1 only */
        }
      }
      for (const id of ids) {
        const res = parseSave((await kv.get({ key: slotKeys(id).main })).value);
        if (res.ok) slots.push(slotMeta(id, res.save));
      }
      const index = { current: slots[0]?.id ?? '1', slots };
      if (slots.length) await kv.set({ key: SLOTS_KEY, value: JSON.stringify(index) });
      return index;
    } catch {
      return { current: '1', slots: [] };
    }
  }

  private async writeIndex(index: SlotIndex): Promise<void> {
    const kv = await this.store();
    await kv.set({ key: SLOTS_KEY, value: JSON.stringify(index) });
  }

  /** Remembers which slot to open next time (the picker's choice, or a new game). */
  async select(id: string): Promise<void> {
    try {
      const index = await this.slots();
      index.current = id;
      await this.writeIndex(index);
    } catch {
      /* storage unavailable: the choice holds for this session only */
    }
    this.slot = id;
  }

  /** Starts a new slot and selects it. Returns null when all slots are taken. */
  async create(): Promise<string | null> {
    const index = await this.slots();
    if (index.slots.length >= MAX_SLOTS) return null;
    const id = nextSlotId(index);
    await this.select(id);
    return id;
  }

  /** Erases a slot (save, backup and its entry). */
  async remove(id: string): Promise<void> {
    try {
      const kv = await this.store();
      const keys = slotKeys(id);
      await kv.remove({ key: keys.main });
      await kv.remove({ key: keys.backup });
      const index = await this.slots();
      index.slots = index.slots.filter((s) => s.id !== id);
      if (index.current === id) index.current = index.slots[0]?.id ?? nextSlotId(index);
      await this.writeIndex(index);
    } catch {
      /* nothing to erase */
    }
  }

  async load(): Promise<LoadResult & { fromBackup?: boolean }> {
    try {
      const kv = await this.store();
      const keys = slotKeys(this.slot);
      const main = parseSave((await kv.get({ key: keys.main })).value);
      if (main.ok || main.reason === 'empty') return main;
      const backup = parseSave((await kv.get({ key: keys.backup })).value);
      return backup.ok ? { ...backup, fromBackup: true } : main;
    } catch (e) {
      return { ok: false, reason: 'invalid', detail: String(e) };
    }
  }

  /** Writes the save of the current slot; the one it replaces becomes the backup. Returns false if storage is unavailable. */
  async write(save: SaveData, thumb?: string): Promise<boolean> {
    try {
      const kv = await this.store();
      const keys = slotKeys(this.slot);
      const prev = (await kv.get({ key: keys.main })).value;
      if (prev) await kv.set({ key: keys.backup, value: prev });
      await kv.set({ key: keys.main, value: JSON.stringify(save) });
      const index = await this.slots();
      const old = index.slots.find((s) => s.id === this.slot);
      const meta = slotMeta(this.slot, save, old?.createdAt ?? save.savedAt, thumb ?? old?.thumb);
      index.slots = old ? index.slots.map((s) => (s === old ? meta : s)) : [...index.slots, meta];
      index.current = this.slot;
      await this.writeIndex(index);
      return true;
    } catch {
      return false;
    }
  }

  /** Erases the current slot's save but keeps its place in the list (used by tests and old flows). */
  async clear(): Promise<void> {
    try {
      const kv = await this.store();
      const keys = slotKeys(this.slot);
      await kv.remove({ key: keys.main });
      await kv.remove({ key: keys.backup });
    } catch {
      /* nothing to clear */
    }
  }
}

