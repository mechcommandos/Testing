import { chordDegrees, degreeSemitones, MAJOR, midiHz, pitchClass, tonicNear } from './pitch';
import { playTone, type Outs, type Tone } from './voices';

/**
 * Generative music. Each island tune is written while it plays, from a few rules of sound.json:
 * a slow chord round, a warm pad and bass, a little theme that comes back with variations,
 * answers, bars of rest and a few bells. The notes all come from the pentatonic of the key, so
 * nothing clashes, and no eight bars are quite the same: there is no loop to get tired of.
 * Everything is seeded: the same tune always starts the same way (tests, recognisable theme).
 */
export type ScoreLayer = 'pad' | 'bass' | 'lead' | 'sparkle' | 'pulse';

export interface NoteEvent {
  layer: ScoreLayer;
  /** Start, in beats from the start of the section. */
  beat: number;
  beats: number;
  midi: number;
  gain: number;
}

export interface ScoreRules {
  key: string;
  tempo: number;
  /** Beats in a bar (3 = waltz). */
  meter: number;
  lead: 'sine' | 'triangle' | 'pluck' | 'bell';
  /** MIDI note the tune sits around. */
  register: number;
  /** 0–1: how many notes the theme keeps. */
  density: number;
  /** 0–1: chance that the lead rests for a whole section. */
  rest: number;
  /** Chance of a bell in each bar. */
  sparkle: number;
  /** Level of the soft off-beat tick (0 = none). */
  pulse: number;
  /** Low-pass of the pad, in Hz. */
  brightness: number;
  /** Adds the ninth to the pad chords (dreamier, for the night). */
  ninth: boolean;
  levels: { pad: number; bass: number; lead: number; sparkle: number };
}

export interface MusicRules {
  /** Bars in a section; the chords change every two bars. */
  bars: number;
  /** Chord rounds, as major-scale degrees (0 = I, 3 = IV, 4 = V, 5 = vi). */
  progressions: number[][];
  /** Note starts inside one bar, by meter, for the first and the closing bar of a phrase. */
  cells: Record<string, number[][]>;
  endings: Record<string, number[][]>;
  /** Melodic moves, in scale degrees. */
  steps: number[];
  /** Lowest and highest degree of the tune around its register. */
  range: [number, number];
}

export type SectionKind = 'theme' | 'answer' | 'calm';

interface MotifNote {
  beat: number;
  len: number;
  step: number;
}

