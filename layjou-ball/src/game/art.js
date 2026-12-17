/* ------------------------------------------------------------------------ *
 *  Dessins vectoriels partagés : accessoires de Layjou, objets de la grille,
 *  décors des mondes, icônes pièce / gemme (portage de lib/game/art.dart).
 * ------------------------------------------------------------------------ */
import { TAU, mix, rgba, seeded } from '../core/util.js';

/** Boîte de l'écran-visage dans chaque pose (coordonnées normalisées dans l'image). */
export const standScreen = { l: 0.1983, t: 0.1833, r: 0.8017, b: 0.4524 };
export const waveScreen = { l: 0.2618, t: 0.175, r: 0.712, b: 0.45 };
export const faceScreen = { l: 0.1934, t: 0.335, r: 0.8208, b: 0.885 };
export const waveTilt = -0.13;

const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0.01, r), 0, TAU); };
const ell = (g, x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); };
const rrect = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
export const lin = (g, x0, y0, x1, y1, c0, c1) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr; };
export const rad = (g, x, y, r0, r1, c0, c1) => { const gr = g.createRadialGradient(x, y, r0, x, y, Math.max(0.01, r1)); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr; };
const stroke = (g, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
const fill = (g, col) => { g.fillStyle = col; g.fill(); };

export function heartPath(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.4, y + s * 0.1, x - s * 0.9, y - s * 1.1, x, y - s * 0.4);
  g.bezierCurveTo(x + s * 0.9, y - s * 1.1, x + s * 1.4, y + s * 0.1, x, y + s * 0.9);
  g.closePath();
}

/** Dessine l'accessoire `id` autour de l'écran-visage sb = { l, t, w, h } (en pixels). */
export function drawAccessory(g, id, sb, tilt = 0, t = 0) {
  if (!id || id === 'none') return;
  const w = sb.w, h = sb.h;
  g.save();
  g.translate(sb.l + w / 2, sb.t + h / 2);
  g.rotate(tilt);
  g.scale(w / 100, w / 100); // repère : origine au centre de l'écran, unité = 1/100 de sa largeur
  const hh = (h / w) * 100;
  switch (id) {
    case 'crown':
      g.save(); g.translate(0, -hh / 2 - 40);
      g.beginPath(); g.moveTo(-34, 14); g.lineTo(-40, -16); g.lineTo(-20, 0); g.lineTo(0, -24); g.lineTo(20, 0); g.lineTo(40, -16); g.lineTo(34, 14); g.closePath();
      fill(g, lin(g, 0, -24, 0, 14, '#fff0a6', '#ffb31a')); stroke(g, '#c77a00', 2.5);
      for (const [x, y, c] of [[-40, -16, '#39e4ff'], [0, -24, '#ff5c9d'], [40, -16, '#8be33a']]) { circle(g, x, y, 4.6); fill(g, c); }
      rrect(g, -34, 6, 68, 9, 4); fill(g, '#ffc531');
      circle(g, 0, 10, 4); fill(g, '#ff5c9d');
      g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4); circle(g, -14, -4, 2.5); fill(g, '#fff');
      g.restore();
      break;
    case 'halo':
      g.save(); g.translate(0, -hh / 2 - 62 + Math.sin(t * 2.4) * 3);
      g.globalAlpha = 0.45; ell(g, 0, 0, 46, 13); stroke(g, '#fff7cf', 14);
      g.globalAlpha = 1; ell(g, 0, 0, 42, 11); stroke(g, '#ffe14a', 6);
      g.globalAlpha = 0.9; ell(g, 0, -1, 42, 11); stroke(g, '#ffffff', 1.8);
      g.restore();
      break;
    case 'horns':
      for (const s of [-1, 1]) {
        g.save(); g.translate(s * 38, -hh / 2 - 22); g.rotate(s * 0.35);
        g.beginPath(); g.moveTo(-10, 8); g.quadraticCurveTo(-12, -16, s * 6, -30); g.quadraticCurveTo(10, -10, 10, 8); g.closePath();
        fill(g, lin(g, 0, -30, 0, 8, '#ff8aa5', '#e0264e')); stroke(g, '#b01a3a', 2);
        g.restore();
      }
      break;
    case 'shades':
      g.save(); g.translate(0, -hh * 0.06);
      for (const s of [-1, 1]) {
        rrect(g, s * 25 - 20, -12, 40, 26, 8); fill(g, '#14102e');
        g.globalAlpha = 0.8; rrect(g, s * 25 - 15, -8, 12, 6, 3); fill(g, '#7a5cff');
        g.globalAlpha = 1; rrect(g, s * 25 - 20, -12, 40, 26, 8); stroke(g, '#ff2bd6', 2.4);
      }
      rrect(g, -6, -6, 12, 5, 2); fill(g, '#ff2bd6');
      g.fillStyle = '#39e4ff';
      for (let i = 0; i < 3; i++) g.fillRect(-38 + i * 7, 4, 4, 4);
      g.restore();
      break;
    case 'cap':
      g.save(); g.translate(0, -hh / 2 - 22);
      g.beginPath(); g.moveTo(-48, 14); g.bezierCurveTo(-48, -30, 48, -30, 48, 14); g.closePath(); fill(g, lin(g, 0, -26, 0, 14, '#ff6b4a', '#d13a12'));
      g.beginPath(); g.moveTo(-50, 12); g.quadraticCurveTo(-90, 14, -92, 26); g.quadraticCurveTo(-60, 24, -46, 20); g.closePath(); fill(g, '#b0261c');
      circle(g, 0, -18, 6); fill(g, '#ffd24a');
      rrect(g, -12, -6, 24, 12, 4); fill(g, '#ffffff');
      g.beginPath(); g.moveTo(-6, 0); g.lineTo(2, -4); g.lineTo(-1, 1); g.lineTo(6, 0); stroke(g, '#d13a12', 2);
      g.restore();
      break;
    case 'headband': {
      g.save(); g.translate(0, -hh / 2 - 6);
      g.beginPath(); g.moveTo(-56, 6); g.quadraticCurveTo(0, -16, 56, 6); g.lineTo(56, 18); g.quadraticCurveTo(0, -4, -56, 18); g.closePath(); fill(g, '#ff3b4e');
      circle(g, 0, -1, 7); fill(g, '#fff'); circle(g, 0, -1, 3.5); fill(g, '#ff3b4e');
      const fl = Math.sin(t * 6) * 4;
      g.beginPath(); g.moveTo(54, 10); g.quadraticCurveTo(72, 4 + fl, 86, 16 + fl); g.lineTo(80, 22 + fl); g.quadraticCurveTo(70, 14, 54, 16); g.closePath(); fill(g, '#e0263c');
      g.restore();
      break;
    }
    case 'bowtie':
      g.save(); g.translate(0, hh / 2 + 28);
      for (const s of [-1, 1]) {
        g.beginPath(); g.moveTo(0, 0); g.lineTo(s * 26, -14); g.quadraticCurveTo(s * 32, 0, s * 26, 14); g.closePath();
        fill(g, lin(g, 0, -14, 0, 14, '#ff7ab8', '#d6418a'));
      }
      circle(g, 0, 0, 7); fill(g, '#ff5c9d');
      g.globalAlpha = 0.7; circle(g, -2, -2, 2.5); fill(g, '#fff');
      g.restore();
      break;
    default:
  }
  g.restore();
}

