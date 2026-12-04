import { z } from 'zod';
import type { KeyValueStore } from '../core/save';

/**
 * The Layjou Buzz save: plain JSON, versioned like World's (later versions add an upgrade step in
 * BUZZ_MIGRATIONS). Kept under its own keys so it never touches a Layjou World save on the same device.
 */
const Worn = z.strictObject({ id: z.string(), dye: z.string().regex(/^#[0-9a-f]{6}$/i) });

export const BuzzSaveV1 = z.strictObject({
  version: z.literal(1),
  savedAt: z.string(),
  /** Planet the ship is parked on (or orbiting while aboard). */
  planet: z.string().regex(/^planet_[a-z0-9_]+$/),
  aboard: z.boolean(),
  /** Story events that happened (they unlock planets on the star map). */
  events: z.array(z.string()),
  visited: z.array(z.string()),
  /** In-game day and hour (optional: absent in the first saves of V1). */
  clock: z.strictObject({ day: z.number().int().positive(), hour: z.number().min(0).max(24) }).optional(),
  /** Step 5 (optional for earlier V1 saves): bag, picked-up props (key -> game hour taken), species album. */
  inventory: z
    .strictObject({
      slots: z.array(z.strictObject({ item: z.string(), count: z.number().int().positive() }).nullable()),
      equipped: z.string().nullable(),
    })
    .optional(),
  taken: z.record(z.string(), z.number()).optional(),
  album: z.record(z.string(), z.strictObject({ count: z.number().int().positive(), firstDay: z.number().int().positive() })).optional(),
  /** Step 6: friendship (World's shape), quests in three gestures, talk counters, unlocked wearables. */
  friendship: z
    .strictObject({ points: z.record(z.string(), z.number()), lastTalkDay: z.record(z.string(), z.number()), lastGiftDay: z.record(z.string(), z.number()) })
    .optional(),
  quests: z.strictObject({ active: z.array(z.string()), gestures: z.record(z.string(), z.number().int().min(0)), done: z.array(z.string()) }).optional(),
  talks: z.record(z.string(), z.number().int().nonnegative()).optional(),
  wardrobe: z.array(z.string()).optional(),
  /** Step 7: the cabin furniture (World layout shape), the skin and the dyed space wear. */
  layout: z
    .strictObject({
      cabin: z.string(),
      items: z.array(
        z.strictObject({
          uid: z.number().int(),
          furniture: z.string(),
          variant: z.number().int().nonnegative(),
          x: z.number(),
          z: z.number(),
          rot: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
        }),
      ),
      nextUid: z.number().int().positive(),
    })
    .optional(),
  skin: z.string().optional(),
  /** Step 8 (D20): restored Playora rides, best stars per mini-game, keepsakes won. */
  rides: z.array(z.string()).optional(),
  minigames: z.record(z.string(), z.strictObject({ best: z.number().int().min(1).max(3), plays: z.number().int().positive() })).optional(),
  cosmetics: z.array(z.string()).optional(),
  /** Step 9 (D21): world puzzles solved, and the state of those in progress. */
  puzzles: z.strictObject({ solved: z.array(z.string()), progress: z.record(z.string(), z.array(z.number().int())) }).optional(),
  outfit: z.strictObject({ head: Worn.nullable(), body: Worn.nullable(), feet: Worn.nullable() }).optional(),
  /** The local date (YYYY-MM-DD) of the last daily present (D25). */
  lastGift: z.string().optional(),
});
export type BuzzSave = z.infer<typeof BuzzSaveV1>;
export const BUZZ_SAVE_VERSION = 1;
export const BUZZ_SAVE_KEY = 'layjou-buzz.save';
export const BUZZ_SAVE_BACKUP_KEY = 'layjou-buzz.save.previous';

type Raw = Record<string, unknown>;
export const BUZZ_MIGRATIONS: Record<number, (s: Raw) => Raw> = {};

export function newBuzzSave(initialPlanet: string, now = new Date()): BuzzSave {
  return { version: 1, savedAt: now.toISOString(), planet: initialPlanet, aboard: false, events: [], visited: [initialPlanet] };
}

export type BuzzLoad = { ok: true; save: BuzzSave } | { ok: false; reason: 'empty' | 'json' | 'version' | 'invalid' };

export function parseBuzzSave(text: string | null): BuzzLoad {
  if (!text) return { ok: false, reason: 'empty' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'json' };
  }
  if (!raw || typeof raw !== 'object') return { ok: false, reason: 'invalid' };
  let s = raw as Raw;
  let v = typeof s.version === 'number' ? s.version : NaN;
  if (!Number.isInteger(v) || v < 1 || v > BUZZ_SAVE_VERSION) return { ok: false, reason: 'version' };
  while (v < BUZZ_SAVE_VERSION) {
    const step = BUZZ_MIGRATIONS[v];
    if (!step) return { ok: false, reason: 'version' };
    s = step(s);
    v += 1;
  }
  const parsed = BuzzSaveV1.safeParse(s);
  return parsed.success ? { ok: true, save: parsed.data } : { ok: false, reason: 'invalid' };
}

/** Reads and writes the save in the app's storage only; the previous write is the fallback. */
export class BuzzSaveStore {
  constructor(private readonly store: () => Promise<KeyValueStore>) {}

  async load(): Promise<BuzzSave | null> {
    try {
      const kv = await this.store();
      const main = parseBuzzSave((await kv.get({ key: BUZZ_SAVE_KEY })).value);
      if (main.ok) return main.save;
      const backup = parseBuzzSave((await kv.get({ key: BUZZ_SAVE_BACKUP_KEY })).value);
      return backup.ok ? backup.save : null;
    } catch {
      return null;
    }
  }

  async write(save: BuzzSave): Promise<boolean> {
    try {
      const kv = await this.store();
      const previous = (await kv.get({ key: BUZZ_SAVE_KEY })).value;
      if (previous && parseBuzzSave(previous).ok) await kv.set({ key: BUZZ_SAVE_BACKUP_KEY, value: previous });
      await kv.set({ key: BUZZ_SAVE_KEY, value: JSON.stringify(BuzzSaveV1.parse(save)) });
      return true;
    } catch {
      return false;
    }
  }
}
