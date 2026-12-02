/* Rendu du plateau (portage de lib/game/board_painter.dart) : décor, grille, monstres, objets, tirs, Layjou, balles, effets. */
import { S } from '../core/store.js';
import { clamp, easeOutBack, rgba, mix, TAU } from '../core/util.js';
import { W, H, COLS, ROWS, CELL, DANGER_Y } from './engine.js';
import { drawMonster } from './monsters.js';
import { monsterMeta } from '../data/catalog.js';
import { drawAccessory, drawCoinBag, drawHeartPick, drawPlusBall, drawBombCrate, heartPath, standScreen, faceScreen, rad } from './art.js';

const FONT = '"Fredoka", "Trebuchet MS", system-ui, sans-serif';
/** Animation d'attaque de chaque famille (types d'attaque des monstres de Layjou Battle). */
const ATTACK = { blob: 'shot', crab: 'pinch', wasp: 'shot', golem: 'slam', octo: 'volley', dragon: 'swipe' };
const tmp = document.createElement('canvas');
const tg = tmp.getContext('2d');

/** Dessine `draw` dans un calque puis le teinte (source-atop), pour les flashs de coup et la rougeur de Layjou. */
function tinted(g, bounds, color, alpha, draw) {
  const m = g.getTransform();
  const sx = Math.hypot(m.a, m.b);
  const w = Math.ceil(bounds.w * sx), h = Math.ceil(bounds.h * sx);
  if (w <= 0 || h <= 0) return;
  if (tmp.width < w) tmp.width = w;
  if (tmp.height < h) tmp.height = h;
  tg.setTransform(1, 0, 0, 1, 0, 0);
  tg.clearRect(0, 0, w, h);
  tg.setTransform(sx, 0, 0, sx, -bounds.x * sx, -bounds.y * sx);
  tg.globalCompositeOperation = 'source-over';
  draw(tg);
  tg.setTransform(1, 0, 0, 1, 0, 0);
  tg.globalCompositeOperation = 'source-atop';
  tg.fillStyle = rgba(color, alpha);
  tg.fillRect(0, 0, w, h);
  tg.globalCompositeOperation = 'source-over';
  g.drawImage(tmp, 0, 0, w, h, bounds.x, bounds.y, bounds.w, bounds.h);
}

