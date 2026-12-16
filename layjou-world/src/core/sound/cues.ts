import { degreeSemitones, midiHz } from './pitch';
import type { Tone, ToneFilter, Wave } from './voices';

/** One layer of an effect, from sound.json. Tuned layers give a scale `degree`, the others `hz`. */
export interface CueLayer {
  wave: Wave;
  dur: number;
  at?: number;
  gain?: number;
  hz?: number;
  degree?: number;
  bend?: number;
  attack?: number;
  hold?: number;
  pan?: number;
  filter?: ToneFilter;
}

export interface Cue {
  layers: CueLayer[];
  gain?: number;
  /** Random spread of each play: pitch in cents, level and pan as shares. */
  vary?: { cents?: number; gain?: number; pan?: number };
  /** Share sent to the room reverb. */
  space?: number;
  /** Shortest time between two plays, in seconds (bursts are dropped, not stacked). */
  gap?: number;
  /** Plays in quick succession climb these scale degrees (picking up a row of shells…). */
  run?: { window: number; degrees: number[] };
  /** Vibration that goes with the sound (controls.json > haptics.cues). */
  haptic?: string;
}

export interface CueOptions {
  /** Context time of the first layer. */
  at: number;
  volume: number;
  /** Pitch ratio asked by the game (musical stones, party pops). */
  rate: number;
  /** MIDI tonic the tuned layers are built on: the key of the music that is playing. */
  tonic: number;
  /** Step inside `run`, 0 when the run starts. */
  step: number;
  rnd: () => number;
}

/** Pure: the tones of one play of a cue. */
export function cueTones(cue: Cue, o: CueOptions): Tone[] {
  const vary = cue.vary ?? {};
  const cents = (o.rnd() * 2 - 1) * (vary.cents ?? 0);
  const level = (cue.gain ?? 1) * o.volume * (1 - o.rnd() * (vary.gain ?? 0));
  const pan = (o.rnd() * 2 - 1) * (vary.pan ?? 0);
  const shift = cue.run ? (cue.run.degrees[o.step % cue.run.degrees.length] ?? 0) : 0;
  const ratio = o.rate * 2 ** (cents / 1200);
  return cue.layers.map((l) => {
    const hz = l.degree !== undefined ? midiHz(o.tonic + degreeSemitones(l.degree + shift)) : l.hz;
    const scaled = l.wave !== 'noise' || l.degree !== undefined;
    return {
      wave: l.wave,
      at: o.at + (l.at ?? 0),
      dur: l.dur,
      gain: (l.gain ?? 1) * level,
      hz: hz === undefined ? undefined : scaled ? hz * ratio : hz,
      attack: l.attack,
      hold: l.hold,
      bend: l.bend,
      pan: Math.max(-1, Math.min(1, (l.pan ?? 0) + pan)),
      send: cue.space ?? 0,
      filter: l.filter ? { ...l.filter, hz: l.filter.hz * (l.wave === 'noise' ? 2 ** (cents / 1200) : 1), to: l.filter.to } : undefined,
    };
  });
}

/** Keeps the time of the last play of each cue: enforces `gap` and counts the steps of a `run`. */
export class CueBank {
  private readonly last = new Map<string, { at: number; step: number }>();

  constructor(readonly cues: Readonly<Record<string, Cue>>) {}

  /** The run step for a play at `now`, or null when the cue is unknown or played too soon. */
  next(name: string, now: number): number | null {
    const cue = this.cues[name];
    if (!cue) return null;
    const prev = this.last.get(name);
    if (prev && cue.gap && now - prev.at < cue.gap) return null;
    const step = prev && cue.run && now - prev.at <= cue.run.window ? prev.step + 1 : 0;
    this.last.set(name, { at: now, step });
    return step;
  }
}
