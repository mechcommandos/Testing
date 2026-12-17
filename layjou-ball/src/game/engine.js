/* ------------------------------------------------------------------------ *
 *  Moteur de LayJou Ball : grille de monstres, physique des balles,
 *  tours ennemis, compétences roguelite. Indépendant de l'affichage.
 *  (portage fidèle de lib/game/engine.dart)
 *
 *  Repère logique : 700 × 1150. Grille de 7 colonnes × 9 rangées (cellules
 *  de 100). Les monstres qui franchissent la ligne de danger (y = 900)
 *  attaquent Layjou, placé en bas au centre.
 * ------------------------------------------------------------------------ */
import { S } from '../core/store.js';
import { Flow } from '../core/retention.js';
import { clamp, shuffle } from '../core/util.js';
import { worlds, stagesPerWorld, monsterRoles, monsterPals, stageHp, stageDmg } from '../data/catalog.js';
import { skillDefs } from './skills.js';

export const COLS = 7, ROWS = 9, CELL = 100;
export const W = COLS * CELL, DANGER_Y = ROWS * CELL, H = 1150;
export const LAUNCH = { x: W / 2, y: 1000 };

const len = (x, y) => Math.hypot(x, y);
const sign = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);

class Mob {
  constructor(kind, pal, col, row, hp, dmg, o = {}) {
    this.kind = kind; this.pal = pal; this.role = monsterRoles[kind];
    this.col = col; this.size = o.size || this.role.size;
    this.hp = hp; this.maxHp = hp; this.dmg = dmg;
    this.boss = !!o.boss; this.miniBoss = !!o.miniBoss; this.elite = !!o.elite; this.name = o.name || null;
    this.row = row - 0.8; this.fromRow = row - 0.8; this.targetRow = row;
    this.turn = 0; this.frozen = 0; this.burn = 0; this.burnDmg = 0;
    this.hurt = 0; this.flash = 0; this.wind = 0; this.strike = 0;
    this.willShoot = false; this.dead = false;
    this.phase = o.phase || 0; this.flip = !!o.flip;
  }
  get rect() {
    const pad = 6;
    const x = this.col * CELL + pad, y = this.row * CELL + pad, w = this.size * CELL - pad * 2;
    return { l: x, t: y, r: x + w, b: y + w, w, h: w, cx: x + w / 2, cy: y + w / 2 };
  }
  get center() { const r = this.rect; return { x: r.cx, y: r.cy }; }
  occupies(c, r) { return c >= this.col && c < this.col + this.size && r >= this.targetRow && r < this.targetRow + this.size; }
}

class Item {
  constructor(kind, col, row) { this.kind = kind; this.col = col; this.row = row - 0.8; this.fromRow = row - 0.8; this.targetRow = row; this.taken = false; this.t = 0; }
  get center() { return { x: this.col * CELL + CELL / 2, y: this.row * CELL + CELL / 2 }; }
  get radius() { return this.kind === 'bomb' ? 34 : 26; }
}

export class Engine {
  /** stageIndex : 0…49, ou -1 pour l'Arène ; onEvent(ev, at, v) */
  constructor({ stageIndex, arena = false, onEvent = null }) {
    this.stageIndex = stageIndex; this.arena = arena; this.onEvent = onEvent || (() => {});
    this.diff = Flow.difficulty(stageIndex, arena);
    this.phase = 'intro'; this.time = 0; this.phaseT = 0;
    // héros
    this.hp = 100; this.maxHp = 100; this.shieldUp = false; this.shieldCd = 0; this.heroHurt = 0; this.heroCheer = 0;
    // partie
    this.mobs = []; this.items = []; this.balls = []; this.shots = []; this.parts = []; this.texts = []; this.zaps = []; this.rings = [];
    this.rowsTotal = 0; this.rowsSpawned = 0; this.turns = 0;
    // visée et volée
    this.lastDir = { x: 0, y: -1 }; this.toFire = 0; this.fireCd = 0; this.flyT = 0; this.speedMul = 1; this.volleyHits = 0; this.extraDirs = [];
    // roguelite
    this.runLevel = 1; this.runXp = 0; this.pendingLevels = 0; this.skills = {}; this.offer = []; this.rerolledThisOffer = false; this.bonusBalls = 0;
    // stats
    this.coinsPicked = 0; this.kills = 0; this.crits = 0; this.combos = 0; this.sideHits = 0; this.bossesBeaten = 0; this.revives = 0; this.skillsTaken = 0;
    this.rescuesLeft = 0; this.bossAlive = false; this.crabSeen = false; this.currentBoss = null;
    this._attackers = []; this._shotsFired = false;
    this._setup();
  }

  lv(s) { return this.skills[s] || 0; }
  get xpNeed() { return 4 + (this.runLevel - 1) * 3; }
  get ballCount() { return S.startBalls + this.lv('multi') + this.bonusBalls; }
  get ballR() { return 15 * S.ballDef.size * (1 + 0.25 * this.lv('giant')); }
  get ballSpeed() { return 1650 * (1 + 0.2 * this.lv('speed')); }
  emit(ev, at = null, v = 0) { this.onEvent(ev, at, v); }

