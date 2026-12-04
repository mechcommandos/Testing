import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buzzReferenceErrors, loadBuzzData } from '../../src/buzz/data';
import { planetAssets } from '../../src/buzz/planetAssets';
import { PlanetStreamer, type Fetcher } from '../../src/buzz/planetStreamer';
import { ManifestIndex } from '../../src/core/manifest';
import type { AssetLoader } from '../../src/core/loader';
import { Manifest } from '../../src/data/schemas';
import { PackManifest } from '../../src/data/buzzSchemas';

const data = loadBuzzData();
const read = (p: string) => readFileSync(`public/assets/${p}`);
const worldManifest = Manifest.parse(JSON.parse(read('manifest.json').toString()));
const BASE = 'http://game.test/assets/';

function fullIndex(): ManifestIndex {
  const index = new ManifestIndex(worldManifest, BASE);
  for (const [name, ref] of Object.entries(data.universe.manifests)) {
    index.addPack(name, PackManifest.parse(JSON.parse(read(ref.path).toString())).assets);
  }
  return index;
}

const diskFetcher: Fetcher = async (url) => {
  const path = url.slice(BASE.length);
  const buf = read(path);
  return { ok: true, status: 200, arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer };
};

describe('buzz data (src/data/buzz)', () => {
  it('matches the production bible counts', () => {
    expect(data.planets).toHaveLength(6);
    expect(data.universe.planets.map((p) => p.id).sort()).toEqual(data.planets.map((p) => p.id).sort());
    expect(data.aliens).toHaveLength(8);
    expect(data.creatures).toHaveLength(40);
    expect(data.minigames).toHaveLength(5);
    expect(data.zones.size).toBe(6);
    expect(data.dialogues.fr).toHaveLength(96);
    expect(data.dialogues.en).toHaveLength(96);
  });

  it('has no dangling reference (assets, quests, items, npcs, dialogues)', () => {
    const ids = new Set<string>(worldManifest.assets.map((a) => a.id));
    for (const ref of Object.values(data.universe.manifests)) {
      for (const a of PackManifest.parse(JSON.parse(read(ref.path).toString())).assets) ids.add(a.id);
    }
    expect(buzzReferenceErrors(data, ids)).toEqual([]);
  });

  it('never sells randomness in a minigame', () => {
    for (const m of data.minigames) expect(m.paidRandomness).toBe(false);
  });

  it('lists every planet asset in the manifests', () => {
    const index = fullIndex();
    for (const p of data.universe.planets) {
      const a = planetAssets(data, p.id);
      expect(a.ids.filter((id) => !index.has(id)), p.id).toEqual([]);
      expect(a.models.length).toBeGreaterThan(50);
    }
    const pastelia = planetAssets(data, 'planet_pastelia');
    expect(pastelia.models).toContain('ship_interior');
    expect(pastelia.models).toContain('ride_wheel_dormant');
    expect(pastelia.packs).toEqual(['buzz', 'prairie']);
  });
});

describe('PlanetStreamer', () => {
  function fakeLoader(index: ManifestIndex) {
    const calls: string[] = [];
    const loader = {
      preload: async (zone: string) => {
        calls.push(`preload:${zone}`);
        return new Set<string>();
      },
      releaseZone: (from: string, to: string, pinned: Iterable<string>) => {
        calls.push(`release:${from}->${to}`);
        return index.releasable(from, to, pinned).length;
      },
    } as unknown as AssetLoader;
    return { loader, calls };
  }

  it('indexes packs after checking size and sha256, then releases the previous planet', async () => {
    const index = new ManifestIndex(worldManifest, BASE);
    const { loader, calls } = fakeLoader(index);
    const streamer = new PlanetStreamer(data, index, loader, BASE, diskFetcher, ['model.skin-berry']);
    const first = await streamer.enter('planet_pastelia');
    expect(first.failed.size).toBe(0);
    expect(index.hasPack('buzz') && index.hasPack('prairie')).toBe(true);
    expect(index.hasPack('cristallis')).toBe(false);
    const second = await streamer.enter('planet_cristallis');
    expect(calls).toEqual(['preload:planet_pastelia', 'preload:planet_cristallis', 'release:planet_pastelia->planet_cristallis']);
    expect(second.released).toBeGreaterThan(40);
    expect(index.releasable('planet_pastelia', 'planet_cristallis', ['model.skin-berry'])).not.toContain('model.skin-berry');
    expect(streamer.planet).toBe('planet_cristallis');
  });

  it('rejects a tampered pack manifest', async () => {
    const index = new ManifestIndex(worldManifest, BASE);
    const tampered: Fetcher = async (url) => {
      const res = await diskFetcher(url);
      const bytes = new Uint8Array(await res.arrayBuffer());
      bytes[bytes.length - 2] = 32; // same size, different content
      return { ok: true, status: 200, arrayBuffer: async () => bytes.buffer };
    };
    const streamer = new PlanetStreamer(data, index, fakeLoader(index).loader, BASE, tampered);
    await expect(streamer.ensurePack('prairie')).rejects.toThrow(/sha256/);
    expect(index.hasPack('prairie')).toBe(false);
  });
});
