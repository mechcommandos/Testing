/* Écran de jeu du jardin : HUD, joystick, vidéos bonus, camion en retard (vidéo / crédits), gains hors-ligne, pause et résultat. */
import { S, save, spend, addCoins, addCredits, addXp, combatStats, gardenStats, grant } from '../core/state.js';
import { Flow, session } from '../core/retention.js';
import { Ads } from '../core/ads.js';
import { Audio } from '../core/audio.js';
import { Native } from '../core/native.js';
import { CONFIG } from '../core/config.js';
import { t, L } from '../core/i18n.js';
import { fmt, clamp } from '../core/util.js';
import { STAGES, WEAPONS, stageCoins, stageXp, xpForLevel, byId } from '../game/data.js';
import { drawWeapon } from '../game/layjou.js';
import { GardenGame } from '../game/garden.js';
import { $, $$, el, UI, bindActions, modal, toast, countUp, fly, reward } from './dom.js';
import { IC } from './icons.js';
import { goalText } from './app.js';

let battle = null, game = null, cfg = null, pauseModal = null, keyHandlers = null, resultOpen = false, truckContinues = 0, giftUsed = 0;

export const inBattle = () => !!battle;
export function battlePause() { if (battle && !resultOpen && battle.state !== 'down' && !pauseModal) openPause(); }
export function battleResume() { /* la reprise passe par la fenêtre de pause */ }
export function battleBack() { if (!resultOpen) battlePause(); }

