/**
 * Enregistre le Layjou qui salue (pose « wave » de src/game/layjou.js) en WebP animé : c'est l'image
 * `arcade-home/battle-wave.webp` des accueils de Blocks, Bubble, Puzzle, Run et Ball.
 * La pose boucle en 4 s exactement : 60 images à 15 images/s, 576 × 720 px, fond transparent.
 *
 *   node tools/render-wave.cjs [sortie.webp]      (depuis layjou-battle/)
 * Prérequis : Playwright + Chromium, Python 3 avec Pillow. Copier ensuite le fichier dans chaque jeu.
 */
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || 'battle-wave.webp');
const W = 576, H = 720, FRAMES = 60, LOOP = 4;
const PAGE = `<!doctype html><canvas id="c" width="${W}" height="${H}"></canvas><script type="module">
import { drawLayjou, poseOf } from '/src/game/layjou.js';
const c = document.getElementById('c'), ctx = c.getContext('2d'), sc = ${H} / 232;
window.frame = (t) => { ctx.clearRect(0, 0, ${W}, ${H});
  drawLayjou(ctx, { x: ${W} / 2 - 9 * sc, y: ${H} - 10 * sc, scale: sc, pose: poseOf('wave', t, 0), skin: 'classic', accessory: 'none', weapon: null, t });
  return c.toDataURL('image/png'); };
document.title = 'ready';</script>`;

const srv = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(PAGE); return; }
  fs.readFile(path.join(ROOT, url), (e, d) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { 'content-type': 'text/javascript' }); res.end(d); } });
});
srv.listen(0, '127.0.0.1', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'layjou-wave-'));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${srv.address().port}/`);
    await page.waitForFunction(() => document.title === 'ready', null, { timeout: 10000 });
    for (let i = 0; i < FRAMES; i++) {
      const png = await page.evaluate((t) => window.frame(t), (i / FRAMES) * LOOP);
      fs.writeFileSync(path.join(dir, `f${String(i).padStart(3, '0')}.png`), Buffer.from(png.split(',')[1], 'base64'));
    }
  } finally { await browser.close(); srv.close(); }
  const py = [
    'import glob, sys', 'from PIL import Image',
    "fr = [Image.open(f).convert('RGBA') for f in sorted(glob.glob(sys.argv[1] + '/*.png'))]",
    `fr[0].save(sys.argv[2], save_all=True, append_images=fr[1:], duration=${Math.round((LOOP * 1000) / FRAMES)}, loop=0, quality=74, alpha_quality=60, method=4, minimize_size=True)`,
  ].join('\n');
  execFileSync('python3', ['-c', py, dir, OUT], { stdio: 'inherit' });
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('✓', OUT, Math.round(fs.statSync(OUT).size / 1024), 'Ko');
});