/* --------------------------------- objets --------------------------------- */
export function drawCoinBag(g, x, y, r, t) {
  g.save(); g.translate(x, y + Math.sin(t * 3) * 3); g.scale(r / 30, r / 30);
  ell(g, 0, 26, 24, 6); fill(g, 'rgba(0,0,0,0.25)');
  g.beginPath(); g.moveTo(-12, -16); g.bezierCurveTo(-34, -6, -36, 24, 0, 24); g.bezierCurveTo(36, 24, 34, -6, 12, -16); g.closePath();
  fill(g, lin(g, 0, -16, 0, 24, '#ffe27a', '#e09a10')); stroke(g, '#b06a00', 2);
  rrect(g, -12, -22, 24, 8, 4); fill(g, '#b06a00');
  circle(g, 0, 6, 9); fill(g, '#fff4c2');
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 12); stroke(g, '#e09a10', 3);
  g.restore();
}

export function drawHeartPick(g, x, y, r, t) {
  const pulse = 1 + Math.sin(t * 6) * 0.06;
  g.save(); g.translate(x, y); g.scale((r / 30) * pulse, (r / 30) * pulse);
  g.globalAlpha = 0.35; circle(g, 0, 0, 32); fill(g, rad(g, 0, 0, 4, 32, '#ffb3d1', 'rgba(255,179,209,0)'));
  g.globalAlpha = 1;
  heartPath(g, 0, 2, 22); fill(g, lin(g, 0, -20, 0, 22, '#ff8ab5', '#e0264e')); stroke(g, '#ffffff', 3);
  ell(g, -8, -6, 5, 3, -0.6); fill(g, 'rgba(255,255,255,0.8)');
  g.restore();
}

export function drawPlusBall(g, x, y, r, t, ballColor) {
  g.save(); g.translate(x, y + Math.sin(t * 2.6) * 3); g.scale(r / 30, r / 30);
  g.globalAlpha = 0.3; circle(g, 0, 0, 30); fill(g, '#fff');
  g.globalAlpha = 1; circle(g, 0, 0, 26); stroke(g, '#fff', 3);
  circle(g, 6, 4, 12); fill(g, rad(g, 2, 0, 2, 12, '#ffffff', ballColor));
  g.beginPath(); g.moveTo(-16, -6); g.lineTo(-4, -6); g.moveTo(-10, -12); g.lineTo(-10, 0); stroke(g, '#fff', 4);
  g.restore();
}