  _setup() {
    if (this.arena) {
      this.worldIndex = Math.min(worlds.length - 1, Math.floor(S.d.stage / stagesPerWorld));
      this.stageInWorld = 0;
      this.isBossStage = this.isMiniBossStage = false;
    } else {
      this.worldIndex = Math.floor(this.stageIndex / stagesPerWorld);
      this.stageInWorld = this.stageIndex % stagesPerWorld;
      this.isBossStage = this.stageInWorld === stagesPerWorld - 1;
      this.isMiniBossStage = this.stageInWorld === 4;
    }
    this.world = worlds[this.worldIndex];
    this.maxHp = S.hpMax;
    this.hp = this.maxHp;
    this.rescuesLeft = this.diff.rescues;
    this.rowsTotal = this.arena ? 1 << 30 : 9 + Math.min(9, Math.floor(this.stageIndex / 3)) + (this.isBossStage || this.isMiniBossStage ? 2 : 0);
    // pré-remplit 3 rangées pour démarrer dans l'action
    for (let i = 0; i < 3; i++) {
      for (const m of this.mobs) m.targetRow++;
      for (const it of this.items) it.targetRow++;
      this._advanceSpawns();
    }
    for (const m of this.mobs) m.row = m.fromRow = m.targetRow - 3;
    for (const it of this.items) it.row = it.fromRow = it.targetRow - 3;
    this._planShooters();
  }

  /* --------------------------------- spawn --------------------------------- */
  _mobHp(rowIdx) {
    const gi = this.arena ? S.d.stage + Math.floor(rowIdx / 4) : this.stageIndex;
    return stageHp(gi) * this.diff.hp * (1 + (this.arena ? 0.02 : 0.03) * rowIdx);
  }
  _mobDmg(rowIdx) {
    const gi = this.arena ? S.d.stage + Math.floor(rowIdx / 4) : this.stageIndex;
    return stageDmg(gi) * this.diff.dmg * (1 + 0.01 * rowIdx);
  }

  _genRow(idx) {
    const last = !this.arena && idx === this.rowsTotal - 1;
    if (last && (this.isBossStage || this.isMiniBossStage)) {
      return { mobs: [], items: [], boss: this.isBossStage ? this.world.boss : this.world.miniBoss, miniBoss: this.isMiniBossStage };
    }
    // DDA : rangée de répit si Layjou est en danger
    const danger = this.hp < this.maxHp * 0.35 && this.mobs.some((m) => !m.dead && m.targetRow + m.size >= ROWS - 2);
    let density = 0.38 * Flow.tension(idx, this.arena ? 30 : this.rowsTotal) * this.diff.density;
    if (idx < 2 && this.stageIndex < 2 && !this.arena) density *= 0.8;
    const mercy = danger && this.rescuesLeft > 0;
    if (mercy) { this.rescuesLeft--; density *= 0.35; }
    const free = shuffle([...Array(COLS).keys()]);
    const used = new Set();
    const mobs = [], items = [];
    const count = clamp(Math.round(density * COLS + Math.random() * 1.2), 1, 6);
    // grand monstre (2×2) de temps en temps
    const bigs = this.world.roster.filter((s) => monsterRoles[s.kind].size === 2);
    if (bigs.length && idx > 1 && Math.random() < 0.22 * this.diff.density && !mercy) {
      const c = Math.floor(Math.random() * (COLS - 1));
      if (!this._blocked(c, 0, 2) && !this._blocked(c, 1, 2)) {
        mobs.push({ col: c, s: bigs[Math.floor(Math.random() * bigs.length)], size: 2, hpMul: 1, elite: false });
        used.add(c); used.add(c + 1);
      }
    }
    const smalls = this.world.roster.filter((s) => monsterRoles[s.kind].size === 1);
    for (const c of free) {
      if (mobs.length >= count) break;
      if (used.has(c) || this._blocked(c, 0, 1)) continue;
      const elite = idx > 3 && Math.random() < 0.06 + 0.01 * this.worldIndex;
      mobs.push({ col: c, s: smalls[Math.floor(Math.random() * smalls.length)], size: 1, hpMul: elite ? 2.6 : 1, elite });
      used.add(c);
    }
    // objets
    const emptyCols = free.filter((c) => !used.has(c) && !this._blocked(c, 0, 1));
    const maybe = (k, p) => { if (!emptyCols.length || Math.random() >= p) return; items.push({ col: emptyCols.pop(), kind: k }); };
    maybe('heart', mercy ? 1 : this.hp < this.maxHp * 0.5 ? 0.16 : 0.06);
    maybe('coin', 0.14);
    maybe('plus', idx > 0 && this.bonusBalls < 6 ? 0.07 : 0);
    maybe('bomb', idx > 2 ? 0.07 : 0);
    return { mobs, items, boss: null, miniBoss: false };
  }

  _blocked(c, r, size) {
    for (const m of this.mobs) {
      if (m.dead) continue;
      for (let dc = 0; dc < size; dc++) if (m.occupies(c + dc, r)) return true;
    }
    return this.items.some((i) => !i.taken && i.col >= c && i.col < c + size && i.targetRow === r);
  }

