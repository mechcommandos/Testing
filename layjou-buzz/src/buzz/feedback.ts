import { z } from 'zod';
import type { HapticPattern } from '../core/haptics';
import type { LoopLength } from '../core/audio';
import type { PackAssetEntry } from '../core/manifest';

/** Every moment the game answers with a sound, a vibration, or both (buzz-feedback.json `cues`). */
export const CUES = [
  'tap', 'open', 'close', 'nope', 'confirm',
  'step', 'jump', 'land', 'thud', 'wings', 'splash',
  'door', 'ignition', 'hyperspace', 'landing',
  'pickup', 'plant', 'scan', 'talk', 'equip', 'place', 'craft',
  'partySmall', 'partyBig', 'success', 'fanfare',
  'puzzleStep', 'puzzleMatch', 'puzzleSolved',
  'catch', 'beat', 'miss', 'ticket', 'ride',
] as const;
export type CueName = (typeof CUES)[number];

const HapticStep = z.union([z.enum(['tick', 'light', 'medium', 'heavy', 'success', 'warning', 'error']), z.number().int().positive()]);
const Haptic = z.union([z.enum(['tick', 'light', 'medium', 'heavy', 'success', 'warning', 'error']), z.array(HapticStep).min(1)]);
const SoundId = z.string().regex(/^audio_galaxy_[a-z0-9_]+$/);

export const Cue = z.strictObject({
  /** One sound of Galaxy's pack, or several taken in turn (footsteps). */
  sound: z.union([SoundId, z.array(SoundId).min(2)]).optional(),
  volume: z.number().min(0).max(1).optional(),
  /** Random speed and pitch spread (0.06 = ±6 %): a repeated sound is never twice the same. */
  vary: z.number().min(0).max(0.3).optional(),
  /** Shortest time between two plays of the cue, in ms. */
  gap: z.number().positive().optional(),
  haptic: Haptic.optional(),
});
export type Cue = z.infer<typeof Cue>;

export const BuzzFeedback = z.strictObject({
  version: z.literal(1),
  /** Pipeline sound id -> the sound of Galaxy's pack that plays instead (music, ambiences, effects). */
  replace: z.record(z.string(), SoundId),
  /** Jetpack: a looping thrust and a tick in the hand every `everyMs` while it lifts. */
  jet: z.strictObject({ sound: SoundId, volume: z.number().min(0).max(1), everyMs: z.number().positive(), haptic: Haptic }),
  /** Hyperspace: a tunnel loop under the one-shot, held until the planet is there (a slow phone loads longer). */
  warp: z.strictObject({ sound: SoundId, volume: z.number().min(0).max(1), fadeIn: z.number().positive(), fadeOut: z.number().positive() }),
  /** Cabin decoration: a piece put down, a place that is taken. */
  decor: z.strictObject({ place: SoundId, fail: SoundId }),
  cues: z.strictObject(Object.fromEntries(CUES.map((c) => [c, Cue])) as Record<CueName, typeof Cue>),
});
export type BuzzFeedback = z.infer<typeof BuzzFeedback>;

/** Galaxy's own sound pack (scripts/audio/build.py writes buzz-sound.json next to the files). */
export const SoundPack = z.strictObject({
  version: z.literal(1),
  assets: z.array(
    z.strictObject({
      id: SoundId,
      path: z.string().regex(/^buzz\/sound\/[a-z]+\/[a-z0-9-]+\.ogg$/),
      type: z.literal('audio'),
      planet: z.literal('shared'),
      sha256: z.string().regex(/^[0-9a-f]{64}$/),
      bytes: z.number().int().positive(),
      triangleBudget: z.literal(0),
      dependencies: z.array(z.string()).length(0),
      seconds: z.number().positive(),
      loop: z.boolean(),
      /** Loops only: seconds of wrap-around margin in the .aac twin (scripts/audio/build.py). */
      preroll: z.number().positive().optional(),
    }),
  ),
});
export type SoundPack = z.infer<typeof SoundPack>;

/** The pack as manifest entries (without the fields the index does not know). */
export function soundPackEntries(pack: SoundPack): PackAssetEntry[] {
  return pack.assets.map(({ seconds: _seconds, loop: _loop, preroll: _preroll, ...entry }) => entry);
}

/** Exact length of every loop of the pack, for the audio engine. */
export function loopLengths(pack: SoundPack): Map<string, LoopLength> {
  return new Map(pack.assets.filter((a) => a.loop).map((a) => [a.id, { seconds: a.seconds, preroll: a.preroll ?? 0 }]));
}

export interface FeedbackPorts {
  play(id: string, volume: number, rate: number): void;
  haptic(pattern: HapticPattern): void;
  /** Milliseconds, monotonic. */
  now(): number;
  /** 0–1. */
  random(): number;
}

/**
 * Plays the cues: one place decides what each moment sounds and feels like, how loud, how often.
 * Pure but for its ports, so the rules are unit-tested without audio or a phone.
 */
export class Feedback {
  private readonly last = new Map<CueName, number>();
  private readonly turn = new Map<CueName, number>();
  /** Cues played, most recent last (tests and the e2e hook). */
  readonly log: CueName[] = [];

  constructor(
    private readonly data: BuzzFeedback,
    private readonly ports: FeedbackPorts,
  ) {}

  /**
   * `strength` (0–1) scales the volume, e.g. a landing by its speed; `quiet` keeps the vibration
   * and drops the sound (a louder jingle already covers the moment). False when the cue came too
   * soon after itself.
   */
  cue(name: CueName, opts: { strength?: number; quiet?: boolean } = {}): boolean {
    const c = this.data.cues[name];
    const now = this.ports.now();
    if (c.gap && now - (this.last.get(name) ?? -Infinity) < c.gap) return false;
    this.last.set(name, now);
    this.log.push(name);
    if (this.log.length > 60) this.log.splice(0, 30);
    if (c.sound && !opts.quiet) {
      const rate = c.vary ? 1 + (this.ports.random() * 2 - 1) * c.vary : 1;
      this.ports.play(this.next(name, c.sound), (c.volume ?? 1) * Math.min(1, Math.max(0, opts.strength ?? 1)), rate);
    }
    if (c.haptic) this.ports.haptic(c.haptic);
    return true;
  }

  private next(name: CueName, sound: string | string[]): string {
    if (typeof sound === 'string') return sound;
    const i = this.turn.get(name) ?? 0;
    this.turn.set(name, i + 1);
    return sound[i % sound.length]!;
  }
}