/** Small seeded generator (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

const pick = <T>(list: readonly T[], r: () => number): T => list[Math.floor(r() * list.length)]!;

export class Composer {
  private readonly theme: MotifNote[];
  private readonly kinds: SectionKind[] = [];
  private readonly leadTonic: number;
  private readonly padTonic: number;

  constructor(
    readonly rules: ScoreRules,
    readonly music: MusicRules,
    private readonly seed: number,
  ) {
    const pc = pitchClass(rules.key);
    this.leadTonic = tonicNear(pc, rules.register);
    this.padTonic = tonicNear(pc, 55);
    this.theme = this.motif(seeded(seed));
  }

  /** Beats in one section. */
  get beats(): number {
    return this.music.bars * this.rules.meter;
  }

  /** Seconds in one section. */
  get seconds(): number {
    return (this.beats * 60) / this.rules.tempo;
  }

  /** MIDI tonic of the tune: tuned effects are built on it. */
  get tonic(): number {
    return this.leadTonic;
  }

  kind(index: number): SectionKind {
    for (let i = this.kinds.length; i <= index; i++) {
      const r = seeded(this.seed + i * 7919 + 13);
      const calm = i > 0 && this.kinds[i - 1] !== 'calm' && r() < this.rules.rest;
      this.kinds.push(calm ? 'calm' : i === 0 || r() < 0.6 ? 'theme' : 'answer');
    }
    return this.kinds[index]!;
  }

  private motif(r: () => number): MotifNote[] {
    const m = this.rules.meter;
    const first = pick(this.music.cells[String(m)]!, r);
    const last = pick(this.music.endings[String(m)]!, r);
    const all = [...first, ...last.map((b) => b + m)];
    const keep = 0.55 + 0.45 * this.rules.density;
    const onsets = all.filter((_, i) => i === 0 || i === all.length - 1 || r() < keep);
    const [lo, hi] = this.music.range;
    let step = 0;
    return onsets.map((beat, i) => {
      if (i > 0) step = Math.max(lo, Math.min(hi, step + pick(this.music.steps, r)));
      const next = onsets[i + 1];
      return { beat, len: next === undefined ? Math.min(2.5, 2 * m - beat) : Math.min(2, next - beat), step };
    });
  }

  /** A phrase of two bars on one chord: the motif around the nearest chord note, closing on a chord note. */
  private phrase(motif: MotifNote[], chord: number, start: number, gain: number, vary: (() => number) | null): NoteEvent[] {
    const tones = chordDegrees(chord);
    const [lo, hi] = this.music.range;
    const nearest = (deg: number): number => {
      let best = deg;
      let dist = Infinity;
      for (let d = lo; d <= hi; d++) {
        if (!tones.includes(((d % 5) + 5) % 5)) continue;
        const k = Math.abs(d - deg);
        if (k < dist) {
          dist = k;
          best = d;
        }
      }
      return best;
    };
    const anchor = nearest(1);
    return motif.map((n, i) => {
      let step = n.step;
      if (vary && i >= motif.length - 2) step += pick([-1, 1, 2, -2], vary);
      let deg = Math.max(lo, Math.min(hi, anchor + step));
      if (i === motif.length - 1) deg = nearest(deg);
      return { layer: 'lead', beat: start + n.beat, beats: n.len, midi: this.leadTonic + degreeSemitones(deg), gain: gain * (i === 0 ? 1 : 0.85) };
    });
  }

  /** Every note of section `index`, in no particular order. */
  section(index: number): NoteEvent[] {
    const r = seeded(this.seed + index * 9973 + 1);
    const m = this.rules.meter;
    const out: NoteEvent[] = [];
    const chords = pick(this.music.progressions, r);
    const span = (this.music.bars / chords.length) * m;
    const barsPerChord = this.music.bars / chords.length;
    chords.forEach((chord, c) => {
      const start = c * span;
      let root = this.padTonic + degreeSemitones(chord, MAJOR);
      if (root > this.padTonic + 7) root -= 12;
      const third = degreeSemitones(chord + 2, MAJOR) - degreeSemitones(chord, MAJOR);
      const notes = [root, root + 7, root + third + 12];
      if (this.rules.ninth) notes.push(root + 14);
      for (const midi of notes) out.push({ layer: 'pad', beat: start, beats: span, midi, gain: midi === root + 14 ? 0.6 : 1 });
      for (let bar = 0; bar < barsPerChord; bar++) {
        out.push({ layer: 'bass', beat: start + bar * m, beats: m - 0.5, midi: root - 12, gain: bar === 0 ? 1 : 0.8 });
        if (bar === barsPerChord - 1 && r() < 0.3) out.push({ layer: 'bass', beat: start + (bar + 1) * m - 1, beats: 0.9, midi: root - 5, gain: 0.6 });
      }
    });

    const kind = this.kind(index);
    const answer = this.motif(r);
    const chordAt = (phrase: number) => chords[Math.floor((phrase * 2 * m) / span) % chords.length]!;
    const phrases = this.music.bars / 2;
    for (let p = 0; p < phrases; p++) {
      const start = p * 2 * m;
      const closing = p === phrases - 1;
      if (kind === 'calm') {
        // The lead rests; one quiet echo of the theme keeps the thread.
        if (p === phrases - 2) out.push(...this.phrase(this.theme, chordAt(p), start, 0.6, null));
        continue;
      }
      const useTheme = kind === 'theme' ? p !== phrases - 2 : p >= phrases - 2;
      out.push(...this.phrase(useTheme ? this.theme : answer, chordAt(p), start, 1, p % 2 === 1 || closing ? r : null));
    }

    for (let bar = 0; bar < this.music.bars; bar++) {
      if (r() < this.rules.sparkle) {
        const beat = bar * m + Math.floor(r() * m * 2) / 2;
        out.push({ layer: 'sparkle', beat, beats: 1, midi: this.leadTonic + degreeSemitones(5 + Math.floor(r() * 5)), gain: 0.7 + r() * 0.3 });
      }
      if (this.rules.pulse > 0) for (let b = 1; b < m; b += 2) out.push({ layer: 'pulse', beat: bar * m + b, beats: 0.25, midi: 0, gain: 1 });
    }
    return out;
  }
}

