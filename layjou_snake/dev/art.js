// Rendu des visuels (icône, splash) : node tools/render-art.cjs ouvre cette page avec Playwright.
import '@fontsource-variable/fredoka';
import { drawSnakePreview } from '../src/game/snake.js';
import { heartPath, drawLayjouHead, resolvePal } from '../src/game/layjou.js';

const q = new URLSearchParams(location.search), kind = q.get('k') || 'icon', S = +(q.get('s') || 1024);
const cv = document.getElementById('c'); cv.width = S; cv.height = S; cv.style.width = S + 'px'; cv.style.height = S + 'px';
const x = cv.getContext('2d');
function bg(dark) {
  const g = x.createRadialGradient(S * 0.5, S * 0.38, S * 0.05, S * 0.5, S * 0.5, S * 0.75);
  g.addColorStop(0, dark ? '#0e5a4c' : '#1f9a78'); g.addColorStop(0.55, dark ? '#062a2a' : '#0b4d45'); g.addColorStop(1, '#031416');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  x.strokeStyle = 'rgba(170,255,220,0.12)'; x.lineWidth = S / 300; const r = S / 18, w = Math.sqrt(3) * r;
  x.beginPath(); for (let row = -1; row < S / (r * 1.5) + 1; row++) for (let col = -1; col < S / w + 1; col++) { const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * r * 1.5; for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; k ? x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : x.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); } x.stroke();
  for (const [cx, cy, c, rr] of [[0.15, 0.2, '139,227,58', 0.35], [0.9, 0.85, '255,92,157', 0.3]]) { const gg = x.createRadialGradient(S * cx, S * cy, 1, S * cx, S * cy, S * rr); gg.addColorStop(0, `rgba(${c},0.35)`); gg.addColorStop(1, `rgba(${c},0)`); x.fillStyle = gg; x.fillRect(0, 0, S, S); }
}
await document.fonts.load('700 100px "Fredoka Variable"'); await document.fonts.ready;

/** Serpent enroulé : segments sur un arc, grosse tête de Layjou au centre-haut. */
function coiled(cx, cy, R, segR, headScale) {
  const pal = resolvePal('classic', 0), n = 9;
  const pts = [];
  for (let i = 0; i < n; i++) { const a = Math.PI * 0.62 + (i / (n - 1)) * Math.PI * 1.55; pts.push({ x: cx + Math.cos(a) * R * (1 - i * 0.03), y: cy + Math.sin(a) * R * 0.78 * (1 - i * 0.03) }); }
  const tail = pts[n - 1]; x.fillStyle = pal.accent; heartPath(x, tail.x + segR * 0.3, tail.y - segR * 0.9, segR * 0.6); x.fill();
  for (let i = n - 1; i >= 0; i--) {
    const p = pts[i], r = segR * (1 - i * 0.035);
    x.fillStyle = 'rgba(0,0,0,0.22)'; x.beginPath(); x.ellipse(p.x, p.y + r * 0.8, r, r * 0.35, 0, 0, Math.PI * 2); x.fill();
    const g = x.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, 2, p.x, p.y, r * 1.1); g.addColorStop(0, '#fff'); g.addColorStop(0.75, '#fff'); g.addColorStop(1, '#d5e2f3');
    x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, r, 0, Math.PI * 2); x.fill();
    x.strokeStyle = i % 2 ? pal.main : pal.accent; x.lineWidth = r * 0.28; x.beginPath(); x.arc(p.x, p.y, r * 0.82, Math.PI * 0.15, Math.PI * 0.85); x.stroke();
    if (i % 3 === 1) { x.fillStyle = pal.accent; heartPath(x, p.x, p.y - r * 0.1, r * 0.28); x.fill(); }
  }
  drawLayjouHead(x, cx + R * 0.12, cy - R * 0.42, headScale, { skin: 'classic', t: 0.9, pose: { eyes: 'happy', mouth: 'open', lookX: 0, lookY: 0.2 } });
}

if (kind === 'icon' || kind === 'bg') bg(false);
if (kind === 'icon' || kind === 'fg') {
  const z = kind === 'fg' ? 0.66 : 1;
  coiled(S * 0.5, S * (0.54 + 0.02 * z), S * 0.36 * z, S * 0.075 * z, (S * 0.0042) * z);
}
if (kind === 'splash' || kind === 'splashdark') {
  bg(kind === 'splashdark');
  coiled(S * 0.5, S * 0.48, S * 0.16, S * 0.034, S * 0.0019);
  x.textAlign = 'center'; x.font = `700 ${S * 0.06}px "Fredoka Variable"`; x.lineJoin = 'round';
  for (const [txt, y, col] of [['LayJou', 0.71, '#b5fbff'], ['SNAKE', 0.775, '#8be33a']]) { x.lineWidth = S * 0.014; x.strokeStyle = '#031416'; x.strokeText(txt, S / 2, S * y); x.fillStyle = col; x.fillText(txt, S / 2, S * y); }
  x.fillStyle = '#ff5c9d'; heartPath(x, S * 0.5, S * 0.81, S * 0.012); x.fill();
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
  const pg = x.createLinearGradient(-190, 0, 190, 0); pg.addColorStop(0, ['#8be33a', '#1fc9a0', '#063b33'][0]); pg.addColorStop(1, ['#8be33a', '#1fc9a0', '#063b33'][1]);
  x.fillStyle = 'rgba(0,0,0,0.28)'; x.beginPath(); x.roundRect(-190, -44, 380, 100, 26); x.fill();
  x.fillStyle = pg; x.beginPath(); x.roundRect(-190, -52, 380, 100, 26); x.fill();
  x.font = 'italic 700 76px "Fredoka Variable"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.lineWidth = 12; x.strokeStyle = ['#8be33a', '#1fc9a0', '#063b33'][2]; x.strokeText('SNAKE', 0, 2); x.fillStyle = '#fff'; x.fillText('SNAKE', 0, 2);
  x.restore();
  x.font = '700 30px "Fredoka Variable"'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
  x.lineWidth = 8; x.strokeStyle = ['#8be33a', '#1fc9a0', '#063b33'][2]; x.strokeText((q.get('lg') === 'en' ? 'Grow, shoot, beat the guardians!' : 'Grandis, tire, bats les gardiens !'), 74, by + 158); x.fillStyle = '#fff'; x.fillText((q.get('lg') === 'en' ? 'Grow, shoot, beat the guardians!' : 'Grandis, tire, bats les gardiens !'), 74, by + 158);
  coiled(770, 270, 175, 38, 2.05);
}
document.title = 'done';
