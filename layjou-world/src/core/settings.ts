import { z } from 'zod';
import { Action } from '../data/schemas';

/** Player preferences (not the game save, which comes at step 8). Versioned for migrations. */
export const SettingsV1 = z.object({
  version: z.literal(1),
  lang: z.enum(['fr', 'en']),
  textScale: z.number().min(0.8).max(1.6),
  invertY: z.boolean(),
  lookSensitivity: z.number().min(0.3).max(2.5),
  haptics: z.boolean(),
  showDebug: z.boolean(),
  keys: z.partialRecord(Action, z.array(z.string())),
});
/** V2 (step 4): music and sound-effect volumes. */
export const SettingsV2 = SettingsV1.extend({
  version: z.literal(2),
  musicVolume: z.number().min(0).max(1),
  sfxVolume: z.number().min(0).max(1),
});
/** V3 (step 9): graphics quality (auto = picked from the device, with adaptive resolution). */
export const SettingsV3 = SettingsV2.extend({
  version: z.literal(3),
  quality: z.enum(['auto', 'low', 'medium', 'high']),
});
/** V4: dialogues read aloud by the device's speech engine. */
export const SettingsV4 = SettingsV3.extend({
  version: z.literal(4),
  readDialogues: z.boolean(),
});
/** V5 (step 8b): ambience volume, frame-rate cap (30 saves battery and heat), colour vision aid. */
export const ColorVision = z.enum(['off', 'protanopia', 'deuteranopia', 'tritanopia']);
export const SettingsV5 = SettingsV4.extend({
  version: z.literal(5),
  ambienceVolume: z.number().min(0).max(1),
  fpsCap: z.union([z.literal(30), z.literal(60)]),
  colorVision: ColorVision,
});
/** V6 (0.17, comfort for small hands): automatic camera, tap to walk, left-handed and big buttons. */
export const SettingsV6 = SettingsV5.extend({
  version: z.literal(6),
  autoCamera: z.boolean(),
  tapToMove: z.boolean(),
  leftHanded: z.boolean(),
  bigButtons: z.boolean(),
});
/**
 * V7 (1.9): calm animations (the buttons, messages and panels stop moving; the device's own
 * "reduce motion" choice also turns it on) and a break reminder in minutes (0 = none; an adult sets it).
 */
export const SettingsV7 = SettingsV6.extend({
  version: z.literal(7),
  reduceMotion: z.boolean(),
  playBreak: z.number().int().min(0).max(240),
});
export type Settings = z.infer<typeof SettingsV7>;

export const SETTINGS_KEY = 'layjou.settings';

export function defaultSettings(lang: 'fr' | 'en', haptics: boolean): Settings {
  return {
    version: 7,
    lang,
    textScale: 1,
    invertY: false,
    lookSensitivity: 1,
    haptics,
    showDebug: false,
    keys: {},
    musicVolume: 0.6,
    sfxVolume: 0.8,
    quality: 'auto',
    readDialogues: true,
    ambienceVolume: 0.8,
    fpsCap: 60,
    colorVision: 'off',
    autoCamera: true,
    tapToMove: true,
    leftHanded: false,
    bigButtons: false,
    reduceMotion: false,
    playBreak: 0,
  };
}

/** Upgrades any stored shape to the current version; invalid data falls back to defaults. */
export function migrateSettings(raw: unknown, fallback: Settings): Settings {
  if (!raw || typeof raw !== 'object') return fallback;
  let value = raw as Record<string, unknown>;
  // v1 -> v2: add the volumes with their defaults.
  if (value.version === 1) value = { ...value, version: 2, musicVolume: fallback.musicVolume, sfxVolume: fallback.sfxVolume };
  // v2 -> v3: automatic quality.
  if (value.version === 2) value = { ...value, version: 3, quality: fallback.quality };
  // v3 -> v4: spoken dialogues on by default.
  if (value.version === 3) value = { ...value, version: 4, readDialogues: fallback.readDialogues };
  // v4 -> v5: ambience bus, frame cap and colour vision with their defaults.
  if (value.version === 4) value = { ...value, version: 5, ambienceVolume: fallback.ambienceVolume, fpsCap: fallback.fpsCap, colorVision: fallback.colorVision };
  // v5 -> v6: comfort options with their defaults.
  if (value.version === 5) value = { ...value, version: 6, autoCamera: fallback.autoCamera, tapToMove: fallback.tapToMove, leftHanded: fallback.leftHanded, bigButtons: fallback.bigButtons };
  // v6 -> v7: calm animations off and no break reminder.
  if (value.version === 6) value = { ...value, version: 7, reduceMotion: fallback.reduceMotion, playBreak: fallback.playBreak };
  const parsed = SettingsV7.safeParse({ ...fallback, ...value });
  return parsed.success ? parsed.data : fallback;
}

interface KeyValueStore {
  get(o: { key: string }): Promise<{ value: string | null }>;
  set(o: { key: string; value: string }): Promise<void>;
}

/** Capacitor Preferences on device (SharedPreferences / UserDefaults), localStorage on the web. */
async function store(): Promise<KeyValueStore> {
  const { Preferences } = await import('@capacitor/preferences');
  // Wrap: Capacitor plugin proxies answer every property (including "then"), so returning the proxy
  // itself from an async function would make the promise try to adopt it.
  return { get: (o) => Preferences.get(o), set: (o) => Preferences.set(o) };
}

export async function loadSettings(fallback: Settings): Promise<Settings> {
  try {
    const { value } = await (await store()).get({ key: SETTINGS_KEY });
    return migrateSettings(value ? JSON.parse(value) : null, fallback);
  } catch {
    return fallback;
  }
}

export async function saveSettings(s: Settings): Promise<void> {
  try {
    await (await store()).set({ key: SETTINGS_KEY, value: JSON.stringify(s) });
  } catch {
    /* storage unavailable (private mode): settings stay in memory */
  }
}
