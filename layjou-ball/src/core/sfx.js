/* Effets sonores (fichiers WAV de lib/assets/sfx) joués par WebAudio : faible latence, cadence limitée.
   L'audio ne démarre qu'après un premier geste du joueur (règle des navigateurs et de WKWebView). */
import { S } from './store.js';

const NAMES = ['shoot', 'bounce', 'hit', 'crit', 'kill', 'boom', 'coin', 'levelup', 'hurt', 'win', 'lose', 'click', 'zap', 'freeze'];
let ctx = null, master = null;
const buffers = {};
const last = {};
let muted = false;

async function loadAll() {
  await Promise.all(NAMES.map(async (n) => {
    try {
      const res = await fetch(`assets/sfx/${n}.wav`);
      const data = await res.arrayBuffer();
      buffers[n] = await ctx.decodeAudioData(data);
    } catch { /* son manquant */ }
  }));
}

export const Sfx = {
  /** À appeler sur le premier geste du joueur. */
  unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      loadAll();
    }
    if (ctx.state === 'suspended' && !muted) ctx.resume().catch(() => {});
  },

  /** Joue un son. minGapMs évite la saturation quand 20 balles touchent en même temps. */
  play(name, volume = 1, minGapMs = 45) {
    if (!ctx || muted || !S.d.sound || ctx.state !== 'running') return;
    const buf = buffers[name];
    if (!buf) return;
    const now = performance.now();
    if (now - (last[name] || 0) < minGapMs) return;
    last[name] = now;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf;
    g.gain.value = volume;
    src.connect(g);
    g.connect(master);
    src.start();
  },

  /** Coupe tout (publicité, arrière-plan). */
  mute(v) {
    muted = v;
    if (!ctx) return;
    if (v) ctx.suspend().catch(() => {});
    else ctx.resume().catch(() => {});
  },
};