export function startBattle(o) {
  cfg = o; resultOpen = false; truckContinues = 0;
  const app = $('#app'), scr = $('#scr-battle');
  app.classList.add('in-battle'); scr.hidden = false;
  scr.innerHTML = `
    <canvas id="battle-cv"></canvas>
    <div class="hud-top">
      <button class="icon-btn" id="b-pause" aria-label="pause">${IC.pause}</button>
      <div class="sn-stage">
        <div class="sn-stage-name"><b id="sn-name"></b><span id="g-count"></span></div>
        <div class="bar bar-prog"><i id="sn-prog"></i></div>
      </div>
    </div>
    <div class="g-cash" id="g-cash"><span class="g-bill"></span><b id="g-cash-v">0</b></div>
    <div class="g-truck" id="g-truck" hidden>🚚<b id="g-truck-t"></b></div>
    <div class="stick" id="stick" hidden><i></i></div>
    <div class="hint" id="hint" hidden><span>${t('g_hint')}</span></div>
    <div class="hud-bottom">
      <div class="g-stack" id="g-stack">🧺<b id="g-stack-v">0/0</b></div>
      <div class="g-btns">
        <button class="btn btn-video g-gift" id="g-gift" hidden>${IC.video}${t('g_gift')}</button>
        <button class="btn btn-video g-boost" id="g-boost">${IC.video}<span id="g-boost-l">${t('g_boost')}</span></button>
      </div>
    </div>`;
  const st = o.enemy;
  $('#sn-name').textContent = o.mode === 'arena' ? t('h_arena') : `${st.num}. ${st.name}`;
  const ref = { cash: $('#g-cash-v'), prog: $('#sn-prog'), count: $('#g-count'), stack: $('#g-stack-v'), boost: $('#g-boost'), boostL: $('#g-boost-l'), gift: $('#g-gift'), truck: $('#g-truck'), truckT: $('#g-truck-t') };
  let lastCash = -1;
  const hud = {
    cash(v) { if (v !== lastCash) { ref.cash.textContent = fmt(v); if (v > lastCash && lastCash >= 0) { const n = $('#g-cash'); n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); } lastCash = v; } },
    progress(pct, n, total) { if (pct === null) { ref.prog.parentElement.hidden = true; ref.count.textContent = t('g_spots', { n }); } else { ref.prog.style.width = Math.round(pct * 100) + '%'; ref.count.textContent = `${n}/${total}`; } },
    stack(n, cap) { ref.stack.textContent = `${n}/${cap}`; ref.stack.parentElement.classList.toggle('full', n >= cap); },
    boost(left, cd, stuck) {
      ref.boost.classList.toggle('is-disabled', left > 0 || cd > 0);
      ref.boostL.textContent = left > 0 ? `×2 · ${Math.ceil(left)} s` : cd > 0 ? `${Math.ceil(cd)} s` : t('g_boost');
      ref.gift.hidden = !stuck || giftUsed >= 3;
    },
    truck(tr) { ref.truck.hidden = !tr; if (tr) { ref.truckT.textContent = Math.ceil(tr.time) + ' s'; ref.truck.classList.toggle('late', tr.time < 12); } },
  };

  const saved = o.mode === 'stage' && S.data.garden && S.data.garden.stage === o.stageIndex ? S.data.garden : null;
  giftUsed = 0;
  game = new GardenGame($('#battle-cv'), {
    mode: o.mode, stage: o.mode === 'arena' ? null : st, stats: gardenStats(), loadout: { ...S.data.equip }, diff: Flow.difficulty(o.stageIndex, o.mode), hud, saved,
    tr: t, sfx: (n) => Audio.sfx(n), buzz: (k) => Native.buzz(k),
    onEvent(name) {
      const done = Flow.progress(name);
      if (done) { toast(t('mission_done'), IC.check); Audio.sfx('star'); }
    },
    onSave(state) { S.data.garden = { stage: o.stageIndex, ...state }; save(); },
    onTreasure() { const r = Math.random(); if (r < 0.35) { addCredits(3); return '+3 💎'; } const c = Math.round(40 + S.data.level * 12); addCoins(c); return '+' + c + ' 🪙'; },
    onTruckTimeout: openTruckTimeout,
    onEnd: finishBattle,
  });
  battle = game;
  Audio.music('menu');
  if (import.meta.env.DEV) window.__game = game;

  // gains « hors-ligne » : les robots jardiniers ont travaillé pendant l'absence
  if (saved && saved.helpers > 0 && saved.at) {
    const min = Math.min(120, (Date.now() - saved.at) / 60000);
    const gain = Math.round(min * saved.helpers * 6 * (1 + 0.3 * st.index));
    if (min >= 3 && gain > 0) setTimeout(() => offlinePopup(gain, min), 400);
  }

  // joystick virtuel
  const cv = $('#battle-cv'), stickEl = $('#stick'), knob = stickEl.firstElementChild;
  let origin = null, pid = null;
  const R = 56;
  cv.addEventListener('pointerdown', (ev) => {
    ev.preventDefault(); Audio.unlock();
    if (pid !== null) return; pid = ev.pointerId; origin = { x: ev.clientX, y: ev.clientY };
    try { cv.setPointerCapture(ev.pointerId); } catch { /* ancien WebView */ }
    stickEl.hidden = false; stickEl.style.left = origin.x + 'px'; stickEl.style.top = origin.y + 'px'; knob.style.transform = 'translate(-50%,-50%)';
    $('#hint').hidden = true; S.data.tut.garden = true;
  });
  cv.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== pid || !origin || !game) return;
    let dx = ev.clientX - origin.x, dy = ev.clientY - origin.y; const d = Math.hypot(dx, dy);
    if (d > R) { origin.x += (dx / d) * (d - R); origin.y += (dy / d) * (d - R); dx = ev.clientX - origin.x; dy = ev.clientY - origin.y; stickEl.style.left = origin.x + 'px'; stickEl.style.top = origin.y + 'px'; }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    game.input('stick', { x: dx / R, y: dy / R });
  });
  const release = (ev) => { if (ev.pointerId !== pid) return; pid = null; origin = null; stickEl.hidden = true; if (game) game.input('stick', null); };
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
  if (!S.data.tut.garden) { $('#hint').hidden = false; setTimeout(() => { const h = $('#hint'); if (h) h.hidden = true; }, 9000); }
  $('#b-pause').addEventListener('click', () => { Audio.sfx('click'); battlePause(); });
  // vidéo : gains ×2 et tout accéléré pendant 90 s
  ref.boost.addEventListener('click', async () => {
    if (!game || game.boostT > 0 || game.boostCd > 0) return;
    game.pause(); const ok = await Ads.showRewarded(t('g_boost')); if (!game) return; game.resume();
    if (ok) { game.boost(); Flow.progress('video'); } else toast(t('ad_none'));
  });
  // vidéo : coup de pouce quand le joueur est bloqué loin de la prochaine dalle
  ref.gift.addEventListener('click', async () => {
    if (!game) return;
    game.pause(); const ok = await Ads.showRewarded(t('g_gift')); if (!game) return; game.resume();
    if (ok) { giftUsed++; game.gift(Math.max(20, Math.round(game.nextPadPrice() * 0.5))); } else toast(t('ad_none'));
  });
  // clavier (tests sur ordinateur) : flèches / ZQSD / WASD
  const keys = new Set();
  const apply = () => {
    const x = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('q') || keys.has('a') ? 1 : 0);
    const y = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('z') || keys.has('w') ? 1 : 0);
    if (game) game.input('stick', x || y ? { x, y } : null);
  };
  keyHandlers = {
    down: (ev) => { if (!game) return; const k = ev.key.toLowerCase(); if (k === 'escape') battlePause(); else { keys.add(k); apply(); } },
    up: (ev) => { keys.delete(ev.key.toLowerCase()); apply(); },
  };
  window.addEventListener('keydown', keyHandlers.down); window.addEventListener('keyup', keyHandlers.up);
}

