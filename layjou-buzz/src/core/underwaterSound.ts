/**
 * Procedural underwater ambience (the pipeline has no such sound yet, see MISSING_ASSETS.md):
 * - a deep "inside the sea" rumble: looped brown noise through a low-pass that slowly breathes;
 * - a soft drone (two low sines with a slow swell);
 * - little bubbles: short sine chirps rising in pitch, at random, sometimes in bursts.
 * Everything goes into `out`, whose gain the caller fades in when the camera goes under water.
 */
export interface UnderwaterSoundRules {
  rumbleHz: number;
  bubblesPerSecond: number;
}

export function buildUnderwaterSound(rules: UnderwaterSoundRules, active: () => boolean) {
  return (ctx: AudioContext, out: GainNode): void => {
    // Brown noise, 4 s, looped.
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.5;
    }
    // Smooth the loop seam.
    for (let i = 0; i < 2000; i++) data[len - 1 - i]! *= i / 2000;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = rules.rumbleHz;
    lp.Q.value = 0.8;
    const breath = ctx.createOscillator();
    breath.frequency.value = 0.09;
    const breathDepth = ctx.createGain();
    breathDepth.gain.value = rules.rumbleHz * 0.35;
    breath.connect(breathDepth).connect(lp.frequency);
    const rumble = ctx.createGain();
    rumble.gain.value = 0.7;
    noise.connect(lp).connect(rumble).connect(out);
    noise.start();
    breath.start();

    const drone = ctx.createGain();
    drone.gain.value = 0.05;
    for (const f of [55, 82.4]) {
      const o = ctx.createOscillator();
      o.frequency.value = f;
      o.connect(drone);
      o.start();
    }
    const swell = ctx.createOscillator();
    swell.frequency.value = 0.05;
    const swellDepth = ctx.createGain();
    swellDepth.gain.value = 0.03;
    swell.connect(swellDepth).connect(drone.gain);
    swell.start();
    drone.connect(out);

    const bubble = (when: number) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const f0 = 350 + Math.random() * 900;
      const d = 0.05 + Math.random() * 0.09;
      o.frequency.setValueAtTime(f0, when);
      o.frequency.exponentialRampToValueAtTime(f0 * (2 + Math.random()), when + d);
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(0.12 + Math.random() * 0.1, when + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, when + d);
      o.connect(g).connect(out);
      o.start(when);
      o.stop(when + d + 0.02);
    };
    const tick = 0.2;
    setInterval(() => {
      if (!active() || ctx.state !== 'running') return;
      if (Math.random() > rules.bubblesPerSecond * tick) return;
      const t = ctx.currentTime + Math.random() * tick;
      const burst = Math.random() < 0.25 ? 3 + Math.floor(Math.random() * 5) : 1;
      for (let i = 0; i < burst; i++) bubble(t + i * (0.04 + Math.random() * 0.06));
    }, tick * 1000);
  };
}
