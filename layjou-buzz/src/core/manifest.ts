import { Manifest, type ManifestAsset, type AssetType } from '../data/schemas';
import { parseData } from '../data/parse';

/** A World manifest entry, or a Buzz pack entry (`biome` then holds the planet id, `type` may be 'data'). */
export type IndexedAsset = Omit<ManifestAsset, 'type' | 'biome'> & { type: AssetType | 'data'; biome: string };

export interface ResolvedAsset extends IndexedAsset {
  url: string;
}

/** Shape of an entry in a Buzz pack manifest (public/assets/buzz/<pack>/manifest.json). */
export interface PackAssetEntry {
  id: string;
  path: string;
  type: AssetType | 'data';
  planet: string;
  sha256: string;
  bytes: number;
  triangleBudget: number;
  dependencies: string[];
}

/**
 * Pure, engine-agnostic view of public/assets/manifest.json.
 * All asset URLs are resolved relative to the manifest location (the manifest "base" field is
 * absolute and would break the Capacitor WebView and sub-path hosting, so it is ignored).
 */
export class ManifestIndex {
  private readonly records: Map<string, IndexedAsset>;
  private readonly zones: Map<string, string[]>;
  private readonly packs = new Set<string>();

  constructor(
    readonly manifest: Manifest,
    private readonly baseUrl: string,
  ) {
    this.records = new Map(manifest.assets.map((a) => [a.id, a]));
    this.zones = new Map(Object.entries(manifest.zones));
  }

  /**
   * Merges a Buzz pack manifest (same base as the World manifest). An id already known with the same
   * path is kept; the same id with another path is a pipeline error and throws.
   */
  addPack(name: string, assets: readonly PackAssetEntry[]): number {
    if (this.packs.has(name)) return 0;
    let added = 0;
    for (const a of assets) {
      const known = this.records.get(a.id);
      if (known) {
        if (known.path !== a.path) throw new Error(`Asset ${a.id} has two paths: ${known.path} and ${a.path}`);
        continue;
      }
      const { planet, ...rest } = a;
      this.records.set(a.id, { ...rest, biome: planet });
      added += 1;
    }
    this.packs.add(name);
    return added;
  }

  hasPack(name: string): boolean {
    return this.packs.has(name);
  }

  /** Declares (or replaces) the asset list of a zone, e.g. the closure computed for a planet. */
  defineZone(zoneId: string, ids: readonly string[]): void {
    this.zones.set(zoneId, [...ids]);
  }

  get size(): number {
    return this.records.size;
  }

  static async fetch(manifestUrl: string, fetcher: typeof fetch = fetch): Promise<ManifestIndex> {
    const response = await fetcher(manifestUrl);
    if (!response.ok) throw new Error(`Asset manifest HTTP ${response.status}`);
    const manifest = parseData('manifest.json', Manifest, await response.json());
    const absolute = new URL(manifestUrl, globalThis.location?.href ?? 'http://localhost/');
    return new ManifestIndex(manifest, new URL('.', response.url || absolute).href);
  }

  has(id: string): boolean {
    return this.records.has(id);
  }

  get(id: string): ResolvedAsset {
    const entry = this.records.get(id);
    if (!entry) throw new Error(`Unknown asset id ${id}`);
    return { ...entry, url: new URL(entry.path, this.baseUrl).href };
  }

  /** Ids listed for a zone in the manifest, optionally filtered by type. */
  zone(zoneId: string, types?: readonly AssetType[]): ResolvedAsset[] {
    const list = this.zones.get(zoneId);
    if (!list) throw new Error(`Unknown zone ${zoneId}`);
    return list.map((id) => this.get(id)).filter((a) => !types || (types as readonly string[]).includes(a.type));
  }

  /** Asset ids plus their transitive dependencies, deduplicated, dependencies first. */
  withDependencies(ids: Iterable<string>): string[] {
    const out: string[] = [];
    const seen = new Set<string>();
    const visit = (id: string) => {
      if (seen.has(id)) return;
      seen.add(id);
      const entry = this.records.get(id);
      if (!entry) throw new Error(`Unknown asset id ${id}`);
      entry.dependencies.forEach(visit);
      out.push(id);
    };
    for (const id of ids) visit(id);
    return out;
  }

  /**
   * Audio ids come in pairs (audio.x.ogg / audio.x.aac). Returns the variant the platform can decode,
   * falling back to the other one only if it exists in the manifest.
   */
  playableAudio(id: string, canPlay: (mime: string) => boolean): ResolvedAsset {
    const m = /^(audio\.[a-z0-9-]+)\.(ogg|aac)$/.exec(id);
    if (!m) {
      // Buzz packs list their sounds as .ogg only; an .aac twin sits next to each file
      // (scripts/make-aac.sh, checked by release:check) for platforms without Ogg Vorbis (iOS < 18.4).
      const asset = this.get(id);
      if (asset.type === 'audio' && asset.url.endsWith('.ogg') && !canPlay('audio/ogg; codecs="vorbis"')) return { ...asset, url: `${asset.url.slice(0, -4)}.aac` };
      return asset;
    }
    const base = m[1];
    const order = canPlay('audio/ogg; codecs="vorbis"') ? ['ogg', 'aac'] : ['aac', 'ogg'];
    for (const ext of order) if (this.has(`${base}.${ext}`)) return this.get(`${base}.${ext}`);
    return this.get(id);
  }

  /**
   * Ids used by `from` that are not needed by `to`, i.e. safe to release when changing zone.
   * `pinned` ids (and their dependencies) are always kept: the player rig is tagged "beach"
   * in the manifest but must survive every zone change.
   */
  releasable(from: string, to: string, pinned: Iterable<string> = []): string[] {
    // What the next zone uses includes the dependencies of its assets (a kept model keeps its atlas).
    const keep = new Set([...this.withDependencies(this.zones.get(to) ?? []), ...this.withDependencies(pinned)]);
    return (this.zones.get(from) ?? []).filter(
      (id) => !keep.has(id) && this.records.get(id)?.biome !== 'shared',
    );
  }
}
