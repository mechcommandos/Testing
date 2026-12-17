import type { ManifestIndex } from './manifest';
import { buildBed, type Bed, type BedKind } from './sound/ambience';
import { CueBank, cueTones } from './sound/cues';
import { pitchClass, tonicNear } from './sound/pitch';
import type { SoundRules } from './sound/rules';
import { Composer, ScoreVoice, seeded, seedOf } from './sound/score';
import { noiseBuffer, playTone, roomImpulse, type Outs } from './sound/voices';

export type Bus = 'sfx' | 'music' | 'ambience';

/** The mixing desk, built the same way on the live context and on an offline one (tests, previews). */
interface Desk {
  bus: Record<Bus, GainNode>;
  /** Reverb input of each bus; follows the bus volume so a muted bus leaves no echo. */
  wet: Record<Bus, GainNode> | null;
  /** Level of the reverb return. */
  room: GainNode | null;
  /** Master low-pass: wide open on land, closed under water (everything sounds muffled). */
  filter: BiquadFilterNode;
  noise: AudioBuffer;
}

function buildDesk(ctx: BaseAudioContext, rules: SoundRules | null): Desk {
  const gain = () => ctx.createGain();
  const bus: Record<Bus, GainNode> = { sfx: gain(), music: gain(), ambience: gain() };
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 22000;
  for (const g of Object.values(bus)) g.connect(filter);
  const noise = noiseBuffer(ctx, 2, seeded(3));
  if (!rules?.enabled) {
    filter.connect(ctx.destination);
    return { bus, wet: null, room: null, filter, noise };
  }
  // A soft limiter on the way out: stacked sounds never clip, loud ones are rounded off.
  const limiter = ctx.createDynamicsCompressor();
  const l = rules.master.limiter;
  limiter.threshold.value = l.threshold;
  limiter.knee.value = l.knee;
  limiter.ratio.value = l.ratio;
  limiter.attack.value = l.attack;
  limiter.release.value = l.release;
  filter.connect(limiter).connect(ctx.destination);
  // One small shared room gives the synth tones air and width.
  const conv = ctx.createConvolver();
  conv.buffer = roomImpulse(ctx, rules.master.reverb.seconds, seeded(7));
  const room = gain();
  room.gain.value = rules.master.reverb.level;
  conv.connect(room).connect(filter);
  const wet: Record<Bus, GainNode> = { sfx: gain(), music: gain(), ambience: gain() };
  for (const g of Object.values(wet)) g.connect(conv);
  return { bus, wet, room, filter, noise };
}

interface Loop {
  gain: GainNode;
  wet: GainNode | null;
  source: AudioBufferSourceNode | null;
  /** Generated loops (tunes, ambience beds) are written ahead of the clock by `pump`. */
  voice: ScoreVoice | Bed | null;
  level: number;
  bus: Bus;
  /** Pitch class of the tune, for the tuned effects. */
  key: number | null;
}

/**
 * Small Web Audio layer with three buses (music, effects, ambience), each with its own volume:
 * one-shot effects, looping ambience and music.
 * With sound.json (1.7) most sounds are made here instead of read from files: effects are soft
 * layered tones tuned to the key of the music, tunes are composed while they play and ambience
 * beds never repeat. The pipeline ids stay the names the game uses; a sound without a recipe is
 * still read from its file (ogg where supported, aac otherwise), decoded lazily and cached.
 * Nothing plays before the first user gesture (autoplay rules), loops start then.
 */
/** What the off-line render plays: one sound alone, or a moment of the game with its mix. */
export interface SoundScene {
  cue?: string;
  score?: string;
  bed?: BedKind;
  /** Bus volumes (the player's settings) and the level of the ambience loop. */
  mix?: { music: number; sfx: number; ambience: number; bed?: number };
  /** Effects on a timeline, in seconds. */
  events?: Array<{ at: number; cue: string; volume?: number }>;
}

export class AudioSystem {
  private ctx: AudioContext | null = null;
  private desk: Desk | null = null;
  private readonly synths: Array<{ build: (ctx: AudioContext, out: GainNode) => void; gain: GainNode | null; level: number }> = [];
  private readonly buffers = new Map<string, Promise<AudioBuffer | null>>();
  private readonly loops = new Map<string, Loop>();
  private volumes = { music: 0.6, sfx: 0.8, ambience: 0.8 };
  private readonly bank: CueBank | null;
  private space = true;
  private fileVoices = 0;
  played: string[] = [];
  /** Sounds asked since the start (the interface uses it to know whether a tap already made one). */
  count = 0;
  /** When a sound of the player's own doing was last asked for (ms, performance clock); steps and the world's own sounds are left out. */
  heardAt = -Infinity;
  /** Set by the game: plays the named vibration of a cue. */
  onHaptic: ((name: string) => void) | null = null;

