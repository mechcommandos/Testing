/* =========================================================
   Layjou Run — musique de fond 100 % synthétisée (WebAudio)
   Aucun fichier audio embarqué : le jeu reste léger et jouable hors connexion.

   Deux ambiances :
   - « menu » : douce et planante (nappes, arpège avec écho, petite pulsation) ;
   - « run »  : dynamique (grosse caisse, claps, charleston, basse qui rebondit, arpège).
     Le tempo et la brillance montent avec la vitesse de la course (setIntensity),
     et la musique est étouffée pendant la pause (duck).
   ========================================================= */

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Accords en demi-tons au-dessus de la tonique (do).
const MOODS = {
  menu: {
    bpm: 94, root: 60, steps: 8, // croches
    prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [7, 11, 14, 17]], // Do7M · lam7 · Fa7M · Sol
  },
  run: {
    bpm: 128, root: 57, steps: 16, // doubles croches
    prog: [[0, 3, 7, 12], [-4, 0, 3, 8], [-9, -5, -2, 3], [-2, 2, 5, 10]], // la · Fa · Do · Sol
  },
};

export function createMusic() {
  let ctx = null, out = null, filt = null, bus = null, dry = null, noiseBuf = null;
  let mood = null, timer = 0, step = 0, bar = 0, next = 0, bpm = 100;
  let intensity = 0, enabled = true, ducked = false, playing = false;

  function setup(c) {
    if (ctx === c) return;
    ctx = c;
    out = c.createGain(); out.gain.value = 0.0001;
    filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 9000; filt.Q.value = 0.6;
    // instruments mélodiques : un peu d'écho pour l'ambiance
    bus = c.createGain(); bus.gain.value = 1;
    const delay = c.createDelay(1.5), fb = c.createGain(), wet = c.createGain();
    delay.delayTime.value = 0.33; fb.gain.value = 0.3; wet.gain.value = 0.25;
    bus.connect(filt); bus.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(filt);
    // percussions : sans écho
    dry = c.createGain(); dry.gain.value = 1; dry.connect(filt);
    filt.connect(out); out.connect(c.destination);
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function note(t, midi, dur, { type = 'triangle', vol = 0.1, attack = 0.01, release = null, dest = bus, detune = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = mtof(midi); o.detune.value = detune;
    const end = t + dur;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    if (release) g.gain.setValueAtTime(vol, Math.max(t + attack, end - release));
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    o.connect(g); g.connect(dest); o.start(t); o.stop(end + 0.02);
  }
  function kick(t, vol = 0.55) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); g.connect(dry); o.start(t); o.stop(t + 0.22);
  }
  function hiss(t, dur, vol, freq, q = 1, type = 'highpass') {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dry); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  const clap = (t, vol = 0.22) => { hiss(t, 0.12, vol, 1500, 0.8, 'bandpass'); hiss(t + 0.012, 0.1, vol * 0.7, 2200, 0.8, 'bandpass'); };

  // Petite variation déterministe d'une mesure à l'autre (même mélodie à chaque passage).
  const vary = (b, i) => ((b * 7 + i * 13) % 5);

  function menuStep(t, i, b, M) {
    const spb = 60 / bpm / 2, chord = M.prog[b % M.prog.length], R = M.root;
    if (i === 0) {
      for (const n of chord) note(t, R + n, spb * 8.4, { type: 'sine', vol: 0.05, attack: 0.6, release: 0.8 });
      note(t, R + chord[0] - 12, spb * 8, { type: 'triangle', vol: 0.03, attack: 0.5, detune: 6 });
    }
    // basse ronde sur les temps 1 et 3
    if (i === 0 || i === 4) note(t, R - 24 + chord[0], spb * 3.2, { type: 'triangle', vol: 0.22, attack: 0.02 });
    // arpège avec écho, quelques notes laissées de côté pour respirer
    const order = [0, 2, 1, 3, 2, 1, 3, 2];
    if (vary(b, i) !== 0 || i === 0) {
      const up = (b % 4 === 3 && i >= 6) ? 12 : 0;
      note(t, R + 12 + chord[order[i]] + up, spb * 0.9, { type: 'triangle', vol: 0.07 });
    }
    // pulsation légère : grosse caisse douce et shaker
    if (i === 0 || i === 4) kick(t, 0.18);
    if (i % 2 === 1) hiss(t, 0.05, 0.025, 7000);
  }

  function runStep(t, i, b, M) {
    const spb = 60 / bpm / 4, chord = M.prog[b % M.prog.length], R = M.root;
    const phrase = b % 16;               // 16 mesures : intro, montée, refrain, pont
    const breakBar = phrase === 15;      // dernière mesure : roulement avant la reprise
    const lead = phrase >= 4 && phrase < 12;
    const high = phrase >= 8 && phrase < 12;
    if (i === 0) {
      for (const n of chord.slice(0, 3)) note(t, R + 12 + n, spb * 15, { type: 'sawtooth', vol: 0.018, attack: 0.15, release: 0.3, detune: 7 });
    }
    // batterie
    if (!breakBar || i < 8) { if (i % 4 === 0) kick(t, 0.5); }
    if (i === 4 || i === 12) clap(t);
    if (breakBar && i >= 8) clap(t, 0.08 + (i - 8) * 0.025);
    if (i % 4 === 2) hiss(t, 0.09, 0.07, 6000);                          // charleston ouvert
    else if (intensity > 0.35 || phrase >= 4) hiss(t, 0.03, 0.03, 8000); // doubles croches
    // basse qui rebondit en octaves
    if (i % 2 === 0) note(t, R - 12 + chord[0] + (i % 4 === 2 ? 12 : 0), spb * 1.6, { type: 'square', vol: 0.06, attack: 0.005 });
    // arpège (et une octave au-dessus pendant le refrain)
    if (lead || intensity > 0.6) {
      const order = [0, 1, 2, 3, 2, 1, 2, 3, 0, 2, 1, 3, 2, 3, 1, 2];
      const n = chord[order[i]] + (high ? 12 : 0);
      if (vary(b, i) !== 1) note(t, R + 12 + n, spb * 0.8, { type: 'square', vol: 0.03, attack: 0.004 });
    }
    // petit motif mélodique au refrain
    if (high && (i === 0 || i === 6 || i === 10)) note(t, R + 24 + chord[[0, 2, 1][[0, 6, 10].indexOf(i)]], spb * 3, { type: 'triangle', vol: 0.06 });
  }

  function schedule() {
    if (!ctx || !mood || ctx.state !== 'running') return;
    const M = MOODS[mood];
    if (next < ctx.currentTime - 0.1) next = ctx.currentTime + 0.05; // retour d'arrière-plan : pas de rafale de notes
    while (next < ctx.currentTime + 0.2) {
      const i = step % M.steps;
      if (i === 0) {
        bpm = mood === 'run' ? M.bpm + Math.round(intensity * 22) : M.bpm;
        if (mood === 'run') filt.frequency.setTargetAtTime(ducked ? 600 : 2600 + intensity * 7000, ctx.currentTime, 0.4);
      }
      const t = Math.max(next, ctx.currentTime);
      try { (mood === 'run' ? runStep : menuStep)(t, i, bar, M); } catch (e) { /* nœud audio indisponible */ }
      next += 60 / bpm / (M.steps / 4);
      step++;
      if (step % M.steps === 0) bar++;
    }
  }

  function level() {
    if (!ctx) return;
    const target = !enabled || !mood ? 0.0001 : ducked ? 0.12 : mood === 'run' ? 0.36 : 0.32;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(target, ctx.currentTime, 0.25);
    filt.frequency.setTargetAtTime(ducked ? 600 : mood === 'run' ? 2600 + intensity * 7000 : 9000, ctx.currentTime, 0.3);
  }

  function start() {
    if (!ctx || !enabled || !mood || playing) return;
    playing = true;
    next = ctx.currentTime + 0.06;
    clearInterval(timer); timer = setInterval(schedule, 50); schedule();
  }
  function halt() { playing = false; clearInterval(timer); timer = 0; }

  return {
    /** À appeler sur un geste du joueur, avec le contexte audio du jeu. */
    attach(c) { if (!c) return; setup(c); if (mood && enabled) { start(); level(); } },
    /** Change d'ambiance : 'menu', 'run' ou null (silence). */
    play(m) {
      if (m === mood) { ducked = false; level(); return; }
      mood = m; step = 0; bar = 0; ducked = false;
      halt();
      if (!m) { level(); return; }
      if (ctx) { if (out) out.gain.setValueAtTime(0.0001, ctx.currentTime); start(); level(); }
    },
    /** 0 (départ) à 1 (pleine vitesse) : tempo et brillance de la musique de course. */
    setIntensity(x) { intensity = Math.max(0, Math.min(1, x)); },
    /** Pause : musique étouffée et plus faible. */
    duck(on) { ducked = on; level(); },
    setEnabled(on) {
      enabled = on;
      if (!on) { halt(); level(); } else { start(); level(); }
    },
    get enabled() { return enabled; },
  };
}
