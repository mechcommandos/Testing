import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { configureHaptics, haptic, hapticLog, hapticWeight, setHaptics } from '../../src/core/haptics';
import { CueBank, cueTones } from '../../src/core/sound/cues';
import { FEEL_MOMENTS } from '../../src/core/sound/feel';
import { MAJOR, PENTATONIC, degreeSemitones, midiHz, pitchClass, tonicNear } from '../../src/core/sound/pitch';
import { Composer, eventTones, seedOf, seeded } from '../../src/core/sound/score';
import { loadGameData } from '../../src/data/index';
import { Manifest } from '../../src/data/schemas';

const data = loadGameData();
const sound = data.sound;
const manifest = Manifest.parse(JSON.parse(readFileSync('public/assets/manifest.json', 'utf8')));
// The game names the .ogg ids; the .aac twins are the same sounds for Safari.
const audioIds = manifest.assets.map((a) => a.id).filter((id) => id.startsWith('audio.') && id.endsWith('.ogg'));

describe('sound data (1.7)', () => {
  it('replaces every pipeline sound: effects by a cue, music by a tune, ambience by a bed', () => {
    const replaced = new Set([...Object.keys(sound.remap), ...Object.keys(sound.scores), ...Object.keys(sound.beds)]);
    expect(audioIds.filter((id) => !replaced.has(id))).toEqual([]);
    expect(replaced.size).toBe(audioIds.length);
  });

  it('gives every game moment a cue or a vibration that exists', () => {
    for (const moment of FEEL_MOMENTS) {
      const f = sound.feel[moment]!;
      expect(f, moment).toBeDefined();
      if (f.cue) expect(sound.cues[f.cue], `${moment} -> ${f.cue}`).toBeDefined();
      if (f.haptic) expect(data.controls.haptics.cues[f.haptic], `${moment} -> ${f.haptic}`).toBeDefined();
    }
    for (const [name, cue] of Object.entries(sound.cues)) if (cue.haptic) expect(data.controls.haptics.cues[cue.haptic], name).toBeDefined();
  });

  it('keeps footsteps silent for the hand: no step cue vibrates', () => {
    const steps = [...Object.values(sound.steps.zones), sound.steps.structure, sound.steps.wet];
    for (const name of steps) expect(sound.cues[name]!.haptic, name).toBeUndefined();
  });

  it('pairs day and night tunes of an island in keys that share a pentatonic', () => {
    for (const zone of Object.values(data.zones)) {
      const day = sound.scores[zone.music];
      const night = sound.scores[zone.nightMusic];
      if (!day || !night) continue;
      const a = new Set(PENTATONIC.map((s) => (s + pitchClass(day.key)) % 12));
      const shared = PENTATONIC.map((s) => (s + pitchClass(night.key)) % 12).filter((pc) => a.has(pc));
      expect(shared.length, `${zone.id}: ${day.key} / ${night.key}`).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('cues', () => {
  const options = (rnd: () => number) => ({ at: 1, volume: 1, rate: 1, tonic: sound.master.tonic, step: 0, rnd });

  it('stay short, in a gentle range, whatever the random draw', () => {
    for (const [name, cue] of Object.entries(sound.cues)) {
      for (const draw of [0, 0.5, 0.999]) {
        const tones = cueTones(cue, options(() => draw));
        expect(tones.length, name).toBe(cue.layers.length);
        for (const tone of tones) {
          expect(tone.gain, name).toBeGreaterThan(0);
          expect(tone.gain, name).toBeLessThanOrEqual(1);
          expect(tone.at + tone.dur - 1, name).toBeLessThanOrEqual(2.5);
          if (tone.hz !== undefined) {
            expect(tone.hz, name).toBeGreaterThan(50);
            // Nothing shrill: fundamentals stay under the range where small speakers bite.
            expect(tone.hz * (tone.bend && tone.bend > 1 ? tone.bend : 1), name).toBeLessThan(6500);
          }
        }
      }
    }
  });

  it('tune their notes to the pentatonic scale of the music', () => {
    const scale = new Set(PENTATONIC);
    for (const [name, cue] of Object.entries(sound.cues)) {
      const tones = cueTones({ ...cue, vary: undefined }, options(() => 0.5));
      cue.layers.forEach((layer, i) => {
        if (layer.degree === undefined) return;
        const semis = Math.round(12 * Math.log2(tones[i]!.hz! / midiHz(sound.master.tonic)));
        expect(scale.has(((semis % 12) + 12) % 12), `${name} layer ${i}`).toBe(true);
      });
    }
  });

  it('drop a burst instead of stacking it, and climb when pickups follow each other', () => {
    const bank = new CueBank(sound.cues);
    const collect = sound.cues.collect!;
    expect(collect.gap).toBeGreaterThan(0);
    expect(bank.next('collect', 10)).toBe(0);
    expect(bank.next('collect', 10 + collect.gap! / 2)).toBeNull();
    expect(bank.next('collect', 10.5)).toBe(1);
    expect(bank.next('collect', 11)).toBe(2);
    expect(bank.next('collect', 11 + collect.run!.window + 0.1)).toBe(0);
    expect(bank.next('no-such-cue', 0)).toBeNull();
    const first = cueTones(collect, { ...options(() => 0.5), step: 0 })[0]!.hz!;
    const third = cueTones(collect, { ...options(() => 0.5), step: 2 })[0]!.hz!;
    expect(third).toBeGreaterThan(first);
  });
});

describe('tunes', () => {
  const composers = Object.entries(sound.scores).map(([id, rules]) => ({ id, rules, c: new Composer(rules, sound.music, seedOf(id)) }));

  it('are the same tune every time for the same island, and not the same from one island to the next', () => {
    for (const { id, rules } of composers) {
      const a = new Composer(rules, sound.music, seedOf(id));
      const b = new Composer(rules, sound.music, seedOf(id));
      expect(a.section(3), id).toEqual(b.section(3));
    }
    const leads = composers.map(({ c }) => JSON.stringify(c.section(0).filter((e) => e.layer === 'lead').map((e) => [e.beat, e.midi - c.tonic])));
    expect(new Set(leads).size).toBeGreaterThan(composers.length / 2);
  });

  it('keep every note in the key, inside the section, in a soft register', () => {
    for (const { id, rules, c } of composers) {
      const pc = pitchClass(rules.key);
      const penta = new Set(PENTATONIC.map((s) => (s + pc) % 12));
      const major = new Set(MAJOR.map((s) => (s + pc) % 12));
      for (let index = 0; index < 12; index++) {
        for (const e of c.section(index)) {
          if (e.layer === 'pulse') continue;
          expect(e.beat, id).toBeGreaterThanOrEqual(0);
          expect(e.beat, id).toBeLessThan(c.beats);
          const scale = e.layer === 'lead' || e.layer === 'sparkle' ? penta : major;
          expect(scale.has(((e.midi % 12) + 12) % 12), `${id} section ${index} ${e.layer} midi ${e.midi}`).toBe(true);
          // Lead no higher than two octaves above middle C; bass no lower than a low E.
          if (e.layer === 'lead') expect(e.midi, id).toBeLessThanOrEqual(86);
          if (e.layer === 'sparkle') expect(e.midi, id).toBeLessThanOrEqual(96);
          if (e.layer === 'bass') expect(e.midi, id).toBeGreaterThanOrEqual(28);
        }
      }
    }
  });

  it('breathe: sections differ, and the lead rests now and then', () => {
    let calm = 0;
    for (const { id, c } of composers) {
      const kinds = Array.from({ length: 16 }, (_, i) => c.kind(i));
      calm += kinds.filter((k) => k === 'calm').length;
      expect(kinds[0], id).toBe('theme');
      expect(JSON.stringify(c.section(0)), id).not.toBe(JSON.stringify(c.section(1)));
      expect(c.seconds, id).toBeGreaterThan(10);
    }
    expect(calm).toBeGreaterThan(composers.length);
  });

  it('turn notes into quiet tones', () => {
    for (const { id, rules, c } of composers) {
      const rnd = seeded(1);
      for (const e of c.section(0)) {
        for (const tone of eventTones(e, 2, 60 / rules.tempo, rules, rnd)) {
          expect(tone.gain, id).toBeLessThanOrEqual(0.5);
          expect(tone.at, id).toBeGreaterThanOrEqual(2);
          expect(tone.dur, id).toBeGreaterThan(0);
        }
      }
    }
  });

  it('places tonics near the asked register', () => {
    expect(tonicNear(pitchClass('C'), 72)).toBe(72);
    expect(tonicNear(pitchClass('G'), 72)).toBe(67);
    expect(Math.abs(tonicNear(pitchClass('F#'), 60) - 60)).toBeLessThanOrEqual(6);
    expect(degreeSemitones(5)).toBe(12);
    expect(degreeSemitones(-1)).toBe(-3);
  });
});

describe('haptics', () => {
  const rules = data.controls.haptics;
  const vibrate = vi.fn((_pattern: number[]) => true);

  beforeEach(() => {
    vibrate.mockClear();
    vi.stubGlobal('navigator', { vibrate });
    configureHaptics(rules);
    setHaptics(true);
  });

  it('plays the named pattern and keeps a log', () => {
    const before = hapticLog().length;
    expect(haptic('success', 1000)).toBe(true);
    expect(vibrate).toHaveBeenCalledWith(rules.cues.success!.web);
    expect(hapticLog().length).toBe(before + 1);
    expect(hapticLog().at(-1)).toBe('success');
  });

  it('stays still when the setting is off, or for an unknown name', () => {
    setHaptics(false);
    expect(haptic('light', 2000)).toBe(false);
    setHaptics(true);
    expect(haptic('no-such-cue', 2100)).toBe(false);
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('merges two vibrations that come together: only a stronger one still goes through', () => {
    expect(haptic('light', 3000)).toBe(true);
    expect(haptic('light', 3000 + rules.minGapMs / 2)).toBe(false);
    expect(haptic('tick', 3000 + rules.minGapMs / 2)).toBe(false);
    expect(haptic('heavy', 3000 + rules.minGapMs / 2)).toBe(true);
    expect(haptic('light', 3000 + rules.minGapMs * 3)).toBe(true);
    expect(vibrate).toHaveBeenCalledTimes(3);
  });

  it('orders the cues by strength and keeps every pulse short', () => {
    const w = (name: string) => hapticWeight(rules.cues[name]!);
    expect(w('tick')).toBeLessThan(w('light'));
    expect(w('light')).toBeLessThan(w('medium'));
    expect(w('medium')).toBeLessThan(w('heavy'));
    for (const [name, cue] of Object.entries(rules.cues)) expect(cue.web.reduce((a, b) => a + b, 0), name).toBeLessThanOrEqual(150);
  });
});
