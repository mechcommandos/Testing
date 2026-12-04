import type { AssetLoader } from '../core/loader';
import type { ManifestIndex } from '../core/manifest';
import { PackManifest } from '../data/buzzSchemas';
import { parseData } from '../data/parse';
import type { BuzzData } from './data';
import { planetAssets, type PlanetAssets } from './planetAssets';

export type Fetcher = (url: string) => Promise<{ ok: boolean; status: number; arrayBuffer(): Promise<ArrayBuffer> }>;

async function sha256Hex(buffer: ArrayBuffer): Promise<string | null> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return null; // insecure context: size check only
  const digest = await subtle.digest('SHA-256', buffer);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Streams planets: indexes their pack manifests (size + sha256 checked against universe.json),
 * preloads the planet's models and textures, and releases what the next planet does not use.
 */
export class PlanetStreamer {
  private current: string | null = null;
  private readonly loadingPacks = new Map<string, Promise<void>>();

  constructor(
    private readonly data: BuzzData,
    private readonly index: ManifestIndex,
    private readonly loader: AssetLoader,
    /** Root of public/assets (the World manifest location). */
    private readonly assetsBase: string,
    private readonly fetcher: Fetcher = (url) => fetch(url),
    /** Ids kept across planets (player rig, skins, shared UI). */
    private readonly pinned: readonly string[] = [],
  ) {}

  get planet(): string | null {
    return this.current;
  }

  ensurePack(name: string): Promise<void> {
    if (this.index.hasPack(name)) return Promise.resolve();
    const pending = this.loadingPacks.get(name);
    if (pending) return pending;
    const ref = this.data.universe.manifests[name];
    if (!ref) return Promise.reject(new Error(`Unknown pack ${name}`));
    const job = (async () => {
      const res = await this.fetcher(new URL(ref.path, this.assetsBase).href);
      if (!res.ok) throw new Error(`Pack ${name}: HTTP ${res.status}`);
      const buffer = await res.arrayBuffer();
      if (buffer.byteLength !== ref.bytes) throw new Error(`Pack ${name}: ${buffer.byteLength} bytes, expected ${ref.bytes}`);
      const hash = await sha256Hex(buffer);
      if (hash !== null && hash !== ref.sha256) throw new Error(`Pack ${name}: sha256 mismatch`);
      const manifest = parseData(ref.path, PackManifest, JSON.parse(new TextDecoder().decode(buffer)));
      this.index.addPack(name, manifest.assets);
    })();
    this.loadingPacks.set(name, job);
    job.catch(() => this.loadingPacks.delete(name));
    return job;
  }

  /** Indexes the packs and computes the asset list without loading anything (hyperspace pre-step). */
  async prepare(planetId: string): Promise<PlanetAssets> {
    const assets = planetAssets(this.data, planetId);
    await Promise.all(assets.packs.map((p) => this.ensurePack(p)));
    this.index.defineZone(planetId, assets.ids.filter((id) => this.index.has(id)));
    return assets;
  }

  /**
   * Loads the planet (models, textures, heightmap bytes), then releases the previous planet.
   * Returns the ids that failed or are missing: the scene shows placeholders for them.
   */
  async enter(planetId: string): Promise<{ assets: PlanetAssets; failed: Set<string>; released: number }> {
    const assets = await this.prepare(planetId);
    const failed = await this.loader.preload(planetId, assets.ids, { types: ['model', 'texture'], asBytes: new Set(assets.bytes) });
    for (const id of assets.ids) if (!this.index.has(id)) failed.add(id);
    let released = 0;
    if (this.current && this.current !== planetId) released = this.loader.releaseZone(this.current, planetId, this.pinned);
    this.current = planetId;
    return { assets, failed, released };
  }
}
