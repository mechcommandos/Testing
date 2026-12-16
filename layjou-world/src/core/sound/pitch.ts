/** Semitones above the tonic. Tunes and tuned effects only use the pentatonic: no note can clash. */
export const PENTATONIC: readonly number[] = [0, 2, 4, 7, 9];
export const MAJOR: readonly number[] = [0, 2, 4, 5, 7, 9, 11];

const NAMES: Record<string, number> = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };

/** Pitch class (0 = C) of a key name such as "Bb". */
export function pitchClass(key: string): number {
  const pc = NAMES[key];
  if (pc === undefined) throw new Error(`Unknown key ${key}`);
  return pc;
}

export function midiHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Semitones above the tonic of a scale degree; degrees run on past the octave and below zero. */
export function degreeSemitones(degree: number, scale: readonly number[] = PENTATONIC): number {
  const n = scale.length;
  const octave = Math.floor(degree / n);
  return octave * 12 + scale[degree - octave * n]!;
}

/** The tonic of pitch class `pc` nearest to the MIDI note `around`: every key stays in one register. */
export function tonicNear(pc: number, around: number): number {
  let m = around - ((((around - pc) % 12) + 12) % 12);
  if (around - m > 6) m += 12;
  return m;
}

/** Pentatonic degrees (0–4) that belong to the triad built on the major-scale degree `root`. */
export function chordDegrees(root: number): number[] {
  const pcs = [0, 2, 4].map((i) => degreeSemitones(root + i, MAJOR) % 12);
  return PENTATONIC.map((s, i) => (pcs.includes(s) ? i : -1)).filter((i) => i >= 0);
}
