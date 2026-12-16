/**
 * The few soft instruments every game sound is made of (no samples): rounded tones with slow
 * edges, a thumb-piano pluck, a small bell and filtered noise. Each call builds a handful of
 * Web Audio nodes that stop and free themselves; it works on a live or an offline context.
 */
export type Wave = 'sine' | 'triangle' | 'pluck' | 'bell' | 'noise';

export interface ToneFilter {
  type: 'lowpass' | 'bandpass' | 'highpass';
  hz: number;
  q?: number;
  /** The cut-off glides to this frequency over the tone. */
  to?: number;
}

export interface Tone {
  wave: Wave;
  /** Start, in context seconds. */
  at: number;
  /** Whole length: attack, hold, then the fade. */
  dur: number;
  /** Peak level, 0–1. */
  gain: number;
  hz?: number;
  attack?: number;
  hold?: number;
  /** Pitch ratio reached at the end (1.5 = slides up a fifth). */
  bend?: number;
  detune?: number;
  /** -1 left … 1 right. */
  pan?: number;
  /** Share sent to the room reverb, 0–1. */
  send?: number;
  filter?: ToneFilter;
}

export interface Outs {
  dry: AudioNode;
  wet: AudioNode | null;
  noise: AudioBuffer;
}

/** ratio, level, share of the length it rings for. */
const PARTIALS: Record<Exclude<Wave, 'noise'>, ReadonlyArray<readonly [number, number, number, OscillatorType]>> = {
  sine: [[1, 1, 1, 'sine']],
  triangle: [[1, 1, 1, 'triangle']],
  pluck: [[1, 1, 1, 'sine'], [2, 0.14, 0.5, 'sine'], [3, 0.18, 0.22, 'sine']],
  bell: [[1, 1, 1, 'sine'], [2.76, 0.26, 0.45, 'sine'], [5.4, 0.09, 0.2, 'sine']],
};

/** Fades end 60 dB down: `dur` is the time a sound takes to die away. */
const SILENT = 0.001;

/**
 * A filter keeps only a slice of white noise, the narrower the quieter. This brings every noisy
 * layer back to about the same loudness, so that `gain` means the same thing for all of them.
 */
function noiseMakeup(ctx: BaseAudioContext, f: ToneFilter): number {
  const nyquist = ctx.sampleRate / 2;
  const hz = f.to ? Math.sqrt(f.hz * f.to) : f.hz;
  const share = f.type === 'bandpass' ? (1.57 * hz) / Math.max(0.3, f.q ?? 0.7) / nyquist : f.type === 'lowpass' ? hz / nyquist : (nyquist - hz) / nyquist;
  return Math.max(1, Math.min(14, 0.6 / Math.sqrt(Math.max(share, 0.002))));
}

/** Slow edge in, optional hold, exponential fade: no click at either end. */
function envelope(g: AudioParam, at: number, peak: number, attack: number, hold: number, end: number): void {
  g.setValueAtTime(0, at);
  g.linearRampToValueAtTime(peak, at + attack);
  if (hold > 0) g.setValueAtTime(peak, at + attack + hold);
  g.exponentialRampToValueAtTime(SILENT, Math.max(end, at + attack + hold + 0.01));
}

function filterOf(ctx: BaseAudioContext, f: ToneFilter, at: number, end: number): BiquadFilterNode {
  const node = ctx.createBiquadFilter();
  node.type = f.type;
  node.Q.value = f.q ?? 0.7;
  node.frequency.setValueAtTime(f.hz, at);
  if (f.to) node.frequency.exponentialRampToValueAtTime(f.to, end);
  return node;
}

export function playTone(ctx: BaseAudioContext, outs: Outs, t: Tone): void {
  const attack = t.attack ?? 0.006;
  const hold = t.hold ?? 0;
  const end = t.at + t.dur;
  // Voice bus: pan, then the dry path and the reverb send.
  const bus = ctx.createGain();
  let tail: AudioNode = bus;
  if (t.pan && typeof ctx.createStereoPanner === 'function') {
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-1, Math.min(1, t.pan));
    bus.connect(pan);
    tail = pan;
  }
  tail.connect(outs.dry);
  if (outs.wet && t.send) {
    const send = ctx.createGain();
    send.gain.value = t.send;
    tail.connect(send).connect(outs.wet);
  }
  let head: AudioNode = bus;
  if (t.filter) {
    const f = filterOf(ctx, t.filter, t.at, end);
    f.connect(bus);
    head = f;
  }

  if (t.wave === 'noise') {
    const src = ctx.createBufferSource();
    src.buffer = outs.noise;
    src.loop = true;
    const g = ctx.createGain();
    const shape: ToneFilter = t.filter ?? { type: 'bandpass', hz: t.hz ?? 1200, q: 0.8 };
    envelope(g.gain, t.at, t.gain * noiseMakeup(ctx, shape), attack, hold, end);
    if (!t.filter) src.connect(filterOf(ctx, shape, t.at, end)).connect(g);
    else src.connect(g);
    g.connect(head);
    src.start(t.at, Math.random() * Math.max(0, outs.noise.duration - 0.1));
    src.stop(end + 0.03);
    return;
  }

  const hz = t.hz ?? 440;
  for (const [ratio, level, share, type] of PARTIALS[t.wave]) {
    const partEnd = t.at + attack + hold + (t.dur - attack - hold) * share;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz * ratio, t.at);
    if (t.bend && t.bend !== 1) osc.frequency.exponentialRampToValueAtTime(hz * ratio * t.bend, partEnd);
    if (t.detune) osc.detune.value = t.detune;
    const g = ctx.createGain();
    envelope(g.gain, t.at, t.gain * level, attack, hold, partEnd);
    osc.connect(g).connect(head);
    osc.start(t.at);
    osc.stop(partEnd + 0.03);
  }
}

/** Seamless white noise, shared by every noisy sound. */
export function noiseBuffer(ctx: BaseAudioContext, seconds = 2, rnd: () => number = Math.random): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = rnd() * 2 - 1;
  return buf;
}

/**
 * A small, soft room: decaying noise that darkens as it fades, different on each side. It gives
 * the dry synth tones air and width without any shipped impulse file.
 */
export function roomImpulse(ctx: BaseAudioContext, seconds: number, rnd: () => number = Math.random): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let low = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      // One-pole low-pass that closes with time: the tail loses its highs first.
      const k = 0.55 - 0.45 * t;
      low += k * (rnd() * 2 - 1 - low);
      d[i] = low * (1 - t) ** 2.6 * (i < 64 ? i / 64 : 1);
    }
  }
  return buf;
}
