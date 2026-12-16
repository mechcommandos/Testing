import { playTone, type Outs } from './voices';

/**
 * Procedural ambience beds. Each one is written a few seconds ahead from random draws: no wave,
 * gust, bird call or cricket comes back at a fixed interval, so the ear never catches a loop.
 */
export type BedKind = 'waves' | 'wind' | 'birds' | 'crickets' | 'rain';

export interface Bed {
  /** Plans the bed for [from, to), in context seconds. */
  schedule(from: number, to: number): void;
  stop(): void;
}

function noiseLoop(ctx: BaseAudioContext, outs: Outs): AudioBufferSourceNode {
  const src = ctx.createBufferSource();
  src.buffer = outs.noise;
  src.loop = true;
  return src;
}

function biquad(ctx: BaseAudioContext, type: BiquadFilterType, hz: number, q: number): BiquadFilterNode {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = hz;
  f.Q.value = q;
  return f;
}

function waves(ctx: BaseAudioContext, outs: Outs, rnd: () => number): Bed {
  const src = noiseLoop(ctx, outs);
  const lp = biquad(ctx, 'lowpass', 380, 0.3);
  const g = ctx.createGain();
  g.gain.value = 0.06;
  src.connect(lp).connect(g).connect(outs.dry);
  src.start();
  let next = -1;
  return {
    schedule(from, to) {
      if (next < 0) next = from;
      while (next < to) {
        const period = 6 + rnd() * 4.5;
        const rise = 1.6 + rnd() * 1.1;
        const peak = 0.21 + rnd() * 0.17;
        // The wave swells and brightens, breaks, then draws back in a long hiss.
        g.gain.setTargetAtTime(peak, next, rise / 3);
        lp.frequency.setTargetAtTime(850 + rnd() * 500, next, rise / 3);
        g.gain.setTargetAtTime(0.06, next + rise, (period - rise) / 3.2);
        lp.frequency.setTargetAtTime(380, next + rise, (period - rise) / 3);
        playTone(ctx, outs, { wave: 'noise', at: next + rise * 0.8, dur: 1.4 + rnd(), gain: peak * 0.07, attack: 0.5, pan: rnd() - 0.5, filter: { type: 'bandpass', hz: 2100, q: 0.6 } });
        next += period;
      }
    },
    stop: () => src.stop(),
  };
}

function wind(ctx: BaseAudioContext, outs: Outs, rnd: () => number): Bed {
  const src = noiseLoop(ctx, outs);
  const bp = biquad(ctx, 'bandpass', 420, 0.9);
  const g = ctx.createGain();
  g.gain.value = 0.2;
  src.connect(bp).connect(g);
  let pan: StereoPannerNode | null = null;
  if (typeof ctx.createStereoPanner === 'function') {
    pan = ctx.createStereoPanner();
    g.connect(pan).connect(outs.dry);
  } else g.connect(outs.dry);
  src.start();
  let next = -1;
  return {
    schedule(from, to) {
      if (next < 0) next = from;
      while (next < to) {
        const seg = 1.8 + rnd() * 3.2;
        const gust = rnd() < 0.2;
        g.gain.setTargetAtTime(gust ? 0.46 + rnd() * 0.2 : 0.11 + rnd() * 0.27, next, seg / 3);
        bp.frequency.setTargetAtTime(gust ? 560 + rnd() * 320 : 280 + rnd() * 280, next, seg / 3);
        pan?.pan.setTargetAtTime(rnd() * 1.2 - 0.6, next, seg / 2);
        next += seg;
      }
    },
    stop: () => src.stop(),
  };
}