function text(g, s, x, y, size, color, alpha = 1, scale = 1) {
  g.save();
  g.translate(x, y);
  if (scale !== 1) g.scale(scale, scale);
  g.globalAlpha = clamp(alpha, 0, 1);
  g.font = `700 ${size}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(26,18,64,0.8)';
  g.fillText(s, 0, 3);
  g.shadowColor = 'rgba(26,18,64,0.67)';
  g.shadowBlur = 4;
  g.fillStyle = color;
  g.fillText(s, 0, 0);
  g.restore();
}

const hpText = (hp) => {
  const v = Math.ceil(hp);
  if (v >= 1000000) return `${(v / 1000000).toFixed(1)}M`;
  if (v >= 10000) return `${Math.round(v / 1000)}k`;
  return `${v}`;
};

export class Board {
  constructor(engine, images) {
    this.e = engine;
    this.img = images; // { hero, side, back, faces: {}, antijou }
    this.backdrop = null;
    this.aim = null;
    this.expression = 'base';
    this.facing = 1;
    this.showcase = 0;
  }

  /** Repère : le plateau logique W × H centré dans le canevas (cw × ch, en pixels CSS). */
  layout(cw, ch) {
    const s = Math.min(cw / W, ch / H);
    return { s, ox: (cw - W * s) / 2, oy: (ch - H * s) / 2 };
  }

  render(g, cw, ch, dpr) {
    const e = this.e;
    const { s, ox, oy } = this.layout(cw, ch);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, cw, ch);
    g.save();
    g.translate(ox, oy);
    g.scale(s, s);
    g.beginPath(); g.rect(0, 0, W, H); g.clip();
    if (this.backdrop) g.drawImage(this.backdrop, 0, 0, W, H);
    this._grid(g);
    this._danger(g);
    for (const it of e.items) this._item(g, it);
    const order = [...e.mobs].sort((a, b) => a.row - b.row);
    for (const m of order) this._mob(g, m);
    for (const m of order) if (!m.dead) this._mobHud(g, m);
    this._shots(g);
    if (this.aim && e.phase === 'aim') this._aimGuide(g, this.aim);
    this._hero(g);
    this._balls(g);
    this._fx(g);
    g.restore();
  }

  _grid(g) {
    g.fillStyle = 'rgba(255,255,255,0.08)';
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { g.beginPath(); g.roundRect(c * CELL + 8, r * CELL + 8, CELL - 16, CELL - 16, 18); g.fill(); }
  }

  _danger(g) {
    const e = this.e;
    const hot = e.dangerLevel >= (ROWS - 1) / ROWS;
    const pulse = hot ? 0.5 + 0.5 * Math.sin(e.time * 8) : 0;
    g.save();
    g.setLineDash([22, 14]);
    g.lineCap = 'round';
    g.lineWidth = 5;
    g.strokeStyle = hot ? mix('#ffffff', '#ff3b5c', 0.6 + 0.4 * pulse) : 'rgba(255,255,255,0.6)';
    g.beginPath(); g.moveTo(10, DANGER_Y); g.lineTo(W - 10, DANGER_Y); g.stroke();
    g.restore();
    if (hot) {
      const gr = g.createLinearGradient(0, DANGER_Y - 140, 0, DANGER_Y);
      gr.addColorStop(0, 'rgba(255,59,92,0)'); gr.addColorStop(1, `rgba(255,59,92,${0.18 + 0.12 * pulse})`);
      g.fillStyle = gr; g.fillRect(0, DANGER_Y - 140, W, 140);
    }
  }

  _item(g, it) {
    const c = it.center;
    if (it.kind === 'coin') drawCoinBag(g, c.x, c.y, 30, it.t);
    else if (it.kind === 'heart') drawHeartPick(g, c.x, c.y, 30, it.t);
    else if (it.kind === 'plus') drawPlusBall(g, c.x, c.y, 30, it.t, S.ballDef.color);
    else drawBombCrate(g, c.x, c.y, 36, it.t);
  }

  _mob(g, m) {
    const e = this.e, r = m.rect;
    const deadFade = m.dead ? clamp(m.flash / 0.35, 0, 1) : 1;
    g.save();
    if (m.dead) {
      const k = 1 - deadFade;
      g.translate(r.cx, r.b); g.scale(1 + k * 0.4, 1 - k * 0.9); g.translate(-r.cx, -r.b);
    }
    // halo de lisibilité derrière chaque monstre (indispensable dans les mondes sombres)
    if (!m.dead) {
      const dark = e.world.id === 'glitch' || e.world.id === 'harbor';
      const gc = dark ? '#9fe8ff' : '#ffffff';
      g.beginPath(); g.arc(r.cx, r.cy, r.w * 0.56, 0, TAU);
      g.fillStyle = rad(g, r.cx, r.cy, 0, r.w * 0.6, rgba(gc, dark ? 0.34 : 0.22), rgba(gc, 0)); g.fill();
    }
    // ombre au sol
    g.beginPath(); g.ellipse(r.cx, r.b - 4, r.w * 0.35, r.h * 0.06, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fill();
    if (m.elite || m.boss || m.miniBoss) {
      const glow = m.boss ? '#ff2bd6' : m.miniBoss ? '#ffb13d' : '#ffd24a';
      g.beginPath(); g.arc(r.cx, r.cy, r.w * 0.55, 0, TAU);
      g.fillStyle = rad(g, r.cx, r.cy, 0, r.w * 0.6, rgba(glow, 0.35 + 0.1 * Math.sin(e.time * 4)), rgba(glow, 0)); g.fill();
    }
    const body = (ctx) => {
      if (m.kind === 'antijou') this._antijou(ctx, m, r);
      else {
        const meta = monsterMeta[m.kind];
        const sc = Math.min((r.w * 1.16) / meta.w, (r.h * 1.12) / meta.h);
        ctx.save();
        ctx.translate(r.cx + (m.flip ? -8 : 8) * sc, r.b - 4);
        ctx.scale(m.flip ? -sc : sc, sc);
        const atk = m.wind > 0 || m.strike > 0 ? ATTACK[m.kind] : null;
        drawMonster(ctx, m.kind, { x: 0, y: 0, scale: 1, pal: m.pal, t: e.time + m.phase, wind: m.wind, strike: m.strike, kind: atk, stun: m.frozen > 0, enraged: m.boss && m.hp < m.maxHp * 0.4, hurt: m.hurt });
        ctx.restore();
      }
      if (m.frozen > 0) this._ice(ctx, r);
      if (m.burn > 0) this._flames(ctx, r, m.phase);
    };
    if (m.flash > 0 || m.dead) {
      const big = m.boss || m.miniBoss;
      const a = m.dead ? 0.85 : clamp(m.flash / 0.12, 0, big ? 0.22 : 0.55);
      tinted(g, { x: r.l - 60, y: r.t - 90, w: r.w + 120, h: r.h + 150 }, '#ffffff', a, body);
    } else body(g);
    g.restore();
  }

  _antijou(g, m, r) {
    const im = this.img.antijou;
    g.beginPath(); g.arc(r.cx, r.cy, r.w * 0.5, 0, TAU);
    g.fillStyle = rad(g, r.cx, r.cy, 0, r.w * 0.55, 'rgba(255,43,214,0.4)', 'rgba(120,20,220,0)'); g.fill();
    if (im && im.complete && im.naturalWidth) {
      const h = r.h * 1.02, w = (h * im.naturalWidth) / im.naturalHeight;
      const bob = Math.sin(this.e.time * 2.2) * 6;
      g.drawImage(im, r.cx - w / 2, r.b - h + bob, w, h);
    }
    for (let i = 0; i < 6; i++) {
      const s = Math.floor(this.e.time * 9 + i * 7.3);
      const gx = r.l + ((s * 73 + i * 41) % Math.floor(r.w)), gy = r.t + ((s * 37 + i * 59) % Math.floor(r.h));
      g.fillStyle = i % 2 ? 'rgba(0,240,255,0.55)' : 'rgba(255,43,214,0.55)';
      g.fillRect(gx, gy, 20 + ((s * 13) % 40), 5);
    }
  }

  _ice(g, r) {
    g.beginPath(); g.roundRect(r.l + 4, r.t + 4, r.w - 8, r.h - 8, 18);
    g.fillStyle = 'rgba(153,230,255,0.33)'; g.fill();
    g.lineWidth = 4; g.strokeStyle = 'rgba(230,251,255,0.8)'; g.stroke();
    g.beginPath(); g.moveTo(r.l + 14, r.t + 30); g.lineTo(r.l + 30, r.t + 14); g.moveTo(r.l + 14, r.t + 48); g.lineTo(r.l + 46, r.t + 16);
    g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.stroke();
  }

  _flames(g, r, ph) {
    for (let i = 0; i < 3; i++) {
      const k = (this.e.time * 1.6 + i / 3 + ph) % 1;
      const x = r.l + r.w * (0.25 + 0.25 * i), y = r.b - 10 - k * r.h * 0.6, s = (1 - k) * 12 + 4;
      g.beginPath(); g.arc(x + Math.sin(this.e.time * 8 + i) * 4, y, s, 0, TAU);
      g.fillStyle = `rgba(255,${122 + Math.round(k * 100)},47,${0.85 * (1 - k)})`; g.fill();
    }
  }

  _mobHud(g, m) {
    const e = this.e, r = m.rect;
    if (!m.boss) {
      const w = Math.min(r.w * 0.78, 120), h = 20, x = r.cx - w / 2, y = r.b - 6 - h / 2;
      g.beginPath(); g.roundRect(x, y + 3, w, h, 10); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fill();
      g.beginPath(); g.roundRect(x, y, w, h, 10); g.fillStyle = 'rgba(26,18,64,0.9)'; g.fill();
      const k = clamp(m.hp / m.maxHp, 0, 1);
      if (k > 0) {
        g.beginPath(); g.roundRect(x + 2, y + 2, Math.max(4, (w - 4) * k), h - 4, 8);
        g.fillStyle = m.elite ? '#ffc531' : m.miniBoss ? '#ff9a3d' : '#ff4f6a'; g.fill();
      }
      text(g, hpText(m.hp), r.cx, y + h / 2 - 1, 17, '#ffffff');
    }
    if (m.willShoot && e.phase === 'aim') {
      const bob = Math.sin(e.time * 6) * 3, px = r.r - 14, py = r.t + 14 + bob;
      g.beginPath(); g.arc(px, py, 15, 0, TAU); g.fillStyle = '#ff3b5c'; g.fill();
      g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.stroke();
      text(g, '!', px, py - 1, 22, '#ffffff');
    }
    if (m.elite) {
      g.save(); g.translate(r.l + 18, r.t + 14); g.scale(0.36, 0.36);
      g.beginPath(); g.moveTo(-34, 14); g.lineTo(-40, -16); g.lineTo(-20, 0); g.lineTo(0, -24); g.lineTo(20, 0); g.lineTo(40, -16); g.lineTo(34, 14); g.closePath();
      g.fillStyle = '#ffc531'; g.fill(); g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#b06a00'; g.stroke();
      g.restore();
    }
  }

  _shots(g) {
    for (const s of this.e.shots) {
      const k = clamp(s.t / s.dur, 0, 1);
      const px = s.from.x + (s.to.x - s.from.x) * k, py = s.from.y + (s.to.y - s.from.y) * k - Math.sin(k * Math.PI) * 90;
      if (s.kind === 'dragon') {
        const dir = Math.sign(s.to.x - s.from.x);
        for (let i = 0; i < 4; i++) {
          g.beginPath(); g.arc(px - i * 6 * dir, py - i * 10, 18 - i * 3, 0, TAU);
          g.fillStyle = rgba(mix('#ffe14a', '#ff4f1f', i / 4), 0.9 - i * 0.18); g.fill();
        }
      } else if (s.kind === 'octo') {
        g.beginPath(); g.arc(px, py, 15, 0, TAU); g.fillStyle = s.color; g.fill();
        g.beginPath(); g.arc(px - 5, py - 5, 5, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.53)'; g.fill();
      } else {
        g.beginPath(); g.arc(px, py, 13, 0, TAU); g.fillStyle = rgba(s.color, 0.4); g.fill();
        g.beginPath(); g.arc(px, py, 8, 0, TAU); g.fillStyle = s.color; g.fill();
      }
      if (k < 1) { g.beginPath(); g.arc(px, py, 22, 0, TAU); g.fillStyle = rgba(s.color, 0.12); g.fill(); }
    }
  }

  _aimGuide(g, dir) {
    const e = this.e, pts = e.predict(dir), col = S.ballDef.color;
    let acc = 0, next = 0;
    const step = 26;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const seg = Math.hypot(b.x - a.x, b.y - a.y);
      while (next <= acc + seg) {
        const k = (next - acc) / Math.max(seg, 1e-3);
        const px = a.x + (b.x - a.x) * k, py = a.y + (b.y - a.y) * k;
        const fade = clamp(1 - next / 1400, 0.15, 1);
        const pulse = 1 + 0.25 * Math.sin(e.time * 10 - next / 40);
        g.beginPath(); g.arc(px, py, 6.5 * pulse, 0, TAU); g.fillStyle = `rgba(255,255,255,${0.9 * fade})`; g.fill();
        g.beginPath(); g.arc(px, py, 4 * pulse, 0, TAU); g.fillStyle = rgba(col, fade); g.fill();
        next += step;
      }
      acc += seg;
    }
    const end = pts[pts.length - 1];
    g.beginPath(); g.arc(end.x, end.y, e.ballR + 6, 0, TAU); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.stroke();
  }

  _hero(g) {
    const e = this.e, img = this.img;
    // demi-tour : face → profil → dos, avec un écrasement horizontal à chaque changement d'image
    const f = clamp(this.facing, 0, 1);
    const view = f < 0.35 ? 0 : f < 0.65 ? 1 : 2;
    const im = view === 0 ? img.hero : view === 1 ? img.side || img.hero : img.back || img.hero;
    const turning = f > 0.02 && f < 0.98;
    const squash = turning ? 0.55 + 0.45 * Math.min(1, Math.min(Math.abs(f - 0.35), Math.abs(f - 0.65)) * 7) : 1;
    const hop = turning ? Math.sin(f * Math.PI) * 18 : 0;
    const cheer = e.heroCheer > 0 ? Math.abs(Math.sin(e.time * 14)) * 14 * Math.min(1, e.heroCheer) : 0;
    const bob = Math.sin(e.time * 2.6) * 3 - cheer - hop;
    const shake = e.heroHurt > 0 ? Math.sin(e.time * 60) * 6 * e.heroHurt : 0;
    const h = 200;
    // pastille de lancement
    g.beginPath(); g.ellipse(W / 2, 1132, 85, 17, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fill();
    const padGlow = e.phase === 'aim' ? 0.5 + 0.5 * Math.sin(e.time * 4) : 0.2;
    g.beginPath(); g.ellipse(W / 2, 1128, 75, 13, 0, 0, TAU); g.fillStyle = rgba(S.skinDef.main, 0.35 + 0.25 * padGlow); g.fill();
    if (!im || !im.complete || !im.naturalWidth) return;
    const w = (h * im.naturalWidth) / im.naturalHeight;
    const dst = { x: W / 2 - w / 2 + shake, y: 1140 - h + bob, w, h };
    const cx = dst.x + w / 2, cy = dst.y + h / 2;
    if (e.shieldUp) {
      g.beginPath(); g.arc(cx, cy, 118, 0, TAU);
      g.fillStyle = rad(g, cx, cy, 0, 118, 'rgba(255,139,234,0)', 'rgba(255,139,234,0.33)'); g.fill();
      g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.67)'; g.stroke();
    }
    g.save();
    // vitrine de fin de partie : Layjou grandit (pied fixe) pour qu'on voie bien son visage
    const zoom = 1 + 0.55 * easeOutBack(clamp(this.showcase, 0, 1));
    g.translate(W / 2, 1140); g.scale(squash * zoom, zoom); g.translate(-W / 2, -1140);
    if (this.showcase > 0) {
      g.beginPath(); g.arc(cx, cy, 130, 0, TAU);
      g.fillStyle = rad(g, cx, cy, 0, 130, rgba(S.skinDef.main, 0.45 * this.showcase), 'rgba(255,255,255,0)'); g.fill();
    }
    const sb = { l: dst.x + standScreen.l * w, t: dst.y + standScreen.t * h, w: (standScreen.r - standScreen.l) * w, h: (standScreen.b - standScreen.t) * h };
    const drawBody = (ctx) => {
      ctx.drawImage(im, dst.x, dst.y, w, h);
      const acc = S.d.acc;
      if (view === 0) {
        // expression : l'écran-visage est remplacé par celui de l'expression courante
        const face = img.faces[this.expression];
        if (face && face.complete && face.naturalWidth && this.expression !== 'base') {
          const fw = face.naturalWidth, fh = face.naturalHeight;
          ctx.save();
          ctx.beginPath(); ctx.roundRect(sb.l + 1, sb.t + 1, sb.w - 2, sb.h - 2, [{ x: sb.w * 0.32, y: sb.h * 0.42 }]);
          ctx.clip();
          ctx.drawImage(face, faceScreen.l * fw, faceScreen.t * fh, (faceScreen.r - faceScreen.l) * fw, (faceScreen.b - faceScreen.t) * fh, sb.l, sb.t, sb.w, sb.h);
          ctx.restore();
        }
        drawAccessory(ctx, acc, sb, 0, e.time);
      } else if (view === 2 && ['crown', 'halo', 'horns', 'cap', 'headband'].includes(acc)) drawAccessory(ctx, acc, sb, 0, e.time);
      else if (view === 1 && acc === 'halo') drawAccessory(ctx, acc, sb, 0, e.time);
    };
    if (e.heroHurt > 0.2) tinted(g, { x: dst.x - 60, y: dst.y - 120, w: w + 120, h: h + 130 }, '#ff3c5a', 0.5 * e.heroHurt, drawBody);
    else drawBody(g);
    g.restore();
  }

  _balls(g) {
    const bd = S.ballDef;
    for (const b of this.e.balls) {
      for (let i = 0; i < b.trail.length; i++) {
        const k = (i + 1) / (b.trail.length + 1);
        g.beginPath(); g.arc(b.trail[i].x, b.trail[i].y, b.r * (0.35 + 0.5 * k), 0, TAU); g.fillStyle = rgba(bd.glow, 0.35 * k); g.fill();
      }
      g.beginPath(); g.arc(b.x, b.y, b.r * 1.7, 0, TAU); g.fillStyle = rgba(bd.color, 0.22); g.fill();
      const gr = g.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.35, 0, b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 1.3);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, bd.color); gr.addColorStop(1, mix(bd.color, '#000000', 0.25));
      g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fillStyle = gr; g.fill();
      if (bd.id === 'heart') { heartPath(g, b.x, b.y + 1, b.r * 0.42); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fill(); }
    }
  }

  _fx(g) {
    const e = this.e;
    for (const r of e.rings) {
      const k = 1 - r.life / 0.4;
      g.beginPath(); g.arc(r.x, r.y, r.radius * (0.3 + 0.7 * k), 0, TAU);
      g.lineWidth = 14 * (1 - k) + 2; g.strokeStyle = rgba(r.color, (1 - k) * 0.8); g.stroke();
    }
    for (const p of e.parts) {
      const k = clamp(p.life / p.max, 0, 1);
      if (p.spark) {
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        g.lineWidth = p.size * 0.6; g.lineCap = 'round'; g.strokeStyle = rgba(p.color, k); g.stroke();
      } else {
        g.beginPath(); g.arc(p.x, p.y, p.size * (0.4 + 0.6 * k), 0, TAU); g.fillStyle = rgba(p.color, k); g.fill();
      }
    }
    for (const z of e.zaps) {
      const k = z.life / 0.28;
      g.beginPath(); g.moveTo(z.pts[0].x, z.pts[0].y);
      for (const p of z.pts.slice(1)) g.lineTo(p.x, p.y);
      g.lineJoin = 'round';
      g.lineWidth = 12 * k; g.strokeStyle = rgba(z.color, 0.35 * k); g.stroke();
      g.lineWidth = 4; g.strokeStyle = `rgba(255,255,255,${k})`; g.stroke();
    }
    for (const tx of e.texts) {
      const k = tx.life / 0.9;
      const pop = k > 0.8 ? 1 + (k - 0.8) * 2.5 : 1;
      text(g, tx.text, tx.x, tx.y, tx.size, tx.color, Math.min(1, k * 2.5), pop);
    }
  }

  /** Point du canevas (pixels CSS) → repère logique du plateau. */
  toLogical(x, y, cw, ch) {
    const { s, ox, oy } = this.layout(cw, ch);
    return { x: (x - ox) / s, y: (y - oy) / s };
  }
}
