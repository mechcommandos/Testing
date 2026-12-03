import fr from '../i18n/ui.fr.json';
import en from '../i18n/ui.en.json';
import itemsFr from '../i18n/items.fr.json';
import itemsEn from '../i18n/items.en.json';

export type Lang = 'fr' | 'en';
type Table = Record<string, string>;
// Item names are provisional (dev-authored) until the pipeline provides them.
const tables: Record<Lang, Table> = { fr: { ...fr, ...itemsFr }, en: { ...en, ...itemsEn } };

let current: Lang = 'fr';

export function detectLang(languages: readonly string[] = globalThis.navigator?.languages ?? []): Lang {
  for (const l of languages) {
    const short = l.slice(0, 2).toLowerCase();
    if (short === 'fr' || short === 'en') return short;
  }
  return 'fr';
}

export function setLang(lang: Lang): void {
  current = lang;
}

export function getLang(): Lang {
  return current;
}

/** UI string lookup with {placeholder} interpolation; falls back to French, then to the key. */
export function t(key: string, params: Record<string, string | number> = {}): string {
  const raw = tables[current][key] ?? tables.fr[key] ?? key;
  return raw.replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? `{${name}}`));
}
