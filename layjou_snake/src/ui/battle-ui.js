/* Écran de partie : HUD, joystick, turbo, montée de niveau, pause, « Continuer ? » (vidéo / crédits) et écran de résultat. */
import { S, save, spend, addCoins, addCredits, addXp, combatStats, grant } from '../core/state.js';
import { Flow, session } from '../core/retention.js';
import { Ads } from '../core/ads.js';
import { Audio } from '../core/audio.js';
import { Native } from '../core/native.js';
import { CONFIG } from '../core/config.js';
import { t, L } from '../core/i18n.js';
import { fmt, clamp } from '../core/util.js';
import { STAGES, WEAPONS, stageCoins, stageXp, xpForLevel, byId } from '../game/data.js';
import { drawWeapon } from '../game/layjou.js';
import { SnakeGame, PASSIVES } from '../game/snake.js';
import { $, $$, el, UI, bindActions, modal, toast, countUp, fly, reward } from './dom.js';
import { IC } from './icons.js';
import { goalText } from './app.js';

let battle = null, cfg = null, videoReviveUsed = false, reviveCount = 0, pauseModal = null, keyHandlers = null, resultOpen = false, rerollsUsed = 0;

export const inBattle = () => !!battle;
export function battlePause() { if (battle && !resultOpen && battle.state !== 'down' && !pauseModal) openPause(); }
export function battleResume() { /* la reprise passe par la fenêtre de pause */ }
export function battleBack() { if (!resultOpen) battlePause(); }

