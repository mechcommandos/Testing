import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ManifestIndex } from '../../src/core/manifest';
import { Manifest } from '../../src/data/schemas';

const raw = Manifest.parse(JSON.parse(readFileSync('public/assets/manifest.json', 'utf8')));
const index = new ManifestIndex(raw, 'https://app.local/sub/assets/');

describe('ManifestIndex', () => {
  it('resolves URLs relative to the manifest, not to the absolute "base"', () => {
    expect(index.get('model.palm').url).toBe('https://app.local/sub/assets/models/palm.glb');
  });

  it('throws on unknown ids', () => {
    expect(() => index.get('model.nope')).toThrow(/Unknown asset id/);
  });

  it('puts dependencies before dependants', () => {
    const list = index.withDependencies(['model.palm']);
    expect(list.indexOf('texture.beach-atlas')).toBeLessThan(list.indexOf('model.palm'));
  });

  it('picks the playable audio variant', () => {
    expect(index.playableAudio('audio.waves.ogg', () => false).id).toBe('audio.waves.aac');
    expect(index.playableAudio('audio.waves.aac', () => true).id).toBe('audio.waves.ogg');
  });

  it('never releases shared or pinned assets when changing zone', () => {
    const released = index.releasable('beach', 'forest', ['model.chibi-base']);
    expect(released).toContain('model.palm');
    for (const id of released) expect(index.get(id).biome).not.toBe('shared');
    expect(released).not.toContain('model.chibi-base');
    expect(released).not.toContain('texture.beach-atlas');
  });

  it('keeps what the next zone uses through a dependency (a kept model keeps its atlas)', () => {
    const palm = index.get('model.palm');
    const atlas = palm.dependencies.find((d) => index.get(d).type === 'texture')!;
    index.defineZone('from-test', ['model.palm', atlas]);
    index.defineZone('to-test', ['model.palm']);
    expect(index.releasable('from-test', 'to-test')).toEqual([]);
    index.defineZone('to-other', []);
    expect(index.releasable('from-test', 'to-other')).toEqual(index.get(atlas).biome === 'shared' ? ['model.palm'] : ['model.palm', atlas]);
  });

  it('documents the audit finding: without pinning, the player rig would be released', () => {
    expect(index.releasable('beach', 'forest')).toContain('model.chibi-base');
  });
});
