import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The first sound files are left out of the build that goes into the apps (vite.config.ts). That is only
 * safe while every sound id the game can ask for is made by the sound engine: this test keeps it so.
 */
const sound = JSON.parse(readFileSync('src/data/sound.json', 'utf8')) as { remap: object; scores: object; beds: object };
const made = new Set([...Object.keys(sound.remap), ...Object.keys(sound.scores), ...Object.keys(sound.beds)]);
const manifest = JSON.parse(readFileSync('public/assets/manifest.json', 'utf8')) as { assets: Array<{ id: string; type: string }> };

const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sources(path) : /\.(ts|json)$/.test(name) ? [path] : [];
  });

describe('sounds are made by the engine, not read from files', () => {
  it('every sound in the manifest has a recipe', () => {
    const ids = manifest.assets.filter((a) => a.type === 'audio' && a.id.endsWith('.ogg')).map((a) => a.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.filter((id) => !made.has(id))).toEqual([]);
  });

  it('every sound id the game asks for has a recipe', () => {
    const asked = new Set<string>();
    for (const file of sources('src')) {
      for (const m of readFileSync(file, 'utf8').matchAll(/audio\.[a-z0-9-]+\.(?:ogg|aac)/g)) asked.add(m[0].replace(/\.aac$/, '.ogg'));
    }
    // "audio.x" is only the example in the comment of src/core/manifest.ts.
    asked.delete('audio.x.ogg');
    expect(asked.size).toBeGreaterThan(40);
    expect([...asked].filter((id) => !made.has(id))).toEqual([]);
  });

  it('the build leaves the old files out unless asked to keep them', () => {
    const config = readFileSync('vite.config.ts', 'utf8');
    expect(config).toContain("rmSync('dist/assets/audio'");
    expect(config).toContain('LAYJOU_KEEP_SOUND_FILES');
  });
});
