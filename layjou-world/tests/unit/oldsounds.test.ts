import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * 1.9.2: the first sound files are gone (files, manifest entries and the pipeline stage that made them).
 * Every sound id of the game is the name of a recipe of the sound engine, so none can be silent for lack of a file.
 */
const sound = JSON.parse(readFileSync('src/data/sound.json', 'utf8')) as { remap: object; scores: object; beds: object };
const made = new Set([...Object.keys(sound.remap), ...Object.keys(sound.scores), ...Object.keys(sound.beds)]);
const manifest = JSON.parse(readFileSync('public/assets/manifest.json', 'utf8')) as { assets: Array<{ id: string; type: string }>; zones: Record<string, string[]> };

const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sources(path) : /\.(ts|json)$/.test(name) ? [path] : [];
  });

describe('sounds are made by the engine; there are no sound files', () => {
  it('the app ships no sound file and the manifest lists none', () => {
    expect(existsSync('public/assets/audio')).toBe(false);
    expect(manifest.assets.filter((a) => a.type === 'audio' || a.id.startsWith('audio.'))).toEqual([]);
    for (const [zone, ids] of Object.entries(manifest.zones)) expect(ids.filter((id) => id.startsWith('audio.')), zone).toEqual([]);
  });

  it('every sound id the game asks for has a recipe', () => {
    const asked = new Set<string>();
    for (const file of sources('src')) {
      for (const m of readFileSync(file, 'utf8').matchAll(/audio\.[a-z0-9-]+\.(?:ogg|aac)/g)) asked.add(m[0].replace(/\.aac$/, '.ogg'));
    }
    // "audio.x" is only the example in a comment.
    asked.delete('audio.x.ogg');
    expect(asked.size).toBeGreaterThan(40);
    expect([...asked].filter((id) => !made.has(id))).toEqual([]);
  });

  it('the asset pipeline no longer has a sound stage', () => {
    expect(existsSync('tools/assets/audio')).toBe(false);
    expect(readFileSync('tools/assets/build.ts', 'utf8')).not.toMatch(/audio\//);
    expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts['assets:audio']).toBeUndefined();
  });
});
