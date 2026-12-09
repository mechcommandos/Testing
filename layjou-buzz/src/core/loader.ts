import type { Scene } from '@babylonjs/core/scene';
import type { AssetContainer } from '@babylonjs/core/assetContainer';
import { LoadAssetContainerAsync } from '@babylonjs/core/Loading/sceneLoader';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { DracoDecoder } from '@babylonjs/core/Meshes/Compression/dracoDecoder';
import '@babylonjs/loaders/glTF/glTFFileLoader';
import '@babylonjs/loaders/glTF/2.0/glTFLoader';
import '@babylonjs/loaders/glTF/2.0/Extensions/KHR_draco_mesh_compression';
import type { AssetType } from '../data/schemas';
import type { EventBus, GameEvents } from './events';
import type { ManifestIndex } from './manifest';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { smoothNormals } from './smoothNormals';
import { faceDetails } from './faceDetails';

/** Points the Draco decoder at the copy shipped in public/vendor/draco (no CDN: the APK must work offline). */
export function configureDraco(baseUrl: string): void {
  const url = (file: string) => new URL(`vendor/draco/${file}`, baseUrl).href;
  DracoDecoder.DefaultConfiguration = {
    wasmUrl: url('draco_wasm_wrapper_gltf.js'),
    wasmBinaryUrl: url('draco_decoder_gltf.wasm'),
    fallbackUrl: url('draco_decoder_gltf.js'),
  };
}

/** How much sharp edges are rounded in the light (D31), and the atlas tiles of the face touches (rose, porcelain, coral). */
const EDGE_SOFTEN = 0.3;
// No rosy cheeks (D37, Hamza's choice): only the second glint and the readable smile.
const FACE = { glintUv: [0.5 / 8, 0.5 / 8] as [number, number], mouthUv: [6.5 / 8, 2.5 / 8] as [number, number] };

const LOAD_KINDS = ['model', 'texture', 'bytes'] as const;
type LoadKind = (typeof LOAD_KINDS)[number];

interface CacheEntry<T> {
  promise: Promise<T>;
  value?: T;
  dispose?: () => void;
}

/**
 * Babylon-side asset cache. Every request goes through the manifest (no free-form URLs),
 * each id is fetched once, and whole zones can be preloaded then released.
 */
export class AssetLoader {
  private readonly cache = new Map<string, CacheEntry<unknown>>();

  constructor(
    readonly manifest: ManifestIndex,
    readonly scene: Scene,
    private readonly bus: EventBus<GameEvents>,
  ) {}

  /** Cache keys are `<kind>:<id>` so the same id can be held as GPU texture and as raw bytes. */
  private cached<T>(kind: LoadKind, id: string, load: () => Promise<T>, dispose?: (value: T) => void): Promise<T> {
    const key = `${kind}:${id}`;
    const hit = this.cache.get(key) as CacheEntry<T> | undefined;
    if (hit) return hit.promise;
    const entry: CacheEntry<T> = { promise: Promise.resolve() as Promise<T> };
    entry.promise = load().then(
      (value) => {
        entry.value = value;
        if (dispose) entry.dispose = () => dispose(value);
        return value;
      },
      (error: unknown) => {
        this.cache.delete(key);
        this.bus.emit('load:error', { id, error: String(error) });
        throw error;
      },
    );
    this.cache.set(key, entry as CacheEntry<unknown>);
    return entry.promise;
  }

  /** GLB into an AssetContainer (not added to the scene). Atlas models use shared toon materials. Standalone models keep their embedded materials. */
  model(id: string): Promise<AssetContainer> {
    const asset = this.manifest.get(id);
    if (asset.type !== 'model') throw new Error(`${id} is not a model`);
    return this.cached(
      'model',
      id,
      () =>
        LoadAssetContainerAsync(asset.url, this.scene, {
          pluginExtension: '.glb',
          pluginOptions: { gltf: { skipMaterials: asset.dependencies.length > 0 } },
        }).then((container) => {
          // Soft shapes (D30): faceted models get rounded normals, sharp edges stay sharp.
          for (const mesh of container.meshes) {
            const positions = mesh.getVerticesData(VertexBuffer.PositionKind);
            const normals = mesh.getVerticesData(VertexBuffer.NormalKind);
            if (!positions || !normals) continue;
            const smooth = smoothNormals(positions, normals, mesh.getIndices(), 50, EDGE_SOFTEN);
            mesh.setVerticesData(VertexBuffer.NormalKind, smooth, false);
            // Faces (D31): a second glint in the eyes (and a smile where the mouth is a hairline), added to the head's own geometry.
            const uvs = mesh.getVerticesData(VertexBuffer.UVKind);
            if (!/(^|-)head$/.test(mesh.name) || !uvs || !asset.dependencies.length || mesh.isVerticesDataPresent(VertexBuffer.ColorKind)) continue;
            const face = faceDetails(positions, smooth, uvs, mesh.getIndices(), FACE);
            if (!face) continue;
            mesh.setVerticesData(VertexBuffer.PositionKind, face.positions, false);
            mesh.setVerticesData(VertexBuffer.NormalKind, face.normals, false);
            mesh.setVerticesData(VertexBuffer.UVKind, face.uvs, false);
            mesh.setIndices(face.indices, face.positions.length / 3);
            mesh.refreshBoundingInfo(false, false);
          }
          return container;
        }),
      (c) => c.dispose(),
    );
  }