/* ------------------- camion en retard : continuer ? ------------------- */
function openTruckTimeout(cont, fail) {
  const cost = CONFIG.economy.reviveCosts[Math.min(truckContinues, CONFIG.economy.reviveCosts.length - 1)];
  let busy = false;
  modal({ cls: 'modal-revive', dismissible: false, html: `
    <div class="chest-ic" style="font-size:54px">🚚</div>
    <h2>${t('g_truck_late')}</h2><p>${t('g_truck_sub')}</p>
    <button class="btn btn-video btn-wide" data-act="video">${IC.video}${t('g_truck_video')}</button>
    <button class="btn btn-gold btn-wide" data-act="pay">${IC.gem}${cost}<small>(${fmt(S.data.credits)})</small> · +45 s</button>
    <button class="btn btn-link" data-act="no">${t('g_truck_no')}</button>`,
  actions: (m) => ({
    video: async () => { if (busy) return; busy = true; const ok = await Ads.showRewarded(t('g_truck_late')); busy = false; if (ok) { truckContinues++; m.close(); cont(30); } else toast(t('ad_none')); },
    pay: () => { if (busy) return; if (!spend('credits', cost)) { Audio.sfx('error'); toast(t('no_credits'), IC.gem); return; } truckContinues++; m.close(); cont(45); },
    no: () => { if (busy) return; m.close(); fail(); },
  }) });
}

function offlinePopup(gain, min) {
  if (!game) return;
  game.pause();
  modal({ cls: 'modal-chest', dismissible: false, html: `
    <div class="burst"></div><div class="chest-ic" style="font-size:54px">🤖💵</div>
    <h2>${t('g_offline', { m: Math.round(min) })}</h2>
    <div class="rw-row big"><span class="rw"><span class="g-bill"></span><b>+${fmt(gain)}</b></span></div>
    <button class="btn btn-video btn-wide" data-act="double">${IC.video}${t('g_offline_x2')}</button>
    <button class="btn btn-primary btn-wide" data-act="take">${t('claim')}</button>`,
  actions: (m) => ({
    double: async () => { const ok = await Ads.showRewarded(t('g_offline_x2')); if (ok) { m.close(); game && (game.gift(gain * 2), game.resume()); } else toast(t('ad_none')); },
    take: () => { m.close(); game && (game.gift(gain), game.resume()); },
  }) });
}

function teardown() {
  if (game) { game.destroy(); game = null; battle = null; }
  if (keyHandlers) { window.removeEventListener('keydown', keyHandlers.down); window.removeEventListener('keyup', keyHandlers.up); keyHandlers = null; }
  if (UI.heroResult) { UI.heroResult.stop(); UI.heroResult = null; }
  const scr = $('#scr-battle'); scr.hidden = true; scr.innerHTML = '';
  $('#app').classList.remove('in-battle'); resultOpen = false; pauseModal = null;
}

function openPause() {
  game.pause();
  pauseModal = modal({ cls: 'modal-pause', dismissible: false, html: `
    <h2>${IC.pause} ${t('pause')}</h2>
    <button class="btn btn-primary btn-wide" data-act="resume">${IC.play}${t('resume')}</button>
    <button class="btn btn-ghost btn-wide" data-act="quit">${cfg.mode === 'arena' ? t('g_quit_arena') : t('g_quit')}</button>
    ${cfg.mode === 'stage' ? `<small class="muted">${t('g_saved')}</small>` : ''}`,
  actions: (m) => ({
    resume: () => { m.close(); pauseModal = null; game && game.resume(); },
    quit: () => {
      m.close(); pauseModal = null; if (!game) return;
      if (cfg.mode === 'arena') { game.resume(); game.quit(); return; }
      game.save(); teardown(); UI.go('home');
    },
  }) });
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
      stars = res.stars || 1;
      if (S.data.garden && S.data.garden.stage === idx) S.data.garden = null;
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
  coins += Math.round((res.cash || 0) * 0.04);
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
