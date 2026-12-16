/**
 * 1.7: writes every generated sound as a WAV file, to listen to it outside the game.
 *
 *   npm run build && npm run sound:preview            (everything, into sound-preview/)
 *   npm run sound:preview -- cues                     (cues | scores | beds)
 *   npm run sound:preview -- scores 60                (seconds of each tune)
 *   npm run sound:preview -- scenes                   (two moments of the game, at the real mix)
 *
 * The files are rendered by the built game itself (`window.__layjou.sound.render`, through the same
 * desk and limiter), so what is heard here is what the game plays. Each line also prints the level
 * of the loudest 30 ms (dB), the peak and the mean level: handy when tuning `src/data/sound.json`.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const root = new URL('..', import.meta.url).pathname;
const what = process.argv[2] ?? 'all';
const scoreSeconds = Number(process.argv[3] ?? 48);
const out = join(root, 'sound-preview');
const url = 'http://localhost:4173/';

function wav(pcm: Buffer, rate: number): Buffer {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(2, 22);
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 4, 28);
  h.writeUInt16LE(4, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

/** Loudest 30 ms window, in dB RMS: what the ear takes as the level of a short sound. */
function loudest(pcm: Buffer, rate: number): number {
  const win = Math.floor(rate * 0.03);
  const frames = pcm.length / 4;
  let best = 0;
  for (let start = 0; start + win <= frames; start += win >> 1) {
    let acc = 0;
    for (let k = 0; k < win; k++) {
      const o = (start + k) * 4;
      const v = (pcm.readInt16LE(o) + pcm.readInt16LE(o + 2)) / 65534;
      acc += v * v;
    }
    best = Math.max(best, Math.sqrt(acc / win));
  }
  return 20 * Math.log10(best || 1e-9);
}

const db = (v: number) => (20 * Math.log10(v || 1e-9)).toFixed(1);

type Event = { at: number; cue: string; volume?: number };
const steps = (cue: string, from: number, to: number, every = 0.42): Event[] => Array.from({ length: Math.floor((to - from) / every) }, (_, i) => ({ at: from + i * every, cue, volume: 0.9 }));
const each = (cue: string, ...at: number[]): Event[] => at.map((t) => ({ at: t, cue }));

/** Two moments of the game, as a child plays them: music, ambience and effects at the default volumes. */
const SCENES: Array<{ name: string; score: string; bed: string; seconds: number; events: Event[] }> = [
  {
    name: 'scene-beach-day',
    score: 'audio.tide-melody.ogg',
    bed: 'audio.waves.ogg',
    seconds: 42,
    events: [
      ...steps('step-sand', 2, 7),
      ...each('jump', 7.4),
      ...each('land', 8),
      ...steps('step-sand', 8.5, 11),
      ...each('collect', 11.6, 12.1, 12.6, 13.1, 13.6),
      ...steps('step-sand', 14.4, 16.4),
      ...each('splash', 16.8),
      ...steps('step-wet', 17.6, 19.6),
      ...each('drip', 20),
      ...each('dig', 22, 23),
      ...each('collect', 23.5),
      ...each('melo-blip', 26),
      ...each('gift', 28),
      ...each('success', 30),
      ...each('levelup', 30.5),
      ...each('menu-open', 34),
      ...each('tick', 35, 35.6),
      ...each('nope', 36.6),
      ...each('menu-close', 38),
    ],
  },
  {
    name: 'scene-forest-night',
    score: 'audio.lantern-glen.ogg',
    bed: 'audio.crickets.ogg',
    seconds: 42,
    events: [
      ...steps('step-grass', 2, 6),
      ...each('chop', 7, 7.9, 8.8),
      ...each('collect', 9.4, 9.9),
      ...steps('step-timber', 11, 13.5),
      ...each('cast', 14.5),
      ...each('nibble', 17.5, 18.6),
      ...each('splash', 20),
      ...each('catch', 20.8),
      ...steps('step-grass', 23, 26),
      ...each('door', 26.6),
      ...each('craft', 29),
      ...each('recipe-ready', 30.4),
      ...each('puzzle-solved', 34),
      ...each('arrive', 38),
    ],
  },
];

const up = () => fetch(url).then((r) => r.ok, () => false);
// Vite allows one preview per project: a running one (`npm run preview`) is used as it is.
const server = (await up()) ? null : spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], { cwd: root, stdio: 'ignore' });
try {
  for (let i = 0; i < 60 && !(await up()); i++) await new Promise((r) => setTimeout(r, 250));
  if (!(await up())) throw new Error(`no preview server at ${url}: run "npm run build" first`);
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage();
  await page.goto(url);
  await page.waitForFunction(() => window.__layjou?.sound, null, { timeout: 60_000 });
  const names = await page.evaluate(() => window.__layjou!.sound!.names());
  const jobs: Array<['cue' | 'score' | 'bed', string, number]> = [];
  if (what === 'all' || what === 'cues') for (const c of names.cues) jobs.push(['cue', c, 2.2]);
  if (what === 'all' || what === 'scores') for (const s of names.scores) jobs.push(['score', s, scoreSeconds]);
  if (what === 'all' || what === 'beds') for (const b of names.beds) jobs.push(['bed', b, 24]);
  for (const [kind, id, seconds] of jobs) {
    const r = await page.evaluate(([k, i, s]) => window.__layjou!.sound!.render(k, i, s, true), [kind, id, seconds] as const);
    const pcm = Buffer.from(r.samples!, 'base64');
    const name = `${kind}-${id.replace(/^audio\./, '').replace(/\.ogg$/, '')}`;
    writeFileSync(join(out, `${name}.wav`), wav(pcm, r.sampleRate));
    console.log(`${name.padEnd(26)} loudest ${loudest(pcm, r.sampleRate).toFixed(1)} dB   peak ${db(r.peak)} dB   mean ${db(r.rms)} dB`);
  }
  let written = jobs.length;
  if (what === 'all' || what === 'scenes')
    for (const scene of SCENES) {
      const r = await page.evaluate(([sc, s]) => window.__layjou!.sound!.scene(sc, s, true), [{ score: scene.score, bed: scene.bed, events: scene.events }, scene.seconds] as const);
      const pcm = Buffer.from(r.samples!, 'base64');
      writeFileSync(join(out, `${scene.name}.wav`), wav(pcm, r.sampleRate));
      console.log(`${scene.name.padEnd(26)} loudest ${loudest(pcm, r.sampleRate).toFixed(1)} dB   peak ${db(r.peak)} dB   mean ${db(r.rms)} dB`);
      written++;
    }
  await browser.close();
  console.log(`\n${written} files in ${out}`);
} finally {
  server?.kill();
}