export function drawBombCrate(g, x, y, r, t) {
  g.save(); g.translate(x, y); g.scale(r / 34, r / 34);
  rrect(g, -28, -24, 56, 50, 8); fill(g, lin(g, 0, -24, 0, 26, '#c98a4b', '#8a5222')); stroke(g, '#5c3312', 3);
  g.beginPath(); g.moveTo(-28, -24); g.lineTo(28, 26); g.moveTo(28, -24); g.lineTo(-28, 26); stroke(g, '#6e3f18', 3);
  circle(g, 0, 2, 13); fill(g, '#2b2440');
  circle(g, -4, -2, 4); fill(g, 'rgba(255,255,255,0.53)');
  g.beginPath(); g.moveTo(6, -9); g.quadraticCurveTo(14, -22, 8, -30); stroke(g, '#9a8a70', 3);
  const f = 0.6 + 0.4 * Math.sin(t * 18);
  circle(g, 8, -32, 5 * f + 2); fill(g, '#ffd24a');
  circle(g, 8, -32, 2.5 * f + 1); fill(g, '#fff');
  g.restore();
}

/* --------------------------------- décors --------------------------------- */
const themes = {
  candy: { sky: ['#58c8ff', '#bdeeff', '#ffe6f3'], stops: [0, 0.55, 1], ground: ['#8fe8d2', '#3fbfb0'], hill: ['#b9f0c8', '#8fe0b4'], city: ['#ff9cc4', '#ffd27a', '#b89cff', '#7fdcff', '#ff8f8f'], cityDark: 0, mote: 'rgba(255,255,255,0.8)', line: '#ffffff' },
  harbor: { sky: ['#2a1a6e', '#b03a9a', '#ff7a6b', '#ffc97a'], stops: [0, 0.45, 0.78, 1], ground: ['#2a5a8a', '#15305a'], hill: ['#5a2f8f', '#3d2278'], city: ['#ff5c9d', '#39e4ff', '#ffd24a', '#7a5cff'], cityDark: 0.55, mote: 'rgba(255,220,160,0.7)', line: '#39e4ff' },
  desert: { sky: ['#ff9f5a', '#ffcf8a', '#fff0c9'], stops: [0, 0.5, 1], ground: ['#f4c477', '#d99245'], hill: ['#f0b56a', '#e39a4e'], city: ['#b06bff', '#39e4ff', '#ff7ad1'], cityDark: 0, mote: 'rgba(255,240,200,0.7)', line: '#fff3d0' },
  frost: { sky: ['#0b1440', '#1d3a8a', '#6fc0e0'], stops: [0, 0.5, 1], ground: ['#cfeeff', '#7fb8e0'], hill: ['#8fc2ee', '#6aa0d8'], city: ['#dff4ff', '#a9d4ff', '#c9b8ff'], cityDark: 0, mote: 'rgba(255,255,255,0.9)', line: '#ffffff' },
  glitch: { sky: ['#05030f', '#1b0b3a', '#4a0f6b'], stops: [0, 0.6, 1], ground: ['#1a0b3a', '#07040f'], hill: ['#2a1259', '#1c0c40'], city: ['#ff2bd6', '#00f0ff', '#7a5cff'], cityDark: 0.75, mote: 'rgba(0,240,255,0.8)', line: '#ff2bd6' },
};

const hash = (s) => { let h = 0; for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h; };