  constructor(
    private readonly manifest: ManifestIndex,
    private readonly rules: SoundRules | null = null,
  ) {
    this.bank = rules?.enabled ? new CueBank(rules.cues) : null;
    const unlock = () => {
      this.ensure();
      void this.ctx?.resume();
      for (const [id, loop] of this.loops) if (!loop.source && !loop.voice) void this.startLoop(id);
    };
    for (const type of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(type, unlock, { passive: true });
  }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    this.ctx = new Ctor();
    this.desk = buildDesk(this.ctx, this.rules);
    if (this.desk.room && !this.space) this.desk.room.gain.value = 0;
    for (const s of this.synths) this.buildSynth(s);
    this.setVolumes(this.volumes.music, this.volumes.sfx, this.volumes.ambience);
    if (this.rules?.enabled) setInterval(() => this.pump(), this.rules.master.tick * 1000);
    return this.ctx;
  }

  /** Writes the generated loops a little ahead of the clock. */
  private pump(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.rules) return;
    const now = ctx.currentTime;
    for (const loop of this.loops.values()) loop.voice?.schedule(now, now + this.rules.master.lookahead);
  }

  /** Bus volumes (0–1); changes glide over a short time instead of clicking. */
  setVolumes(music: number, sfx: number, ambience = this.volumes.ambience): void {
    this.volumes = { music, sfx, ambience };
    this.applyBuses(0.05);
  }

  /**
   * Voice ducking: while an NPC speaks (device text-to-speech, outside Web Audio), music and
   * ambience step back so the words stay clear for a young child; they come back after the line.
   */
  duck(level: number | null, seconds = 0.25): void {
    this.ducked = level;
    this.applyBuses(seconds);
  }

  get ducking(): number | null {
    return this.ducked;
  }

  private ducked: number | null = null;

  private applyBuses(seconds: number): void {
    const ctx = this.ctx;
    const desk = this.desk;
    if (!ctx || !desk) return;
    const k = this.ducked ?? 1;
    const levels: Record<Bus, number> = { music: this.volumes.music * k, sfx: this.volumes.sfx, ambience: this.volumes.ambience * k };
    for (const bus of ['music', 'sfx', 'ambience'] as const)
      for (const g of [desk.bus[bus], desk.wet?.[bus]]) {
        if (!g) continue;
        g.gain.cancelScheduledValues(ctx.currentTime);
        g.gain.setTargetAtTime(levels[bus], ctx.currentTime, seconds / 3);
      }
  }

  get busVolumes(): { music: number; sfx: number; ambience: number } {
    return { ...this.volumes };
  }

  /** Target level of a declared loop (tests and debug), or null when it is not declared. */
  loopLevel(id: string): number | null {
    return this.loops.get(id)?.level ?? null;
  }

  /** How a sound id is produced: by a recipe of sound.json, or from its file. */
  source(id: string): 'cue' | 'score' | 'bed' | 'file' {
    const r = this.rules;
    if (!r?.enabled) return 'file';
    return r.remap[id] ? 'cue' : r.scores[id] ? 'score' : r.beds[id] ? 'bed' : 'file';
  }

  /** MIDI tonic of the tuned effects: the key of the loudest tune, in the effects register. */
  get tonic(): number {
    const around = this.rules?.master.tonic ?? 72;
    let key = 0;
    let best = 0;
    for (const loop of this.loops.values())
      if (loop.key !== null && loop.level > best) {
        best = loop.level;
        key = loop.key;
      }
    return tonicNear(key, around);
  }

  /** The room reverb costs a little processing: the low graphics preset plays dry. */
  setSpace(on: boolean): void {
    this.space = on;
    if (this.ctx && this.desk?.room && this.rules) this.desk.room.gain.setTargetAtTime(on ? this.rules.master.reverb.level : 0, this.ctx.currentTime, 0.1);
  }

  private buffer(id: string): Promise<AudioBuffer | null> {
    let p = this.buffers.get(id);
    if (!p) {
      const ctx = this.ctx!;
      const probe = document.createElement('audio');
      const asset = this.manifest.playableAudio(id, (mime) => probe.canPlayType(mime) !== '');
      p = fetch(asset.url)
        .then((r) => r.arrayBuffer())
        .then((b) => ctx.decodeAudioData(b))
        .catch(() => null);
      this.buffers.set(id, p);
    }
    return p;
  }

  /**
   * Fire-and-forget effect, by its pipeline id. `felt: false` keeps the phone still: sounds the world
   * makes on its own (a ball that keeps bouncing) are heard, not felt.
   */
  play(id: string, volume = 1, rate = 1, felt = true): void {
    this.played.push(id);
    if (this.played.length > 30) this.played.shift();
    this.count++;
    if (felt) this.heardAt = performance.now();
    const name = this.rules?.remap[id];
    if (felt && name) this.feel(name);
    const cue = this.rules?.enabled ? name : undefined;
    if (cue) return this.sound(cue, volume, rate);
    const ctx = this.ensure();
    if (!ctx || ctx.state !== 'running' || !this.manifest.has(id)) return;
    const spread = this.rules?.enabled ? this.rules.files : null;
    if (spread && this.fileVoices >= spread.voices) return;
    void this.buffer(id).then((buf) => {
      if (!buf || !this.desk) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      // The same file never sounds twice quite the same.
      src.playbackRate.value = rate * (spread ? 2 ** (((Math.random() * 2 - 1) * spread.cents) / 1200) : 1);
      const g = ctx.createGain();
      g.gain.value = volume * (spread ? 1 - Math.random() * spread.gain : 1);
      src.connect(g).connect(this.desk.bus.sfx);
      this.fileVoices++;
      src.onended = () => this.fileVoices--;
      src.start();
    });
  }

  /** Fire-and-forget effect, by its cue name in sound.json (sounds the pipeline never shipped). */
  cue(name: string, volume = 1, rate = 1, felt = true): void {
    this.played.push(`cue.${name}`);
    if (this.played.length > 30) this.played.shift();
    this.count++;
    if (felt) {
      this.heardAt = performance.now();
      this.feel(name);
    }
    this.sound(name, volume, rate);
  }

  /** The vibration tied to a cue. Sent before any audio check: it still works with the sound turned off. */
  private feel(name: string): void {
    const haptic = this.rules?.cues[name]?.haptic;
    if (haptic) this.onHaptic?.(haptic);
  }

  private sound(name: string, volume: number, rate: number): void {
    const ctx = this.ensure();
    const cue = this.bank?.cues[name];
    if (!ctx || ctx.state !== 'running' || !this.desk || !this.bank || !cue) return;
    const step = this.bank.next(name, ctx.currentTime);
    if (step === null) return;
    const outs: Outs = { dry: this.desk.bus.sfx, wet: this.desk.wet?.sfx ?? null, noise: this.desk.noise };
    for (const tone of cueTones(cue, { at: ctx.currentTime + 0.005, volume, rate, tonic: this.tonic, step, rnd: Math.random })) playTone(ctx, outs, tone);
  }

  /** Declares a looping sound; `setLoopLevel` fades it in and out (0 = silent). */
  loop(id: string, bus: Bus, level = 1): void {
    if (this.loops.has(id)) return;
    const kind = this.source(id);
    if (kind === 'cue' || (kind === 'file' && !this.manifest.has(id))) return;
    const ctx = this.ensure();
    const desk = this.desk;
    if (!ctx || !desk) return;
    const gain = ctx.createGain();
    gain.gain.value = level;
    gain.connect(desk.bus[bus]);
    const loop: Loop = { gain, wet: null, source: null, voice: null, level, bus, key: null };
    if (kind !== 'file' && this.rules) {
      loop.wet = ctx.createGain();
      loop.wet.gain.value = level;
      if (desk.wet) loop.wet.connect(desk.wet[bus]);
      const outs: Outs = { dry: gain, wet: loop.wet, noise: desk.noise };
      const score = this.rules.scores[id];
      if (kind === 'score' && score) {
        loop.voice = new ScoreVoice(ctx, outs, new Composer(score, this.rules.music, seedOf(id)), seedOf(id));
        loop.key = pitchClass(score.key);
      } else loop.voice = buildBed(this.rules.beds[id]!, ctx, outs, Math.random);
    }
    this.loops.set(id, loop);
    if (kind === 'file' && ctx.state === 'running') void this.startLoop(id);
  }

  private async startLoop(id: string): Promise<void> {
    const loop = this.loops.get(id);
    if (!loop || loop.source || loop.voice || !this.ctx) return;
    const buf = await this.buffer(id);
    if (!buf || loop.source || this.loops.get(id) !== loop) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(loop.gain);
    src.start();
    loop.source = src;
  }

  /**
   * A procedural loop on the sfx bus (for sounds the pipeline does not ship). `build` wires its
   * nodes into `out` once the audio context exists; the handle fades it like `setLoopLevel`.
   */
  synth(build: (ctx: AudioContext, out: GainNode) => void): { setLevel(level: number, seconds?: number): void; readonly level: number } {
    const entry = { build, gain: null as GainNode | null, level: 0 };
    this.synths.push(entry);
    if (this.ctx) this.buildSynth(entry);
    return {
      setLevel: (level: number, seconds = 1) => {
        if (Math.abs(entry.level - level) < 0.01) return;
        entry.level = level;
        if (entry.gain && this.ctx) entry.gain.gain.setTargetAtTime(level, this.ctx.currentTime, seconds / 3);
      },
      get level() {
        return entry.level;
      },
    };
  }

  private buildSynth(entry: { build: (ctx: AudioContext, out: GainNode) => void; gain: GainNode | null; level: number }): void {
    if (!this.ctx || !this.desk || entry.gain) return;
    entry.gain = this.ctx.createGain();
    entry.gain.gain.value = entry.level;
    entry.gain.connect(this.desk.bus.sfx);
    entry.build(this.ctx, entry.gain);
  }

  /** Silences everything while the app is in the background (and resumes on return). */
  setPaused(paused: boolean): void {
    if (!this.ctx) return;
    void (paused ? this.ctx.suspend() : this.ctx.resume());
  }

  /** Muffles every sound through a low-pass at `cutoffHz` (null = open). */
  setMuffle(cutoffHz: number | null, seconds = 0.4): void {
    if (!this.desk || !this.ctx) return;
    this.desk.filter.frequency.setTargetAtTime(cutoffHz ?? 22000, this.ctx.currentTime, seconds / 3);
  }

  setLoopLevel(id: string, level: number, seconds = 1.5): void {
    const loop = this.loops.get(id);
    if (!loop || Math.abs(loop.level - level) < 0.01) return;
    loop.level = level;
    if (!this.ctx) return;
    loop.gain.gain.setTargetAtTime(level, this.ctx.currentTime, seconds / 3);
    loop.wet?.gain.setTargetAtTime(level, this.ctx.currentTime, seconds / 3);
  }

  /** Stops a loop with a short fade (no click) and frees it. */
  stopLoop(id: string): void {
    const loop = this.loops.get(id);
    if (!loop) return;
    this.loops.delete(id);
    const fade = this.rules?.enabled ? this.rules.master.stopFade : 0;
    const end = () => {
      loop.voice?.stop();
      loop.source?.stop();
      loop.gain.disconnect();
      loop.wet?.disconnect();
    };
    if (!this.ctx || fade <= 0) return end();
    loop.gain.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 3);
    loop.wet?.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 3);
    setTimeout(end, fade * 1000 + 50);
  }

  /**
   * Renders a cue, a tune or an ambience bed off line, through the same desk as the game (buses
   * at full volume). Tests measure the result; previews are exported from it.
   */
  static async render(rules: SoundRules, what: SoundScene, seconds: number, sampleRate = 44100): Promise<AudioBuffer> {
    const Ctor = window.OfflineAudioContext ?? (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
    const ctx = new Ctor(2, Math.ceil(seconds * sampleRate), sampleRate);
    const desk = buildDesk(ctx, rules);
    const mix = what.mix;
    if (mix) for (const bus of ['music', 'sfx', 'ambience'] as const) for (const g of [desk.bus[bus], desk.wet?.[bus]]) if (g) g.gain.value = mix[bus];
    /** A loop sits behind its own level, as in the game. */
    const outs = (bus: Bus, level = 1): Outs => {
      if (level === 1) return { dry: desk.bus[bus], wet: desk.wet?.[bus] ?? null, noise: desk.noise };
      const dry = ctx.createGain();
      dry.gain.value = level;
      dry.connect(desk.bus[bus]);
      const wet = desk.wet ? ctx.createGain() : null;
      if (wet && desk.wet) {
        wet.gain.value = level;
        wet.connect(desk.wet[bus]);
      }
      return { dry, wet, noise: desk.noise };
    };
    const score = what.score ? rules.scores[what.score] : undefined;
    const composer = score && what.score ? new Composer(score, rules.music, seedOf(what.score)) : null;
    const tonic = composer ? tonicNear(composer.tonic % 12, rules.master.tonic) : tonicNear(0, rules.master.tonic);
    const cue = what.cue ? rules.cues[what.cue] : undefined;
    if (cue) for (const tone of cueTones(cue, { at: 0.02, volume: 1, rate: 1, tonic, step: 0, rnd: seeded(5) })) playTone(ctx, outs('sfx'), tone);
    if (composer && what.score) new ScoreVoice(ctx, outs('music'), composer, seedOf(what.score)).schedule(0, seconds);
    if (what.bed) buildBed(what.bed, ctx, outs('ambience', mix?.bed ?? 1), seeded(9)).schedule(0, seconds);
    // Effects on a timeline, through the same bank as the game: bursts are dropped, pickups climb.
    const bank = new CueBank(rules.cues);
    const rnd = seeded(11);
    for (const e of what.events ?? []) {
      const step = bank.next(e.cue, e.at);
      const c = rules.cues[e.cue];
      if (step === null || !c) continue;
      for (const tone of cueTones(c, { at: e.at, volume: e.volume ?? 1, rate: 1, tonic, step, rnd })) playTone(ctx, outs('sfx'), tone);
    }
    return ctx.startRendering();
  }
}
