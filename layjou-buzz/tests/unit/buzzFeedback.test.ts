import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioSystem, loopWindow } from '../../src/core/audio';
import { cancelHaptics, haptic, hapticSteps, setHaptics, vibrationPattern } from '../../src/core/haptics';
import { ManifestIndex } from '../../src/core/manifest';
import { BuzzFeedback, CUES, Feedback, SoundPack, loopLengths, soundPackEntries, type CueName } from '../../src/buzz/feedback';
import { loadBuzzData } from '../../src/buzz/data';
import { BuzzEngine } from '../../src/data/buzzSchemas';
import { parseData } from '../../src/data/parse';
import engineJson from '../../src/data/game/buzz-engine.json';
import feedbackJson from '../../src/data/game/buzz-feedback.json';
import soundJson from '../../src/data/game/buzz-sound.json';
import worldManifest from '../../public/assets/manifest.json';

const assets = join(__dirname, '../../public/assets');
const pack = parseData('buzz-sound.json', SoundPack, soundJson);
const feedback = parseData('buzz-feedback.json', BuzzFeedback, feedbackJson);
const packIds = new Set(pack.assets.map((a) => a.id));

/** Every audio id the pipeline delivers: World's manifest and the planet packs. */
function pipelineAudio(): Set<string> {
  const ids = new Set<string>(worldManifest.assets.filter((a) => a.type === 'audio').map((a) => a.id));
  const buzz = join(assets, 'buzz');
  for (const dir of ['', ...readdirSync(buzz, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)]) {
    const file = join(buzz, dir, 'manifest.json');
    if (!existsSync(file)) continue;
    for (const a of (JSON.parse(readFileSync(file, 'utf8')) as { assets: { id: string; type: string }[] }).assets) if (a.type === 'audio') ids.add(a.id);
  }
  return ids;
}

describe("Galaxy's sound pack (D38)", () => {
  it('every sound is on disk as written in the index, with its AAC twin', () => {
    expect(pack.assets.length).toBeGreaterThan(60);
    expect(packIds.size).toBe(pack.assets.length);
    for (const a of pack.assets) {
      const file = join(assets, a.path);
      expect(existsSync(file), a.path).toBe(true);
      const bytes = readFileSync(file);
      expect(bytes.length, a.id).toBe(a.bytes);
      expect(createHash('sha256').update(bytes).digest('hex'), a.id).toBe(a.sha256);
      expect(existsSync(`${file.slice(0, -4)}.aac`), `${a.path} twin`).toBe(true);
    }
  });

  it('music lasts about a minute, and a planet day and night have the same length (they cross-fade in step)', () => {
    const music = pack.assets.filter((a) => a.id.startsWith('audio_galaxy_music_'));
    expect(music).toHaveLength(13);
    for (const m of music) {
      expect(m.loop).toBe(true);
      expect(m.seconds, m.id).toBeGreaterThanOrEqual(55);
      expect(m.seconds, m.id).toBeLessThanOrEqual(80);
    }
    for (const day of music.filter((m) => m.id.endsWith('_day'))) {
      const night = music.find((m) => m.id === day.id.replace(/_day$/, '_night'));
      expect(night?.seconds, day.id).toBe(day.seconds);
    }
  });

  it('a loop has a twin made to loop on an old iPhone: stereo music, a margin on both sides (D40)', () => {
    const loops = pack.assets.filter((a) => a.loop);
    expect(loops.map((a) => a.id)).toEqual(expect.arrayContaining(['audio_galaxy_jet', 'audio_galaxy_warp', 'audio_galaxy_ambience_aquarion']));
    expect(loops).toHaveLength(13 + 6 + 2);
    for (const a of pack.assets) expect(a.preroll, a.id).toBe(a.loop ? 0.5 : undefined);
    for (const a of loops.filter((l) => l.id.startsWith('audio_galaxy_music_'))) {
      // 96 kb/s over the loop and its two margins: a mono 64 kb/s copy of the Ogg would weigh a third less.
      const bitrate = (readFileSync(join(assets, `${a.path.slice(0, -4)}.aac`)).length * 8) / (a.seconds + 2 * a.preroll!);
      expect(bitrate, a.id).toBeGreaterThan(88_000);
      expect(bitrate, a.id).toBeLessThan(104_000);
    }
    expect(loopLengths(pack).get('audio_galaxy_music_ship')).toEqual({ seconds: 66.666667, preroll: 0.5 });
    expect(loopLengths(pack).has('audio_galaxy_tap')).toBe(false);
  });

  it('the looped part of a decoded file: all of an Ogg, one exact turn inside an AAC twin', () => {
    const info = { seconds: 60, preroll: 0.5 };
    // The Ogg decodes to the loop itself.
    expect(loopWindow(60, info)).toBeNull();
    // The twin holds the margins, plus what its decoder adds or trims at the start.
    expect(loopWindow(61.045, info)).toEqual({ start: 0.25, length: 60 });
    expect(loopWindow(60.98, info)).toEqual({ start: 0.25, length: 60 });
    // A plain copy without margin (or a sound the index does not know) loops whole, as before.
    expect(loopWindow(60.046, info)).toBeNull();
    expect(loopWindow(60.046, { seconds: 60, preroll: 0 })).toBeNull();
    expect(loopWindow(12, undefined)).toBeNull();
  });

  it('merges into the manifest index without touching the pipeline packs', () => {
    const index = new ManifestIndex({ version: 1, base: '/assets/', initialZone: 'x', zones: {}, assets: [] } as never, 'http://localhost/assets/');
    expect(index.addPack('galaxy-sound', soundPackEntries(pack))).toBe(pack.assets.length);
    const day = index.playableAudio('audio_galaxy_music_pastelia_day', () => true);
    expect(day.url).toBe('http://localhost/assets/buzz/sound/music/pastelia-day.ogg');
    expect(index.playableAudio('audio_galaxy_tap', () => false).url.endsWith('/buzz/sound/sfx/tap.aac')).toBe(true);
  });
});

