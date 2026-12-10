/* ------------------------------------------------------------------ *
 *  LayJou Snake — moteur de jeu.
 *  Layjou devient un serpent-robot : sa tête est celle de Layjou, chaque
 *  segment du corps porte un module d'arme qui tire tout seul.
 *  Les monstres (et leurs mondes) viennent de Layjou Battle.
 *
 *  Repère : monde de ARENA_W × ARENA_H unités, caméra centrée sur la tête.
 * ------------------------------------------------------------------ */
import { TAU, clamp, lerp, rand, pick } from '../core/util.js';
import { MONSTER_PALS, STAGES, WEAPONS, byId } from './data.js';
import { drawMonster, MONSTER_META } from './monsters.js';
import { drawLayjouHead, drawWeapon, heartPath, resolvePal } from './layjou.js';
import { Fx } from './fx.js';
import { themeOf } from './backgrounds.js';

export const ARENA_W = 1400, ARENA_H = 2000;
const VIEW_W = 350; // largeur de monde visible (zoom adapté à l'écran)
const HEAD_R = 24, SEG_R = 18, SEG_GAP = 34, MAX_MODULES = 10;

/* --------------------------- modules (armes) --------------------------- */
/** Comportement en jeu de chaque arme de Battle, montée sur un segment. */
export const MODULES = {
  blaster: { cd: 0.85, dmg: 1.0, range: 330, color: '#ff5c9d' },
  saber: { cd: 0, dmg: 0.55, range: 0, color: '#39e4ff' },
  boomerang: { cd: 1.6, dmg: 0.95, range: 300, color: '#ffd24a' },
  hammer: { cd: 2.3, dmg: 1.7, range: 95, color: '#ff9a3d' },
  plasma: { cd: 1.5, dmg: 0.4, range: 300, color: '#7dff5a' },
  rocket: { cd: 2.2, dmg: 2.1, range: 420, color: '#ff4f4f' },
  thunder: { cd: 1.5, dmg: 1.15, range: 300, color: '#b58cff' },
};

/** Améliorations passives de la partie (roguelite). */
export const PASSIVES = {
  power: { max: 5, icon: 'fist', color: '#ff7a2f' },
  haste: { max: 5, icon: 'clock', color: '#39e4ff' },
  speed: { max: 3, icon: 'dash', color: '#8be33a' },
  magnet: { max: 3, icon: 'target', color: '#b58cff' },
  armor: { max: 4, icon: 'shield', color: '#4aa8ff' },
  regen: { max: 3, icon: 'heart', color: '#3ddc97' },
  crit: { max: 4, icon: 'star', color: '#ffd24a' },
  heal: { max: 99, icon: 'heart', color: '#ff5c9d' },
};

/* ------------------------------ monstres ------------------------------ */
const ROLES = {
  blob: { hp: 1.0, speed: 62, dmg: 1.0, scale: 0.26, xp: 1 },
  crab: { hp: 1.6, speed: 48, dmg: 1.1, scale: 0.25, xp: 2, charge: true },
  wasp: { hp: 0.7, speed: 105, dmg: 0.9, scale: 0.26, xp: 1, fly: true },
  golem: { hp: 3.2, speed: 34, dmg: 1.6, scale: 0.3, xp: 3 },
  octo: { hp: 1.1, speed: 44, dmg: 0.9, scale: 0.26, xp: 2, shoot: 2.8, keep: 210 },
  dragon: { hp: 2.4, speed: 52, dmg: 1.3, scale: 0.27, xp: 3, shoot: 3.6, keep: 240, volley: 3 },
  antijou: { hp: 2.0, speed: 60, dmg: 1.4, scale: 0.3, xp: 4, shoot: 2.4, keep: 200, volley: 4 },
};

const dist2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);