export function startBattle(o) {
  cfg = o; videoReviveUsed = false; reviveCount = 0; resultOpen = false; rerollsUsed = 0;
  const app = $('#app'), scr = $('#scr-battle');
  app.classList.add('in-battle'); scr.hidden = false;
  scr.innerHTML = `
    <canvas id="battle-cv"></canvas>
    <div class="vignette"></div>
    <div class="hud-top">
      <button class="icon-btn" id="b-pause" aria-label="pause">${IC.pause}</button>
      <div class="sn-stage">
        <div class="sn-stage-name"><b id="sn-name"></b><span id="sn-wave"></span></div>
        <div class="bar bar-prog"><i id="sn-prog"></i></div>
      </div>
      <div class="sn-loot"><span>${IC.coin}<b id="sn-coins">0</b></span><span>${IC.skull}<b id="sn-kills">0</b></span></div>
    </div>
    <div class="sn-xp"><div class="lvl-badge"><span id="sn-lvl">1</span></div><div class="bar bar-xp"><i id="sn-xpbar"></i></div></div>
    <div class="sn-boss" id="sn-boss" hidden><div class="foe-name"><b id="sn-boss-name"></b><span class="tag tag-boss" id="sn-boss-tag">${IC.skull}${t('h_boss')}</span></div><div class="bar bar-foe"><i id="sn-boss-hp"></i></div></div>
    <div class="stick" id="stick" hidden><i></i></div>
    <div class="hint" id="hint" hidden><span>${t('sn_hint')}</span></div>
    <div class="hud-bottom">
      <div class="me">
        <div class="me-row">${IC.heart}<div class="bar bar-me"><i id="me-hp"></i><span id="me-hp-txt"></span></div></div>
        <div class="sn-mods" id="sn-mods"></div>
      </div>
      <button class="ctl ctl-turbo" id="ctl-turbo">${IC.bolt}<small>${t('c_turbo')}</small><i class="cd"></i></button>
    </div>`;
  const ref = { hp: $('#me-hp'), hpTxt: $('#me-hp-txt'), xp: $('#sn-xpbar'), lvl: $('#sn-lvl'), prog: $('#sn-prog'), coins: $('#sn-coins'), kills: $('#sn-kills'), turbo: $('#ctl-turbo'), mods: $('#sn-mods'), boss: $('#sn-boss'), bossHp: $('#sn-boss-hp') };
  const stName = o.mode === 'arena' ? t('h_arena') : `${t('h_stage', { w: o.enemy.world + 1, n: o.enemy.num })}`;
  $('#sn-name').textContent = stName;
  let modsKey = '';
  const hud = {
    player(pct, hp) { ref.hp.style.width = pct * 100 + '%'; ref.hp.classList.toggle('low', pct < 0.3); ref.hpTxt.textContent = hp; },
    xp(pct, lvl) { ref.xp.style.width = Math.round(pct * 100) + '%'; ref.lvl.textContent = lvl; },
    turbo(cd) { ref.turbo.querySelector('.cd').style.setProperty('--cd', clamp(cd)); ref.turbo.classList.toggle('cooling', cd > 0.02); ref.turbo.classList.toggle('ready', cd <= 0.02); },
    progress(pct, coins, kills) { if (pct === null) ref.prog.parentElement.hidden = true; else ref.prog.style.width = Math.round(pct * 100) + '%'; ref.coins.textContent = fmt(coins); ref.kills.textContent = fmt(kills); },
    wave(n, total) { $('#sn-wave').textContent = total === Infinity ? t('wave_n', { n }) : t('sn_wave', { n: Math.min(n, total), m: total }); },
    boss(name, isBoss, pct) {
      if (!name) { ref.boss.hidden = true; return; }
      ref.boss.hidden = false; $('#sn-boss-name').textContent = name; $('#sn-boss-tag').hidden = !isBoss; ref.bossHp.style.width = clamp(pct) * 100 + '%';
      $('#sn-wave').textContent = isBoss ? t('h_boss') : t('sn_guardian');
    },
    modules(list) {
      const key = list.map((m) => m.id + m.lvl).join(',');
      if (key === modsKey) return; modsKey = key;
      ref.mods.innerHTML = list.map((m) => `<span class="sn-mod" style="--c:${byId(WEAPONS, m.id).color}"><canvas width="56" height="56" data-w="${m.id}"></canvas><b>${m.lvl}</b></span>`).join('');
      for (const c of $$('canvas', ref.mods)) weaponIcon(c, c.dataset.w);
    },
  };

  const stats = combatStats();
  const owned = S.data.owned.weapon.slice();
  battle = new SnakeGame($('#battle-cv'), {
    mode: o.mode, stageIndex: o.stageIndex, worldId: o.worldId, arenaPower: o.arenaPower || 0,
    loadout: { ...S.data.equip }, owned, stats, diff: Flow.difficulty(o.stageIndex, o.mode), hud, boost: !!o.boost,
    tr: t, sfx: (n) => Audio.sfx(n), buzz: (k) => Native.buzz(k),
    onEvent(name, arg) {
      const map = { kill: 'kill', boss: 'boss', guardian: 'boss', levelup: 'levelup', turbo: 'turbo', arenaWave: 'arena', length: 'length' };
      if (!map[name]) return;
      const done = Flow.progress(map[name], name === 'length' ? arg : 1);
      if (done) { toast(t('mission_done'), IC.check); Audio.sfx('star'); }
    },
    onLevelUp: openLevelUp,
    onDown: openRevive,
    onEnd: finishBattle,
  });
  Audio.music(o.enemy && o.enemy.boss ? 'boss' : 'battle');
  if (import.meta.env.DEV) window.__battle = battle;

  // joystick virtuel : on pose le doigt n'importe où, on glisse pour diriger le serpent
  const cv = $('#battle-cv'), stickEl = $('#stick'), knob = stickEl.firstElementChild;
  let origin = null, pid = null;
  const R = 56;
  cv.addEventListener('pointerdown', (ev) => {
    ev.preventDefault(); Audio.unlock();
    if (pid !== null) return; pid = ev.pointerId; origin = { x: ev.clientX, y: ev.clientY };
    try { cv.setPointerCapture(ev.pointerId); } catch { /* ancien WebView */ }
    stickEl.hidden = false; stickEl.style.left = origin.x + 'px'; stickEl.style.top = origin.y + 'px'; knob.style.transform = 'translate(-50%,-50%)';
    $('#hint').hidden = true; S.data.tut.snake = true;
  });
  cv.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== pid || !origin || !battle) return;
    let dx = ev.clientX - origin.x, dy = ev.clientY - origin.y; const d = Math.hypot(dx, dy);
    if (d > R) { origin.x += (dx / d) * (d - R); origin.y += (dy / d) * (d - R); dx = ev.clientX - origin.x; dy = ev.clientY - origin.y; stickEl.style.left = origin.x + 'px'; stickEl.style.top = origin.y + 'px'; }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    battle.input('stick', { x: dx / R, y: dy / R });
  });
  const release = (ev) => { if (ev.pointerId !== pid) return; pid = null; origin = null; stickEl.hidden = true; if (battle) battle.input('stick', null); };
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
  ref.turbo.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); Audio.unlock(); battle && battle.input('turbo'); });
  $('#b-pause').addEventListener('click', () => { Audio.sfx('click'); battlePause(); });
  if (!S.data.tut.snake) $('#hint').hidden = false;
  // clavier (tests sur ordinateur) : flèches / ZQSD / WASD, Espace = turbo
  const keys = new Set();
  const apply = () => {
    const x = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('q') || keys.has('a') ? 1 : 0);
    const y = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('z') || keys.has('w') ? 1 : 0);
    if (battle) battle.input('stick', x || y ? { x, y } : null);
  };
  keyHandlers = {
    down: (ev) => { if (!battle) return; const k = ev.key.toLowerCase(); if (k === ' ') { ev.preventDefault(); battle.input('turbo'); } else if (k === 'escape') battlePause(); else { keys.add(k); apply(); } },
    up: (ev) => { keys.delete(ev.key.toLowerCase()); apply(); },
  };
  window.addEventListener('keydown', keyHandlers.down); window.addEventListener('keyup', keyHandlers.up);
}