  texture(id: string, options: { invertY?: boolean; nearest?: boolean } = {}): Promise<Texture> {
    const asset = this.manifest.get(id);
    if (asset.type !== 'texture' && asset.type !== 'ui') throw new Error(`${id} is not a texture`);
    return this.cached(
      'texture',
      id,
      () =>
        new Promise<Texture>((resolve, reject) => {
          const sampling = options.nearest ? Texture.NEAREST_SAMPLINGMODE : Texture.TRILINEAR_SAMPLINGMODE;
          const tex = new Texture(
            asset.url,
            this.scene,
            { invertY: options.invertY ?? false, samplingMode: sampling, onLoad: () => resolve(tex), onError: (m) => reject(new Error(`${id}: ${m ?? 'texture error'}`)) },
          );
          tex.name = id;
        }),
      (t) => t.dispose(),
    );
  }

  /** Raw bytes (heightmaps are decoded in JS to keep their 16-bit precision). */
  bytes(id: string): Promise<ArrayBuffer> {
    const asset = this.manifest.get(id);
    return this.cached('bytes', id, async () => {
      const res = await fetch(asset.url);
      if (!res.ok) throw new Error(`${id}: HTTP ${res.status}`);
      return res.arrayBuffer();
    });
  }

  /**
   * Loads the given ids (plus dependencies) with progress events. Unknown ids are reported, not thrown,
   * so a missing asset degrades to a placeholder instead of blocking the zone.
   */
  async preload(
    zone: string,
    ids: Iterable<string>,
    options: { types?: readonly AssetType[]; asBytes?: ReadonlySet<string> } = {},
  ): Promise<Set<string>> {
    const types = options.types ?? ['model', 'texture'];
    const asBytes = options.asBytes ?? new Set<string>();
    const known = [...ids].filter((id) => {
      if (this.manifest.has(id)) return true;
      this.bus.emit('load:error', { id, error: 'missing from manifest' });
      return false;
    });
    const list = this.manifest.withDependencies(known).map((id) => this.manifest.get(id)).filter((a) => (types as readonly string[]).includes(a.type));
    const bytesTotal = list.reduce((s, a) => s + a.bytes, 0);
    let loaded = 0;
    let bytesLoaded = 0;
    const failed = new Set<string>();
    const emit = () => this.bus.emit('load:progress', { zone, loaded, total: list.length, bytesLoaded, bytesTotal });
    emit();
    await Promise.all(
      list.map(async (a) => {
        try {
          if (asBytes.has(a.id)) await this.bytes(a.id);
          else if (a.type === 'model') await this.model(a.id);
          else await this.texture(a.id);
        } catch {
          failed.add(a.id);
        }
        loaded += 1;
        bytesLoaded += a.bytes;
        emit();
      }),
    );
    return failed;
  }

  /** Disposes everything from `fromZone` that `toZone` does not use. */
  releaseZone(fromZone: string, toZone: string, pinned: Iterable<string> = []): number {
    let released = 0;
    for (const id of this.manifest.releasable(fromZone, toZone, pinned)) {
      for (const kind of LOAD_KINDS) {
        const key = `${kind}:${id}`;
        const entry = this.cache.get(key);
        if (!entry) continue;
        entry.dispose?.();
        this.cache.delete(key);
        released += 1;
      }
    }
    this.bus.emit('zone:released', { zone: fromZone });
    return released;
  }

  get size(): number {
    return this.cache.size;
  }
}
