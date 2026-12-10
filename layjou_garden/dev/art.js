// Rendu des visuels (icône, splash) : `npm run dev` puis `node dev/render-art.cjs` (Playwright).
import '@fontsource-variable/fredoka';
import { drawLayjou, drawLayjouHead, poseOf, heartPath } from '../src/game/layjou.js';
import { GardenGame } from '../src/game/garden.js';

const q = new URLSearchParams(location.search), kind = q.get('k') || 'icon', S = +(q.get('s') || 1024);
const cv = document.getElementById('c'); cv.width = S; cv.height = S; cv.style.width = S + 'px'; cv.style.height = S + 'px';
const x = cv.getContext('2d');
const g = Object.create(GardenGame.prototype); g.t = 1;

function bg(dark) {
  const gr = x.createRadialGradient(S * 0.5, S * 0.35, S * 0.05, S * 0.5, S * 0.5, S * 0.78);
  gr.addColorStop(0, dark ? '#3d8a4c' : '#8fe07a'); gr.addColorStop(0.6, dark ? '#1d4d2c' : '#4fae5e'); gr.addColorStop(1, dark ? '#0c2414' : '#276338');
  x.fillStyle = gr; x.fillRect(0, 0, S, S);
  x.fillStyle = 'rgba(255,255,255,0.07)'; for (let i = 0; i < S; i += S / 8) x.fillRect(i, 0, S / 16, S);
}
/** Couronne de fleurs autour du centre. */
function flowerRing(cx, cy, R, n, sc) {
  const types = ['tulip', 'rose', 'hydrangea', 'sunflower', 'lavender', 'lily'];
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 0.15 + (i / (n - 1)) * Math.PI * 0.7;
    const fx = cx + Math.cos(a) * R * (i % 2 ? 1 : 0.92), fy = cy + Math.sin(a) * R * 0.55;
    x.save(); x.translate(fx, fy); x.scale(sc, sc); g.drawFlower(x, 0, 0, types[i % types.length], 1, 0); x.restore();
  }
}
await document.fonts.load('700 100px "Fredoka Variable"'); await document.fonts.ready;
if (kind === 'icon' || kind === 'bg') bg(false);
if (kind === 'icon' || kind === 'fg') {
  const z = kind === 'fg' ? 0.66 : 1;
  flowerRing(S * 0.5, S * (0.6 + 0.04 * z), S * 0.42 * z, 9, S * 0.0078 * z);
  drawLayjouHead(x, S * 0.5, S * (0.44 + 0.02 * z), S * 0.0044 * z, { skin: 'classic', accessory: 'none', t: 0.9, pose: { eyes: 'happy', mouth: 'open', lookY: 0.2 } });
  x.save(); x.translate(S * (0.5 + 0.2 * z), S * (0.66 + 0.02 * z)); x.scale(S * 0.0065 * z, S * 0.0065 * z); g.itemIcon(x, 'bouquet:rose', 0, 0, 1.6); x.restore();
}
if (kind === 'splash' || kind === 'splashdark') {
  bg(kind === 'splashdark');
  flowerRing(S * 0.5, S * 0.56, S * 0.26, 11, S * 0.0036);
  drawLayjou(x, { x: S * 0.5, y: S * 0.62, scale: S * 0.0017, pose: poseOf('wave', 0.6, 0), skin: 'classic', accessory: 'none', t: 0.6 });
  x.textAlign = 'center'; x.font = `700 ${S * 0.06}px "Fredoka Variable"`; x.lineJoin = 'round';
  for (const [txt, y, col] of [['LayJou', 0.76, '#ffffff'], ['GARDEN', 0.825, '#ffb3cf']]) { x.lineWidth = S * 0.014; x.strokeStyle = '#143820'; x.strokeText(txt, S / 2, S * y); x.fillStyle = col; x.fillText(txt, S / 2, S * y); }
  x.fillStyle = '#ff5c9d'; heartPath(x, S * 0.5, S * 0.86, S * 0.012); x.fill();
}
if (kind === 'feature') {
  // Bannière Google Play 1024 × 500 : logo + pastille à gauche, illustration à droite
  const W = 1024, H = 500; cv.width = W; cv.height = H; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  x.save(); x.translate(0, -230); bg(false); x.restore();
  const logo = new Image(); logo.src = '/layjou-logo.png'; await logo.decode();
  const lw = 400, lh = lw * logo.height / logo.width;
  x.save(); x.shadowColor = 'rgba(0,0,0,0.35)'; x.shadowBlur = 18; x.shadowOffsetY = 6; x.drawImage(logo, 70, 95, lw, lh); x.restore();
  const by = 95 + lh + 28;
  x.save(); x.translate(270, by + 48); x.rotate(-0.05);
  const pg = x.createLinearGradient(-190, 0, 190, 0); pg.addColorStop(0, ['#ff8fc0', '#ff5c9d', '#6b1240'][0]); pg.addColorStop(1, ['#ff8fc0', '#ff5c9d', '#6b1240'][1]);
  x.fillStyle = 'rgba(0,0,0,0.28)'; x.beginPath(); x.roundRect(-190, -44, 380, 100, 26); x.fill();
  x.fillStyle = pg; x.beginPath(); x.roundRect(-190, -52, 380, 100, 26); x.fill();
  x.font = 'italic 700 76px "Fredoka Variable"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.lineWidth = 12; x.strokeStyle = ['#ff8fc0', '#ff5c9d', '#6b1240'][2]; x.strokeText('GARDEN', 0, 2); x.fillStyle = '#fff'; x.fillText('GARDEN', 0, 2);
  x.restore();
  x.font = '700 30px "Fredoka Variable"'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
  x.lineWidth = 8; x.strokeStyle = ['#ff8fc0', '#ff5c9d', '#6b1240'][2]; x.strokeText((q.get('lg') === 'en' ? 'Grow, sell, build your garden!' : 'Cultive, vends, agrandis ton jardin !'), 74, by + 158); x.fillStyle = '#fff'; x.fillText((q.get('lg') === 'en' ? 'Grow, sell, build your garden!' : 'Cultive, vends, agrandis ton jardin !'), 74, by + 158);
  flowerRing(800, 345, 225, 9, 3.4);
  drawLayjou(x, { x: 800, y: 380, scale: 1.45, pose: poseOf('wave', 0.6, 0), skin: 'classic', accessory: 'none', t: 0.6 });
}
document.title = 'done';