/** Icône d'arme dessinée dans un petit canvas. */
function weaponIcon(c, id) {
  const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
  x.save(); x.translate(c.width / 2, c.height / 2 + 2); x.rotate(-0.5); x.scale(c.width / 64, c.width / 64); x.translate(id === 'boomerang' ? -10 : -16, 2);
  drawWeapon(x, id, 0.4); x.restore();
}

/* ------------------------- montée de niveau (roguelite) ------------------------- */
function choiceHtml(c) {
  const w = c.kind !== 'passive' ? byId(WEAPONS, c.id) : null;
  const title = w ? L(w.name) : t('ps_' + c.id);
  const sub = c.kind === 'new' ? t('lu_new') : c.kind === 'up' ? t('lu_up', { a: battle.modules[c.i].lvl, b: battle.modules[c.i].lvl + 1 }) : t('psd_' + c.id);
  const lvl = c.kind === 'passive' && c.id !== 'heal' ? `<span class="lu-lvl">${t('lv')} ${(battle.passive[c.id] || 0) + 1}</span>` : '';
  const icon = w ? `<canvas width="72" height="72" data-w="${c.id}"></canvas>` : `<span class="lu-ic" style="--c:${PASSIVES[c.id].color}">${IC[PASSIVES[c.id].icon] || IC.star}</span>`;
  return `<button class="lu-card lu-${c.kind}" data-act="pick" style="--c:${w ? w.color : PASSIVES[c.id].color}">${icon}<span class="lu-txt"><b>${title}</b><small>${sub}</small></span>${lvl}${c.kind === 'new' ? `<span class="tag tag-hot">${IC.plus}${t('lu_seg')}</span>` : ''}</button>`;
}

