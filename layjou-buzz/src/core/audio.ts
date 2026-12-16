import type { ManifestIndex } from './manifest';

export type Bus = 'sfx' | 'music' | 'ambience';

/** What the index knows of a looping sound: its exact length, and the margin its AAC twin carries. */
export interface LoopLength {
  /** Length of one turn, in seconds. */
  seconds: number;
  /** Seconds of the loop's own end and start written around it in the AAC twin (0 when none). */
  preroll: number;
}

/**
 * Pure: the part of a decoded buffer to loop. A file as long as the loop plays whole (null). A file
 * that also holds the margin (an AAC twin: its decoder starts a few tens of ms early or late,
 * depending on the phone) loops a window of exactly one turn, taken in the middle of the margin:
 * the sound being the same one turn later, the window is seamless wherever the decoder started.
 */
export function loopWindow(bufferSeconds: number, info: LoopLength | undefined): { start: number; length: number } | null {
  if (!info || info.preroll <= 0 || bufferSeconds < info.seconds + info.preroll) return null;
  return { start: info.preroll / 2, length: info.seconds };
}

/**
 * Small Web Audio layer with three buses (music, effects, ambience), each with its own volume:
 * one-shot effects, looping ambience and music.
 * Files come from the manifest (ogg where supported, aac otherwise). Decoding is lazy and cached;
 * nothing plays before the first user gesture (autoplay rules), loops start then.
 */
export class AudioSystem {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  /** Master low-pass: wide open on land, closed under water (everything sounds muffled). */
  private filter: BiquadFilterNode | null = null;
  private readonly synths: Array<{ build: (ctx: AudioContext, out: GainNode) => void; gain: GainNode | null; level: number }> = [];
  private readonly buffers = new Map<string, Promise<AudioBuffer | null>>();
  private readonly loops = new Map<string, { gain: GainNode; source: AudioBufferSourceNode | null; level: number; bus: Bus }>();
  private volumes = { music: 0.6, sfx: 0.8, ambience: 0.8 };
  /** Sound id -> the id that plays instead (Galaxy's own sound pack over the pipeline's sounds). */
  private aliases = new Map<string, string>();
  private loopLengths: ReadonlyMap<string, LoopLength> = new Map();
  private readonly lastPlay = new Map<string, number>();
  played: string[] = [];

  constructor(private readonly manifest: ManifestIndex) {
    const unlock = () => {
      this.ensure();
      void this.ctx?.resume();
      for (const [id, loop] of this.loops) if (!loop.source) void this.startLoop(id);
    };
    for (const type of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(type, unlock, { passive: true });
  }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    this.ctx = new Ctor();
    this.sfxGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.ambienceGain = this.ctx.createGain();
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 22000;
    // A gentle limiter last: several effects over the music never clip the speaker.
    const limiter = this.ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.knee.value = 8;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;
    this.filter.connect(limiter).connect(this.ctx.destination);
    this.sfxGain.connect(this.filter);
    this.musicGain.connect(this.filter);
    this.ambienceGain.connect(this.filter);
    for (const s of this.synths) this.buildSynth(s);
    this.setVolumes(this.volumes.music, this.volumes.sfx, this.volumes.ambience);
    return this.ctx;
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
    const k = this.ducked ?? 1;
    const set = (g: GainNode | null, v: number) => {
      if (!g || !this.ctx) return;
      g.gain.cancelScheduledValues(this.ctx.currentTime);
      g.gain.setTargetAtTime(v, this.ctx.currentTime, seconds / 3);
    };
    set(this.musicGain, this.volumes.music * k);
    set(this.sfxGain, this.volumes.sfx);
    set(this.ambienceGain, this.volumes.ambience * k);
  }

  get busVolumes(): { music: number; sfx: number; ambience: number } {
    return { ...this.volumes };
  }

  /** Target level of a declared loop (tests and debug), or null when it is not declared. */
  loopLevel(id: string): number | null {
    return this.loops.get(id)?.level ?? null;
  }

  /** Replaces sounds by others (`from` id -> `to` id); pairs whose target is unknown are ignored. */
  setAliases(pairs: Readonly<Record<string, string>>): void {
    this.aliases = new Map(Object.entries(pairs).filter(([, to]) => this.manifest.has(to)));
  }