describe('feedback rules (D38)', () => {
  it('replaces pipeline sounds that exist by sounds of the pack', () => {
    const known = pipelineAudio();
    for (const [from, to] of Object.entries(feedback.replace)) {
      expect(known.has(from), from).toBe(true);
      expect(packIds.has(to), to).toBe(true);
    }
  });

  it('no music, ambience, voice or puzzle sound of the planets is left to the old set', () => {
    const data = loadBuzzData();
    const engine = parseData('buzz-engine.json', BuzzEngine, engineJson);
    const used = new Set<string>([data.interface.shipMusic]);
    for (const z of data.zones.values()) for (const id of [z.music, z.nightMusic, z.ambience]) if (id) used.add(id);
    for (const e of data.extensions) for (const id of [e.nightMusic, e.ambience]) if (id) used.add(id);
    for (const a of data.aliens) if (a.sound) used.add(a.sound);
    for (const i of data.items) if (i.sound) used.add(i.sound);
    for (const r of data.recipes) if (r.sound) used.add(r.sound);
    for (const p of Object.values(engine.puzzles)) used.add(p.step).add(p.solved);
    expect(used.size).toBeGreaterThan(30);
    for (const id of used) expect(feedback.replace[id], id).toBeDefined();
  });

  it('every cue plays sounds of the pack; looping sounds are never one-shots', () => {
    const loops = new Set(pack.assets.filter((a) => a.loop).map((a) => a.id));
    for (const name of CUES) {
      const c = feedback.cues[name];
      expect(c.sound ?? c.haptic, name).toBeDefined();
      for (const id of [c.sound ?? []].flat()) {
        expect(packIds.has(id), `${name}: ${id}`).toBe(true);
        expect(loops.has(id), `${name}: ${id}`).toBe(false);
      }
    }
    expect(loops.has(feedback.jet.sound)).toBe(true);
    expect(loops.has(feedback.warp.sound)).toBe(true);
    expect(packIds.has(feedback.decor.place) && packIds.has(feedback.decor.fail)).toBe(true);
  });

  it('long vibrations follow their sound: take-off, hyperspace and landing end on a strong beat', () => {
    for (const name of ['ignition', 'hyperspace', 'landing'] as const) {
      const steps = hapticSteps(feedback.cues[name].haptic!);
      const sound = pack.assets.find((a) => a.id === feedback.cues[name].sound)!;
      expect(steps.length).toBeGreaterThan(4);
      expect(steps.at(-1)!.kind).toBe('heavy');
      expect(steps.at(-1)!.at / 1000, name).toBeLessThan(sound.seconds);
    }
  });

  function rig(random = () => 0.5) {
    const played: Array<{ id: string; volume: number; rate: number }> = [];
    const felt: unknown[] = [];
    let now = 0;
    const fb = new Feedback(feedback, { play: (id, volume, rate) => played.push({ id, volume, rate }), haptic: (p) => felt.push(p), now: () => now, random });
    return { fb, played, felt, advance: (ms: number) => (now += ms) };
  }

  it('footsteps take the four variants in turn, never closer than their gap, with a little pitch spread', () => {
    const r = rig(() => 1);
    for (let i = 0; i < 5; i++) {
      expect(r.fb.cue('step')).toBe(true);
      expect(r.fb.cue('step')).toBe(false);
      r.advance(200);
    }
    expect(r.played.map((p) => p.id)).toEqual([1, 2, 3, 4, 1].map((n) => `audio_galaxy_step_${n}`));
    expect(r.played[0]!.rate).toBeCloseTo(1 + feedback.cues.step.vary!);
    expect(r.felt).toHaveLength(0);
  });

  it('a landing is louder after a long fall; a quiet cue keeps the vibration only', () => {
    const r = rig();
    r.fb.cue('land', { strength: 0.5 });
    r.advance(500);
    r.fb.cue('land', { strength: 1 });
    expect(r.played[1]!.volume).toBeCloseTo(r.played[0]!.volume * 2);
    expect(r.played[0]!.rate).toBe(1);
    r.fb.cue('equip', { quiet: true });
    expect(r.played).toHaveLength(2);
    expect(r.felt).toEqual(['light', 'light', 'light']);
    expect(r.fb.log).toEqual<CueName[]>(['land', 'land', 'equip']);
  });
});

