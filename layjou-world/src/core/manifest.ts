import { Manifest, type ManifestAsset, type AssetType } from '../data/schemas';
import { parseData } from '../data/parse';

export interface ResolvedAsset extends ManifestAsset {
  url: string;
}

/**
 * Pure, engine-agnostic view of public/assets/manifest.json.
 * All asset URLs are resolved relative to the manifest location (the manifest "base" field is
 * absolute and would break the Capacitor WebView and sub-path hosting, so it is ignored).
 */
export class ManifestIndex {
  private readonly records: Map<string, ManifestAsset>;

  constructor(
    readonly manifest: Manifest,
    private readonly baseUrl: string,
  ) {
    this.records = new Map(manifest.assets.map((a) => [a.id, a]));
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
    const list = this.manifest.zones[zoneId as keyof Manifest['zones']];
    if (!list) throw new Error(`Unknown zone ${zoneId}`);
    return list.map((id) => this.get(id)).filter((a) => !types || types.includes(a.type));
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
    if (!m) return this.get(id);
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
    const keep = new Set([...(this.manifest.zones[to as keyof Manifest['zones']] ?? []), ...this.withDependencies(pinned)]);
    return (this.manifest.zones[from as keyof Manifest['zones']] ?? []).filter(
      (id) => !keep.has(id) && this.records.get(id)?.biome !== 'shared',
    );
  }
}