function openLevelUp(choices, apply, reroll) {
  let list = choices, busy = false;
  const render = (m) => {
    $('.lu-list', m.el).innerHTML = list.map(choiceHtml).join('');
    $$('.lu-card', m.el).forEach((n, i) => { n.dataset.i = i; });
    for (const c of $$('canvas[data-w]', m.el)) weaponIcon(c, c.dataset.w);
    const rr = $('.lu-reroll', m.el); if (rr) rr.hidden = rerollsUsed >= 2;
  };
  const m = modal({ cls: 'modal-levelup', dismissible: false, html: `
    <div class="burst"></div><h2>${t('lu_title_run', { n: battle.level })}</h2><p>${t('lu_pick')}</p>
    <div class="lu-list"></div>
    <div class="row lu-reroll">
      <button class="btn btn-video" data-act="rerollAd">${IC.video}${t('lu_reroll')}</button>
      <button class="btn btn-gold" data-act="rerollPay">${IC.gem}${CONFIG.economy.rerollCost}</button>
    </div>`,
  actions: (mm) => ({
    pick: (n) => { if (busy) return; const c = list[+n.dataset.i]; mm.close(); Audio.sfx('buy'); Native.buzz('medium'); apply(c); },
    rerollAd: async () => { if (busy) return; busy = true; const ok = await Ads.showRewarded(t('lu_reroll')); busy = false; if (ok) { rerollsUsed++; list = reroll(); render(mm); } else toast(t('ad_none')); },
    rerollPay: () => { if (busy) return; if (!spend('credits', CONFIG.economy.rerollCost)) { Audio.sfx('error'); toast(t('no_credits'), IC.gem); return; } rerollsUsed++; list = reroll(); render(mm); },
  }) });
  render(m);
}

function teardown() {
  if (battle) { battle.destroy(); battle = null; }
  if (keyHandlers) { window.removeEventListener('keydown', keyHandlers.down); window.removeEventListener('keyup', keyHandlers.up); keyHandlers = null; }
  if (UI.heroResult) { UI.heroResult.stop(); UI.heroResult = null; }
  const scr = $('#scr-battle'); scr.hidden = true; scr.innerHTML = '';
  $('#app').classList.remove('in-battle'); resultOpen = false; pauseModal = null;
}

function openPause() {
  battle.pause();
  pauseModal = modal({ cls: 'modal-pause', dismissible: false, html: `
    <h2>${IC.pause} ${t('pause')}</h2>
    <button class="btn btn-primary btn-wide" data-act="resume">${IC.play}${t('resume')}</button>
    <button class="btn btn-ghost btn-wide" data-act="quit">${t('quit')}</button>`,
  actions: (m) => ({
    resume: () => { m.close(); pauseModal = null; if (battle && !battle.levelOpen) battle.resume(); },
    quit: () => { m.close(); pauseModal = null; if (battle) { battle.resume(); battle.giveUp(); } },
  }) });
}