function birds(ctx: BaseAudioContext, outs: Outs, rnd: () => number): Bed {
  const call = (at: number) => {
    const base = 0.72 + rnd() * 0.26;
    const pan = rnd() * 1.6 - 0.8;
    const gain = 0.08 + rnd() * 0.14;
    const note = (t: number, hz: number, dur: number, bend = 1, attack = 0.012) => playTone(ctx, outs, { wave: 'sine', at: at + t, dur, gain, hz: hz * base, bend, attack, pan, send: 0.7 });
    const species = Math.floor(rnd() * 4);
    if (species === 0) for (let i = 0, n = 2 + Math.floor(rnd() * 3); i < n; i++) note(i * 0.15, 2500, 0.11, 1.32);
    else if (species === 1) for (let i = 0, n = 5 + Math.floor(rnd() * 5); i < n; i++) note(i * 0.06, i % 2 ? 3300 : 2900, 0.05);
    else if (species === 2) {
      note(0, 2300, 0.32, 0.8, 0.04);
      note(0.38, 2000, 0.22, 1.15, 0.03);
    } else {
      note(0, 3100, 0.09);
      note(0.13, 2450, 0.14);
    }
  };
  let next = -1;
  return {
    schedule(from, to) {
      if (next < 0) next = from + rnd() * 2;
      while (next < to) {
        call(next);
        // Sometimes a second bird answers at once; otherwise a pause of a few seconds.
        next += rnd() < 0.3 ? 0.5 + rnd() * 0.5 : 1.4 + rnd() * 5;
      }
    },
    stop: () => undefined,
  };
}

function crickets(ctx: BaseAudioContext, outs: Outs, rnd: () => number): Bed {
  const singers = [0, 1, 2].map(() => ({ hz: 3100 + rnd() * 600, pan: rnd() * 1.6 - 0.8, period: 0.5 + rnd() * 0.25, gain: 0.06 + rnd() * 0.04, next: -1, until: 0 }));
  return {
    schedule(from, to) {
      for (const c of singers) {
        if (c.next < 0) {
          c.next = from + rnd() * 2;
          c.until = c.next + 3 + rnd() * 6;
        }
        while (c.next < to) {
          if (c.next >= c.until) {
            // Each cricket sings for a while, then listens.
            c.next += 1.5 + rnd() * 4.5;
            c.until = c.next + 3 + rnd() * 6;
            continue;
          }
          for (let i = 0; i < 3; i++) playTone(ctx, outs, { wave: 'sine', at: c.next + i * 0.05, dur: 0.024, gain: c.gain, hz: c.hz, attack: 0.004, pan: c.pan, send: 0.4 });
          c.next += c.period * (0.94 + rnd() * 0.12);
        }
      }
    },
    stop: () => undefined,
  };
}

function rain(ctx: BaseAudioContext, outs: Outs, rnd: () => number): Bed {
  const src = noiseLoop(ctx, outs);
  const hp = biquad(ctx, 'highpass', 450, 0.5);
  const lp = biquad(ctx, 'lowpass', 2400, 0.5);
  const g = ctx.createGain();
  g.gain.value = 0.09;
  src.connect(hp).connect(lp).connect(g).connect(outs.dry);
  src.start();
  let next = -1;
  let drop = -1;
  return {
    schedule(from, to) {
      if (next < 0) next = drop = from;
      while (next < to) {
        const seg = 2 + rnd() * 2.5;
        g.gain.setTargetAtTime(0.072 + rnd() * 0.04, next, seg / 3);
        next += seg;
      }
      while (drop < to) {
        playTone(ctx, outs, { wave: 'sine', at: drop, dur: 0.03 + rnd() * 0.03, gain: 0.012 + rnd() * 0.02, hz: 500 + rnd() * 1100, bend: 0.7, attack: 0.003, pan: rnd() * 2 - 1 });
        drop += -Math.log(1 - rnd() * 0.999) / 9;
      }
    },
    stop: () => src.stop(),
  };
}

const BEDS: Record<BedKind, (ctx: BaseAudioContext, outs: Outs, rnd: () => number) => Bed> = { waves, wind, birds, crickets, rain };

export function buildBed(kind: BedKind, ctx: BaseAudioContext, outs: Outs, rnd: () => number): Bed {
  return BEDS[kind](ctx, outs, rnd);
}