  /** Exact lengths of the looping sounds, by id (see `loopWindow`). */
  setLoopLengths(lengths: ReadonlyMap<string, LoopLength>): void {
    this.loopLengths = lengths;
  }

  /** The id that really plays for `id`. */
  resolve(id: string): string {
    return this.aliases.get(id) ?? id;
  }

  /** True when `id` (or its replacement) can be played. */
  has(id: string): boolean {
    return this.manifest.has(this.resolve(id));
  }

  private buffer(requested: string): Promise<AudioBuffer | null> {
    const id = this.resolve(requested);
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
   * Fire-and-forget effect. `rate` shifts speed and pitch (1 = as recorded): a little variation
   * keeps repeated sounds alive. The same sound never restarts within 30 ms of itself.
   */
  play(id: string, volume = 1, rate = 1): void {
    this.played.push(id);
    if (this.played.length > 30) this.played.shift();
    const ctx = this.ensure();
    if (!ctx || ctx.state !== 'running' || !this.has(id)) return;
    if (ctx.currentTime - (this.lastPlay.get(id) ?? -1) < 0.03) return;
    this.lastPlay.set(id, ctx.currentTime);
    void this.buffer(id).then((buf) => {
      if (!buf) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const g = ctx.createGain();
      g.gain.value = volume;
      src.connect(g).connect(this.sfxGain!);
      src.start();
    });
  }

  /** Declares a looping sound; `setLoopLevel` fades it in and out (0 = silent). */
  loop(id: string, bus: Bus, level = 1): void {
    if (this.loops.has(id) || !this.has(id)) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const gain = ctx.createGain();
    gain.gain.value = level;
    gain.connect(bus === 'music' ? this.musicGain! : bus === 'ambience' ? this.ambienceGain! : this.sfxGain!);
    this.loops.set(id, { gain, source: null, level, bus });
    if (ctx.state === 'running') void this.startLoop(id);
  }

  private async startLoop(id: string): Promise<void> {
    const loop = this.loops.get(id);
    if (!loop || loop.source || !this.ctx) return;
    const buf = await this.buffer(id);
    if (!buf || loop.source) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const window = loopWindow(buf.duration, this.loopLengths.get(this.resolve(id)));
    if (window) {
      src.loopStart = window.start;
      src.loopEnd = window.start + window.length;
    }
    src.connect(loop.gain);
    // Every loop starts where the clock is in its cycle: two tracks of the same length (a planet's
    // day and night music) stay on the same bar and cross-fade inside the song.
    src.start(0, (window?.start ?? 0) + (this.ctx.currentTime % (window?.length ?? buf.duration)));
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
    if (!this.ctx || entry.gain) return;
    entry.gain = this.ctx.createGain();
    entry.gain.gain.value = entry.level;
    entry.gain.connect(this.sfxGain!);
    entry.build(this.ctx, entry.gain);
  }

  /** Silences everything while the app is in the background (and resumes on return). */
  setPaused(paused: boolean): void {
    if (!this.ctx) return;
    void (paused ? this.ctx.suspend() : this.ctx.resume());
  }

  /** Muffles every sound through a low-pass at `cutoffHz` (null = open). */
  setMuffle(cutoffHz: number | null, seconds = 0.4): void {
    if (!this.filter || !this.ctx) return;
    this.filter.frequency.setTargetAtTime(cutoffHz ?? 22000, this.ctx.currentTime, seconds / 3);
  }

  setLoopLevel(id: string, level: number, seconds = 1.5): void {
    const loop = this.loops.get(id);
    if (!loop || Math.abs(loop.level - level) < 0.01) return;
    loop.level = level;
    if (this.ctx) loop.gain.gain.setTargetAtTime(level, this.ctx.currentTime, seconds / 3);
  }

  stopLoop(id: string): void {
    const loop = this.loops.get(id);
    if (!loop) return;
    loop.source?.stop();
    loop.gain.disconnect();
    this.loops.delete(id);
    // A decoded minute of music weighs ~25 MB: let it go with the loop (effects stay cached).
    this.buffers.delete(this.resolve(id));
  }
}
