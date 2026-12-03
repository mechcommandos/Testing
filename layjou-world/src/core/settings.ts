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
export type Settings = z.infer<typeof SettingsV1>;

export const SETTINGS_KEY = 'layjou.settings';

export function defaultSettings(lang: 'fr' | 'en', haptics: boolean): Settings {
  return { version: 1, lang, textScale: 1, invertY: false, lookSensitivity: 1, haptics, showDebug: false, keys: {} };
}

/** Upgrades any stored shape to the current version; invalid data falls back to defaults. */
export function migrateSettings(raw: unknown, fallback: Settings): Settings {
  if (!raw || typeof raw !== 'object') return fallback;
  const parsed = SettingsV1.safeParse({ ...fallback, ...(raw as object) });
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