  /** Fait apparaître la prochaine rangée en haut (si la place est libre). */
  _advanceSpawns() {
    if (!this.arena && this.rowsSpawned >= this.rowsTotal) return;
    const spec = this._genRow(this.rowsSpawned);
    if (spec.boss) {
      const b = spec.boss;
      const size = spec.miniBoss ? 2 : 3;
      const col = Math.floor((COLS - size) / 2);
      for (let r = 0; r < size; r++) if (this._blocked(col, r, size)) return; // attend que la place se libère
      const mul = spec.miniBoss ? 10 : 22;
      const m = new Mob(b.kind, monsterPals[b.pal], col, 0, this._mobHp(this.rowsSpawned) * mul * monsterRoles[b.kind].hp, this._mobDmg(this.rowsSpawned) * (spec.miniBoss ? 1.6 : 2), {
        boss: !spec.miniBoss, miniBoss: spec.miniBoss, name: b.name, size, phase: Math.random() * 10,
      });
      this.mobs.push(m);
      this.currentBoss = m;
      this.bossAlive = true;
      this.rowsSpawned++;
      this.emit('wave', null, 2);
      return;
    }
    for (const { col, s, size, hpMul, elite } of spec.mobs) {
      const role = monsterRoles[s.kind];
      const hpv = this._mobHp(this.rowsSpawned) * role.hp * hpMul * (size === 2 ? 3.4 : 1);
      if (s.kind === 'crab') this.crabSeen = true;
      this.mobs.push(new Mob(s.kind, monsterPals[s.pal], col, 0, hpv, this._mobDmg(this.rowsSpawned) * role.dmg * (elite ? 1.4 : 1), {
        elite, size, phase: Math.random() * 10, flip: Math.random() < 0.5 && s.kind !== 'crab',
      }));
    }
    for (const { col, kind } of spec.items) this.items.push(new Item(kind, col, 0));
    this.rowsSpawned++;
  }

  /* --------------------------------- boucle --------------------------------- */
  update(dt) {
    dt = clamp(dt, 0, 1 / 20);
    this.time += dt;
    this.phaseT += dt;
    this._animate(dt);
    switch (this.phase) {
      case 'intro': this._settle(dt, 1.4); if (this.phaseT > 1.1) this._setPhase('aim'); break;
      case 'aim': this._settle(dt, 6); break;
      case 'fly': this._fly(dt); break;
      case 'enemy': this._enemy(dt); break;
      default:
    }
  }

  _setPhase(p) { this.phase = p; this.phaseT = 0; }

  _settle(dt, speed) {
    const k = Math.min(1, dt * speed);
    for (const m of this.mobs) m.row += (m.targetRow - m.row) * k;
    for (const i of this.items) i.row += (i.targetRow - i.row) * k;
  }

  _animate(dt) {
    this.heroHurt = Math.max(0, this.heroHurt - dt * 2.2);
    this.heroCheer = Math.max(0, this.heroCheer - dt * 1.2);
    for (const m of this.mobs) { m.hurt = Math.max(0, m.hurt - dt * 3); m.flash = Math.max(0, m.flash - dt * 6); }
    for (const i of this.items) i.t += dt;
    for (const p of this.parts) {
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 1 - dt * 2.5;
      p.vy = p.vy * (1 - dt * 2.5) + (p.spark ? 0 : 500 * dt);
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const tx of this.texts) { tx.life -= dt; tx.y -= 60 * dt; }
    this.texts = this.texts.filter((t) => t.life > 0);
    for (const z of this.zaps) z.life -= dt;
    this.zaps = this.zaps.filter((z) => z.life > 0);
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
    this.mobs = this.mobs.filter((m) => !(m.dead && m.flash <= 0));
    this.items = this.items.filter((i) => !i.taken);
  }

  /* ---------------------------------- tir ---------------------------------- */
  /** Direction de tir vers un point visé (repère logique), bornée vers le haut. */
  dirTo(target) {
    let dx = target.x - LAUNCH.x, dy = target.y - LAUNCH.y;
    const d = len(dx, dy);
    if (d < 20) return null;
    dx /= d; dy /= d;
    const minUp = 0.17; // ~10°
    if (dy > -minUp) {
      const sx = sign(dx) || 1;
      dx = sx * Math.sqrt(1 - minUp * minUp); dy = -minUp;
    }
    return { x: dx, y: dy };
  }

  fire(dir) {
    if (this.phase !== 'aim') return;
    this.lastDir = dir;
    this.toFire = this.ballCount;
    this.fireCd = 0; this.flyT = 0; this.speedMul = 1; this.volleyHits = 0;
    this.extraDirs = [];
    const fan = this.lv('fan');
    for (let k = 1; k <= fan; k++) {
      for (const s of [-1, 1]) {
        const a = Math.atan2(dir.y, dir.x) + s * 0.21 * k;
        let d = { x: Math.cos(a), y: Math.sin(a) };
        if (d.y > -0.17) d = { x: sign(d.x) * 0.985, y: -0.17 };
        this.extraDirs.push(d);
      }
    }
    this._setPhase('fly');
  }

  /** Accélère les balles en vol (bouton ⏩). */
  hurry() { if (this.phase === 'fly') this.speedMul = Math.max(this.speedMul, 2.6); }

  _newBall(dir) {
    const sp = this.ballSpeed;
    return { x: LAUNCH.x, y: LAUNCH.y, vx: dir.x * sp, vy: dir.y * sp, r: this.ballR, alive: true, wallBounces: 0, floorUsed: false, ignore: new Set(), trail: [] };
  }

