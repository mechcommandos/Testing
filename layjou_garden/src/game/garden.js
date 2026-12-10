/* ------------------------------------------------------------------ *
 *  LayJou Garden — moteur de jeu (jardin « arcade-gestion »).
 *
 *  Layjou se déplace au joystick dans un jardin vu de dessus :
 *   cueillir les fleurs → (préparer des bouquets) → garnir l'étal →
 *   les clients achètent → ramasser les billets → marcher sur une dalle
 *   de paiement pour débloquer la suite (parterres, tables à bouquets,
 *   robots jardiniers, camion de commandes, fontaine finale).
 *  Les clients et les aides sont des robots dessinés comme Layjou
 *  (skins et accessoires de Layjou Battle).
 * ------------------------------------------------------------------ */
import { TAU, clamp, lerp, rand, pick } from '../core/util.js';
import { FLOWERS, SKINS, ACCESSORIES } from './data.js';
import { drawLayjou, drawLayjouHead, poseOf, heartPath } from './layjou.js';
import { Fx } from './fx.js';

export const W = 760, H = 1240;
const VIEW_W = 340;
const CELL = 34;

/* ------------------------------ emplacements ------------------------------ */
const PLOTS = [[200, 650], [560, 650], [200, 440], [560, 440], [200, 230], [560, 230]];
const TABLES = [[380, 800], [380, 330]];
const COUNTER = { x: 380, y: 990 };
const TRUCK = { x: 74, y: 860 };
const GATE = { x: 380, y: H + 30 };
const FOUNTAIN = { x: 380, y: 120 };
const WORKSHOP = { x: 680, y: 930 };

const fmtCash = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : String(Math.floor(n)));

/** Plan de déblocage d'un niveau : chaque dalle coûte un peu plus que la précédente. */
export function stagePlan(stage, mode) {
  const num = stage ? stage.num : 5, world = stage ? stage.world : 0, idx = stage ? stage.index : 10;
  const pm = 1 + 0.3 * idx;
  const P = [];
  const add = (kind, ref, price) => P.push({ kind, ref, price: Math.round((price * pm) / 5) * 5 });
  add('plot', 1, 25);
  add('table', 0, 60);
  add('helper', 0, 110);
  if (num >= 2 || world > 0 || mode === 'arena') add('truck', 0, 170);
  add('plot', 2, 220);
  if (num >= 2 || mode === 'arena') add('helper', 1, 300);
  add('plot', 3, 380);
  if (num >= 3 || mode === 'arena') { add('table', 1, 460); add('plot', 4, 540); }
  if (num >= 5 || mode === 'arena') { add('helper', 2, 640); add('plot', 5, 740); }
  if (mode === 'arena') for (let k = 0; k < 40; k++) add('statue', k, 900 * Math.pow(1.22, k));
  else add('fountain', 0, (420 + 110 * num) * (stage && stage.boss ? 1.3 : 1));
  return P;
}

