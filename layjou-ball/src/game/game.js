/* Écran de partie (portage de lib/game/game_screen.dart) : boucle, visée, HUD, choix de compétences, K.O., résultats, pause. */
import { S } from '../core/store.js';
import { Flow } from '../core/retention.js';
import { Ads } from '../core/ads.js';
import { Sfx } from '../core/sfx.js';
import { Haptic } from '../core/haptics.js';
import { Economy } from '../core/config.js';
import { t, tx, fmt, short } from '../core/i18n.js';
import { clamp, elasticOut } from '../core/util.js';
import { stagesPerWorld, totalStages, stageCoins, stageXp, heroImg, faceImg } from '../data/catalog.js';
import { Engine, W, H, ROWS, DANGER_Y } from './engine.js';
import { Board } from './board.js';
import { buildBackdrop } from './art.js';
import { skillDefs, tierColor } from './skills.js';
import { el, jelly, glass, coin, gem, toast, esc, bind, C, $ } from '../ui/dom.js';
import { icon } from '../ui/icons.js';

const EXPRS = ['happy', 'wow', 'excited', 'worried', 'grumpy', 'sad', 'laugh', 'smug'];
const TURN_SPEED = 1 / 0.6, SHOW_DELAY = 2.4, DOWN_DELAY = 1.6;

function loadImg(src) { const im = new Image(); im.decoding = 'async'; im.src = src; return im; }

/**
 * Lance une partie. Renvoie une promesse résolue avec 'home' | 'next' | 'retry' | 'lab'.
 */
export function runGame(stageIndex, arena = false) {
  return new Promise((resolve) => new GameScreen(stageIndex, arena, resolve));
}

class GameScreen {
  constructor(stageIndex, arena, resolve) {
    this.stageIndex = stageIndex; this.arena = arena; this.resolve = resolve;
    this.paused = false; this.resultsDone = false; this.fromDown = false; this.videoReviveUsed = false; this.doubled = false;
    this.facing = 0; this.facingTarget = 0; this.showcase = 0; this.endT = 0;
    this.expr = 'base'; this.exprT = 0; this.bounceN = 0;
    this.last = 0; this.hudT = 0; this.overlayKey = '';
    const skin = S.d.skin;
    this.images = { hero: loadImg(heroImg(skin, 'stand')), side: loadImg(heroImg(skin, 'side')), back: loadImg(heroImg(skin, 'back')), antijou: loadImg(heroImg('antijou', 'stand')), faces: {} };
    for (const x of EXPRS) this.images.faces[x] = loadImg(faceImg(skin, x));
    this.buildDom();
    this.newEngine();
    this.frame = (ts) => this.tick(ts);
    this.raf = requestAnimationFrame(this.frame);
  }

  newEngine() {
    this.e = new Engine({ stageIndex: this.arena ? -1 : this.stageIndex, arena: this.arena, onEvent: (ev, at, v) => this.onEvent(ev, at, v) });
    this.board = new Board(this.e, this.images);
    this.board.backdrop = buildBackdrop(this.e.world.id, W, H, DANGER_Y + 40, Math.min(2, window.devicePixelRatio || 1));
    this.shownPhase = 'intro';
  }