/* ----------------------- « Continuer ? » après un K.O. ----------------------- */
function openRevive(b) {
  const cost = CONFIG.economy.reviveCosts[Math.min(reviveCount, CONFIG.economy.reviveCosts.length - 1)];
  const pct = Math.round(CONFIG.economy.reviveHpPct * 100);
  let left = 9, iv = null, busy = false;
  const m = modal({ cls: 'modal-revive', dismissible: false, html: `
    <div class="revive-heart"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" class="ring-bg"/><circle cx="50" cy="50" r="45" class="ring-fg" id="rv-ring"/></svg>${IC.heart}<b id="rv-count">${left}</b></div>
    <h2>${t('rv_title')}</h2><p>${t('rv_sub', { pct })}</p>
    ${videoReviveUsed ? '' : `<button class="btn btn-video btn-wide" data-act="video">${IC.video}${t('rv_video')}</button>`}
    <button class="btn btn-gold btn-wide" data-act="pay">${IC.gem}${cost}<small>(${fmt(S.data.credits)})</small></button>
    <button class="btn btn-link" data-act="no">${t('rv_no')}</button>`,
  actions: (mm) => ({
    video: async () => {
      if (busy) return; busy = true; clearInterval(iv);
      const ok = await Ads.showRewarded(t('rv_title'));
      busy = false;
      if (ok) { videoReviveUsed = true; reviveCount++; mm.close(); b.revive(CONFIG.economy.reviveHpPct); Audio.music(cfg.enemy.boss ? 'boss' : 'battle', true); }
      else { toast(t('ad_none')); tick(); iv = setInterval(tick, 1000); }
    },
    pay: () => {
      if (busy) return;
      if (!spend('credits', cost)) { Audio.sfx('error'); toast(t('no_credits'), IC.gem); return; }
      clearInterval(iv); reviveCount++; mm.close(); b.revive(CONFIG.economy.reviveHpPct);
    },
    no: () => { if (busy) return; clearInterval(iv); mm.close(); b.paused = false; b.giveUp(); },
  }) });
  const ring = $('#rv-ring', m.el), C = 2 * Math.PI * 45; ring.style.strokeDasharray = C;
  const tick = () => {
    $('#rv-count', m.el).textContent = left; ring.style.strokeDashoffset = C * (1 - left / 9); Audio.sfx('tick');
    if (left-- <= 0) { clearInterval(iv); m.close(); b.paused = false; b.giveUp(); }
  };
  tick(); iv = setInterval(tick, 1000);
}

/* ------------------------------ fin du combat ------------------------------ */
function finishBattle(res) {
  const d = S.data, o = cfg, st = o.enemy, cs = combatStats(), idx = o.stageIndex;
  const mul = Flow.streakMul(session.streak);
  let coins = 0, xp = 0, credits = 0, stars = 0, first = false, newWorld = false, arenaUnlock = false, record = false, champion = false;
  if (o.mode === 'stage') {
    if (res.win) {
      first = idx === d.stage;
      coins = stageCoins(idx, st.boss) * (first ? 2 : CONFIG.economy.replayCoinFactor);
      xp = stageXp(idx, st.boss) * (first ? 1 : 0.5);
      stars = res.hpPct >= 0.6 ? 3 : res.hpPct >= 0.3 ? 2 : 1; if (res.revives) stars = Math.min(stars, 2);
      const prev = d.stars[idx] || 0; if (stars > prev) { d.stars[idx] = stars; Flow.progress('stars', stars - prev); }
      if (first) {
        d.stage++;
        if (st.boss) { credits = idx === STAGES.length - 1 ? 50 : 15; newWorld = idx < STAGES.length - 1; arenaUnlock = idx === 4; if (idx === STAGES.length - 1) { grant('skin', 'champion'); champion = true; } }
      }
      Flow.progress('win');
    } else {
      const prog = 1 - res.enemyHpPct;
      coins = 10 + stageCoins(idx, st.boss) * 0.15 * prog; xp = stageXp(idx, st.boss) * 0.25 * prog;
    }
  } else {
    for (let k = 1; k <= res.waves; k++) { const p = o.arenaPower + (k - 1) * 1.4; coins += stageCoins(p, k % 5 === 0) * 0.45; xp += stageXp(p, k % 5 === 0) * 0.4; }
    coins += 10;
    if (res.waves > d.arenaBest) { d.arenaBest = res.waves; record = true; }
    if (res.waves > 0) Flow.progress('win');
  }
  coins += res.coins || 0;
  coins = Math.round(coins * mul * cs.coinMul); xp = Math.round(xp * cs.xpMul);
  const xpBefore = { level: d.level, pct: d.xp / xpForLevel(d.level) };
  const flow = Flow.record(res, { stageIndex: idx, mode: o.mode });
  addCoins(coins); if (credits) addCredits(credits);
  const ups = addXp(xp);
  save(true);
  showResult({ res, coins, xp, credits, stars, first, newWorld, arenaUnlock, record, champion, ups, flow, mul, xpBefore });
}