export class SnakeGame {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{mode:'stage'|'arena', stageIndex:number, worldId:string, stats:object, loadout:object, owned:string[],
   *          diff:object, hud:object, sfx:Function, buzz:Function, tr:Function, onEvent:Function, onDown:Function, onEnd:Function,
   *          onLevelUp:Function, boost?:boolean}} o
   */
  constructor(canvas, o) {
    this.cv = canvas; this.ctx = canvas.getContext('2d'); this.o = o;
    this.fx = new Fx(); this.t = 0; this.paused = false; this.over = false; this.state = 'play';
    this.mode = o.mode; this.stage = o.mode === 'arena' ? null : STAGES[o.stageIndex];
    this.world = o.worldId; this.theme = themeOf(o.worldId);
    this.power = o.mode === 'arena' ? o.arenaPower || 0 : o.stageIndex;
    const st = o.stats;
    this.maxHp = st.hp; this.hp = st.hp; this.atk = st.atk; this.crit = st.crit;
    this.turboCdMax = 7 / st.energyGain; this.speedMul = 1 + (st.speedBonus || 0);
    // serpent
    this.head = { x: ARENA_W / 2, y: ARENA_H * 0.62, a: -Math.PI / 2 };
    this.trail = []; for (let i = 0; i < 400; i++) this.trail.push({ x: this.head.x, y: this.head.y + i * 3 });
    this.modules = []; this.addModule(o.loadout.weapon || 'blaster');
    this.passive = {}; this.turbo = 0; this.turboCd = 0; this.iframes = 0; this.hurtT = 0; this.happyT = 0;
    this.stick = null;
    // progression de la partie
    this.level = 1; this.xp = 0; this.pendingLevels = o.boost ? 1 : 0;
    this.kills = 0; this.bosses = 0; this.revives = 0; this.gems = 0; this.coins = 0; this.turbos = 0; this.maxLen = 1;
    // monde
    this.enemies = []; this.shots = []; this.foeShots = []; this.pickups = []; this.zones = []; this.bolts = [];
    this.wave = 0; this.waveT = 0; this.spawnAcc = 0;
    this.waves = this.mode === 'arena' ? Infinity : (this.stage.boss ? 4 : 3 + Math.min(2, Math.floor(this.stage.num / 2)));
    this.waveDur = typeof location !== 'undefined' && /[?&]fast=1/.test(location.search) ? 6 : 24; this.guardian = null; this.guardianSpawned = false;
    this.roster = this.rosterFor(o.worldId);
    this.decor = this.makeDecor();
    this.floor = this.makeFloor();
    this.resize(); this._resize = () => this.resize(); window.addEventListener('resize', this._resize);
    this.last = performance.now(); this._f = (n) => this.frame(n); this.raf = requestAnimationFrame(this._f);
    this.nextWave();
  }

  /* ------------------------------- outils ------------------------------- */
  rosterFor(worldId) {
    const list = STAGES.filter((s) => s.worldId === worldId && !s.boss).map((s) => ({ m: s.m, pal: s.pal }));
    return list.length ? list : [{ m: 'blob', pal: 'grape' }];
  }
  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.cv.clientWidth || window.innerWidth, h = this.cv.clientHeight || window.innerHeight;
    this.w = w; this.h = h; this.dpr = dpr; this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.zoom = Math.min(w / VIEW_W, h / 560);
  }
  get len() { return this.modules.length; }
  segPos(i) {
    // i = 0 : tête ; i ≥ 1 : segments le long de la traînée
    if (i === 0) return this.head;
    const want = HEAD_R * 0.6 + SEG_GAP * i;
    let acc = 0, prev = this.head;
    for (const p of this.trail) {
      const d = Math.hypot(p.x - prev.x, p.y - prev.y);
      if (acc + d >= want) { const k = (want - acc) / (d || 1); return { x: lerp(prev.x, p.x, k), y: lerp(prev.y, p.y, k) }; }
      acc += d; prev = p;
    }
    return prev;
  }
  addModule(id) { this.modules.push({ id, lvl: 1, cd: rand(0.2, 0.6), ang: 0, spin: rand(TAU) }); this.maxLen = Math.max(this.maxLen || 1, this.modules.length); }
  pmul(k) { return this.passive[k] || 0; }
  dmgMul() { return (1 + 0.15 * this.pmul('power')); }
  cdMul() { return 1 / (1 + 0.12 * this.pmul('haste')); }
  nearest(x, y, range) {
    let best = null, bd = range * range;
    for (const e of this.enemies) { if (e.dead) continue; const d = dist2(x, y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
    return best;
  }

  /* ------------------------------- boucle ------------------------------- */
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

  /** Commandes : direction du joystick, turbo. */
  input(cmd, arg) {
    if (cmd === 'stick') this.stick = arg;
    else if (cmd === 'turbo' && this.turboCd <= 0 && this.state === 'play') {
      this.turbo = 1.0; this.turboCd = this.turboCdMax; this.turbos++; this.iframes = Math.max(this.iframes, 1.0);
      this.o.sfx('dodgeOk'); this.o.buzz('medium'); this.fx.ring(this.head.x, this.head.y, '#8be33a', 10, 90, 0.35, 8); this.o.onEvent('turbo');
    }
  }

  update(dt) {
    this.t += dt; this.fx.update(dt);
    if (this.state !== 'play') return;
    this.moveSnake(dt);
    this.updateWaves(dt);
    this.updateModules(dt);
    this.updateShots(dt);
    this.updateEnemies(dt);
    this.updatePickups(dt);
    // régénération
    if (this.pmul('regen')) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.006 * this.pmul('regen') * dt);
    this.iframes = Math.max(0, this.iframes - dt); this.hurtT = Math.max(0, this.hurtT - dt); this.happyT = Math.max(0, this.happyT - dt);
    this.turboCd = Math.max(0, this.turboCd - dt); this.turbo = Math.max(0, this.turbo - dt);
    this.hudTick = (this.hudTick || 0) - dt;
    if (this.hudTick <= 0) { this.hudTick = 0.1; this.pushHud(); }
    if (this.pendingLevels > 0 && !this.levelOpen) this.openLevelUp();
    if (this.hp <= 0) this.down();
  }

  moveSnake(dt) {
    const h = this.head, spd = 150 * this.speedMul * (1 + 0.1 * this.pmul('speed')) * (this.turbo > 0 ? 1.9 : 1);
    if (this.stick && Math.hypot(this.stick.x, this.stick.y) > 0.15) {
      const want = Math.atan2(this.stick.y, this.stick.x);
      let da = ((want - h.a + Math.PI * 3) % TAU) - Math.PI;
      const maxTurn = 4.6 * dt; h.a += clamp(da, -maxTurn, maxTurn);
    }
    h.x += Math.cos(h.a) * spd * dt; h.y += Math.sin(h.a) * spd * dt;
    // murs : la tête glisse le long du bord et se réoriente
    const m = 40;
    if (h.x < m) { h.x = m; h.a = Math.PI - h.a; } else if (h.x > ARENA_W - m) { h.x = ARENA_W - m; h.a = Math.PI - h.a; }
    if (h.y < m) { h.y = m; h.a = -h.a; } else if (h.y > ARENA_H - m) { h.y = ARENA_H - m; h.a = -h.a; }
    const last = this.trail[0];
    if (!last || Math.hypot(last.x - h.x, last.y - h.y) > 3) { this.trail.unshift({ x: h.x, y: h.y }); if (this.trail.length > 600) this.trail.length = 600; }
  }

  /* ------------------------------- vagues ------------------------------- */
  nextWave() {
    this.wave++; this.waveT = 0;
    if (this.mode === 'stage' && this.wave > this.waves) { this.spawnGuardian(); return; }
    this.o.hud.wave(this.wave, this.waves);
    if (this.wave > 1) { this.fx.text(this.head.x, this.head.y - 60, this.o.tr('wave_n', { n: this.wave }), '#ffe14a', 30, 1.4); this.o.sfx('tick'); }
    if (this.mode === 'arena') {
      this.o.onEvent('arenaWave');
      if (this.wave % 5 === 0) { const sp = pick(this.roster); const e = this.spawnEnemy(sp, { big: true, hpMul: 14, dmgMul: 1.3 }); e.elite = false; }
    }
  }

  updateWaves(dt) {
    if (this.guardianSpawned) return;
    this.waveT += dt;
    const k = this.waveT / this.waveDur;
    const tension = [1, 1.15, 1.35, 0.85][(this.wave - 1) % 4]; // montée, montée, pic, respiration
    const rate = (0.9 + 0.35 * this.wave + 0.08 * this.power) * this.o.diff.density * tension * (0.7 + 0.6 * k);
    const cap = 26 + this.wave * 5;
    this.spawnAcc += rate * dt;
    while (this.spawnAcc >= 1) {
      this.spawnAcc -= 1;
      if (this.enemies.filter((e) => !e.dead).length < cap) this.spawnEnemy();
    }
    if (this.waveT >= this.waveDur) this.nextWave();
  }

  enemyStats(mult = 1) {
    const p = this.power + (this.mode === 'arena' ? this.wave * 0.9 : (this.wave - 1) * 0.35);
    return { hp: 13 * Math.pow(1.11, p) * this.o.diff.hp * mult, dmg: 7 * Math.pow(1.065, p) * this.o.diff.dmg };
  }

  spawnPoint() {
    for (let i = 0; i < 12; i++) {
      const a = rand(TAU), r = rand(380, 470);
      const x = this.head.x + Math.cos(a) * r, y = this.head.y + Math.sin(a) * r;
      if (x > 30 && y > 30 && x < ARENA_W - 30 && y < ARENA_H - 30) return { x, y };
    }
    return { x: rand(60, ARENA_W - 60), y: rand(60, ARENA_H - 60) };
  }

  spawnEnemy(spec, opts = {}) {
    const s = spec || pick(this.roster), role = ROLES[s.m] || ROLES.blob;
    const p = opts.at || this.spawnPoint(), st = this.enemyStats(opts.hpMul || 1);
    const elite = !opts.big && Math.random() < 0.05 + 0.01 * this.wave;
    const e = {
      type: s.m, pal: MONSTER_PALS[s.pal] || MONSTER_PALS.grape, role, x: p.x, y: p.y,
      hp: st.hp * role.hp * (elite ? 3 : 1), dmg: st.dmg * role.dmg * (opts.dmgMul || 1) * (elite ? 1.3 : 1),
      r: 20 * (role.scale / 0.26) * (opts.big ? 2.3 : elite ? 1.35 : 1), scale: role.scale * (opts.big ? 2.3 : elite ? 1.35 : 1),
      speed: role.speed * rand(0.9, 1.1) * (opts.big ? 0.75 : 1), t: rand(10), hurt: 0, hitCd: 0, shootT: rand(1, 3), chargeT: rand(2, 4), charging: 0,
      wind: 0, strike: 0, burn: 0, slow: 0, elite, big: !!opts.big, boss: !!opts.boss, name: opts.name, knock: { x: 0, y: 0 }, spawnT: 0.4,
    };
    e.maxHp = e.hp;
    this.enemies.push(e);
    return e;
  }

  spawnGuardian() {
    this.guardianSpawned = true;
    const st = this.stage, boss = st.boss;
    const p = this.spawnPoint();
    const g = this.spawnEnemy({ m: st.m, pal: st.pal }, { at: p, big: true, boss, hpMul: boss ? 55 : 22, dmgMul: boss ? 1.6 : 1.3, name: st.name });
    g.elite = false; g.attackT = 3;
    this.guardian = g;
    this.o.hud.boss(st.name, boss, 1);
    this.fx.blink('#ff2bd6', 0.35); this.fx.quake(10); this.o.sfx(boss ? 'enrage' : 'tick'); this.o.buzz('heavy');
    this.fx.text(this.head.x, this.head.y - 70, boss ? this.o.tr('h_boss') + ' !' : this.o.tr('sn_guardian'), boss ? '#ff4f8b' : '#ffe14a', 34, 1.6);
  }

  /* ------------------------------- armes ------------------------------- */
  updateModules(dt) {
    const cdm = this.cdMul();
    for (let i = 0; i < this.modules.length; i++) {
      const mod = this.modules[i], def = MODULES[mod.id], pos = this.segPos(i + 1);
      mod.spin += dt * (4 + mod.lvl * 0.3);
      const dmg = this.atk * def.dmg * (1 + 0.28 * (mod.lvl - 1)) * this.dmgMul();
      if (mod.id === 'saber') { this.saber(mod, pos, dmg, dt); continue; }
      mod.cd -= dt;
      const target = this.nearest(pos.x, pos.y, def.range || 140);
      if (target) mod.ang = Math.atan2(target.y - pos.y, target.x - pos.x);
      if (mod.cd > 0) continue;
      if (mod.id === 'hammer') {
        const r = def.range + 12 * mod.lvl;
        if (!this.enemies.some((e) => !e.dead && dist2(e.x, e.y, pos.x, pos.y) < r * r)) { mod.cd = 0.25; continue; }
        mod.cd = def.cd * cdm;
        this.fx.ring(pos.x, pos.y, def.color, 10, r, 0.35, 10); this.o.sfx('slam');
        for (const e of this.enemies) if (!e.dead && dist2(e.x, e.y, pos.x, pos.y) < (r + e.r) * (r + e.r)) { this.hitEnemy(e, dmg); const a = Math.atan2(e.y - pos.y, e.x - pos.x); e.knock.x += Math.cos(a) * 260; e.knock.y += Math.sin(a) * 260; }
        continue;
      }
      if (!target) { mod.cd = 0.15; continue; }
      mod.cd = def.cd * cdm;
      const a = mod.ang;
      if (mod.id === 'blaster') {
        const n = 1 + (mod.lvl >= 3 ? 1 : 0) + (mod.lvl >= 5 ? 1 : 0);
        for (let k = 0; k < n; k++) { const aa = a + (k - (n - 1) / 2) * 0.16; this.shots.push({ kind: 'heart', x: pos.x, y: pos.y, vx: Math.cos(aa) * 560, vy: Math.sin(aa) * 560, dmg, life: 0.8, r: 9, pierce: mod.lvl >= 4 ? 1 : 0, hit: new Set() }); }
        this.o.sfx('shot');
      } else if (mod.id === 'boomerang') {
        this.shots.push({ kind: 'star', x: pos.x, y: pos.y, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, dmg, life: 1.6, r: 13 + mod.lvl, back: false, owner: i, pierce: 99, hit: new Map(), out: 0 });
        this.o.sfx('whoosh');
      } else if (mod.id === 'plasma') {
        this.shots.push({ kind: 'plasma', x: pos.x, y: pos.y, tx: target.x, ty: target.y, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, dmg, life: Math.min(0.9, Math.hypot(target.x - pos.x, target.y - pos.y) / 380), r: 10, zoneR: 44 + 6 * mod.lvl, hit: new Set() });
        this.o.sfx('shot');
      } else if (mod.id === 'rocket') {
        const n = mod.lvl >= 4 ? 2 : 1;
        for (let k = 0; k < n; k++) this.shots.push({ kind: 'rocket', x: pos.x, y: pos.y, vx: Math.cos(a + k * 0.5) * 260, vy: Math.sin(a + k * 0.5) * 260, dmg, life: 2.4, r: 9, target, blast: 64 + 8 * mod.lvl, hit: new Set() });
        this.o.sfx('rocket');
      } else if (mod.id === 'thunder') {
        this.chain(pos, target, dmg, 2 + mod.lvl);
      }
    }
  }

  saber(mod, pos, dmg, dt) {
    const n = 2 + Math.floor((mod.lvl - 1) / 2), R = 46 + 4 * mod.lvl;
    mod.blades = [];
    for (let k = 0; k < n; k++) {
      const a = mod.spin + (k * TAU) / n, bx = pos.x + Math.cos(a) * R, by = pos.y + Math.sin(a) * R;
      mod.blades.push({ x: bx, y: by, a });
      for (const e of this.enemies) {
        if (e.dead || dist2(bx, by, e.x, e.y) > (e.r + 14) * (e.r + 14)) continue;
        e.saberCd = e.saberCd || 0;
        if (e.saberCd <= 0) { this.hitEnemy(e, dmg); e.saberCd = 0.32; }
      }
    }
  }

  chain(pos, first, dmg, n) {
    const pts = [{ x: pos.x, y: pos.y }]; const hit = new Set(); let cur = first;
    for (let k = 0; k < n && cur; k++) {
      hit.add(cur); pts.push({ x: cur.x, y: cur.y }); this.hitEnemy(cur, dmg * (k === 0 ? 1 : 0.7));
      let best = null, bd = 190 * 190;
      for (const e of this.enemies) { if (e.dead || hit.has(e)) continue; const d = dist2(e.x, e.y, cur.x, cur.y); if (d < bd) { bd = d; best = e; } }
      cur = best;
    }
    this.bolts.push({ pts: pts.map((p, i) => (i === 0 || i === pts.length - 1 ? p : { x: p.x + rand(-6, 6), y: p.y + rand(-6, 6) })), life: 0.22 });
    this.o.sfx('zap');
  }

  updateShots(dt) {
    for (const s of this.shots) {
      s.life -= dt;
      if (s.kind === 'rocket' && s.target && !s.target.dead) {
        const a = Math.atan2(s.target.y - s.y, s.target.x - s.x), sp = Math.min(560, Math.hypot(s.vx, s.vy) + 500 * dt);
        const ca = Math.atan2(s.vy, s.vx); let da = ((a - ca + Math.PI * 3) % TAU) - Math.PI; const na = ca + clamp(da, -5 * dt, 5 * dt);
        s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp;
        if (Math.random() < 0.6) this.fx.puff(s.x, s.y, 'rgba(255,200,160,0.5)', 1);
      }
      if (s.kind === 'star') {
        s.out += dt;
        if (s.out > 0.55) { const home = this.segPos(s.owner + 1); const a = Math.atan2(home.y - s.y, home.x - s.x); s.vx = Math.cos(a) * 480; s.vy = Math.sin(a) * 480; if (dist2(home.x, home.y, s.x, s.y) < 400) s.life = 0; }
      }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.kind === 'plasma' && s.life <= 0) { this.zones.push({ x: s.x, y: s.y, r: s.zoneR, life: 2.6, dmg: s.dmg, tick: 0 }); this.fx.burst(s.x, s.y, ['#7dff5a', '#d9ffc9'], 10, 160); continue; }
      for (const e of this.enemies) {
        if (e.dead || s.life <= 0) continue;
        if (dist2(s.x, s.y, e.x, e.y) > (e.r + s.r) * (e.r + s.r)) continue;
        if (s.kind === 'star') { const last = s.hit.get(e) || -1; if (this.t - last < 0.35) continue; s.hit.set(e, this.t); this.hitEnemy(e, s.dmg); continue; }
        if (s.hit.has(e)) continue;
        s.hit.add(e);
        if (s.kind === 'rocket') { this.explode(s.x, s.y, s.blast, s.dmg); s.life = 0; break; }
        if (s.kind === 'plasma') { s.life = 0; this.zones.push({ x: s.x, y: s.y, r: s.zoneR, life: 2.6, dmg: s.dmg, tick: 0 }); break; }
        this.hitEnemy(e, s.dmg);
        if (s.pierce > 0) s.pierce--; else s.life = 0;
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    for (const z of this.zones) {
      z.life -= dt; z.tick -= dt;
      if (z.tick <= 0) { z.tick = 0.4; for (const e of this.enemies) if (!e.dead && dist2(z.x, z.y, e.x, e.y) < (z.r + e.r) * (z.r + e.r)) { this.hitEnemy(e, z.dmg, { quiet: true, color: '#b9ff9a' }); e.burn = 1; } }
    }
    this.zones = this.zones.filter((z) => z.life > 0);
    for (const b of this.bolts) b.life -= dt;
    this.bolts = this.bolts.filter((b) => b.life > 0);
    // projectiles ennemis
    for (const s of this.foeShots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      for (let i = 0; i <= this.len; i++) {
        const p = this.segPos(i), r = i === 0 ? HEAD_R : SEG_R;
        if (dist2(p.x, p.y, s.x, s.y) < (r + s.r) * (r + s.r)) { this.hurtSnake(s.dmg, s.x, s.y); s.life = 0; break; }
      }
    }
    this.foeShots = this.foeShots.filter((s) => s.life > 0);
  }

  explode(x, y, r, dmg) {
    this.fx.ring(x, y, '#ffb27a', 10, r, 0.35, 10); this.fx.burst(x, y, ['#ff4f4f', '#ffd24a', '#fff0a6'], 16, 260); this.fx.quake(4); this.o.sfx('boom');
    for (const e of this.enemies) if (!e.dead && dist2(x, y, e.x, e.y) < (r + e.r) * (r + e.r)) this.hitEnemy(e, dmg);
  }

  hitEnemy(e, dmg, o = {}) {
    if (e.dead) return;
    const crit = Math.random() < this.crit + 0.05 * this.pmul('crit');
    const d = dmg * (crit ? 2 : 1);
    e.hp -= d; e.hurt = 1;
    if (!o.quiet || crit) this.fx.text(e.x, e.y - e.r - 6, String(Math.round(d)), crit ? '#ffe14a' : o.color || '#fff', crit ? 22 : 16, 0.6);
    if (crit) this.o.onEvent('crit');
    if (e.hp <= 0) this.killEnemy(e);
    else if (!o.quiet) this.o.sfx('hit');
  }

  killEnemy(e) {
    e.dead = true; e.deadT = 0.3; this.kills++;
    this.fx.burst(e.x, e.y, [e.pal.a, e.pal.c, '#fff'], e.big ? 30 : 12, e.big ? 340 : 220);
    this.fx.ring(e.x, e.y, e.pal.a, 6, e.r * 1.8, 0.3, 5);
    this.o.sfx(e.big ? 'boom' : 'pop'); this.o.onEvent('kill');
    const xp = e.role.xp * (e.elite ? 4 : 1) * (e.big ? 12 : 1);
    const nGems = e.big ? 10 : 1;
    for (let k = 0; k < nGems; k++) this.pickups.push({ kind: 'gem', x: e.x + rand(-14, 14) * (nGems > 1 ? 2 : 0), y: e.y + rand(-14, 14) * (nGems > 1 ? 2 : 0), v: xp / nGems, t: 0 });
    if (Math.random() < (e.elite ? 1 : 0.06)) this.pickups.push({ kind: 'coin', x: e.x + 10, y: e.y, v: Math.round(4 + this.power * 0.6) * (e.elite ? 3 : 1), t: 0 });
    if (Math.random() < 0.012 || (e.elite && Math.random() < 0.3)) this.pickups.push({ kind: 'heart', x: e.x - 10, y: e.y, t: 0 });
    if (Math.random() < 0.004) this.pickups.push({ kind: 'magnet', x: e.x, y: e.y + 10, t: 0 });
    if (e === this.guardian) {
      this.bosses++; this.o.onEvent(e.boss ? 'boss' : 'guardian'); this.fx.quake(14); this.fx.blink('#fff', 0.6); this.o.buzz('heavy');
      this.pickups.push({ kind: 'coin', x: e.x, y: e.y + 20, v: Math.round(20 + this.power * 3), t: 0 });
      this.o.hud.boss(null);
      this.happyT = 3;
      setTimeout(() => this.win(), 1300);
    }
  }

  /* ------------------------------ ennemis ------------------------------ */
  updateEnemies(dt) {
    const h = this.head;
    for (const e of this.enemies) {
      if (e.dead) { e.deadT -= dt; continue; }
      e.t += dt; e.hurt = Math.max(0, e.hurt - dt * 4); e.hitCd = Math.max(0, e.hitCd - dt); e.saberCd = Math.max(0, (e.saberCd || 0) - dt); e.spawnT = Math.max(0, e.spawnT - dt);
      if (e.burn > 0) e.burn -= dt;
      // cible : le segment le plus proche (la tête par défaut)
      let tx = h.x, ty = h.y;
      const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1;
      e.face = dx > 0 ? 1 : -1;
      let sp = e.speed * (e.spawnT > 0 ? 0.2 : 1);
      const role = e.role;
      // charge (Pinz) et tir (Tentakl, Drakito)
      if (role.charge) {
        e.chargeT -= dt;
        if (e.chargeT <= 0 && !e.charging && d < 320) { e.charging = 0.9; e.wind = 1; }
        if (e.charging > 0) { e.charging -= dt; if (e.charging < 0.5) { sp *= 4.2; e.strike = 1; } else sp = 0; if (e.charging <= 0) { e.chargeT = rand(3, 5); e.wind = 0; e.strike = 0; } }
      }
      if (role.shoot) {
        e.shootT -= dt;
        if (d < (role.keep || 200)) sp = -sp * 0.6; // garde ses distances
        else if (d < (role.keep || 200) + 60) sp = 0;
        if (e.shootT < 0.6) e.wind = clamp(1 - e.shootT / 0.6);
        if (e.shootT <= 0 && d < 520) {
          e.shootT = role.shoot * rand(0.85, 1.2) * (e.big ? 0.7 : 1); e.wind = 0; e.strike = 0.4;
          const n = (role.volley || 1) + (e.big ? 2 : 0), a0 = Math.atan2(dy, dx);
          for (let k = 0; k < n; k++) { const a = a0 + (k - (n - 1) / 2) * 0.22; this.foeShots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, r: 9, dmg: e.dmg * 0.6, life: 3, color: e.type === 'dragon' ? '#ff7a2f' : e.type === 'octo' ? '#3a1e5a' : '#ff2b5c' }); }
          this.o.sfx('enemyShot');
        }
      }
      if (e.strike > 0 && !role.charge) e.strike = Math.max(0, e.strike - dt * 2);
      // attaques spéciales du gardien / boss : invocation + anneau de tirs
      if (e === this.guardian) {
        e.attackT -= dt;
        if (e.attackT <= 0) {
          e.attackT = e.boss ? 4.2 : 6;
          if (e.boss && Math.random() < 0.5) { for (let k = 0; k < 3; k++) this.spawnEnemy(null, { at: { x: e.x + rand(-60, 60), y: e.y + rand(-60, 60) }, hpMul: 0.8 }); this.fx.ring(e.x, e.y, '#ff2bd6', 10, 120, 0.4, 8); }
          else { const n = e.boss ? 14 : 9; for (let k = 0; k < n; k++) { const a = (k / n) * TAU + e.t; this.foeShots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, r: 10, dmg: e.dmg * 0.5, life: 4, color: '#ff4f8b' }); } }
          this.o.sfx('enemyShot');
        }
        this.o.hud.boss(e.name, e.boss, e.hp / e.maxHp);
      }
      const slow = e.burn > 0 ? 0.85 : 1;
      e.x += ((dx / d) * sp * slow + e.knock.x) * dt; e.y += ((dy / d) * sp * slow + e.knock.y) * dt;
      e.knock.x *= 1 - 6 * dt; e.knock.y *= 1 - 6 * dt;
      e.x = clamp(e.x, 20, ARENA_W - 20); e.y = clamp(e.y, 20, ARENA_H - 20);
      // contact avec le serpent
      for (let i = 0; i <= this.len; i++) {
        const p = this.segPos(i), r = i === 0 ? HEAD_R : SEG_R;
        if (dist2(p.x, p.y, e.x, e.y) > (r + e.r * 0.8) * (r + e.r * 0.8)) continue;
        if (this.turbo > 0 && i === 0) { if (e.hitCd <= 0) { this.hitEnemy(e, this.atk * 3 * this.dmgMul()); e.hitCd = 0.4; const a = Math.atan2(e.y - p.y, e.x - p.x); e.knock.x += Math.cos(a) * 340; e.knock.y += Math.sin(a) * 340; } break; }
        if (e.hitCd <= 0) { this.hurtSnake(e.dmg, e.x, e.y); e.hitCd = 0.8; }
        break;
      }
    }
    // séparation légère entre monstres (évite les empilements)
    const alive = this.enemies.filter((e) => !e.dead);
    for (let i = 0; i < alive.length; i++) for (let j = i + 1; j < alive.length; j++) {
      const a = alive[i], b = alive[j], dx = b.x - a.x, dy = b.y - a.y, rr = (a.r + b.r) * 0.8, d2 = dx * dx + dy * dy;
      if (d2 < rr * rr && d2 > 0.01) { const d = Math.sqrt(d2), push = (rr - d) * 0.5, nx = dx / d, ny = dy / d; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push; }
    }
    this.enemies = this.enemies.filter((e) => !e.dead || e.deadT > 0);
  }

  hurtSnake(dmg, x, y) {
    if (this.iframes > 0 || this.state !== 'play') return;
    const armor = 1 - 0.08 * this.pmul('armor');
    this.hp -= dmg * armor; this.iframes = 0.35; this.hurtT = 0.5;
    this.fx.text(this.head.x, this.head.y - 40, '-' + Math.round(dmg * armor), '#ff4f6a', 22, 0.8);
    this.fx.burst(x, y, ['#ff4f6a', '#fff'], 8, 180); this.fx.quake(5); this.fx.blink('#ff2b4e', 0.22);
    this.o.sfx('hurt'); this.o.buzz('light'); this.o.onEvent('hit');
  }

  /* ------------------------------- objets ------------------------------- */
  updatePickups(dt) {
    const h = this.head, R = 70 * (1 + 0.45 * this.pmul('magnet'));
    for (const p of this.pickups) {
      p.t += dt;
      const d = Math.hypot(h.x - p.x, h.y - p.y);
      if (p.pull || d < R) { p.pull = true; const sp = 380 + p.t * 200; p.x += ((h.x - p.x) / (d || 1)) * sp * dt; p.y += ((h.y - p.y) / (d || 1)) * sp * dt; }
      if (d < HEAD_R + 8) {
        p.done = true;
        if (p.kind === 'gem') { this.gems++; this.gainXp(p.v); this.o.sfx('gem'); }
        else if (p.kind === 'coin') { this.coins += p.v; this.fx.text(p.x, p.y - 20, '+' + p.v, '#ffd24a', 18); this.o.sfx('coin'); }
        else if (p.kind === 'heart') { this.heal(this.maxHp * 0.2); }
        else if (p.kind === 'magnet') { for (const q of this.pickups) if (q.kind === 'gem') q.pull = true; this.o.sfx('chest'); }
      }
    }
    this.pickups = this.pickups.filter((p) => !p.done);
    if (this.pickups.length > 260) this.pickups.splice(0, this.pickups.length - 260);
  }
  heal(v) { const b = this.hp; this.hp = Math.min(this.maxHp, this.hp + v); if (this.hp - b > 1) { this.fx.text(this.head.x, this.head.y - 46, '+' + Math.round(this.hp - b), '#3ddc97', 22); this.o.sfx('heal'); this.happyT = 0.8; } }

  xpNeed() { return Math.round(3 + this.level * 3 + Math.pow(this.level, 1.5)); }
  gainXp(v) {
    this.xp += v;
    while (this.xp >= this.xpNeed()) { this.xp -= this.xpNeed(); this.level++; this.pendingLevels++; }
  }

  /* --------------------------- montée de niveau --------------------------- */
  /** Trois choix : nouveau segment armé, amélioration d'un module, ou bonus passif. */
  rollChoices() {
    const owned = this.o.owned, out = [], used = new Set();
    const pool = [];
    if (this.len < MAX_MODULES) for (const id of owned) pool.push({ kind: 'new', id, w: this.len < 3 ? 9 : 5 });
    for (let i = 0; i < this.modules.length; i++) if (this.modules[i].lvl < 5) pool.push({ kind: 'up', i, id: this.modules[i].id, w: 6 });
    for (const [k, p] of Object.entries(PASSIVES)) {
      if (k === 'heal') { if (this.hp < this.maxHp * 0.6) pool.push({ kind: 'passive', id: k, w: 8 }); continue; }
      if (this.pmul(k) < p.max) pool.push({ kind: 'passive', id: k, w: 3 });
    }
    // tant que le serpent est court, on garantit un nouveau segment armé (le plaisir de grandir)
    if (this.len < 4) { const news = pool.filter((c) => c.kind === 'new'); if (news.length) { const c = pick(news); out.push(c); used.add(c.kind + c.id); pool.splice(pool.indexOf(c), 1); } }
    while (out.length < 3 && pool.length) {
      const total = pool.reduce((s, c) => s + c.w, 0); let r = Math.random() * total, c = pool[pool.length - 1];
      for (const x of pool) { r -= x.w; if (r <= 0) { c = x; break; } }
      pool.splice(pool.indexOf(c), 1);
      const key = c.kind + c.id + (c.i ?? '');
      if (!used.has(key)) { used.add(key); out.push(c); }
    }
    return out;
  }
  openLevelUp() {
    this.levelOpen = true; this.paused = true; this.happyT = 2;
    this.o.sfx('levelup'); this.o.onEvent('levelup');
    this.o.onLevelUp(this.rollChoices(), (c) => this.applyChoice(c), () => this.rollChoices());
  }
  applyChoice(c) {
    if (c.kind === 'new') { this.addModule(c.id); this.o.onEvent('length', this.len); }
    else if (c.kind === 'up') this.modules[c.i].lvl++;
    else if (c.id === 'heal') this.heal(this.maxHp * 0.4);
    else { this.passive[c.id] = this.pmul(c.id) + 1; if (c.id === 'armor') { this.maxHp *= 1.15; this.hp += this.maxHp * 0.15; } }
    this.pendingLevels--; this.levelOpen = false; this.resume();
    this.fx.ring(this.head.x, this.head.y, '#ffe14a', 10, 110, 0.45, 8);
  }

  /* ---------------------------- fin de partie ---------------------------- */
  down() {
    if (this.state !== 'play') return;
    this.state = 'down'; this.hp = 0; this.o.sfx('ko'); this.o.buzz('heavy'); this.fx.quake(12);
    this.pushHud();
    setTimeout(() => this.o.onDown(this), 900);
  }
  revive(pct) {
    this.revives++; this.state = 'play'; this.hp = this.maxHp * pct; this.iframes = 2.5; this.paused = false; this.last = performance.now();
    const h = this.head; this.fx.ring(h.x, h.y, '#ff5c9d', 10, 320, 0.6, 14); this.fx.blink('#ff9cc4', 0.5);
    for (const e of this.enemies) if (!e.dead && dist2(e.x, e.y, h.x, h.y) < 320 * 320) { if (e === this.guardian) { const a = Math.atan2(e.y - h.y, e.x - h.x); e.knock.x += Math.cos(a) * 600; e.knock.y += Math.sin(a) * 600; } else this.killEnemy(e); }
    this.foeShots = []; this.o.sfx('levelup');
  }
  giveUp() { this.end(false); }
  win() { if (this.state === 'play') { this.state = 'won'; this.o.sfx('victory'); this.end(true); } }
  end(win) {
    if (this.over) return; this.over = true; this.state = win ? 'won' : 'lost'; this.pushHud();
    const g = this.guardian;
    const progress = this.mode === 'arena' ? 0 : clamp(((this.wave - 1) + (g ? 1 - Math.max(0, g.hp) / g.maxHp : 0)) / (this.waves + 1));
    this.o.onEnd({
      win, hpPct: clamp(this.hp / this.maxHp), revives: this.revives, enemyHpPct: 1 - progress, waves: this.mode === 'arena' ? this.wave - 1 : 0,
      kills: this.kills, bosses: this.bosses, len: this.maxLen, gems: this.gems, coins: this.coins, turbos: this.turbos, level: this.level,
    });
  }

  pushHud() {
    this.o.hud.player(this.hp / this.maxHp, Math.max(0, Math.ceil(this.hp)));
    this.o.hud.xp(this.xp / this.xpNeed(), this.level);
    this.o.hud.turbo(this.turboCd / this.turboCdMax);
    this.o.hud.progress(this.mode === 'arena' ? null : clamp(((this.wave - 1) + this.waveT / this.waveDur) / this.waves), this.coins, this.kills);
    this.o.hud.modules(this.modules);
  }

  /* -------------------------------- rendu -------------------------------- */
  makeFloor() {
    // sol uni (dégradé large) : les écailles hexagonales sont tracées en coordonnées monde, sans joints
    const th = this.theme, g = this.ctx.createLinearGradient(0, 0, ARENA_W, ARENA_H);
    g.addColorStop(0, th.ground[0][1]); g.addColorStop(1, th.ground[1][1]);
    return g;
  }
  drawScales(ctx, x0, y0, x1, y1) {
    const r = 26, w = Math.sqrt(3) * r, hstep = r * 1.5;
    const r0 = Math.max(0, Math.floor(y0 / hstep) - 1), r1 = Math.min(Math.ceil(ARENA_H / hstep), Math.ceil(y1 / hstep) + 1);
    const c0 = Math.max(0, Math.floor(x0 / w) - 1), c1 = Math.min(Math.ceil(ARENA_W / w) + 1, Math.ceil(x1 / w) + 1);
    ctx.beginPath();
    for (let row = r0; row <= r1; row++) for (let col = c0; col <= c1; col++) {
      const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * hstep;
      for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3, px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.closePath();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2; ctx.stroke();
  }
  makeDecor() {
    const th = this.theme, out = [];
    for (let i = 0; i < 70; i++) out.push({ x: rand(40, ARENA_W - 40), y: rand(40, ARENA_H - 40), s: rand(0.6, 1.4), c: pick(th.city), k: Math.floor(rand(3)), r: rand(TAU) });
    return out;
  }

  render() {
    const ctx = this.ctx, w = this.w, h = this.h, z = this.zoom;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#03211f'; ctx.fillRect(0, 0, w, h);
    const sh = this.fx.shake, ox = rand(-sh, sh) * 0.5, oy = rand(-sh, sh) * 0.5;
    // caméra : légèrement en avance dans la direction de la tête
    const look = 40;
    this.camX = lerp(this.camX ?? this.head.x, this.head.x + Math.cos(this.head.a) * look, 0.12);
    this.camY = lerp(this.camY ?? this.head.y, this.head.y + Math.sin(this.head.a) * look, 0.12);
    ctx.save();
    ctx.translate(w / 2 + ox, h / 2 + oy); ctx.scale(z, z); ctx.translate(-this.camX, -this.camY);
    const vx0 = this.camX - w / 2 / z - 60, vx1 = this.camX + w / 2 / z + 60, vy0 = this.camY - h / 2 / z - 60, vy1 = this.camY + h / 2 / z + 60;
    const inView = (x, y, m = 0) => x > vx0 - m && x < vx1 + m && y > vy0 - m && y < vy1 + m;
    // sol + bord de l'arène
    ctx.fillStyle = this.floor; ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, ARENA_W, ARENA_H); ctx.clip(); this.drawScales(ctx, vx0, vy0, vx1, vy1); ctx.restore();
    ctx.lineWidth = 14; ctx.strokeStyle = this.theme.line; ctx.globalAlpha = 0.5 + 0.2 * Math.sin(this.t * 3);
    ctx.strokeRect(-7, -7, ARENA_W + 14, ARENA_H + 14); ctx.globalAlpha = 1;
    for (const d of this.decor) if (inView(d.x, d.y, 40)) this.drawDecor(ctx, d);
    // zones de plasma
    for (const zz of this.zones) { const a = clamp(zz.life / 0.6); const g = ctx.createRadialGradient(zz.x, zz.y, 2, zz.x, zz.y, zz.r); g.addColorStop(0, `rgba(125,255,90,${0.45 * a})`); g.addColorStop(1, 'rgba(125,255,90,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(zz.x, zz.y, zz.r, 0, TAU); ctx.fill(); }
    // objets
    for (const p of this.pickups) if (inView(p.x, p.y)) this.drawPickup(ctx, p);
    // ennemis (du haut vers le bas pour la profondeur)
    const foes = this.enemies.filter((e) => inView(e.x, e.y, 80)).sort((a, b) => a.y - b.y);
    for (const e of foes) this.drawEnemy(ctx, e);
    // serpent
    this.drawSnake(ctx);
    // tirs
    for (const s of this.shots) this.drawShot(ctx, s);
    for (const s of this.foeShots) if (inView(s.x, s.y)) { ctx.fillStyle = s.color; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 1.8, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(s.x - 3, s.y - 3, 3, 0, TAU); ctx.fill(); }
    for (const b of this.bolts) { ctx.strokeStyle = `rgba(210,184,255,${b.life / 0.22})`; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.beginPath(); b.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); }
    this.fx.draw(ctx);
    this.fx.drawTexts(ctx); // chiffres de dégâts, gains
    ctx.restore();
    if (this.fx.flash > 0) { ctx.fillStyle = this.fx.flashColor; ctx.globalAlpha = this.fx.flash * 0.4; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; }
    // flèche vers le gardien hors écran
    const g = this.guardian;
    if (g && !g.dead && !inView(g.x, g.y, -60)) {
      const a = Math.atan2(g.y - this.camY, g.x - this.camX), R = Math.min(w, h) * 0.42;
      ctx.save(); ctx.translate(w / 2 + Math.cos(a) * R, h / 2 + Math.sin(a) * R); ctx.rotate(a);
      ctx.fillStyle = g.boss ? '#ff4f8b' : '#ffd24a'; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -13); ctx.lineTo(-4, 0); ctx.lineTo(-10, 13); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  drawDecor(ctx, d) {
    ctx.save(); ctx.translate(d.x, d.y); ctx.scale(d.s, d.s); ctx.globalAlpha = 0.55;
    if (this.world === 'candy') {
      if (d.k === 0) { ctx.fillStyle = '#fff'; ctx.fillRect(-2, 0, 4, 22); ctx.fillStyle = d.c; ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 4.5); ctx.stroke(); }
      else { ctx.fillStyle = d.c; heartPath(ctx, 0, 0, 9); ctx.fill(); }
    } else if (this.world === 'harbor') {
      ctx.strokeStyle = d.c; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 22, 8, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 0, 12, 4, 0, 0, TAU); ctx.stroke();
    } else if (this.world === 'frost') {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.rotate(d.r); for (let k = 0; k < 6; k++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 12); ctx.moveTo(0, 7); ctx.lineTo(4, 10); ctx.moveTo(0, 7); ctx.lineTo(-4, 10); ctx.stroke(); }
    } else { // cristaux (désert, glitch)
      ctx.rotate(d.r * 0.2); ctx.fillStyle = d.c; ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(-5, -10); ctx.lineTo(0, -18); ctx.lineTo(5, -10); ctx.lineTo(8, 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.moveTo(-5, -10); ctx.lineTo(0, -18); ctx.lineTo(0, 8); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  drawPickup(ctx, p) {
    const bob = Math.sin(p.t * 6 + p.x) * 2;
    if (p.kind === 'gem') {
      const s = p.v >= 4 ? 8 : 6;
      ctx.save(); ctx.translate(p.x, p.y + bob);
      ctx.fillStyle = 'rgba(57,228,255,0.25)'; ctx.beginPath(); ctx.arc(0, 0, s * 1.8, 0, TAU); ctx.fill();
      ctx.fillStyle = p.v >= 4 ? '#ff5c9d' : '#39e4ff'; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.75, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.75, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(-s * 0.75, 0); ctx.lineTo(0, -s * 0.2); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (p.kind === 'coin') {
      ctx.fillStyle = '#e09a10'; ctx.beginPath(); ctx.arc(p.x, p.y + bob + 2, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.arc(p.x, p.y + bob, 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff3a6'; ctx.beginPath(); ctx.arc(p.x - 3, p.y + bob - 3, 3, 0, TAU); ctx.fill();
    } else if (p.kind === 'heart') {
      ctx.fillStyle = '#ff5c9d'; heartPath(ctx, p.x, p.y + bob, 11); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    } else {
      ctx.save(); ctx.translate(p.x, p.y + bob); ctx.strokeStyle = '#ff4f6a'; ctx.lineWidth = 7; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, TAU); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-10, 6); ctx.moveTo(10, 0); ctx.lineTo(10, 6); ctx.stroke(); ctx.restore();
    }
  }

  drawEnemy(ctx, e) {
    const a = e.dead ? clamp(e.deadT / 0.3) : 1 - e.spawnT / 0.4 * 0.7;
    ctx.save(); ctx.globalAlpha = clamp(a);
    // ombre
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.7, e.r * 0.9, e.r * 0.3, 0, 0, TAU); ctx.fill();
    if (e.elite || e.big) { const c = e.boss ? '255,43,214' : '255,210,74'; const g = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, e.r * 1.6); g.addColorStop(0, `rgba(${c},0.35)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.6, 0, TAU); ctx.fill(); }
    ctx.translate(e.x, e.y + e.r * 0.75); ctx.scale(-e.face || 1, 1);
    const meta = MONSTER_META[e.type] || MONSTER_META.blob;
    drawMonster(ctx, e.type, { x: 0, y: meta.fly ? -4 : 0, scale: e.scale * (e.dead ? 1 + (1 - a) * 0.4 : 1), pal: e.pal, t: e.t, wind: e.wind, strike: e.strike, kind: e.wind > 0 || e.strike > 0 ? (e.role.shoot ? 'shot' : 'swipe') : null, stun: false, enraged: e.boss && e.hp < e.maxHp * 0.4, hurt: e.hurt });
    ctx.restore();
    if (e.burn > 0 && !e.dead) { ctx.fillStyle = 'rgba(125,255,90,0.7)'; for (let k = 0; k < 2; k++) { const q = (this.t * 2 + k * 0.5) % 1; ctx.beginPath(); ctx.arc(e.x + (k ? 8 : -8), e.y - q * e.r, Math.max(0.01, 4 * (1 - q)), 0, TAU); ctx.fill(); } }
    // barre de vie (élites et dégâts subis)
    if (!e.dead && !e.big && e.hp < e.maxHp) {
      const wv = e.r * 1.6; ctx.fillStyle = 'rgba(20,10,50,0.7)'; ctx.fillRect(e.x - wv / 2, e.y - e.r - 12, wv, 5);
      ctx.fillStyle = e.elite ? '#ffc531' : '#ff4f6a'; ctx.fillRect(e.x - wv / 2, e.y - e.r - 12, wv * clamp(e.hp / e.maxHp), 5);
    }
  }

  drawShot(ctx, s) {
    if (s.kind === 'heart') { ctx.fillStyle = 'rgba(255,156,196,0.35)'; ctx.beginPath(); ctx.arc(s.x, s.y, 12, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff5c9d'; heartPath(ctx, s.x, s.y, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); }
    else if (s.kind === 'star') {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(this.t * 14); ctx.fillStyle = '#ffd24a'; ctx.beginPath();
      for (let k = 0; k < 10; k++) { const r = k % 2 ? s.r * 0.45 : s.r, a = (k * Math.PI) / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    } else if (s.kind === 'plasma') { ctx.fillStyle = '#7dff5a'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x - 3, s.y - 3, 3, 0, TAU); ctx.fill(); }
    else if (s.kind === 'rocket') {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vy, s.vx));
      ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-18 - Math.random() * 6, 0); ctx.lineTo(-10, 4); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-10, -5, 16, 10, 4); ctx.fill(); ctx.fillStyle = '#ff4f4f'; ctx.beginPath(); ctx.moveTo(6, -5); ctx.lineTo(13, 0); ctx.lineTo(6, 5); ctx.fill(); ctx.restore();
    }
  }

  drawSnake(ctx) {
    const pal = resolvePal(this.o.loadout.skin, this.t), n = this.len;
    const blink = this.iframes > 0 && this.state === 'play' && this.revives > 0 && Math.floor(this.t * 16) % 2 === 0 && this.iframes > 0.4;
    ctx.save(); if (blink) ctx.globalAlpha = 0.55;
    // queue (petite antenne-cœur)
    const tail = this.segPos(n + 1);
    if (this.turbo > 0) { ctx.fillStyle = 'rgba(139,227,58,0.35)'; for (let i = 0; i <= n; i++) { const p = this.segPos(i); ctx.beginPath(); ctx.arc(p.x, p.y, SEG_R + 8, 0, TAU); ctx.fill(); } }
    ctx.fillStyle = pal.accent; heartPath(ctx, tail.x, tail.y, 9); ctx.fill();
    // segments, de la queue vers la tête
    for (let i = n; i >= 1; i--) {
      const p = this.segPos(i), mod = this.modules[i - 1];
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + SEG_R * 0.75, SEG_R, SEG_R * 0.35, 0, 0, TAU); ctx.fill();
      const g = ctx.createRadialGradient(p.x - 6, p.y - 7, 2, p.x, p.y, SEG_R * 1.1); g.addColorStop(0, pal.shell); g.addColorStop(0.75, pal.shell); g.addColorStop(1, pal.shellShade);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, SEG_R, 0, TAU); ctx.fill();
      // anneau coloré du segment (alternance couleur principale / accent, comme les rayures de Layjou)
      ctx.strokeStyle = i % 2 ? pal.main : pal.accent; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(p.x, p.y, SEG_R - 3, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      // module d'arme orienté vers sa cible
      if (mod) {
        if (mod.id === 'saber' && mod.blades) {
          for (const b of mod.blades) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a + Math.PI / 2); ctx.fillStyle = 'rgba(57,228,255,0.35)'; ctx.beginPath(); ctx.ellipse(0, 0, 7, 17, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#b5fbff'; ctx.beginPath(); ctx.ellipse(0, 0, 3.5, 13, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        }
        ctx.save(); ctx.translate(p.x, p.y - 4); ctx.rotate(mod.ang); ctx.scale(0.55, 0.55); ctx.translate(-6, 0);
        drawWeapon(ctx, mod.id, this.t, MODULES[mod.id].color);
        ctx.restore();
        if (mod.lvl > 1) { ctx.fillStyle = '#1a1240'; ctx.beginPath(); ctx.arc(p.x + 12, p.y + 11, 7, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffe14a'; ctx.font = '700 10px Fredoka Variable, system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(mod.lvl), p.x + 12, p.y + 11.5); }
      }
    }
    // tête : Layjou, toujours face au joueur, penchée vers sa direction
    const h = this.head, dx = Math.cos(h.a), dy = Math.sin(h.a);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(h.x, h.y + HEAD_R * 0.9, HEAD_R * 1.1, HEAD_R * 0.38, 0, 0, TAU); ctx.fill();
    const eyes = this.state === 'down' || this.state === 'lost' ? 'ko' : this.hurtT > 0 ? 'hurt' : this.happyT > 0 || this.state === 'won' ? 'happy' : (this.guardian && !this.guardian.dead ? 'focus' : 'open');
    const mouth = this.state === 'down' || this.state === 'lost' ? 'sad' : this.hurtT > 0 ? 'grit' : this.happyT > 0 || this.state === 'won' ? 'open' : this.turbo > 0 ? 'open' : 'smile';
    const blinkT = (this.t % 3.6) > 3.48 ? 1 : 0;
    drawLayjouHead(ctx, h.x, h.y - 4, HEAD_R / 52, {
      skin: this.o.loadout.skin, accessory: this.o.loadout.accessory, t: this.t, tilt: clamp(dx * 0.28, -0.3, 0.3),
      pose: { eyes, mouth, lookX: dx, lookY: dy, blink: blinkT, turn: clamp(dx * 0.35, -0.35, 0.35) },
    });
    if (this.o.loadout.accessory === 'bowtie') drawBowtie(ctx, h.x, h.y + HEAD_R * 0.85, 0.7);
    ctx.restore();
  }
}

/**
 * Serpent décoratif pour les menus (accueil, hangar, résultats) : il ondule sur place.
 * @param {{skin:string, accessory:string, weapon?:string|null, mood?:'happy'|'sad'|'open'}} look
 */
export function drawSnakePreview(ctx, w, h, t, look) {
  const pal = resolvePal(look.skin, t), n = 5, scale = Math.min(w / 300, h / 230);
  const cx = w / 2, cy = h * 0.6, R = SEG_R * scale * 1.25, gap = 34 * scale;
  const pts = [];
  for (let i = 0; i <= n + 1; i++) {
    const k = i / (n + 1);
    pts.push({ x: cx + (k - 0.42) * (n + 1) * gap * -0.9, y: cy + Math.sin(t * 2.2 - i * 0.9) * 14 * scale + k * 10 * scale });
  }
  // socle lumineux
  const g = ctx.createRadialGradient(cx, cy + 34 * scale, 4, cx, cy + 34 * scale, w * 0.45);
  g.addColorStop(0, 'rgba(139,227,58,0.45)'); g.addColorStop(0.6, 'rgba(57,228,255,0.15)'); g.addColorStop(1, 'rgba(57,228,255,0)');
  ctx.save(); ctx.translate(cx, cy + 34 * scale); ctx.scale(1, 0.24); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w * 0.45, 0, TAU); ctx.fill(); ctx.restore();
  const tail = pts[n + 1];
  ctx.fillStyle = pal.accent; heartPath(ctx, tail.x, tail.y, 10 * scale); ctx.fill();
  for (let i = n; i >= 1; i--) {
    const p = pts[i];
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + R * 0.8, R, R * 0.35, 0, 0, TAU); ctx.fill();
    const sg = ctx.createRadialGradient(p.x - R * 0.35, p.y - R * 0.4, 2, p.x, p.y, R * 1.1);
    sg.addColorStop(0, pal.shell); sg.addColorStop(0.75, pal.shell); sg.addColorStop(1, pal.shellShade);
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, TAU); ctx.fill();
    ctx.strokeStyle = i % 2 ? pal.main : pal.accent; ctx.lineWidth = 5 * scale; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.01, R - 3 * scale), Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    if (i === 1 && look.weapon) { ctx.save(); ctx.translate(p.x, p.y - 4 * scale); ctx.rotate(-0.4); ctx.scale(0.62 * scale, 0.62 * scale); ctx.translate(-6, 0); drawWeapon(ctx, look.weapon, t); ctx.restore(); }
    else if (i === 1 || i === 3) { ctx.fillStyle = pal.accent; heartPath(ctx, p.x, p.y - 2 * scale, 5 * scale); ctx.fill(); }
  }
  const hd = pts[0], mood = look.mood || 'open';
  drawLayjouHead(ctx, hd.x, hd.y - 8 * scale, (HEAD_R * 1.45 * scale) / 52, {
    skin: look.skin, accessory: look.accessory, t, tilt: Math.sin(t * 1.6) * 0.08,
    pose: { eyes: mood === 'sad' ? 'hurt' : mood === 'happy' ? 'happy' : 'open', mouth: mood === 'sad' ? 'sad' : mood === 'happy' ? 'open' : 'smile', lookX: Math.sin(t * 0.9) * 0.6, lookY: 0.2, blink: (t % 3.4) > 3.28 ? 1 : 0 },
  });
  if (look.accessory === 'bowtie') drawBowtie(ctx, hd.x, hd.y + 30 * scale, scale);
}

export function drawBowtie(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#ff3b6b';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14, -8); ctx.quadraticCurveTo(-17, 0, -14, 8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14, -8); ctx.quadraticCurveTo(17, 0, 14, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.fill(); ctx.restore();
}