  /* ----------------------------------- DOM ----------------------------------- */
  buildDom() {
    this.root = el(`<section class="game">
      <div class="g-top"></div>
      <div class="g-board"><canvas></canvas></div>
      <div class="g-bottom"></div>
      <button class="round-btn ff tap" data-act="hurry" hidden>${icon('forward')}</button>
      <div class="g-layer"></div>
    </section>`);
    document.body.appendChild(this.root);
    requestAnimationFrame(() => this.root.classList.add('in'));
    this.cv = $('canvas', this.root);
    this.g = this.cv.getContext('2d');
    this.boardEl = $('.g-board', this.root);
    this.layer = $('.g-layer', this.root);
    this.ffBtn = $('.ff', this.root);
    bind(this.root, {
      pause: () => { if (['aim', 'fly', 'enemy'].includes(this.e.phase)) { this.paused = true; this.renderOverlay(true); } },
      hurry: () => { this.e.hurry(); Haptic.light(); },
      resume: () => { this.paused = false; this.last = 0; this.renderOverlay(true); },
      sound: () => { S.d.sound = !S.d.sound; S.save(); this.renderOverlay(true); },
      quit: () => { this.paused = false; this.e.giveUp(); this.renderOverlay(true); },
      pick: (b) => { Haptic.medium(); this.e.pick(b.dataset.id); this.renderOverlay(true); this.renderHud(); },
      rerollVideo: async () => { const ok = await Ads.showRewarded(t('Relancer', 'Reroll')); if (ok) this.e.reroll(); else toast(t('Vidéo indisponible pour le moment.', 'No video available right now.'), C.red); this.renderOverlay(true); },
      rerollCredits: () => { if (S.spendCredits(Economy.rerollCost)) this.e.reroll(); else this.askCredits(); this.renderOverlay(true); },
      reviveVideo: async () => {
        const ok = await Ads.showRewarded(t('Continuer', 'Continue'));
        if (ok) { this.videoReviveUsed = true; this.e.revive(); Sfx.play('levelup'); } else toast(t('Vidéo indisponible pour le moment.', 'No video available right now.'), C.red);
        this.renderOverlay(true);
      },
      reviveCredits: () => { if (S.spendCredits(this.reviveCost)) { this.e.revive(); Sfx.play('levelup'); } else this.askCredits(); this.renderOverlay(true); },
      giveUp: () => { this.fromDown = true; this.e.giveUp(); this.renderOverlay(true); },
      double: async () => {
        if (this.doubled) return;
        const ok = await Ads.showRewarded(t('Doubler les pièces', 'Double the coins'));
        if (ok) { this.doubled = true; S.addCoins(this.rewardCoins); Sfx.play('coin'); toast(fmt(t('+{n} pièces !', '+{n} coins!'), { n: this.rewardCoins }), C.goldDark, 'coin'); }
        else toast(t('Vidéo indisponible pour le moment.', 'No video available right now.'), C.red);
        this.renderOverlay(true);
      },
      leave: (b) => this.leave(b.dataset.x),
    });
    // visée : glisser pour viser, relâcher pour tirer
    const pos = (ev) => { const r = this.cv.getBoundingClientRect(); return this.board.toLogical(ev.clientX - r.left, ev.clientY - r.top, r.width, r.height); };
    this.cv.addEventListener('pointerdown', (ev) => { if (this.e.phase !== 'aim' || this.paused) return; this.cv.setPointerCapture(ev.pointerId); this.aiming = true; this.board.aim = this.e.dirTo(pos(ev)); });
    this.cv.addEventListener('pointermove', (ev) => { if (!this.aiming || this.e.phase !== 'aim' || this.paused) return; this.board.aim = this.e.dirTo(pos(ev)); });
    const release = () => {
      if (!this.aiming) return;
      this.aiming = false;
      if (this.e.phase === 'aim' && this.board.aim) {
        this.e.fire(this.board.aim);
        if (!S.d.tutorial) { S.d.tutorial = true; S.save(); }
      }
      this.board.aim = null;
    };
    this.cv.addEventListener('pointerup', release);
    this.cv.addEventListener('pointercancel', () => { this.aiming = false; this.board.aim = null; });
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);
    this.resize();
  }

  resize() {
    const r = this.boardEl.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cw = r.width; this.ch = r.height;
    this.cv.width = Math.round(r.width * this.dpr);
    this.cv.height = Math.round(r.height * this.dpr);
  }

  /* --------------------------------- boucle --------------------------------- */
  tick(ts) {
    if (this.closed) return;
    const dt = this.last ? Math.min(0.05, (ts - this.last) / 1000) : 0.016;
    this.last = ts;
    const e = this.e;
    if (!this.paused) {
      e.update(dt);
      const ended = e.phase === 'win' || e.phase === 'lose' || e.phase === 'down';
      if (e.phase === 'intro' && e.phaseT > 0.45) this.facingTarget = 1;
      if (['aim', 'fly', 'enemy', 'choice'].includes(e.phase)) this.facingTarget = 1;
      if (ended) { this.facingTarget = 0; this.endT += dt; } else this.endT = 0;
      const step = TURN_SPEED * dt;
      this.facing = Math.abs(this.facing - this.facingTarget) <= step ? this.facingTarget : this.facing + (this.facingTarget > this.facing ? step : -step);
      const showTarget = ended && this.facing < 0.05 && !this.overlayVisible ? 1 : 0;
      this.showcase += (showTarget - this.showcase) * Math.min(1, dt * 6);
      if (ended) { this.expr = this.baseExpr(); this.exprT = 0; }
      else if (this.exprT > 0) { this.exprT -= dt; if (this.exprT <= 0) this.expr = this.baseExpr(); }
      else this.expr = this.baseExpr();
      if (e.phase !== this.shownPhase) {
        this.shownPhase = e.phase;
        if (e.phase === 'win' || e.phase === 'lose') this.finish(e.phase === 'win');
      }
    }
    this.board.facing = this.facing; this.board.showcase = this.showcase; this.board.expression = this.expr;
    this.board.render(this.g, this.cw, this.ch, this.dpr);
    this.hudT += dt;
    if (this.hudT > 0.1) { this.hudT = 0; this.renderHud(); }
    this.renderOverlay();
    this.ffBtn.hidden = e.phase !== 'fly';
    this.ffBtn.classList.toggle('on', e.speedMul > 1.5);
    this.raf = requestAnimationFrame(this.frame);
  }

  /** Le panneau de fin n'apparaît qu'après que Layjou s'est retourné et a montré son visage. */
  get overlayVisible() {
    const e = this.e;
    return (e.phase === 'down' && this.endT >= DOWN_DELAY) || ((e.phase === 'win' || e.phase === 'lose') && (this.endT >= SHOW_DELAY || this.fromDown));
  }

  baseExpr() {
    const e = this.e;
    if (e.phase === 'win') return 'laugh';
    if (e.phase === 'down' || e.phase === 'lose') return 'sad';
    if (e.hp < e.maxHp * 0.35) return 'worried';
    if (e.phase === 'aim' && e.dangerLevel >= (ROWS - 1) / ROWS) return 'worried';
    return 'base';
  }

  say(x, tt) { this.expr = x; this.exprT = tt; }

  onEvent(ev, at, v) {
    switch (ev) {
      case 'shoot': Sfx.play('shoot', 0.5, 60); break;
      case 'hit': if (++this.bounceN % 2 === 0) Sfx.play('hit', 0.45, 35); break;
      case 'crit': Sfx.play('crit', 0.6, 80); if (this.exprT <= 0) this.say('wow', 0.5); break;
      case 'kill': Sfx.play('kill', 0.7, 50); break;
      case 'bossKill': Sfx.play('boom'); this.say('laugh', 2); Haptic.boom(); break;
      case 'heroHit': Sfx.play('hurt'); this.say('sad', 1.1); Haptic.hurt(); break;
      case 'shieldBlock': Sfx.play('freeze'); this.say('smug', 1); break;
      case 'levelUp': Sfx.play('levelup'); this.say('excited', 1.5); Haptic.success(); break;
      case 'coin': Sfx.play('coin', 0.6); break;
      case 'heal': Sfx.play('coin', 0.4); this.say('happy', 0.8); break;
      case 'freeze': Sfx.play('freeze', 0.5, 120); break;
      case 'bolt': Sfx.play('zap', 0.5, 90); break;
      case 'blast': Sfx.play('boom', 0.7, 90); break;
      case 'win': Sfx.play('win'); Haptic.celebrate(); break;
      case 'down': Sfx.play('lose'); Haptic.fail(); break;
      case 'combo': this.say('excited', 1.2); Haptic.combo(Math.min(9, Math.floor(v / 3))); break;
      case 'danger': this.say('worried', 1.2); break;
      case 'wave': this.say('grumpy', 1.4); Haptic.heavy(); break;
      default:
    }
  }

  /* ----------------------------------- HUD ----------------------------------- */
  bar(k, c0, c1, h = 12, label = '') {
    return `<div class="hbar" style="--h:${h}px"><i style="width:${clamp(k, 0, 1) * 100}%;background:linear-gradient(90deg,${c0},${c1})"></i>${label ? `<span>${label}</span>` : ''}</div>`;
  }

  renderHud() {
    const e = this.e;
    const boss = e.currentBoss, showBoss = boss && !boss.dead;
    const label = this.arena ? t('Arène infinie', 'Endless Arena') : `${tx(e.world.name)} · ${e.stageInWorld + 1}/${stagesPerWorld}`;
    const prog = this.arena ? null : clamp(e.rowsSpawned / e.rowsTotal, 0, 1);
    $('.g-top', this.root).innerHTML = `<div class="g-row"><button class="round-btn sm tap" data-act="pause">${icon('pause')}</button>
      <div class="g-label"><b>${esc(label)}</b>${prog != null ? this.bar(prog, '#8be33a', '#3ddc97', 10) : `<small>${fmt(t('Rangées : {n}  ·  record {b}', 'Rows: {n}  ·  best {b}'), { n: e.turns, b: S.d.arenaBest })}</small>`}</div>
      <span class="pill">${coin(22)}<b>${short(e.coinsPicked)}</b></span></div>
      <div class="g-row"><span class="run-lvl">${e.runLevel}</span>${this.bar(e.runXp / e.xpNeed, '#7fe9ff', C.teal, 12)}</div>
      ${showBoss ? `<div class="g-row boss-row"><span style="color:${boss.boss ? C.pink : C.gold}">${icon('flame')}</span><b>${esc(tx(boss.name))}</b>${this.bar(boss.hp / boss.maxHp, '#ff8a9e', '#e0264e', 14, short(Math.max(0, boss.hp)))}</div>` : ''}`;
    const hpK = clamp(e.hp / e.maxHp, 0, 1);
    const [h0, h1] = hpK < 0.35 ? ['#ff8a9e', '#e0264e'] : ['#8df5c4', '#1fb57a'];
    const chips = Object.entries(e.skills).filter(([k]) => k !== 'heal').map(([k, lv]) => {
      const d = skillDefs[k];
      return `<span class="chip" style="--c:${d.color}">${icon(d.icon)}${lv > 1 ? `<i>${lv}</i>` : ''}</span>`;
    }).join('');
    $('.g-bottom', this.root).innerHTML = `<span class="hp-ic">${icon('heart')}</span><div class="hp-bar">${this.bar(hpK, h0, h1, 16, `${Math.ceil(Math.max(0, e.hp))}/${Math.round(e.maxHp)}`)}</div>
      <div class="chips">${chips}</div><span class="balls" style="--c:${S.ballDef.color}">● ×${e.ballCount}</span>`;
  }

  /* --------------------------------- overlays --------------------------------- */
  renderOverlay(force = false) {
    const e = this.e;
    let key = '';
    if (this.paused) key = 'pause';
    else if (e.phase === 'intro') key = 'intro';
    else if (e.phase === 'choice') key = `choice:${e.offer.join(',')}:${e.rerolledThisOffer}`;
    else if (e.phase === 'down' && this.overlayVisible) key = 'down';
    else if ((e.phase === 'win' || e.phase === 'lose') && this.overlayVisible) key = `result:${this.doubled}`;
    else if (e.phase === 'aim' && !S.d.tutorial) key = 'tuto';
    if (e.phase === 'intro' && this.layer.firstElementChild) this.animIntro();
    if (key === this.overlayKey && !force) return;
    this.overlayKey = key;
    const html = { pause: () => this.pauseHtml(), intro: () => this.introHtml(), down: () => this.downHtml(), tuto: () => this.tutoHtml() }[key] || (key.startsWith('choice') ? () => this.choiceHtml() : key.startsWith('result') ? () => this.resultHtml(e.phase === 'win') : () => '');
    this.layer.innerHTML = html();
  }

  dim(inner) { return `<div class="dim"><div class="dim-in">${inner}</div></div>`; }
  card(title, color, body) { return `<div class="pop static"><div class="pop-card">${body}</div><div class="pop-title" style="--c:${color}">${esc(title)}</div></div>`; }

  introHtml() {
    const e = this.e, boss = e.isBossStage, mini = e.isMiniBossStage;
    return `<div class="intro" style="--wc:${e.world.color}"><b class="intro-n">${this.arena ? t('ARÈNE', 'ARENA') : fmt(t('NIVEAU {n}', 'STAGE {n}'), { n: this.stageIndex + 1 })}</b>
      <span style="color:${e.world.color}">${esc(tx(e.world.name))}</span>
      ${boss || mini ? `<span class="intro-boss" style="--c:${boss ? C.pinkDark : C.goldDark}">${boss ? fmt(t('BOSS : {n}', 'BOSS: {n}'), { n: esc(tx(e.world.boss.name)) }) : fmt(t('MINI-BOSS : {n}', 'MINI-BOSS: {n}'), { n: esc(tx(e.world.miniBoss.name)) })}</span>` : ''}</div>`;
  }
  animIntro() {
    const n = this.layer.querySelector('.intro');
    if (!n) return;
    const pt = this.e.phaseT, k = clamp(pt / 0.35, 0, 1);
    n.style.opacity = pt > 0.85 ? clamp(1 - (pt - 0.85) / 0.25, 0, 1) : k;
    n.style.transform = `scale(${0.7 + 0.3 * elasticOut(k)})`;
  }

  tutoHtml() { return `<div class="tuto"><span class="tuto-hand">${icon('hand')}</span><span class="tuto-text">${t('Glisse pour viser, relâche pour tirer !', 'Drag to aim, release to shoot!')}</span></div>`; }

  choiceHtml() {
    const e = this.e;
    const cards = e.offer.map((id) => {
      const d = skillDefs[id], level = e.lv(id), desc = tx(d.desc[Math.min(level, d.desc.length - 1)]);
      const dots = d.max > 1 && d.max < 99 ? `<span class="dots">${Array.from({ length: d.max }, (_, i) => `<i class="${i < level ? 'on' : i === level ? 'next' : ''}"></i>`).join('')}</span>` : '';
      return `<button class="skill tap" data-act="pick" data-id="${id}" style="--c:${d.color};--tc:${tierColor[d.tier]}"><span class="sk-ic">${icon(d.icon)}</span>
        <span class="sk-txt"><b>${esc(tx(d.name))}${dots}</b><small>${esc(desc)}</small></span></button>`;
    }).join('');
    return this.dim(`<b class="lvlup">${t('NIVEAU SUPÉRIEUR !', 'LEVEL UP!')}</b><span class="lvlup-sub">${t('Choisis une compétence', 'Pick a skill')}</span>${cards}
      ${e.rerolledThisOffer ? '' : `<div class="row2">${jelly({ label: t('Relancer', 'Reroll'), icon: 'video', act: 'rerollVideo', color: C.violet, h: 48, fs: 17 })}${jelly({ html: `<span>${t('Relancer ', 'Reroll ')}</span>${gem(20)}<span>${Economy.rerollCost}</span>`, act: 'rerollCredits', color: C.pink, h: 48, fs: 17 })}</div>`}`);
  }

  get reviveCost() { return Economy.reviveCosts[Math.min(this.e.revives, Economy.reviveCosts.length - 1)]; }

  downHtml() {
    const canVideo = !this.videoReviveUsed && Ads.supported;
    return this.dim(this.card(t('Oh non !', 'Oh no!'), C.red, `<img class="face" src="${faceImg(S.d.skin, 'sad')}" alt="">
      <p class="pop-text">${t('Layjou est K.O. ! Continuer la partie ?', 'Layjou is K.O.! Keep playing?')}</p>
      <p class="pop-small">${t('Il reprend avec 60 % de PV et repousse les monstres proches.', 'Revives with 60% HP and blasts nearby monsters.')}</p>
      ${canVideo ? jelly({ label: t('Continuer (vidéo)', 'Continue (video)'), icon: 'video', act: 'reviveVideo', color: C.green, expand: true, pulse: true }) + '<div class="gap10"></div>' : ''}
      ${jelly({ html: `<span>${t('Continuer  ', 'Continue  ')}</span>${gem(24)}<span>${this.reviveCost}</span>`, act: 'reviveCredits', color: C.pink, expand: true, fs: 20 })}
      <button class="link tap" data-act="giveUp">${t('Abandonner', 'Give up')}</button>`));
  }

  resultHtml(win) {
    const e = this.e, arena = this.arena;
    const title = arena ? (this.newBest ? t('Nouveau record !', 'New record!') : t('Fin de l’Arène', 'Arena over')) : win ? t('Victoire !', 'Victory!') : t('Défaite', 'Defeat');
    const face = faceImg(S.d.skin, win || this.newBest ? 'laugh' : 'sad');
    const goals = Flow.nextGoals();
    const hasNext = win && !arena && this.stageIndex + 1 < totalStages;
    const stars = win && !arena ? `<span class="stars">${[0, 1, 2].map((i) => `<i class="${i < this.stars ? 'on' : ''}${i === 1 ? ' mid' : ''}">${icon('star')}</i>`).join('')}</span>` : '';
    const parts = [
      `<div class="res-top"><img class="face" src="${face}" alt="">${stars}</div>`,
      arena ? `<p class="pop-text s20">${fmt(t('{n} rangées survécues', '{n} rows survived'), { n: e.turns })}</p>` : '',
      glass(`<div class="res-amts"><span>${coin(28)}<b>+${short(this.rewardCoins * (this.doubled ? 2 : 1))}</b></span><span>${icon('sparkle')}<b>+${this.rewardXp} XP</b></span></div>`, { cls: 'pad10' }),
      this.levelsGained > 0 ? `<p class="gold center">${fmt(t('Niveau {n} atteint ! Le Labo s’agrandit.', 'Reached level {n}! The Lab expands.'), { n: S.d.level })}</p>` : '',
      this.sessionChest ? `<p class="gold center">${fmt(t('Coffre de session : +{c} pièces', 'Session chest: +{c} coins'), { c: this.sessionChest.coins })}${this.sessionChest.credits ? ` · +${this.sessionChest.credits} 💎` : ''}</p>` : '',
      Flow.sessionStreak > 1 && (win || arena) ? `<p class="mint center">${fmt(t('Série de session ×{m} sur les pièces', 'Session streak ×{m} on coins'), { m: Flow.streakMul().toFixed(1) })}</p>` : '',
      this.tip ? glass(`<div class="tip">${icon('bulb')}<span>${esc(this.tip)}</span></div>`, { tint: C.teal, cls: 'pad10' }) : '',
      goals.length ? `<p class="goal-line">${icon('flag')}<span>${esc(goals[0].text)}</span></p>` : '',
      !this.doubled && this.rewardCoins > 0 && Ads.supported ? jelly({ label: t('Doubler les pièces', 'Double the coins'), icon: 'video', act: 'double', color: C.goldDark, expand: true }) : '',
      `<div class="res-btns">${jelly({ icon: 'home', act: 'leave', data: { x: 'home' }, color: C.violet })}${hasNext ? jelly({ label: t('Suivant', 'Next'), icon: 'play', act: 'leave', data: { x: 'next' }, color: C.green, pulse: true }) : jelly({ label: t('Rejouer', 'Retry'), icon: 'replay', act: 'leave', data: { x: 'retry' }, color: C.teal, pulse: !win })}${!win && !arena ? jelly({ icon: 'flask', act: 'leave', data: { x: 'lab' }, color: C.pink }) : ''}</div>`,
    ];
    return this.dim(this.card(title, win || this.newBest ? C.green : C.violet, parts.join('')));
  }

  pauseHtml() {
    return this.dim(this.card(t('Pause', 'Paused'), C.violet, `${jelly({ label: t('Reprendre', 'Resume'), icon: 'play', act: 'resume', color: C.green, expand: true })}<div class="gap10"></div>
      ${jelly({ label: S.d.sound ? t('Son : activé', 'Sound: on') : t('Son : coupé', 'Sound: off'), icon: S.d.sound ? 'volume' : 'mute', act: 'sound', color: C.violet, expand: true })}<div class="gap10"></div>
      ${jelly({ label: t('Quitter le niveau', 'Quit stage'), icon: 'logout', act: 'quit', color: C.red, expand: true })}`));
  }

  askCredits() { toast(t('Pas assez de crédits : la Boutique en propose !', 'Not enough credits: check the Shop!'), C.pinkDark, 'diamond'); }

  /* -------------------------------- résultats -------------------------------- */
  finish(win) {
    if (this.resultsDone) return;
    this.resultsDone = true;
    const e = this.e, d = S.d;
    const r = e.result(win);
    Flow.record(r);
    const gi = this.stageIndex;
    const boss = e.isBossStage || e.isMiniBossStage;
    this.tip = ''; this.stars = 0; this.sessionChest = null; this.newBest = false;
    if (this.arena) {
      this.newBest = e.turns > d.arenaBest;
      if (this.newBest) d.arenaBest = e.turns;
      this.rewardCoins = Math.round(e.turns * (8 + d.stage * 1.5) * (1 + (S.perk.coins || 0)) * Flow.streakMul()) + e.coinsPicked;
      this.rewardXp = Math.round(e.turns * 2.5);
    } else if (win) {
      this.stars = e.revives > 0 ? 1 : r.hpPct >= 0.7 ? 3 : r.hpPct >= 0.35 ? 2 : 1;
      const first = d.stage <= gi;
      this.rewardCoins = Math.round(stageCoins(gi, boss) * (first ? 1 : 0.6) * (1 + (S.perk.coins || 0)) * Flow.streakMul()) + e.coinsPicked;
      this.rewardXp = Math.round(stageXp(gi, boss) * (1 + (S.perk.xp || 0)));
      d.stars[gi] = Math.max(d.stars[gi] || 0, this.stars);
      if (first) d.stage = Math.min(totalStages, gi + 1);
      this.sessionChest = Flow.takeSessionChest();
    } else {
      this.rewardCoins = Math.round(stageCoins(gi) * 0.25 * r.progress) + e.coinsPicked;
      this.rewardXp = Math.round(stageXp(gi) * 0.3 * r.progress);
      this.tip = Flow.defeatTip(r, e.crabSeen, e.skillsTaken);
    }
    d.coins += this.rewardCoins;
    this.levelsGained = S.addXp(this.rewardXp);
  }

  async leave(x) {
    if (this.leaving) return;
    this.leaving = true;
    await Ads.maybeInterstitial();
    this.close();
    this.resolve(x);
  }

  close() {
    this.closed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    this.root.classList.remove('in');
    setTimeout(() => this.root.remove(), 300);
  }

  /** Bouton retour (Android) / mise en arrière-plan : pause. */
  pause() {
    if (['aim', 'fly', 'enemy'].includes(this.e.phase) && !this.paused) { this.paused = true; this.renderOverlay(true); }
  }
}

let active = null;
/** Met la partie en cours en pause (application en arrière-plan, bouton retour). Renvoie true si une partie est ouverte. */
export function pauseGame() { if (!active) return false; active.pause(); return true; }
const origClose = GameScreen.prototype.close;
GameScreen.prototype.close = function close() { if (active === this) active = null; origClose.call(this); };
const origBuild = GameScreen.prototype.buildDom;
GameScreen.prototype.buildDom = function buildDom() { active = this; if (import.meta.env.DEV) window.__game = this; origBuild.call(this); };