/** Pure: the tones of one note of the score. `at` is the context time of the note. */
export function eventTones(e: NoteEvent, at: number, beat: number, rules: ScoreRules, rnd: () => number): Tone[] {
  const len = e.beats * beat;
  const hz = midiHz(e.midi);
  const L = rules.levels;
  switch (e.layer) {
    case 'pad': {
      const attack = Math.min(1.1, len * 0.4);
      return [-5, 5].map((detune, i) => ({
        wave: 'triangle' as const,
        at,
        dur: len + 1.6,
        gain: L.pad * e.gain * 0.5,
        hz,
        attack,
        hold: len - attack,
        detune,
        pan: i ? 0.35 : -0.35,
        send: 0.5,
        filter: { type: 'lowpass' as const, hz: rules.brightness, q: 0.5 },
      }));
    }
    case 'bass':
      return [
        { wave: 'sine', at, dur: len, gain: L.bass * e.gain, hz, attack: 0.04, hold: len * 0.3 },
        { wave: 'triangle', at, dur: len * 0.7, gain: L.bass * e.gain * 0.16, hz: hz * 2, attack: 0.04, filter: { type: 'lowpass', hz: 900, q: 0.5 } },
      ];
    case 'lead':
      return [
        {
          wave: rules.lead,
          at: at + rnd() * 0.014,
          dur: Math.max(0.6, len * 1.5),
          gain: L.lead * e.gain * (0.86 + rnd() * 0.14),
          hz,
          attack: rules.lead === 'triangle' || rules.lead === 'sine' ? 0.02 : 0.005,
          pan: Math.max(-0.4, Math.min(0.4, (e.midi - rules.register) / 24)),
          send: 0.4,
          filter: rules.lead === 'triangle' ? { type: 'lowpass', hz: hz * 4, q: 0.5 } : undefined,
        },
      ];
    case 'sparkle':
      return [{ wave: 'bell', at: at + rnd() * 0.02, dur: 1.6, gain: L.sparkle * e.gain, hz, pan: rnd() * 1.4 - 0.7, send: 0.9 }];
    case 'pulse':
      return [{ wave: 'noise', at, dur: 0.07, gain: rules.pulse * 0.5, pan: 0.2, send: 0.2, filter: { type: 'bandpass', hz: 2600, q: 1.2 } }];
  }
}

/** Plays a composer on a context: call `schedule` a little ahead of the clock, again and again. */
export class ScoreVoice {
  private index = 0;
  private start = -1;
  private cursor = 0;
  private events: NoteEvent[] = [];
  private readonly rnd: () => number;

  constructor(
    private readonly ctx: BaseAudioContext,
    private readonly outs: Outs,
    readonly composer: Composer,
    seed: number,
  ) {
    this.rnd = seeded(seed ^ 0x9e3779b9);
  }

  private load(): void {
    this.events = this.composer.section(this.index).sort((a, b) => a.beat - b.beat);
    this.cursor = 0;
  }

  /** Schedules every note that starts in [from, to). Notes missed by a stalled clock are dropped, never bunched. */
  schedule(from: number, to: number): void {
    const beat = 60 / this.composer.rules.tempo;
    const length = this.composer.seconds;
    if (this.start < 0) {
      this.start = from + 0.05;
      this.load();
    }
    for (;;) {
      if (this.cursor >= this.events.length) {
        if (this.start + length >= to) return;
        this.start += length;
        this.index++;
        if (this.start + length < from) this.start = from;
        this.load();
        continue;
      }
      const e = this.events[this.cursor]!;
      const at = this.start + e.beat * beat;
      if (at >= to) return;
      this.cursor++;
      if (at < from - 0.05) continue;
      for (const tone of eventTones(e, Math.max(at, from), beat, this.composer.rules, this.rnd)) playTone(this.ctx, this.outs, tone);
    }
  }

  stop(): void {
    this.events = [];
    this.cursor = 0;
  }
}
