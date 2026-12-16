import type { BedKind } from './ambience';
import type { Cue } from './cues';
import type { MusicRules, ScoreRules } from './score';

/** sound.json, as the audio system reads it. */
export interface SoundRules {
  enabled: boolean;
  master: {
    limiter: { threshold: number; knee: number; ratio: number; attack: number; release: number };
    reverb: { seconds: number; level: number };
    lookahead: number;
    tick: number;
    tonic: number;
    stopFade: number;
  };
  files: { cents: number; gain: number; voices: number };
  remap: Record<string, string>;
  cues: Record<string, Cue>;
  music: MusicRules;
  scores: Record<string, ScoreRules>;
  beds: Record<string, BedKind>;
}