function showResult(r) {
  resultOpen = true;
  const o = cfg, d = S.data, win = o.mode === 'stage' ? r.res.win : r.res.waves > 0, arena = o.mode === 'arena';
  Audio.music(null); Audio.sfx(win ? 'win' : 'lose');
  const goals = Flow.nextGoals().slice(0, 2);
  const nextMul = Flow.streakMul(session.streak);
  const hasNext = o.mode === 'stage' && win && d.stage < STAGES.length;
  const node = el(`
    <div class="result ${win ? 'win' : 'lose'}">
      <div class="result-card">
        ${win ? '<div class="rays"></div>' : ''}
        <h1>${arena ? t('r_arena') : win ? t('r_victory') : t('r_defeat')}</h1>
        ${arena ? `<p class="result-sub">${t('r_waves', { n: r.res.waves })}${r.record ? ` <span class="tag tag-hot">${t('r_record')}</span>` : ''}</p>` : ''}
        ${!arena && win ? `<div class="stars3">${[1, 2, 3].map((n) => `<i class="${n <= r.stars ? 'on' : ''}" style="--i:${n}">${IC.star}</i>`).join('')}</div>` : ''}
        <canvas class="result-hero" id="result-hero"></canvas>
        ${!win && !arena ? `<p class="tip">${t(Flow.defeatTip(r.res))}</p>` : ''}
        <div class="rw-row big" id="rw-row">
          <span class="rw">${IC.coin}<b id="rw-coins">0</b></span><span class="rw">${IC.xp}<b id="rw-xp">0</b></span>${r.credits ? `<span class="rw">${IC.gem}<b>+${r.credits}</b></span>` : ''}
        </div>
        <div class="result-tags">
          ${r.first ? `<span class="mini mini-first">${IC.star}${t('r_first')}</span>` : ''}
          ${r.mul > 1 ? `<span class="mini mini-streak">${IC.flame}${t('r_streak', { m: r.mul.toFixed(1) })}</span>` : ''}
          ${!win && !arena ? `<span class="mini">${t('r_consolation')}</span>` : ''}
        </div>
        <div class="xpline"><div class="lvl-badge"><span id="res-lvl">${r.xpBefore.level}</span></div><div class="bar bar-xp"><i id="res-xp" style="width:${Math.round(r.xpBefore.pct * 100)}%"></i></div></div>
        ${r.coins > 0 ? `<button class="btn btn-video btn-wide" data-act="double">${IC.video}${t('r_double')} <b>+${fmt(r.coins)}</b>${IC.coin}</button>` : ''}
        ${goals.length ? `<div class="goals"><small>${t('r_goal')}</small>${goals.map((g) => `<div class="goal-line"><span>${goalText(g)}</span><div class="bar bar-thin"><i style="width:${Math.round(Math.min(1, g.pct) * 100)}%"></i></div></div>`).join('')}</div>` : ''}
        <div class="row">
          <button class="btn btn-ghost" data-act="home">${t('home')}</button>
          ${hasNext ? `<button class="btn btn-play" data-act="next">${t('next_stage')}${IC.arrow}</button>`
    : win && !arena ? `<button class="btn btn-play" data-act="home">${t('cont')}</button>`
      : `<button class="btn btn-play" data-act="retry">${IC.swords}${t('retry')}</button>`}
        </div>
        ${!win && !arena ? `<button class="btn btn-cyan btn-wide" data-act="lab">${IC.up}${t('r_upgrade')}</button>` : ''}
        ${nextMul < 1.5 ? `<small class="streak-next">${IC.flame}${t('r_streak_next', { m: (nextMul + 0.0001).toFixed(1) })}</small>` : ''}
      </div>
    </div>`);
  $('#scr-battle').appendChild(node);
  requestAnimationFrame(() => node.classList.add('in'));
  UI.heroResult = new UI.HeroView($('#result-hero', node), () => ({ skin: d.equip.skin, accessory: d.equip.accessory, weapon: null, pose: win ? 'victory' : 'break' })); UI.heroResult.start();
  setTimeout(() => { countUp($('#rw-coins', node), 0, r.coins, 800, '+'); countUp($('#rw-xp', node), 0, r.xp, 800, '+'); if (r.coins) Audio.sfx('coin'); }, 350);
  if (win && !arena) for (let n = 1; n <= r.stars; n++) setTimeout(() => Audio.sfx('star'), 250 + n * 260);
  setTimeout(() => { const bar = $('#res-xp', node); if (bar) { bar.style.width = (r.ups.length ? 100 : Math.round((d.xp / xpForLevel(d.level)) * 100)) + '%'; if (r.ups.length) setTimeout(() => { $('#res-lvl', node).textContent = d.level; bar.style.transition = 'none'; bar.style.width = '0%'; void bar.offsetWidth; bar.style.transition = ''; bar.style.width = Math.round((d.xp / xpForLevel(d.level)) * 100) + '%'; Audio.sfx('levelup'); }, 700); } }, 900);

  let leaving = false;
  const leave = async (dest) => {
    if (leaving) return; leaving = true;
    const again = { ...cfg };
    teardown();
    if (Flow.shouldShowInterstitial() && (await Ads.showInterstitial())) Flow.markInterstitial();
    const pops = [...UI.levelUps(r.ups)];
    if (r.flow.sessionChest) { const c = Flow.takeSessionChest(); if (c) pops.push(() => UI.showChest('ch_session', c)); }
    if (r.champion) pops.push(() => info(IC.crown, t('r_champion')));
    else if (r.arenaUnlock) pops.push(() => info(IC.flame, t('r_arena_unlock')));
    else if (r.newWorld) pops.push(() => info(IC.map, t('r_world')));
    if (Native.native && !d.settings.notifAsked && d.stats.wins >= 3) pops.push(askNotifications);
    await UI.queuePopups(pops);
    if (dest === 'next') UI.fightNext();
    else if (dest === 'retry') { if (again.mode === 'arena') UI.startArena(); else UI.startStage(again.stageIndex); }
    else UI.go(dest === 'lab' ? 'lab' : 'home');
  };
  bindActions(node, {
    home: () => leave('home'), next: () => leave('next'), retry: () => leave('retry'), lab: () => leave('lab'),
    double: async (n) => {
      if (n.classList.contains('is-disabled')) return;
      n.classList.add('is-disabled');
      if (await Ads.showRewarded(t('r_double'))) {
        addCoins(r.coins); countUp($('#rw-coins', node), r.coins, r.coins * 2, 600, '+'); Audio.sfx('buy'); fly(n, $('#rw-coins', node), IC.coin, 8);
        n.innerHTML = `${IC.check}${t('r_doubled')}`;
      } else { n.classList.remove('is-disabled'); toast(t('ad_none')); }
    },
  });
}

const info = (icon, text) => new Promise((resolve) => modal({ cls: 'modal-chest', dismissible: false, onClose: resolve, html: `<div class="burst"></div><div class="chest-ic">${icon}</div><h2>${text}</h2><button class="btn btn-primary" data-act="close">${t('ok')}</button>` }));

const askNotifications = () => new Promise((resolve) => {
  S.data.settings.notifAsked = true; save();
  modal({ cls: 'modal-chest', dismissible: false, onClose: resolve, html: `<div class="chest-ic">${IC.gift}</div><h2>${t('np_title')}</h2><p>${t('np_sub')}</p><div class="row"><button class="btn btn-ghost" data-act="close">${t('later')}</button><button class="btn btn-primary" data-act="yes">${t('np_yes')}</button></div>`,
    actions: (m) => ({ yes: async () => { await Native.enableNotifications(); m.close(); } }) });
});