describe('haptics (D38)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    setHaptics(true);
  });

  it('turns a phrase into timed steps and into a web vibration pattern', () => {
    expect(hapticSteps('light')).toEqual([{ at: 0, kind: 'light' }]);
    expect(hapticSteps(['light', 100, 'heavy', 50, 60, 'tick'])).toEqual([
      { at: 0, kind: 'light' },
      { at: 100, kind: 'heavy' },
      { at: 210, kind: 'tick' },
    ]);
    // on, off, on…: 12 ms, a pause up to the 100 ms mark, 38 ms.
    expect(vibrationPattern(['light', 100, 'heavy'])).toEqual([12, 88, 38]);
    expect(vibrationPattern('success')).toEqual([14, 70, 26]);
    // Steps written too close keep a pause the motor can render.
    expect(vibrationPattern(['medium', 5, 'medium'])).toEqual([22, 10, 22]);
    for (const p of [vibrationPattern(feedback.cues.hyperspace.haptic!), vibrationPattern(feedback.jet.haptic)]) expect(p.length % 2).toBe(1);
  });

  it('respects the setting, merges taps that come too close and lets a phrase finish', () => {
    const vibrate = vi.fn();
    vi.stubGlobal('navigator', { vibrate });
    cancelHaptics();
    vibrate.mockClear();
    expect(haptic('light', 1000)).toBe(true);
    expect(haptic('light', 1010)).toBe(false);
    expect(haptic('medium', 1100)).toBe(true);
    expect(vibrate.mock.calls.map((c) => c[0])).toEqual([[12], [22]]);
    // A phrase always starts; single taps wait until it is over.
    expect(haptic(['light', 200, 'heavy'], 1110)).toBe(true);
    expect(haptic('tick', 1200)).toBe(false);
    expect(haptic('tick', 1500)).toBe(true);
    setHaptics(false);
    expect(haptic('heavy', 5000)).toBe(false);
  });
});

describe('audio aliases (D38)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('plays the replacement when it exists, the original otherwise', () => {
    vi.stubGlobal('window', { addEventListener: () => undefined });
    const index = new ManifestIndex({ version: 1, base: '/assets/', initialZone: 'x', zones: {}, assets: [] } as never, 'http://localhost/assets/');
    index.addPack('galaxy-sound', soundPackEntries(pack));
    const audio = new AudioSystem(index);
    audio.setAliases({ 'audio_space_prairie': 'audio_galaxy_music_pastelia_day', 'audio_old': 'audio_galaxy_missing' });
    expect(audio.resolve('audio_space_prairie')).toBe('audio_galaxy_music_pastelia_day');
    expect(audio.has('audio_space_prairie')).toBe(true);
    expect(audio.resolve('audio_old')).toBe('audio_old');
    expect(audio.has('audio_old')).toBe(false);
  });
});