/** Décor statique d'un monde, dessiné une fois dans un canevas hors écran (repère logique w × h). */
export function buildBackdrop(worldId, w, h, groundY, scale = 1) {
  const th = themes[worldId] || themes.candy;
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * scale); cv.height = Math.round(h * scale);
  const g = cv.getContext('2d');
  g.scale(scale, scale);
  const rnd = seeded(hash(worldId));
  const sky = g.createLinearGradient(0, 0, 0, groundY);
  th.sky.forEach((c, i) => sky.addColorStop(th.stops[i], c));
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  // étoiles / bulles lointaines
  for (let i = 0; i < 60; i++) {
    const x = rnd() * w, y = rnd() * groundY * 0.7;
    g.globalAlpha = 0.15 + rnd() * 0.35;
    circle(g, x, y, 1 + rnd() * 2.5); fill(g, th.mote);
  }
  g.globalAlpha = 1;
  const hills = (baseY, color, amp, step) => {
    g.beginPath(); g.moveTo(-10, baseY + 400);
    let x = -10;
    g.lineTo(x, baseY - amp * (0.4 + rnd() * 0.6));
    while (x < w + 10) {
      const nx = x + step * (0.6 + rnd() * 0.8);
      g.quadraticCurveTo((x + nx) / 2, baseY - amp * (0.5 + rnd() * 1.1), nx, baseY - amp * (0.2 + rnd() * 0.6));
      x = nx;
    }
    g.lineTo(w + 10, baseY + 400); g.closePath(); fill(g, color);
  };
  // silhouettes d'immeubles / cristaux, très atténuées pour ne pas gêner la lecture des monstres
  let x = -10;
  const baseY = groundY - 120;
  g.globalAlpha = 0.32;
  while (x < w + 10) {
    const bw = 34 + rnd() * 50, bh = 90 + rnd() * 260;
    const col = th.city[Math.floor(rnd() * th.city.length)];
    rrect(g, x, baseY - bh, bw, bh + 200, 8); fill(g, mix(col, '#0b0a2a', th.cityDark));
    g.fillStyle = th.cityDark > 0 ? col : 'rgba(255,255,255,0.7)';
    for (let wy = baseY - bh + 14; wy < baseY - 10; wy += 22) for (let wx = x + 8; wx < x + bw - 10; wx += 14) if (rnd() > 0.4) g.fillRect(wx, wy, 6, 9);
    x += bw + rnd() * 12;
  }
  g.globalAlpha = 0.55; hills(groundY - 60, th.hill[0], 70, 170);
  g.globalAlpha = 0.8; hills(groundY - 10, th.hill[1], 50, 140);
  g.globalAlpha = 1;
  // voile pour garder un fond calme derrière la grille
  const veil = g.createLinearGradient(0, 0, 0, groundY);
  veil.addColorStop(0, 'rgba(0,0,0,0.2)'); veil.addColorStop(0.6, 'rgba(0,0,0,0.067)'); veil.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = veil; g.fillRect(0, 0, w, groundY);
  // sol (zone de Layjou)
  g.fillStyle = lin(g, 0, groundY, 0, h, th.ground[0], th.ground[1]); g.fillRect(0, groundY, w, h - groundY);
  for (let i = 0; i < 9; i++) {
    const yy = groundY + 18 + i * 26;
    g.globalAlpha = 0.5;
    g.beginPath(); g.moveTo(0, yy); g.lineTo(w, yy); stroke(g, rgba(th.line, 0.18 - i * 0.015), 2);
  }
  g.globalAlpha = 1;
  return cv;
}

/* ---------------------------------- icônes ---------------------------------- */
/** Pièce d'or frappée d'un cœur (dessin 40 × 40). */
export function drawCoin(g, size) {
  g.save(); g.scale(size / 40, size / 40);
  circle(g, 20, 22, 17); fill(g, '#e09a10');
  circle(g, 20, 19, 17); fill(g, lin(g, 0, 2, 0, 36, '#fff0a6', '#ffc531'));
  circle(g, 20, 19, 12); stroke(g, '#e6a417', 2.4);
  heartPath(g, 20, 20, 6.5); fill(g, '#e6a417');
  g.globalAlpha = 0.7; ell(g, 13, 11, 4, 2.5, -0.6); fill(g, '#fff');
  g.restore();
}

/** Crédit : gemme-cœur rose (dessin 40 × 40). */
export function drawGem(g, size) {
  g.save(); g.scale(size / 40, size / 40);
  g.beginPath(); g.moveTo(20, 37); g.lineTo(3, 15); g.lineTo(10, 5); g.lineTo(30, 5); g.lineTo(37, 15); g.closePath();
  fill(g, lin(g, 0, 5, 0, 37, '#ffb3d9', '#e0267a')); stroke(g, '#b0145c', 2);
  g.beginPath(); g.moveTo(3, 15); g.lineTo(37, 15); g.moveTo(14, 5); g.lineTo(11, 15); g.lineTo(20, 37); g.lineTo(29, 15); g.lineTo(26, 5);
  g.globalAlpha = 0.6; stroke(g, '#fff', 1.6);
  g.globalAlpha = 0.8; g.beginPath(); g.moveTo(12, 8); g.lineTo(17, 8); g.lineTo(14, 13); g.closePath(); fill(g, '#fff');
  g.restore();
}

/** Image PNG (data URL) d'une icône, pour l'interface HTML. */
const iconCache = {};
export function iconUrl(kind, size = 40) {
  const k = `${kind}:${size}`;
  if (iconCache[k]) return iconCache[k];
  const cv = document.createElement('canvas');
  cv.width = cv.height = size * 2;
  const g = cv.getContext('2d');
  g.scale(2, 2);
  (kind === 'gem' ? drawGem : drawCoin)(g, size);
  return (iconCache[k] = cv.toDataURL());
}