export class GardenGame {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{mode:'stage'|'arena', stage:object, stats:object, loadout:object, diff:object, hud:object, saved?:object,
   *          sfx:Function, buzz:Function, tr:Function, onEvent:Function, onEnd:Function, onSave:Function, onTruckTimeout:Function}} o
   */
  constructor(canvas, o) {
    this.cv = canvas; this.ctx = canvas.getContext('2d'); this.o = o;
    this.fx = new Fx(); this.t = 0; this.paused = false; this.over = false;
    this.mode = o.mode; this.stage = o.stage;
    const st = o.stats;
    this.stats = st;
    this.priceMul = (1 + 0.3 * (this.stage ? this.stage.index : 8)) * st.sellMul * (o.diff.income || 1);
    this.flowerTypes = this.stage ? this.stage.flowers : ['tulip', 'rose', 'hydrangea', 'sunflower'];
    // joueur
    this.p = { x: COUNTER.x, y: COUNTER.y - 120, vx: 0, vy: 0, face: 1, stack: [], step: 0, swing: 0, moving: false };
    this.cap = st.cap; this.speed = 150 * st.speed;
    this.stick = null;
    // économie de la partie
    this.cash = 0; this.earned = 0; this.boostT = 0; this.boostCd = 0;
    this.served = 0; this.harvested = 0; this.bouquets = 0; this.trucks = 0; this.treasures = 0; this.unlocks = 0;
    // monde
    this.plots = []; this.tables = []; this.helpers = []; this.customers = []; this.cashPiles = [{ x: COUNTER.x + 120, y: COUNTER.y + 6, n: 0 }];
    this.shelf = {}; this.truck = null; this.truckOn = false; this.truckCd = 12; this.treasure = null; this.treasureCd = 40;
    this.fountain = false; this.statues = [];
    this.spawnCd = 1.5; this.idleT = 0;
    this.plan = stagePlan(this.stage, this.mode);
    this.bought = 0; this.padFill = 0;
    this.addPlot(0);
    // reprise d'une partie sauvegardée
    if (o.saved) { for (let i = 0; i < o.saved.bought; i++) this.applyPad(this.plan[i], true); this.bought = o.saved.bought; this.cash = o.saved.cash || 0; this.t = o.saved.t || 0; }
    this.decor = this.makeDecor();
    this.resize(); this._resize = () => this.resize(); window.addEventListener('resize', this._resize);
    this.last = performance.now(); this._f = (n) => this.frame(n); this.raf = requestAnimationFrame(this._f);
    this.saveT = 8;
  }

  /* ------------------------------- outils ------------------------------- */
  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.cv.clientWidth || window.innerWidth, h = this.cv.clientHeight || window.innerHeight;
    this.w = w; this.h = h; this.dpr = dpr; this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.zoom = Math.min(w / VIEW_W, h / 560);
  }
  price(kind) { const f = FLOWERS[kind.split(':')[1]]; const base = f ? f.price : 3; return Math.round(base * (kind.startsWith('bouquet') ? 3.6 : 1) * this.priceMul); }
  frame(now) {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame(this._f);
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    if (!this.paused) this.update(dt);
    this.render();
  }
  pause() { this.paused = true; }
  resume() { this.paused = false; this.last = performance.now(); }
  destroy() { this.destroyed = true; cancelAnimationFrame(this.raf); window.removeEventListener('resize', this._resize); }
  input(cmd, arg) { if (cmd === 'stick') this.stick = arg; }

  /* ------------------------------ entités ------------------------------ */
  addPlot(i) {
    const [x, y] = PLOTS[i], type = this.flowerTypes[i % this.flowerTypes.length];
    const cells = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) cells.push({ x: x - 2 * CELL + c * CELL, y: y - CELL + r * CELL, g: rand(0.6, 1), cut: 0 });
    this.plots.push({ i, x, y, type, cells, pop: 1 });
  }
  addTable(i) { const [x, y] = TABLES[i]; this.tables.push({ i, x, y, inp: [], out: 0, kind: null, work: 0, pop: 1 }); }
  addHelper(i) {
    const sk = ['menthe', 'citron', 'fraise'][i % 3];
    this.helpers.push({ x: COUNTER.x - 60 + i * 40, y: COUNTER.y - 80, stack: [], state: 'go', target: null, step: 0, face: 1, skin: sk, acc: 'cap', speed: 95 * (this.stats.helperSpeed || 1) });
  }
  applyPad(pad, silent = false) {
    if (pad.kind === 'plot') this.addPlot(pad.ref);
    else if (pad.kind === 'table') this.addTable(pad.ref);
    else if (pad.kind === 'helper') this.addHelper(pad.ref);
    else if (pad.kind === 'truck') { this.truckOn = true; this.truckCd = silent ? 15 : 6; }
    else if (pad.kind === 'fountain') this.fountain = true;
    else if (pad.kind === 'statue') this.statues.push(pad.ref);
  }
  padPos(pad) {
    switch (pad.kind) {
      case 'plot': return { x: PLOTS[pad.ref][0], y: PLOTS[pad.ref][1] };
      case 'table': return { x: TABLES[pad.ref][0], y: TABLES[pad.ref][1] };
      case 'helper': return [{ x: 180, y: 905 }, { x: 580, y: 905 }, { x: 380, y: 560 }][pad.ref % 3];
      case 'truck': return { x: TRUCK.x + 50, y: TRUCK.y };
      case 'fountain': return FOUNTAIN;
      default: { const k = pad.ref % 6; return { x: 120 + (k % 3) * 260, y: 120 + Math.floor(k / 3) * 60 }; }
    }
  }
  /** Les 2 prochaines dalles visibles (concentration sur l'objectif suivant). */
  visiblePads() { return this.plan.slice(this.bought, this.bought + 1); }

  /* ------------------------------- boucle ------------------------------- */
  update(dt) {
    this.t += dt; this.fx.update(dt);
    if (this.over) return;
    this.boostT = Math.max(0, this.boostT - dt); this.boostCd = Math.max(0, this.boostCd - dt);
    this.movePlayer(dt);
    this.updatePlots(dt);
    this.playerActions(dt);
    this.updateTables(dt);
    this.updateHelpers(dt);
    this.updateCustomers(dt);
    this.updateTruck(dt);
    this.updateTreasure(dt);
    this.updatePads(dt);
    this.idleT += dt;
    this.hudT = (this.hudT || 0) - dt;
    if (this.hudT <= 0) { this.hudT = 0.12; this.pushHud(); }
    this.saveT -= dt;
    if (this.saveT <= 0) { this.saveT = 8; this.save(); }
  }

  save() { if (this.mode === 'stage' && !this.over) this.o.onSave({ bought: this.bought, cash: Math.floor(this.cash), t: this.t, helpers: this.helpers.length, at: Date.now() }); }

  movePlayer(dt) {
    const p = this.p, s = this.stick;
    let mx = 0, my = 0;
    if (s) { const d = Math.hypot(s.x, s.y); if (d > 0.12) { const k = Math.min(1, d); mx = (s.x / d) * k; my = (s.y / d) * k; } }
    const sp = this.speed * (this.boostT > 0 ? 1.15 : 1);
    p.vx = lerp(p.vx, mx * sp, Math.min(1, dt * 12)); p.vy = lerp(p.vy, my * sp, Math.min(1, dt * 12));
    p.x = clamp(p.x + p.vx * dt, 40, W - 40); p.y = clamp(p.y + p.vy * dt, 70, H - 60);
    // obstacles : étal, tables, camion, fontaine
    for (const ob of this.obstacles()) {
      const dx = p.x - ob.x, dy = p.y - ob.y;
      if (Math.abs(dx) < ob.w / 2 + 16 && Math.abs(dy) < ob.h / 2 + 16) {
        const ox = ob.w / 2 + 16 - Math.abs(dx), oy = ob.h / 2 + 16 - Math.abs(dy);
        if (ox < oy) p.x += Math.sign(dx || 1) * ox; else p.y += Math.sign(dy || 1) * oy;
      }
    }
    p.moving = Math.hypot(p.vx, p.vy) > 20;
    if (p.moving) { p.step += dt * 2.6 * (Math.hypot(p.vx, p.vy) / 150); if (Math.abs(p.vx) > 8) p.face = p.vx > 0 ? 1 : -1; }
    p.swing = Math.max(0, p.swing - dt * 3);
  }
  obstacles() {
    const out = [{ x: COUNTER.x, y: COUNTER.y, w: 180, h: 46 }];
    for (const tb of this.tables) out.push({ x: tb.x, y: tb.y, w: 90, h: 40 });
    if (this.fountain) out.push({ x: FOUNTAIN.x, y: FOUNTAIN.y, w: 110, h: 70 });
    return out;
  }

  updatePlots(dt) {
    const grow = 0.16 * this.stats.grow;
    for (const pl of this.plots) { pl.pop = Math.max(0, pl.pop - dt * 2); for (const c of pl.cells) { c.cut = Math.max(0, c.cut - dt * 3); if (c.g < 1) c.g = Math.min(1, c.g + grow * dt); } }
  }

  /** Cueillir, déposer, vendre, ramasser : tout se fait en passant à côté. */
  playerActions(dt) {
    const p = this.p;
    this.actT = (this.actT || 0) - dt;
    // billets
    for (const pile of this.cashPiles) {
      if (pile.n > 0 && Math.hypot(p.x - pile.x, p.y - pile.y) < 60) {
        const take = Math.max(1, Math.ceil(pile.n * Math.min(1, dt * 6)));
        pile.n -= take; this.cash += take; this.earned += take; this.idleT = 0;
        if (Math.random() < 0.5) this.fx.burst(pile.x, pile.y - 10, ['#5bd16a', '#b9f5a0'], 1, 140, 'shard', 5);
        this.o.sfx('coin');
      }
    }
    if (this.actT > 0) return;
    // cueillette
    if (p.stack.length < this.cap) {
      for (const pl of this.plots) {
        if (Math.abs(p.x - pl.x) > 2.8 * CELL || Math.abs(p.y - pl.y) > 1.9 * CELL) continue;
        let best = null, bd = 52 * 52;
        for (const c of pl.cells) { if (c.g < 1) continue; const d = (c.x - p.x) ** 2 + (c.y - p.y) ** 2; if (d < bd) { bd = d; best = c; } }
        if (best) {
          best.g = 0; best.cut = 1; p.stack.push('flower:' + pl.type); p.swing = 1; this.harvested++; this.actT = 0.12; this.idleT = 0;
          this.fx.burst(best.x, best.y - 8, [FLOWERS[pl.type].petal, '#7cd36a'], 5, 120, 'shard', 4); this.o.sfx('swing'); this.o.onEvent('harvest');
          return;
        }
      }
    }
    // tables à bouquets : dépôt de fleurs (entrée à gauche), reprise des bouquets (sortie à droite)
    for (const tb of this.tables) {
      const near = Math.hypot(p.x - tb.x, p.y - (tb.y - 40)) < 80 || Math.hypot(p.x - tb.x, p.y - (tb.y + 40)) < 80;
      if (!near) continue;
      const i = p.stack.findIndex((k) => k.startsWith('flower:') && (!tb.kind || k === 'flower:' + tb.kind) && tb.inp.length < 12);
      if (i >= 0) { const k = p.stack.splice(i, 1)[0]; tb.kind = k.split(':')[1]; tb.inp.push(k); this.actT = 0.1; this.o.sfx('tick'); return; }
      if (tb.out > 0 && p.stack.length < this.cap) { tb.out--; p.stack.push('bouquet:' + tb.kind); this.actT = 0.12; this.o.sfx('pop'); if (tb.out === 0 && tb.inp.length === 0) tb.kind = null; return; }
    }
    // camion
    if (this.truck && this.truck.state === 'wait' && Math.hypot(p.x - (TRUCK.x + 60), p.y - TRUCK.y) < 90) {
      const need = this.truck.order.find((o) => o.got < o.n && p.stack.includes(o.kind));
      if (need) { p.stack.splice(p.stack.indexOf(need.kind), 1); need.got++; this.actT = 0.1; this.o.sfx('tick'); this.checkTruck(); return; }
    }
    // étal
    if (Math.hypot(p.x - COUNTER.x, p.y - (COUNTER.y - 46)) < 110 && p.stack.length) {
      const k = p.stack.pop(); this.shelf[k] = (this.shelf[k] || 0) + 1; this.actT = 0.09; this.o.sfx('tick'); this.idleT = 0;
    }
  }

  updateTables(dt) {
    for (const tb of this.tables) {
      tb.pop = Math.max(0, tb.pop - dt * 2);
      if (tb.inp.length >= 3 && tb.out < 8) {
        tb.work += dt;
        if (tb.work >= 1.1) { tb.work = 0; tb.inp.splice(0, 3); tb.out++; this.bouquets++; this.o.onEvent('bouquet'); this.fx.burst(tb.x + 30, tb.y - 20, ['#ff9cc4', '#fff'], 6, 100); }
      } else tb.work = 0;
    }
  }

  updateHelpers(dt) {
    for (const h of this.helpers) {
      h.step += dt * 2.4;
      let tx = h.x, ty = h.y;
      if (h.state === 'go') {
        // cherche un parterre mûr
        let best = null, bd = Infinity;
        for (const pl of this.plots) { const ripe = pl.cells.filter((c) => c.g >= 1).length; if (ripe < 3) continue; const d = Math.hypot(pl.x - h.x, pl.y - h.y); if (d < bd) { bd = d; best = pl; } }
        if (best) { h.target = best; h.state = 'toPlot'; }
      }
      if (h.state === 'toPlot') {
        tx = h.target.x; ty = h.target.y + CELL * 1.4;
        if (Math.hypot(tx - h.x, ty - h.y) < 30) {
          h.cutT = (h.cutT || 0) - dt;
          if (h.cutT <= 0) {
            const c = h.target.cells.find((q) => q.g >= 1);
            if (c && h.stack.length < 4) { c.g = 0; c.cut = 1; h.stack.push('flower:' + h.target.type); h.cutT = 0.35; h.swing = 1; this.harvested++; }
            else h.state = h.stack.length ? 'deliver' : 'go';
          }
        }
      }
      if (h.state === 'deliver') {
        const tb = this.tables.find((q) => !q.kind || q.kind === h.stack[0].split(':')[1]);
        const dest = tb ? { x: tb.x, y: tb.y - 46 } : { x: COUNTER.x, y: COUNTER.y - 50 };
        tx = dest.x; ty = dest.y;
        if (Math.hypot(tx - h.x, ty - h.y) < 34) {
          while (h.stack.length) { const k = h.stack.pop(); if (tb && tb.inp.length < 12) { tb.kind = k.split(':')[1]; tb.inp.push(k); } else this.shelf[k] = (this.shelf[k] || 0) + 1; }
          h.state = 'go';
        }
      }
      const dx = tx - h.x, dy = ty - h.y, d = Math.hypot(dx, dy);
      h.moving = d > 4;
      if (h.moving) { const v = Math.min(d, h.speed * dt * (this.boostT > 0 ? 1.4 : 1)); h.x += (dx / d) * v; h.y += (dy / d) * v; if (Math.abs(dx) > 3) h.face = dx > 0 ? 1 : -1; }
      h.swing = Math.max(0, (h.swing || 0) - dt * 3);
    }
  }

  /* ------------------------------- clients ------------------------------- */
  updateCustomers(dt) {
    const stocked = Object.keys(this.shelf).filter((k) => this.shelf[k] > 0);
    this.spawnCd -= dt;
    const maxQ = 5 + Math.floor(this.bought / 2);
    const rate = Math.max(0.55, 2.6 - 0.2 * this.bought) / (this.boostT > 0 ? 1.6 : 1);
    if (this.spawnCd <= 0 && this.customers.length < maxQ) {
      this.spawnCd = rate * rand(0.7, 1.3);
      const sk = pick(SKINS.filter((s) => s.id !== 'champion')), acc = Math.random() < 0.6 ? pick(ACCESSORIES).id : 'none';
      this.customers.push({ x: GATE.x + rand(-40, 40), y: GATE.y, state: 'in', want: null, wait: 0, step: rand(3), face: 1, skin: sk.id, acc, mood: null, moodT: 0, slot: -1 });
    }
    // file d'attente devant l'étal
    let slot = 0;
    for (const c of this.customers) {
      c.step += dt * 2.4; c.moodT = Math.max(0, c.moodT - dt);
      let tx = c.x, ty = c.y;
      if (c.state === 'in' || c.state === 'queue') {
        c.slot = slot++;
        tx = COUNTER.x + (c.slot % 2 ? 44 : -44) * Math.ceil(c.slot / 2) * 0.9; ty = COUNTER.y + 70 + Math.floor(c.slot / 2) * 14;
        if (c.slot === 0) { tx = COUNTER.x; ty = COUNTER.y + 62; }
        if (Math.hypot(tx - c.x, ty - c.y) < 6) c.state = 'queue';
        if (c.state === 'queue' && c.slot === 0) {
          if (!c.want) c.want = stocked.length ? pick(stocked) : 'flower:' + this.plots[0].type;
          if (this.shelf[c.want] > 0) {
            // plus le jardin est beau, plus les clients achètent (1 à 3 articles)
            const n = Math.min(this.shelf[c.want], 1 + Math.floor(this.bought / 3), 3);
            this.shelf[c.want] -= n; c.state = 'out'; c.carry = c.want; c.mood = 'love'; c.moodT = 1.4;
            const pay = Math.round(n * this.price(c.want) * (this.boostT > 0 ? 2 : 1) * (this.idleT > 60 ? 1.3 : 1));
            this.cashPiles[0].n += pay; this.served++; this.o.onEvent('sell');
            this.fx.text(COUNTER.x + 120, COUNTER.y - 20, '+' + pay, '#5bd16a', 20, 0.9); this.o.sfx('coin');
          } else {
            c.wait += dt;
            if (stocked.length && c.wait > 2 && !this.shelf[c.want]) { c.want = pick(stocked); }
            if (c.wait > 14) { c.state = 'out'; c.mood = 'sad'; c.moodT = 1.4; }
          }
        }
      }
      if (c.state === 'out') { tx = c.x < COUNTER.x ? -40 : W + 40; ty = H - 40; if (c.x < -30 || c.x > W + 30) c.gone = true; }
      const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
      c.moving = d > 4;
      if (c.moving) { const v = Math.min(d, 115 * dt); c.x += (dx / d) * v; c.y += (dy / d) * v; if (Math.abs(dx) > 2) c.face = dx > 0 ? 1 : -1; }
    }
    this.customers = this.customers.filter((c) => !c.gone);
  }

  /* ------------------------------- camion ------------------------------- */
  updateTruck(dt) {
    if (!this.truckOn) return;
    const tr = this.truck;
    if (!tr) {
      this.truckCd -= dt;
      if (this.truckCd <= 0) {
        const kinds = [...new Set(this.plots.map((p) => p.type))];
        const order = [];
        const n1 = 4 + Math.floor((this.stage ? this.stage.index : 8) / 4) + this.plots.length;
        order.push({ kind: 'flower:' + pick(kinds), n: n1, got: 0 });
        if (this.tables.length) order.push({ kind: 'bouquet:' + pick(kinds), n: 2 + this.tables.length * 2, got: 0 });
        this.truck = { x: -160, state: 'in', order, time: 60 + 10 * order.length, max: 60 + 10 * order.length, extended: 0 };
        this.o.sfx('go');
      }
      return;
    }
    if (tr.state === 'in') { tr.x = lerp(tr.x, TRUCK.x, Math.min(1, dt * 3)); if (Math.abs(tr.x - TRUCK.x) < 2) tr.state = 'wait'; }
    else if (tr.state === 'wait') {
      tr.time -= dt;
      if (tr.time <= 0) {
        this.pause(); tr.time = 0;
        this.o.onTruckTimeout((extra) => { tr.time = extra; tr.extended++; this.resume(); }, () => { tr.state = 'out'; this.resume(); this.o.sfx('error'); });
      }
    } else if (tr.state === 'out') { tr.x -= dt * 260; if (tr.x < -220) { this.truck = null; this.truckCd = rand(25, 40); } }
  }
  checkTruck() {
    const tr = this.truck;
    if (!tr.order.every((o) => o.got >= o.n)) return;
    tr.state = 'out'; this.trucks++;
    const reward = Math.round(tr.order.reduce((s, o) => s + this.price(o.kind) * o.n, 0) * 1.6);
    this.cashPiles[0].n += reward;
    this.fx.text(TRUCK.x + 60, TRUCK.y - 70, '+' + reward, '#5bd16a', 30, 1.4); this.fx.ring(TRUCK.x + 60, TRUCK.y, '#ffd24a', 10, 120, 0.5, 8);
    this.o.sfx('win'); this.o.buzz('medium'); this.o.onEvent('truck');
    this.treasureCd = Math.min(this.treasureCd, 1); // un trésor apparaît en récompense
  }

  /* ------------------------------- trésors ------------------------------- */
  updateTreasure(dt) {
    if (!this.treasure) {
      this.treasureCd -= dt;
      if (this.treasureCd <= 0) { this.treasure = { x: rand(90, W - 90), y: rand(160, H - 300), t: 0 }; this.treasureCd = rand(70, 110); }
      return;
    }
    const tz = this.treasure; tz.t += dt;
    if (Math.hypot(this.p.x - tz.x, this.p.y - tz.y) < 46) {
      this.treasure = null; this.treasures++;
      const r = this.o.onTreasure ? this.o.onTreasure() : null;
      this.fx.burst(tz.x, tz.y, ['#ffd24a', '#fff3a6', '#ff5c9d'], 22, 260); this.fx.ring(tz.x, tz.y, '#ffd24a', 8, 90, 0.4, 8);
      if (r) this.fx.text(tz.x, tz.y - 40, r, '#ffd24a', 24, 1.4);
      this.o.sfx('chest'); this.o.onEvent('treasure');
    }
  }

  /* --------------------------- dalles de paiement --------------------------- */
  updatePads(dt) {
    const pad = this.plan[this.bought];
    if (!pad) return;
    const pos = this.padPos(pad);
    if (Math.hypot(this.p.x - pos.x, this.p.y - pos.y) < 48 && this.cash > 0) {
      const rate = Math.max(pad.price * 1.2, 30) * dt;
      const put = Math.min(this.cash, rate, pad.price - this.padFill);
      this.cash -= put; this.padFill += put; this.idleT = 0;
      if (Math.random() < 0.5) this.o.sfx('tick');
      if (this.padFill >= pad.price - 0.01) this.buyPad(pad, pos);
    }
  }
  buyPad(pad, pos) {
    this.padFill = 0; this.bought++; this.unlocks++;
    this.applyPad(pad);
    this.fx.ring(pos.x, pos.y, '#ffffff', 10, 140, 0.5, 10); this.fx.burst(pos.x, pos.y, ['#ffd24a', '#8be33a', '#ff5c9d', '#39e4ff'], 26, 320);
    this.fx.quake(4); this.o.sfx('buy'); this.o.buzz('medium'); this.o.onEvent('unlock');
    this.save();
    if (pad.kind === 'fountain') { this.over = true; this.celebrate = 0; setTimeout(() => this.finish(true), 2600); this.o.sfx('win'); }
  }
  finish(win) {
    if (this.ended) return; this.ended = true; this.over = true;
    const par = 240 + 70 * (this.stage ? this.stage.num : 3);
    this.o.onEnd({
      win, time: this.t, hpPct: clamp(par / Math.max(1, this.t) * 0.7), revives: 0, enemyHpPct: 1 - this.bought / this.plan.length,
      waves: this.mode === 'arena' ? this.bought : 0, cash: this.earned, served: this.served, harvested: this.harvested, bouquets: this.bouquets,
      trucks: this.trucks, treasures: this.treasures, unlocks: this.unlocks, stars: this.t <= par ? 3 : this.t <= par * 1.5 ? 2 : 1,
    });
  }
  quit() { this.finish(this.mode === 'arena' && this.bought > 0); }

  /** Vidéo « coup de pouce » : double les gains et accélère tout pendant 90 s. */
  boost() { this.boostT = 90; this.boostCd = 150; this.fx.ring(this.p.x, this.p.y, '#ffd24a', 10, 160, 0.6, 10); this.o.sfx('ult'); }
  /** Cash instantané (vidéo quand le joueur est bloqué). */
  gift(n) { this.cashPiles[0].n += n; this.fx.text(this.cashPiles[0].x, this.cashPiles[0].y - 30, '+' + n, '#5bd16a', 28, 1.4); this.o.sfx('coin'); }
  nextPadPrice() { const pad = this.plan[this.bought]; return pad ? pad.price - this.padFill : 0; }

  pushHud() {
    const pad = this.plan[this.bought];
    this.o.hud.cash(Math.floor(this.cash));
    this.o.hud.progress(this.mode === 'arena' ? null : this.bought / this.plan.length, this.bought, this.plan.length);
    this.o.hud.stack(this.p.stack.length, this.cap);
    this.o.hud.boost(this.boostT, this.boostCd, pad && this.cash + this.cashPiles[0].n < pad.price - this.padFill && this.idleT > 25);
    this.o.hud.truck(this.truck && this.truck.state === 'wait' ? this.truck : null);
  }

  /* -------------------------------- rendu -------------------------------- */
  makeDecor() {
    const out = [];
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      out.push({ k: 'tree', x: side > 0 ? rand(W - 30, W + 30) : rand(-30, 30), y: rand(80, H - 60), r: rand(34, 50), c: pick(['#4fb35a', '#5cc46a', '#3fa35a']) });
    }
    for (let i = 0; i < 9; i++) out.push({ k: 'tree', x: rand(0, W), y: rand(-40, 20), r: rand(40, 56), c: '#46a858' });
    for (let i = 0; i < 40; i++) out.push({ k: 'tuft', x: rand(20, W - 20), y: rand(60, H - 20), c: pick(['#ffffff', '#ffd24a', '#ff9cc4']) });
    return out;
  }

  render() {
    const ctx = this.ctx, w = this.w, h = this.h, z = this.zoom, p = this.p;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#3f9a4f'; ctx.fillRect(0, 0, w, h);
    const sh = this.fx.shake;
    this.camX = lerp(this.camX ?? p.x, clamp(p.x, w / 2 / z - 40, W - w / 2 / z + 40), 0.12);
    this.camY = lerp(this.camY ?? p.y, clamp(p.y - 30, h / 2 / z - 60, H - h / 2 / z + 40), 0.12);
    ctx.save();
    ctx.translate(w / 2 + rand(-sh, sh) * 0.4, h / 2 + rand(-sh, sh) * 0.4); ctx.scale(z, z); ctx.translate(-this.camX, -this.camY);
    this.drawGround(ctx);
    for (const d of this.decor) if (d.k === 'tuft') this.drawTuft(ctx, d);
    // dalle de paiement suivante
    const pad = this.plan[this.bought];
    if (pad && !this.over) this.drawPad(ctx, pad, this.padPos(pad));
    for (const pl of this.plots) this.drawPlot(ctx, pl);
    // objets triés par profondeur
    const things = [];
    things.push({ y: COUNTER.y, f: () => this.drawCounter(ctx) });
    for (const tb of this.tables) things.push({ y: tb.y, f: () => this.drawTable(ctx, tb) });
    for (const pile of this.cashPiles) things.push({ y: pile.y, f: () => this.drawCash(ctx, pile.x, pile.y, pile.n) });
    if (this.truck) things.push({ y: TRUCK.y + 30, f: () => this.drawTruck(ctx, this.truck) });
    if (this.fountain) things.push({ y: FOUNTAIN.y, f: () => this.drawFountain(ctx) });
    for (const k of this.statues) { const pos = this.padPos({ kind: 'statue', ref: k }); things.push({ y: pos.y, f: () => this.drawStatue(ctx, pos.x, pos.y, k) }); }
    if (this.treasure) things.push({ y: this.treasure.y, f: () => this.drawChest(ctx, this.treasure) });
    for (const c of this.customers) things.push({ y: c.y, f: () => this.drawBot(ctx, c, 0.2) });
    for (const hh of this.helpers) things.push({ y: hh.y, f: () => this.drawBot(ctx, hh, 0.21, true) });
    things.push({ y: p.y, f: () => this.drawPlayer(ctx) });
    for (const d of this.decor) if (d.k === 'tree') things.push({ y: d.y, f: () => this.drawTree(ctx, d) });
    things.sort((a, b) => a.y - b.y).forEach((o) => o.f());
    this.fx.draw(ctx);
    this.fx.drawTexts(ctx); // chiffres de dégâts, gains
    ctx.restore();
    if (this.fx.flash > 0) { ctx.fillStyle = this.fx.flashColor; ctx.globalAlpha = this.fx.flash * 0.4; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; }
    if (this.boostT > 0) { ctx.strokeStyle = `rgba(255,210,74,${0.35 + 0.15 * Math.sin(this.t * 6)})`; ctx.lineWidth = 10; ctx.strokeRect(5, 5, w - 10, h - 10); }
    this.drawGuide(ctx);
  }

  /** Flèche d'aide vers la prochaine action utile (dalle payable, billets, étal…). */
  drawGuide(ctx) {
    if (this.over) return;
    const p = this.p, pad = this.plan[this.bought];
    let target = null;
    const cashWaiting = this.cashPiles[0].n;
    if (pad && this.cash >= Math.min(pad.price - this.padFill, 20)) target = this.padPos(pad);
    else if (cashWaiting >= 15) target = this.cashPiles[0];
    else if (p.stack.length >= this.cap || (p.stack.length > 0 && this.idleT > 6)) target = this.truck && this.truck.state === 'wait' ? { x: TRUCK.x + 60, y: TRUCK.y } : { x: COUNTER.x, y: COUNTER.y - 60 };
    else if (this.t < 40 || this.idleT > 8) { const pl = this.plots.find((q) => q.cells.some((c) => c.g >= 1)); if (pl) target = pl; }
    if (!target) return;
    const z = this.zoom, sx = (target.x - this.camX) * z + this.w / 2, sy = (target.y - this.camY) * z + this.h / 2;
    const onScreen = sx > 30 && sy > 120 && sx < this.w - 30 && sy < this.h - 140;
    ctx.save();
    if (onScreen) {
      const b = Math.sin(this.t * 6) * 6;
      ctx.translate(sx, sy - 54 * z + b); ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2f7a3c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-14, -22); ctx.lineTo(14, -22); ctx.lineTo(14, -4); ctx.lineTo(24, -4); ctx.lineTo(0, 18); ctx.lineTo(-24, -4); ctx.lineTo(-14, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      const a = Math.atan2(sy - this.h / 2, sx - this.w / 2), R = Math.min(this.w, this.h) * 0.36;
      ctx.translate(this.w / 2 + Math.cos(a) * R, this.h / 2 + Math.sin(a) * R); ctx.rotate(a);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2f7a3c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-10, -16); ctx.lineTo(-4, 0); ctx.lineTo(-10, 16); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  drawGround(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#7fd46e'); g.addColorStop(1, '#5fbf62');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // bandes de tonte
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; for (let x = 0; x < W; x += 80) ctx.fillRect(x, 0, 40, H);
    // allée pavée : portail → étal → jardins
    ctx.fillStyle = '#e9d6b4';
    ctx.beginPath(); ctx.roundRect(COUNTER.x - 70, COUNTER.y + 20, 140, H - COUNTER.y, 20); ctx.fill();
    ctx.beginPath(); ctx.roundRect(COUNTER.x - 46, 140, 92, COUNTER.y - 120, 24); ctx.fill();
    ctx.beginPath(); ctx.roundRect(60, 840, W - 120, 60, 26); ctx.fill();
    ctx.strokeStyle = 'rgba(160,120,70,0.25)'; ctx.lineWidth = 2;
    for (let y = 160; y < H; y += 26) { ctx.beginPath(); ctx.moveTo(COUNTER.x - 40, y); ctx.lineTo(COUNTER.x + 40, y); ctx.stroke(); }
    // haie du pourtour
    ctx.fillStyle = '#3c9b4c';
    for (let y = 40; y < H; y += 34) { ctx.beginPath(); ctx.arc(14, y, 26, 0, TAU); ctx.arc(W - 14, y, 26, 0, TAU); ctx.fill(); }
    for (let x = 0; x < W; x += 34) { ctx.beginPath(); ctx.arc(x, 30, 26, 0, TAU); ctx.fill(); }
  }
  drawTuft(ctx, d) { ctx.fillStyle = d.c; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(d.x + k * 5 - 5, d.y - (k % 2) * 3, 2.4, 0, TAU); ctx.fill(); } }
  drawTree(ctx, d) {
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.ellipse(d.x, d.y + d.r * 0.55, d.r, d.r * 0.32, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a5a2e'; ctx.fillRect(d.x - 5, d.y, 10, d.r * 0.5);
    const g = ctx.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.6, 4, d.x, d.y - d.r * 0.3, d.r * 1.1); g.addColorStop(0, '#9be86f'); g.addColorStop(1, d.c);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(d.x, d.y - d.r * 0.35, d.r * 0.75, 0, TAU); ctx.arc(d.x - d.r * 0.45, d.y - d.r * 0.1, d.r * 0.5, 0, TAU); ctx.arc(d.x + d.r * 0.45, d.y - d.r * 0.1, d.r * 0.5, 0, TAU); ctx.fill();
  }

  drawFlower(ctx, x, y, type, g, cut) {
    const f = FLOWERS[type], s = 0.35 + 0.65 * g;
    if (g < 0.3) { ctx.fillStyle = '#4caf50'; ctx.beginPath(); ctx.ellipse(x - 3, y, 4 * s + 1, 2 * s + 1, -0.6, 0, TAU); ctx.ellipse(x + 3, y, 4 * s + 1, 2 * s + 1, 0.6, 0, TAU); ctx.fill(); return; }
    ctx.strokeStyle = '#3f9a3f'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x, y - 14 * s); ctx.stroke();
    ctx.fillStyle = '#5cc45a'; ctx.beginPath(); ctx.ellipse(x - 4, y - 4 * s, 5, 2.2, -0.6, 0, TAU); ctx.fill();
    const hy = y - 16 * s, r = 7 * s * (1 + 0.15 * cut);
    if (type === 'tulip') { ctx.fillStyle = f.petal; ctx.beginPath(); ctx.moveTo(x - r, hy - r * 0.2); ctx.lineTo(x - r * 0.5, hy - r * 1.2); ctx.lineTo(x, hy - r * 0.6); ctx.lineTo(x + r * 0.5, hy - r * 1.2); ctx.lineTo(x + r, hy - r * 0.2); ctx.quadraticCurveTo(x, hy + r * 1.1, x - r, hy - r * 0.2); ctx.fill(); }
    else if (type === 'sunflower') { ctx.fillStyle = f.petal; for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * r * 0.8, hy + Math.sin(a) * r * 0.8, r * 0.5, r * 0.25, a, 0, TAU); ctx.fill(); } ctx.fillStyle = '#7a4a1e'; ctx.beginPath(); ctx.arc(x, hy, r * 0.5, 0, TAU); ctx.fill(); }
    else if (type === 'lavender') { ctx.fillStyle = f.petal; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(x + (k % 2 ? 2 : -2), hy - k * r * 0.35 + r, r * 0.35, r * 0.28, 0, 0, TAU); ctx.fill(); } }
    else if (type === 'hydrangea') { for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; ctx.fillStyle = k % 2 ? f.petal : f.petal2; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.55, hy + Math.sin(a) * r * 0.5, r * 0.45, 0, TAU); ctx.fill(); } }
    else { ctx.fillStyle = f.petal; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU - Math.PI / 2; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.55, hy + Math.sin(a) * r * 0.55, r * 0.55, 0, TAU); ctx.fill(); } ctx.fillStyle = f.petal2; ctx.beginPath(); ctx.arc(x, hy, r * 0.4, 0, TAU); ctx.fill(); }
    if (g >= 1) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(x - r * 0.3, hy - r * 0.4, r * 0.18, 0, TAU); ctx.fill(); }
  }

  drawPlot(ctx, pl) {
    const s = 1 + 0.25 * Math.sin(pl.pop * Math.PI) * (pl.pop > 0 ? 1 : 0);
    ctx.save(); ctx.translate(pl.x, pl.y); ctx.scale(s, s); ctx.translate(-pl.x, -pl.y);
    ctx.fillStyle = '#7a4a28'; ctx.beginPath(); ctx.roundRect(pl.x - 2.9 * CELL, pl.y - 1.9 * CELL, 5.8 * CELL, 3.6 * CELL, 14); ctx.fill();
    ctx.fillStyle = '#9a6236'; ctx.beginPath(); ctx.roundRect(pl.x - 2.75 * CELL, pl.y - 1.78 * CELL, 5.5 * CELL, 3.3 * CELL, 12); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let r = 0; r < 3; r++) { ctx.beginPath(); ctx.roundRect(pl.x - 2.6 * CELL, pl.y - CELL + r * CELL + 6, 5.2 * CELL, 6, 3); ctx.fill(); }
    for (const c of pl.cells) this.drawFlower(ctx, c.x, c.y + 8, pl.type, c.g, c.cut);
    ctx.restore();
  }

  itemIcon(ctx, kind, x, y, s = 1) {
    const [k, type] = kind.split(':'), f = FLOWERS[type];
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (k === 'bouquet') {
      ctx.fillStyle = '#fff4e0'; ctx.beginPath(); ctx.moveTo(-10, -2); ctx.lineTo(10, -2); ctx.lineTo(3, 14); ctx.lineTo(-3, 14); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ff5c9d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-5, 6); ctx.lineTo(5, 6); ctx.stroke();
      for (const [dx, dy] of [[-6, -6], [6, -6], [0, -10], [-2, -3], [3, -2]]) { ctx.fillStyle = f.petal; ctx.beginPath(); ctx.arc(dx, dy, 5, 0, TAU); ctx.fill(); }
      ctx.fillStyle = f.petal2; ctx.beginPath(); ctx.arc(0, -6, 2.4, 0, TAU); ctx.fill();
    } else {
      ctx.strokeStyle = '#3f9a3f'; ctx.lineWidth = 2.5; for (const dx of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(dx * 0.5, 12); ctx.lineTo(dx, -4); ctx.stroke(); }
      for (const dx of [-5, 0, 5]) { ctx.fillStyle = f.petal; ctx.beginPath(); ctx.arc(dx, -6 - (dx === 0 ? 3 : 0), 4.5, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }

  drawCounter(ctx) {
    const { x, y } = COUNTER;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(x, y + 26, 110, 16, 0, 0, TAU); ctx.fill();
    // comptoir en bois
    ctx.fillStyle = '#b06c38'; ctx.beginPath(); ctx.roundRect(x - 95, y - 10, 190, 34, 8); ctx.fill();
    ctx.fillStyle = '#d68b4e'; ctx.beginPath(); ctx.roundRect(x - 95, y - 22, 190, 18, 8); ctx.fill();
    // auvent rayé
    for (let k = 0; k < 8; k++) { ctx.fillStyle = k % 2 ? '#ffffff' : '#ff5c9d'; ctx.beginPath(); ctx.moveTo(x - 100 + k * 25, y - 70); ctx.lineTo(x - 75 + k * 25, y - 70); ctx.lineTo(x - 75 + k * 25, y - 54); ctx.quadraticCurveTo(x - 87 + k * 25, y - 44, x - 100 + k * 25, y - 54); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#8a4f22'; ctx.fillRect(x - 98, y - 70, 6, 52); ctx.fillRect(x + 92, y - 70, 6, 52);
    // marchandise exposée
    let i = 0;
    for (const [k, n] of Object.entries(this.shelf)) for (let j = 0; j < Math.min(n, 6); j++) { this.itemIcon(ctx, k, x - 80 + (i % 12) * 14, y - 22 - Math.floor(i / 12) * 8, 0.75); i++; }
    // caisse
    ctx.fillStyle = '#39405a'; ctx.beginPath(); ctx.roundRect(x + 52, y - 40, 34, 22, 5); ctx.fill(); ctx.fillStyle = '#8be33a'; ctx.fillRect(x + 57, y - 36, 24, 8);
    // enseigne
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x - 44, y - 98, 88, 24, 12); ctx.fill();
    ctx.fillStyle = '#ff5c9d'; heartPath(ctx, x - 30, y - 86, 6); ctx.fill();
    ctx.fillStyle = '#2f7a3c'; ctx.font = '700 13px "Fredoka Variable", system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(this.o.tr('g_shop'), x + 6, y - 86);
  }

  drawTable(ctx, tb) {
    const s = 1 + 0.25 * Math.sin(tb.pop * Math.PI);
    ctx.save(); ctx.translate(tb.x, tb.y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 20, 52, 10, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c98a52'; ctx.beginPath(); ctx.roundRect(-48, -18, 96, 30, 8); ctx.fill(); ctx.fillStyle = '#e8a96a'; ctx.beginPath(); ctx.roundRect(-48, -24, 96, 14, 7); ctx.fill();
    ctx.fillStyle = '#ff9cc4'; ctx.fillRect(-4, -24, 8, 36);
    // fleurs à travailler (gauche) et bouquets prêts (droite)
    tb.inp.slice(0, 9).forEach((k, i) => this.itemIcon(ctx, k, -38 + (i % 3) * 9, -26 - Math.floor(i / 3) * 6, 0.6));
    for (let i = 0; i < tb.out; i++) this.itemIcon(ctx, 'bouquet:' + tb.kind, 18 + (i % 3) * 10, -28 - Math.floor(i / 3) * 9, 0.7);
    if (tb.inp.length >= 3) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -48, 10, -Math.PI / 2, -Math.PI / 2 + (tb.work / 1.1) * TAU); ctx.stroke(); }
    ctx.restore();
  }

  drawCash(ctx, x, y, n) {
    if (n <= 0) return;
    const bricks = Math.min(24, Math.ceil(n / Math.max(1, 4 * this.priceMul)));
    for (let i = 0; i < bricks; i++) {
      const bx = x - 16 + (i % 3) * 14, by = y - Math.floor(i / 3) * 6 - (Math.floor(i / 3) % 2) * 2;
      ctx.fillStyle = '#2f9a48'; ctx.beginPath(); ctx.roundRect(bx - 7, by - 4, 18, 9, 2); ctx.fill();
      ctx.fillStyle = '#66d47a'; ctx.beginPath(); ctx.roundRect(bx - 7, by - 6, 18, 8, 2); ctx.fill();
      ctx.fillStyle = '#2f9a48'; ctx.beginPath(); ctx.arc(bx + 2, by - 2, 2, 0, TAU); ctx.fill();
    }
  }

  drawPad(ctx, pad, pos) {
    const k = this.padFill / pad.price, pulse = 1 + 0.04 * Math.sin(this.t * 5);
    ctx.save(); ctx.translate(pos.x, pos.y); ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.roundRect(-46, -30, 92, 60, 16); ctx.fill();
    ctx.setLineDash([10, 7]); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]);
    if (k > 0) { ctx.fillStyle = 'rgba(139,227,58,0.55)'; ctx.beginPath(); ctx.roundRect(-46, 30 - 60 * k, 92, 60 * k, 16); ctx.fill(); }
    // icône de ce qui sera débloqué
    this.padIcon(ctx, pad, 0, -9);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2f7a3c'; ctx.lineWidth = 4; ctx.font = '700 16px "Fredoka Variable", system-ui';
    const txt = '$' + fmtCash(Math.ceil(pad.price - this.padFill)); ctx.strokeText(txt, 0, 14); ctx.fillText(txt, 0, 14);
    ctx.restore();
  }

  padIcon(ctx, pad, x, y) {
    ctx.save(); ctx.translate(x, y);
    if (pad.kind === 'plot') { const type = this.flowerTypes[pad.ref % this.flowerTypes.length]; this.drawFlower(ctx, -8, 10, type, 1, 0); this.drawFlower(ctx, 8, 10, type, 1, 0); }
    else if (pad.kind === 'table') this.itemIcon(ctx, 'bouquet:' + this.flowerTypes[0], 0, 0, 1.1);
    else if (pad.kind === 'helper') drawLayjouHead(ctx, 0, 0, 0.2, { skin: 'menthe', accessory: 'cap', t: this.t, pose: { eyes: 'happy', mouth: 'smile' } });
    else if (pad.kind === 'truck') { ctx.fillStyle = '#ffc531'; ctx.beginPath(); ctx.roundRect(-16, -8, 22, 14, 3); ctx.fill(); ctx.fillStyle = '#f0a30a'; ctx.beginPath(); ctx.roundRect(5, -4, 11, 10, 3); ctx.fill(); ctx.fillStyle = '#2b2440'; ctx.beginPath(); ctx.arc(-9, 7, 4, 0, TAU); ctx.arc(10, 7, 4, 0, TAU); ctx.fill(); }
    else { ctx.fillStyle = '#8fd8ff'; ctx.beginPath(); ctx.ellipse(0, 6, 16, 6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff5c9d'; heartPath(ctx, 0, -6, 8); ctx.fill(); }
    ctx.restore();
  }

  drawTruck(ctx, tr) {
    const x = tr.x, y = TRUCK.y;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(10, 46, 70, 14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffc531'; ctx.beginPath(); ctx.roundRect(-50, -30, 100, 60, 12); ctx.fill();
    ctx.fillStyle = '#ffdf7a'; ctx.beginPath(); ctx.roundRect(-50, -30, 100, 14, 8); ctx.fill();
    ctx.fillStyle = '#f0a30a'; ctx.beginPath(); ctx.roundRect(40, -16, 34, 46, 10); ctx.fill();
    ctx.fillStyle = '#bfe9ff'; ctx.beginPath(); ctx.roundRect(48, -10, 20, 16, 4); ctx.fill();
    ctx.fillStyle = '#2b2440'; for (const wx of [-30, 52]) { ctx.beginPath(); ctx.arc(wx, 32, 12, 0, TAU); ctx.fill(); ctx.fillStyle = '#c9cfe0'; ctx.beginPath(); ctx.arc(wx, 32, 5, 0, TAU); ctx.fill(); ctx.fillStyle = '#2b2440'; }
    // chargement visible
    let i = 0; for (const o of tr.order) for (let j = 0; j < o.got; j++) { this.itemIcon(ctx, o.kind, -40 + (i % 7) * 12, -30 - Math.floor(i / 7) * 8, 0.65); i++; }
    if (tr.state === 'wait') {
      // bulle de commande + minuteur
      ctx.translate(0, -84);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-58, -26, 116, 52, 14); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, 26); ctx.lineTo(8, 26); ctx.lineTo(0, 36); ctx.fill();
      tr.order.forEach((o, k) => {
        const ox = -30 + k * 54; this.itemIcon(ctx, o.kind, ox - 8, -2, 0.9);
        ctx.fillStyle = o.got >= o.n ? '#2f9a48' : '#2b2440'; ctx.font = '700 13px "Fredoka Variable", system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(`${o.got}/${o.n}`, ox + 4, 2);
      });
      const k = clamp(tr.time / tr.max);
      ctx.strokeStyle = k < 0.25 ? '#ff4f6b' : '#8be33a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(52, -24, 11, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke();
    }
    ctx.restore();
  }

  drawFountain(ctx) {
    const { x, y } = FOUNTAIN;
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(x, y + 30, 70, 18, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d8dde8'; ctx.beginPath(); ctx.ellipse(x, y + 10, 64, 26, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6fd0ff'; ctx.beginPath(); ctx.ellipse(x, y + 6, 54, 19, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c6ccd9'; ctx.fillRect(x - 7, y - 40, 14, 44); ctx.beginPath(); ctx.ellipse(x, y - 40, 24, 9, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(200,240,255,0.9)'; ctx.lineWidth = 3;
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + this.t; ctx.beginPath(); ctx.moveTo(x, y - 46); ctx.quadraticCurveTo(x + Math.cos(a) * 30, y - 70, x + Math.cos(a) * 40, y + Math.sin(a) * 10); ctx.stroke(); }
    ctx.fillStyle = '#ff5c9d'; heartPath(ctx, x, y - 58 + Math.sin(this.t * 3) * 3, 9); ctx.fill();
  }
  drawStatue(ctx, x, y, k) {
    ctx.fillStyle = '#d8dde8'; ctx.beginPath(); ctx.roundRect(x - 18, y - 6, 36, 20, 4); ctx.fill();
    ctx.fillStyle = ['#ffd24a', '#ff9cc4', '#8fd8ff', '#c58cff'][k % 4]; heartPath(ctx, x, y - 22, 14); ctx.fill();
  }
  drawChest(ctx, tz) {
    const b = Math.sin(tz.t * 4) * 4;
    ctx.save(); ctx.translate(tz.x, tz.y + b);
    ctx.fillStyle = 'rgba(255,230,120,0.35)'; ctx.beginPath(); ctx.arc(0, 0, 34 + Math.sin(tz.t * 6) * 4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e0861a'; ctx.beginPath(); ctx.roundRect(-18, -4, 36, 22, 4); ctx.fill();
    ctx.fillStyle = '#ffb21f'; ctx.beginPath(); ctx.moveTo(-18, -2); ctx.quadraticCurveTo(-18, -20, 0, -20); ctx.quadraticCurveTo(18, -20, 18, -2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe27a'; ctx.fillRect(-18, -4, 36, 5); ctx.fillStyle = '#fff3c2'; ctx.fillRect(-4, -8, 8, 12);
    ctx.restore();
  }

  drawStack(ctx, stack, x, y, s) {
    stack.forEach((k, i) => this.itemIcon(ctx, k, x + Math.sin(this.t * 4 + i * 0.6) * i * 0.4, y - i * 9 * s, 0.95 * s));
  }

  drawBot(ctx, b, scale, helper = false) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 2, 20, 6, 0, 0, TAU); ctx.fill();
    const carrying = helper ? b.stack.length > 0 : !!b.carry;
    let pose;
    if (helper && b.swing > 0) pose = poseOf('harvest', this.t, 1 - b.swing);
    else pose = poseOf(carrying ? (b.moving ? 'carryWalk' : 'carry') : b.moving ? 'walk' : 'carry', this.t, b.step % 1);
    if (!carrying && !b.moving) { pose.hfy = -50; pose.hby = -50; pose.hfx = 30; pose.hbx = -28; }
    if (b.mood === 'love' && b.moodT > 0) { pose.eyes = 'happy'; pose.mouth = 'open'; }
    if (b.mood === 'sad' && b.moodT > 0) { pose.eyes = 'hurt'; pose.mouth = 'sad'; }
    drawLayjou(ctx, { x: b.x, y: b.y, scale, facing: b.face, pose, skin: b.skin, accessory: b.acc, weapon: helper && b.swing > 0 ? 'sickle' : null, t: this.t + b.x * 0.01 });
    if (helper && b.stack.length) this.drawStack(ctx, b.stack, b.x, b.y - 210 * scale, 0.8);
    if (!helper && b.carry) this.itemIcon(ctx, b.carry, b.x, b.y - 205 * scale, 0.9);
    // bulle de souhait / humeur
    if (!helper && b.state === 'queue' && b.slot === 0 && b.want) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(b.x + 10, b.y - 72, 30, 26, 10); ctx.fill(); this.itemIcon(ctx, b.want, b.x + 25, b.y - 58, 0.7);
    }
    if (b.moodT > 0) {
      const y = b.y - 66 - (1.4 - b.moodT) * 14; ctx.globalAlpha = clamp(b.moodT);
      if (b.mood === 'love') { ctx.fillStyle = '#ff4f8b'; heartPath(ctx, b.x, y, 9); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
      else { ctx.fillStyle = '#7fc8ff'; ctx.beginPath(); ctx.moveTo(b.x, y - 10); ctx.quadraticCurveTo(b.x + 8, y + 2, b.x, y + 6); ctx.quadraticCurveTo(b.x - 8, y + 2, b.x, y - 10); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
  }

  drawPlayer(ctx) {
    const p = this.p, carrying = p.stack.length > 0, sc = 0.3;
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 3, 28, 8, 0, 0, TAU); ctx.fill();
    if (this.boostT > 0) { ctx.fillStyle = 'rgba(255,210,74,0.25)'; ctx.beginPath(); ctx.arc(p.x, p.y - 30, 44, 0, TAU); ctx.fill(); }
    let pose;
    if (p.swing > 0 && !carrying) pose = poseOf('harvest', this.t, 1 - p.swing);
    else if (carrying) pose = poseOf(p.moving ? 'carryWalk' : 'carry', this.t, p.step % 1);
    else pose = p.moving ? poseOf('walk', this.t, p.step % 1) : poseOf('wave', this.t * 0.6, 0);
    if (this.over) pose = poseOf('victory', this.t, 0.5);
    const lo = this.o.loadout;
    drawLayjou(ctx, { x: p.x, y: p.y, scale: sc, facing: p.face, pose, skin: lo.skin, accessory: lo.accessory, weapon: p.swing > 0 && !carrying ? 'sickle' : null, t: this.t });
    if (carrying) this.drawStack(ctx, p.stack, p.x, p.y - 215 * sc, 1);
    if (p.stack.length >= this.cap) {
      ctx.fillStyle = '#ff4f6b'; ctx.beginPath(); ctx.roundRect(p.x - 20, p.y - 215 * sc - p.stack.length * 9 - 30, 40, 18, 9); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 11px "Fredoka Variable", system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('MAX', p.x, p.y - 215 * sc - p.stack.length * 9 - 21);
    }
  }
}

/** Vignette d'un niveau (carte, accueil) : un massif de la fleur du niveau. */
export function renderGardenThumb(canvas, st, { zoom = 1 } = {}) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), w = canvas.clientWidth || canvas.width, h = canvas.clientHeight || canvas.height;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  const fake = Object.create(GardenGame.prototype); fake.t = 1;
  const s = Math.min(w, h) / 70 * zoom;
  ctx.save(); ctx.translate(w / 2, h * 0.62); ctx.scale(s, s);
  ctx.fillStyle = '#9a6236'; ctx.beginPath(); ctx.ellipse(0, 8, 30, 10, 0, 0, TAU); ctx.fill();
  for (const [dx, dy] of [[-16, 4], [0, 8], [16, 4], [-8, -2], [8, -2]]) fake.drawFlower(ctx, dx, dy, st.flower || 'tulip', 1, 0);
  if (st.boss) { ctx.fillStyle = '#ffd24a'; heartPath(ctx, 22, -26, 7); ctx.fill(); }
  ctx.restore();
}