  _fly(dt) {
    this._settle(dt, 6);
    this.flyT += dt;
    if (this.flyT > 3.5) this.speedMul = Math.max(this.speedMul, 1.8);
    if (this.flyT > 9) this.speedMul = Math.max(this.speedMul, 3);
    if (this.toFire > 0 || this.extraDirs.length) {
      this.fireCd -= dt;
      while (this.fireCd <= 0 && (this.toFire > 0 || this.extraDirs.length)) {
        if (this.toFire > 0) { this.balls.push(this._newBall(this.lastDir)); this.toFire--; }
        if (this.extraDirs.length && this.toFire % 2 === 0) this.balls.push(this._newBall(this.extraDirs.pop()));
        this.fireCd += 0.065;
        this.emit('shoot');
      }
    }
    const sim = dt * this.speedMul;
    for (const b of this.balls) if (b.alive) this._stepBall(b, sim);
    this.balls = this.balls.filter((b) => b.alive);
    for (const s of this.shots) s.t += dt;
    if (this.flyT > 40) { for (const b of this.balls) b.alive = false; this.balls = []; }
    if (this.toFire === 0 && !this.extraDirs.length && !this.balls.length) this._endVolley();
  }

  _stepBall(b, dt) {
    const dist = len(b.vx, b.vy) * dt;
    const steps = Math.max(1, Math.ceil(dist / (b.r * 0.55)));
    const h = dt / steps;
    for (let i = 0; i < steps && b.alive; i++) {
      b.x += b.vx * h; b.y += b.vy * h;
      // murs
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); b.wallBounces++; }
      else if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); b.wallBounces++; }
      if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); }
      // sol
      if (b.y > H - b.r) {
        if (this.lv('floor') > 0 && !b.floorUsed) {
          b.floorUsed = true; b.y = H - b.r; b.vy = -Math.abs(b.vy);
          this._sparks(b.x, b.y, '#1cc3d2', 6);
        } else { b.alive = false; return; }
      }
      // monstres
      for (const m of this.mobs) {
        if (m.dead) continue;
        const r = m.rect;
        const cx = clamp(b.x, r.l, r.r), cy = clamp(b.y, r.t, r.b);
        const dx = b.x - cx, dy = b.y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 >= b.r * b.r) { b.ignore.delete(m); continue; }
        if (b.ignore.has(m)) continue;
        let nx, ny;
        const d = Math.sqrt(d2);
        if (d > 1e-4) { nx = dx / d; ny = dy / d; }
        else {
          // centre de la balle dans le rectangle : sortie par la face la plus proche
          const l = b.x - r.l, rr = r.r - b.x, tt = b.y - r.t, bo = r.b - b.y;
          const mn = Math.min(l, rr, tt, bo);
          [nx, ny] = mn === l ? [-1, 0] : mn === rr ? [1, 0] : mn === tt ? [0, -1] : [0, 1];
        }
        const pierceChance = (S.ballDef.fx === 'pierce' ? S.ballDef.chance : 0) + [0, 0.15, 0.28, 0.4][this.lv('pierce')];
        const pierced = !m.boss && !m.miniBoss && Math.random() < pierceChance;
        this._hitMob(m, b, nx, ny);
        if (pierced) b.ignore.add(m);
        else {
          b.x = cx + nx * (b.r + 0.5); b.y = cy + ny * (b.r + 0.5);
          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) { b.vx -= nx * 2 * vn; b.vy -= ny * 2 * vn; }
        }
      }
      // objets
      for (const it of this.items) {
        if (it.taken) continue;
        const c = it.center;
        const dd = len(c.x - b.x, c.y - b.y);
        if (dd > it.radius + b.r) continue;
        if (it.kind === 'bomb') {
          const k = Math.max(1e-3, dd), nx = (b.x - c.x) / k, ny = (b.y - c.y) / k;
          b.x = c.x + nx * (it.radius + b.r + 0.5); b.y = c.y + ny * (it.radius + b.r + 0.5);
          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) { b.vx -= nx * 2 * vn; b.vy -= ny * 2 * vn; }
        }
        this._takeItem(it);
      }
      // anti-trajectoire horizontale infinie
      const sp = len(b.vx, b.vy);
      if (Math.abs(b.vy) < sp * 0.12) {
        const vy = (b.vy >= 0 ? 1 : -1) * sp * 0.12;
        b.vx = (sign(b.vx) || 1) * Math.sqrt(sp * sp - vy * vy);
        b.vy = vy;
      }
    }
    if (b.trail.length > 6) b.trail.shift();
    b.trail.push({ x: b.x, y: b.y });
  }

  _text(x, y, text, color, size) { this.texts.push({ x, y, text, color, size, life: 0.9 }); if (this.texts.length > 50) this.texts.shift(); }

  _takeItem(it) {
    it.taken = true;
    const c = it.center;
    switch (it.kind) {
      case 'coin': {
        const n = Math.round(6 + clamp(this.stageIndex, 0, 50) * 0.6 + Math.floor(Math.random() * 5));
        this.coinsPicked += n;
        this._text(c.x, c.y, `+${n}`, '#ffd24a', 30);
        this._sparks(c.x, c.y, '#ffd24a', 10);
        this.emit('coin', c);
        break;
      }
      case 'heart': this._heal(this.maxHp * 0.12, c); break;
      case 'plus':
        this.bonusBalls++;
        this._text(c.x, c.y, '+1 ●', '#ff5c9d', 32);
        this._sparks(c.x, c.y, '#ff5c9d', 12);
        this.emit('coin', c);
        break;
      case 'bomb': this._explode(c.x, c.y, 1.6 * CELL, this._baseDmg() * 3, '#ff9a3d'); break;
      default:
    }
  }

  _baseDmg() { return 10 * S.atkMul * S.ballDef.dmg * (1 + 0.2 * this.lv('power')) * Math.pow(1.15, this.lv('giant')); }

  _hitMob(m, b, nx, ny) {
    let dmg = this._baseDmg();
    const ball = S.ballDef;
    if (ball.fx === 'ricochet') dmg *= 1 + 0.06 * Math.min(12, b.wallBounces);
    // bouclier des Pinz : coups de face (balle qui monte, contact par dessous) réduits
    if (m.role.frontArmor < 1) {
      const front = ny > 0.6;
      if (front && this.lv('pierce') < 3) dmg *= m.role.frontArmor;
      else if (!front) this.sideHits++;
    }
    const crit = Math.random() < S.critChance + 0.1 * this.lv('crit');
    if (crit) { dmg *= 2; this.crits++; }
    this.volleyHits++;
    this._damage(m, dmg, { crit, x: b.x, y: b.y });
    if (m.dead) return;
    // effets
    const fire = (ball.fx === 'burn' ? ball.chance : 0) + [0, 0.2, 0.32, 0.45][this.lv('fire')];
    if (fire > 0 && Math.random() < fire) {
      m.burn = 2;
      m.burnDmg = Math.max(m.burnDmg, dmg * 0.45 * (this.lv('fire') >= 3 ? 1.5 : 1));
      this.emit('burn', m.center);
    }
    const ice = (ball.fx === 'freeze' ? ball.chance : 0) + [0, 0.1, 0.17, 0.25][this.lv('ice')];
    if (ice > 0 && m.frozen === 0 && Math.random() < ice * (m.boss ? 0.4 : 1)) {
      m.frozen = 1;
      const c = m.center;
      this._sparks(c.x, c.y, '#bff6ff', 10);
      this.emit('freeze', c);
    }
    const boltLv = this.lv('bolt');
    const bolt = (ball.fx === 'chain' ? ball.chance : 0) + [0, 0.15, 0.22, 0.3][boltLv];
    if (bolt > 0 && Math.random() < bolt) this._chain(m, dmg * 0.5, Math.max(2, boltLv + 1));
    if (ball.fx === 'blast' && Math.random() < ball.chance) this._explode(b.x, b.y, 1.4 * CELL, dmg * 0.8, ball.color);
  }

  _damage(m, dmg, o = {}) {
    if (m.dead) return;
    m.hp -= dmg;
    m.hurt = 1;
    m.flash = 0.12;
    const p = o.x !== undefined ? { x: o.x, y: o.y } : m.center;
    this._text(p.x + Math.random() * 20 - 10, p.y - 10, o.crit ? `${Math.round(dmg)}!` : `${Math.round(dmg)}`, o.color || (o.crit ? '#ffd24a' : '#ffffff'), o.crit ? 34 : 24);
    this.emit(o.crit ? 'crit' : 'hit', p);
    if (m.hp <= 0) this._kill(m);
  }

  _kill(m) {
    m.dead = true;
    m.flash = 0.35;
    this.kills++;
    S.d.kills++;
    const c = m.center;
    this._sparks(c.x, c.y, m.pal.a, 18 + m.size * 8);
    this._sparks(c.x, c.y, m.pal.c, 8);
    this.rings.push({ x: c.x, y: c.y, radius: 40 * m.size, color: m.pal.a, life: 0.4 });
    this._gainXp(m.boss ? 12 : m.miniBoss ? 6 : m.size === 2 ? 3 : m.elite ? 3 : 1);
    if (m.elite || m.size > 1) {
      const cc = Math.round(4 + clamp(this.stageIndex, 0, 50) * 0.4) * (m.boss ? 10 : m.miniBoss ? 5 : 1);
      this.coinsPicked += cc;
      this._text(c.x, c.y - 24, `+${cc}`, '#ffd24a', 28);
    }
    if (this.lv('vamp') > 0) this._heal(this.maxHp * 0.015 * this.lv('vamp'), null, true);
    if (m.boss || m.miniBoss) {
      this.bossesBeaten++;
      this.bossAlive = this.mobs.some((o) => !o.dead && (o.boss || o.miniBoss));
      this.heroCheer = 2;
      this.emit('bossKill', c);
    } else this.emit('kill', c);
    const bombLv = this.lv('bomb');
    if (bombLv > 0) this._explode(c.x, c.y, 1.35 * CELL * (m.size > 1 ? 1.4 : 1), this._baseDmg() * (bombLv === 1 ? 0.4 : 0.65) * 3, '#ff5a4a');
  }

  _gainXp(n) {
    this.runXp += n;
    while (this.runXp >= this.xpNeed) { this.runXp -= this.xpNeed; this.runLevel++; this.pendingLevels++; }
  }

  _chain(from, dmg, n) {
    const pts = [from.center];
    let cur = from;
    const hit = new Set([from]);
    for (let i = 0; i < n; i++) {
      let best = null, bd = 1e9;
      const cc = cur.center;
      for (const m of this.mobs) {
        if (m.dead || hit.has(m)) continue;
        const mc = m.center, d = len(mc.x - cc.x, mc.y - cc.y);
        if (d < bd && d < 3.2 * CELL) { bd = d; best = m; }
      }
      if (!best) break;
      hit.add(best);
      pts.push(best.center);
      cur = best;
      this._damage(best, dmg, { color: '#d9c2ff' });
    }
    if (pts.length > 1) {
      this.zaps.push({ pts: this._jagged(pts), color: '#d2b8ff', life: 0.28 });
      this.emit('bolt', from.center);
    }
  }

  _jagged(pts) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      for (let k = 1; k <= 4; k++) out.push({ x: a.x + (b.x - a.x) * k / 5 + Math.random() * 26 - 13, y: a.y + (b.y - a.y) * k / 5 + Math.random() * 26 - 13 });
      out.push(b);
    }
    return out;
  }

  _explode(x, y, radius, dmg, color) {
    this.rings.push({ x, y, radius, color, life: 0.4 });
    this._sparks(x, y, color, 22, 420);
    this._sparks(x, y, '#fff0a6', 10, 300);
    this.emit('blast', { x, y });
    for (const m of [...this.mobs]) {
      if (m.dead) continue;
      const r = m.rect;
      const cx = clamp(x, r.l, r.r), cy = clamp(y, r.t, r.b);
      if (len(cx - x, cy - y) <= radius) this._damage(m, dmg, { color: '#ffb27a' });
    }
    for (const it of this.items) {
      if (it.taken || it.kind !== 'bomb') continue;
      const c = it.center, d = len(c.x - x, c.y - y);
      if (d <= radius && d > 1) { it.taken = true; this._explode(c.x, c.y, 1.6 * CELL, dmg, '#ff9a3d'); }
    }
  }

  _sparks(x, y, color, n, speed = 300) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random());
      const life = 0.35 + Math.random() * 0.45;
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life, max: life, size: 3 + Math.random() * 6, color, spark: Math.random() < 0.3 });
    }
    if (this.parts.length > 420) this.parts.splice(0, this.parts.length - 420);
  }

  _heal(v, at, quiet = false) {
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + v);
    const gained = this.hp - before;
    if (gained <= 0.5 || quiet) return;
    const p = at || { x: LAUNCH.x, y: LAUNCH.y - 60 };
    this._text(p.x, p.y, `+${Math.round(gained)} ♥`, '#3ddc97', 30);
    this._sparks(p.x, at ? p.y : LAUNCH.y, '#3ddc97', 10);
    this.emit('heal');
  }

  /* ------------------------------ fin de volée ------------------------------ */
  _endVolley() {
    if (this.volleyHits >= 10) { this.combos++; this.emit('combo', null, this.volleyHits); }
    this.shots = [];
    if (this._checkWin()) return;
    this._startEnemyTurn();
  }

  _checkWin() {
    if (!this.arena && this.rowsSpawned >= this.rowsTotal && this.mobs.every((m) => m.dead)) {
      this.heroCheer = 3;
      this._setPhase('win');
      this.emit('win');
      return true;
    }
    return false;
  }

  /* ------------------------------- tour ennemi ------------------------------- */
  _startEnemyTurn() {
    this.turns++;
    this._attackers = [];
    this._shotsFired = false;
    // brûlures
    for (const m of this.mobs) {
      if (m.dead || m.burn <= 0) continue;
      m.burn--;
      this._damage(m, m.burnDmg, { color: '#ff9a3d' });
      const c = m.center;
      this._sparks(c.x, c.y, '#ff7a2f', 6);
    }
    // soin de l'accessoire (auréole)
    if (S.perk.heal) this._heal(this.maxHp * S.perk.heal, null, true);
    // bouclier
    if (this.lv('shield') > 0 && !this.shieldUp) { this.shieldCd--; if (this.shieldCd <= 0) this.shieldUp = true; }
    // déplacements, du bas vers le haut
    const order = this.mobs.filter((m) => !m.dead).sort((a, b) => (b.targetRow + b.size) - (a.targetRow + a.size));
    for (const m of order) {
      m.fromRow = m.row;
      m.turn++;
      if (m.frozen > 0) { m.frozen--; continue; }
      const big = m.boss || m.miniBoss;
      if ((m.turn % m.role.moveEvery !== 0 && !big) || (big && m.turn % 2 !== 0)) continue;
      const nr = m.targetRow + 1;
      if (nr + m.size > ROWS) { this._attackers.push(m); continue; }
      let free = true;
      for (const o of this.mobs) {
        if (o === m || o.dead) continue;
        for (let c = m.col; c < m.col + m.size; c++) if (o.occupies(c, nr + m.size - 1)) free = false;
      }
      if (free) m.targetRow = nr;
    }
    for (const it of this.items) {
      it.fromRow = it.row;
      if (it.targetRow + 1 >= ROWS) it.taken = true; // l'objet sort de la grille
      else if (!this.mobs.some((m) => !m.dead && m.occupies(it.col, it.targetRow + 1))) it.targetRow++;
    }
    this._advanceSpawns();
    // les boss invoquent des sbires
    for (const m of [...this.mobs]) if (!m.dead && m.boss && m.turn % 3 === 0) this._summon();
    this._setPhase('enemy');
  }

  _summon() {
    const s = this.world.roster.filter((r) => monsterRoles[r.kind].size === 1);
    let n = 0;
    for (const c of [0, COLS - 1, 1, COLS - 2]) {
      if (n >= 2) break;
      if (this._blocked(c, 0, 1)) continue;
      const sp = s[Math.floor(Math.random() * s.length)];
      this.mobs.push(new Mob(sp.kind, monsterPals[sp.pal], c, 0, this._mobHp(this.rowsSpawned) * 0.8, this._mobDmg(this.rowsSpawned), { phase: Math.random() * 10 }));
      n++;
    }
  }

  /** Désigne les tireurs du prochain tour (2 au plus, plus le boss) : ils sont signalés par un « ! ». */
  _planShooters() {
    const cands = [];
    for (const m of this.mobs) {
      m.willShoot = false;
      if (m.dead) continue;
      if (m.boss || m.miniBoss) { m.willShoot = (m.turn + 1) % 2 === 0; continue; }
      const every = m.role.shootEvery;
      if (every > 0 && (m.turn + 1 + m.col) % every === 0) cands.push(m);
    }
    cands.sort((a, b) => (b.targetRow + b.size) - (a.targetRow + a.size));
    for (const m of cands.slice(0, 2)) m.willShoot = true;
  }

  _enemy(dt) {
    const moveDur = 0.5;
    const k = clamp(this.phaseT / moveDur, 0, 1);
    const e = 1 - Math.pow(1 - k, 3);
    for (const m of this.mobs) {
      if (this._attackers.includes(m)) {
        // charge vers Layjou
        const target = (DANGER_Y - m.size * CELL) / CELL + 0.6;
        m.row = m.fromRow + (target - m.fromRow) * Math.sin(k * Math.PI);
        m.strike = k;
      } else m.row = m.fromRow + (m.targetRow - m.fromRow) * e;
    }
    for (const it of this.items) it.row = it.fromRow + (it.targetRow - it.fromRow) * e;
    // tirs à distance (après le déplacement)
    if (!this._shotsFired && this.phaseT > 0.25) {
      this._shotsFired = true;
      for (const m of this.mobs) {
        if (m.dead || !m.willShoot || this._attackers.includes(m)) continue;
        const col = { octo: '#3a1e5a', dragon: '#ff7a2f', wasp: '#fff2a6', antijou: '#ff2b5c' }[m.kind] || m.pal.c;
        const r = m.rect;
        this.shots.push({ from: { x: r.cx, y: r.b - 10 }, to: { x: LAUNCH.x + Math.random() * 40 - 20, y: LAUNCH.y + 40 }, dmg: m.dmg * (m.boss || m.miniBoss ? 0.5 : 0.4), color: col, kind: m.kind, t: 0, dur: 0.55 });
        m.wind = 0;
      }
    }
    for (const m of this.mobs) {
      if (m.willShoot && !this._shotsFired) m.wind = Math.min(1, m.wind + dt * 4);
      if (this._shotsFired && m.willShoot) m.wind = Math.max(0, m.wind - dt * 4);
    }
    for (const s of this.shots) { s.t += dt; if (s.t >= s.dur) this._heroHit(s.dmg, s.color); }
    this.shots = this.shots.filter((s) => s.t < s.dur);
    if (k >= 1 && this._attackers.length) {
      for (const m of this._attackers) {
        if (m.dead) continue;
        this._heroHit(m.dmg, m.pal.a);
        m.dead = true;
        m.flash = 0.3;
        const c = m.center;
        this._sparks(c.x, c.y, m.pal.a, 20);
        if (m.boss || m.miniBoss) this.bossAlive = false;
      }
      this._attackers = [];
    }
    if (k >= 1 && !this.shots.length && this.phaseT > 0.6) {
      for (const m of this.mobs) { m.strike = 0; m.wind = 0; }
      if (this.hp <= 0) { this.hp = 0; this._setPhase('down'); this.emit('down'); return; }
      if (this._checkWin()) return;
      this._planShooters();
      if (this.mobs.some((m) => !m.dead && m.targetRow + m.size >= ROWS - 1)) this.emit('danger');
      if (this.pendingLevels > 0) this._openChoice();
      else this._setPhase('aim');
    }
  }

  _heroHit(dmg, color) {
    if (this.shieldUp) {
      this.shieldUp = false;
      this.shieldCd = 3;
      this._sparks(LAUNCH.x, LAUNCH.y, '#ff8bea', 16);
      this._text(LAUNCH.x, LAUNCH.y - 70, 'BLOCK', '#ff8bea', 30);
      this.emit('shieldBlock');
      return;
    }
    this.hp -= dmg;
    this.heroHurt = 1;
    this._text(LAUNCH.x + Math.random() * 60 - 30, LAUNCH.y - 60, `-${Math.round(dmg)}`, '#ff4f6a', 34);
    this._sparks(LAUNCH.x, LAUNCH.y + 40, color, 14);
    this.emit('heroHit');
  }

  /* -------------------------------- compétences -------------------------------- */
  _openChoice() {
    this.pendingLevels--;
    this.offer = this.rollOffer();
    this.rerolledThisOffer = false;
    this._setPhase('choice');
    this.emit('levelUp');
  }

  /** Tire 3 compétences pondérées par rareté (au moins une offensive, soins favorisés si Layjou souffre). */
  rollOffer() {
    const pool = Object.values(skillDefs).filter((d) => this.lv(d.id) < d.max);
    const hurt = this.hp < this.maxHp * 0.5;
    const w = (d) => {
      let x = d.tier === 'common' ? 10 : d.tier === 'rare' ? 6 : 3;
      if (d.id === 'heal') x = hurt ? 14 : this.hp > this.maxHp * 0.9 ? 0.5 : 4;
      if (d.id === 'multi' && this.lv('multi') < 2) x += 6;
      if (d.id === 'pierce' && this.crabSeen) x += 3;
      return x;
    };
    const out = [];
    const avail = [...pool];
    while (out.length < 3 && avail.length) {
      const total = avail.reduce((s, d) => s + w(d), 0);
      let r = Math.random() * total, pick = avail[avail.length - 1];
      for (const d of avail) { r -= w(d); if (r <= 0) { pick = d; break; } }
      out.push(pick.id);
      avail.splice(avail.indexOf(pick), 1);
    }
    if (out.length && !out.some((id) => skillDefs[id].offensive)) {
      const off = pool.filter((d) => d.offensive && !out.includes(d.id));
      if (off.length) out[out.length - 1] = off[Math.floor(Math.random() * off.length)].id;
    }
    return out;
  }

  reroll() { this.offer = this.rollOffer(); this.rerolledThisOffer = true; }

  pick(id) {
    if (this.phase !== 'choice') return;
    this.skills[id] = this.lv(id) + 1;
    this.skillsTaken++;
    if (id === 'heal') this._heal(this.maxHp * 0.35, null);
    else if (id === 'maxhp') { this.maxHp *= 1.25; this._heal(this.maxHp * 0.2, null); }
    else if (id === 'shield') this.shieldUp = true;
    this.heroCheer = 1.2;
    if (this.pendingLevels > 0) this._openChoice();
    else this._setPhase('aim');
  }

  /* ---------------------------------- reprise ---------------------------------- */
  /** Reprise après un K.O. : 60 % des PV et une onde de choc qui nettoie le bas de la grille. */
  revive() {
    this.revives++;
    this.hp = this.maxHp * 0.6;
    this.shieldUp = this.lv('shield') > 0;
    this.rings.push({ x: LAUNCH.x, y: LAUNCH.y, radius: 900, color: '#ff5c9d', life: 0.4 });
    for (const m of this.mobs) {
      if (!m.dead && m.targetRow + m.size >= ROWS - 3) {
        if (m.boss || m.miniBoss) { m.targetRow = Math.max(0, m.targetRow - 2); m.fromRow = m.row; this._damage(m, m.maxHp * 0.1); }
        else { m.dead = true; m.flash = 0.3; const c = m.center; this._sparks(c.x, c.y, m.pal.a, 14); }
      }
    }
    this.heroCheer = 1.5;
    this._planShooters();
    this._setPhase('aim');
  }

  giveUp() { this._setPhase('lose'); }

  /* ----------------------------------- visée ----------------------------------- */
  /** Trajectoire prévue (jusqu'au premier monstre touché, 2 rebonds max). */
  predict(dir) {
    const pts = [{ ...LAUNCH }];
    let px = LAUNCH.x, py = LAUNCH.y, vx = dir.x * 12, vy = dir.y * 12;
    const r = this.ballR;
    let bounces = 0;
    for (let i = 0; i < 260; i++) {
      px += vx; py += vy;
      if (px < r || px > W - r) { px = clamp(px, r, W - r); vx = -vx; pts.push({ x: px, y: py }); if (++bounces > 2) break; }
      if (py < r) { py = r; vy = -vy; pts.push({ x: px, y: py }); if (++bounces > 2) break; }
      let hit = false;
      for (const m of this.mobs) {
        if (m.dead) continue;
        const R = m.rect;
        if (px >= R.l - r && px <= R.r + r && py >= R.t - r && py <= R.b + r) { hit = true; break; }
      }
      if (hit) break;
    }
    pts.push({ x: px, y: py });
    return pts;
  }

  /** Ligne la plus basse occupée par un monstre, de 0 à 1 (1 = au contact de Layjou). */
  get dangerLevel() {
    let lowest = 0;
    for (const m of this.mobs) if (!m.dead) lowest = Math.max(lowest, m.targetRow + m.size);
    return lowest / ROWS;
  }

  result(win) {
    return {
      win, arena: this.arena, stageIndex: this.stageIndex,
      hpPct: clamp(this.hp / this.maxHp, 0, 1),
      progress: this.arena ? 0 : clamp(this.rowsSpawned / this.rowsTotal, 0, 1),
      revives: this.revives, rows: this.arena ? this.turns : this.rowsSpawned,
      kills: this.kills, crits: this.crits, skills: this.skillsTaken, bosses: this.bossesBeaten, combos: this.combos, sideHits: this.sideHits,
    };
  }
}
