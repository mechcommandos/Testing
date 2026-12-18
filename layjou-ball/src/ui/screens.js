/* Onglets : Accueil, Hangar, Labo, Mondes, Boutique (portage de lib/ui/home|hangar|lab|map|shop.dart). */
import { S } from '../core/store.js';
import { Flow } from '../core/retention.js';
import { Ads } from '../core/ads.js';
import { Purchases } from '../core/iap.js';
import { Sfx } from '../core/sfx.js';
import { Haptic } from '../core/haptics.js';
import { AdIds, Economy, Iap } from '../core/config.js';
import { t, tx, fmt, short } from '../core/i18n.js';
import { hms } from '../core/util.js';
import { skins, accessories, balls, upgrades, upCost, upCap, xpForLevel, worlds, stagesPerWorld, totalStages, monsterPals, RARITY, heroImg, describePerk } from '../data/catalog.js';
import { renderMonsterThumb } from '../game/monsters.js';
import { drawAccessory, waveScreen, standScreen, waveTilt } from '../game/art.js';
import { jelly, glass, coin, gem, badge, esc, toast, rewardPop, C, $, $$, bind, el } from './dom.js';
import { icon } from './icons.js';
import { showDaily, showMissions, showSettings } from './dialogs.js';

/* ------------------------------- Layjou ------------------------------- */
/** Layjou (pose « coucou » ou debout) avec son accessoire ; il se dandine (CSS). */
export function heroView(skin, acc, height, stand = false) {
  const ratio = stand ? 237 / 420 : 573 / 760;
  const w = Math.round(height * ratio);
  return `<div class="hero-view" style="width:${w}px;height:${height}px"><img src="${heroImg(skin, stand ? 'stand' : 'wave')}" alt="" draggable="false"><canvas class="hero-acc" data-acc="${acc}" data-stand="${stand ? 1 : 0}"></canvas></div>`;
}
/** Dessine les accessoires des vues de Layjou présentes dans `root`. */
export function paintHeroes(root) {
  for (const cv of $$('.hero-acc', root)) {
    const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) continue;
    cv.width = w * dpr; cv.height = h * dpr;
    const g = cv.getContext('2d');
    g.scale(dpr, dpr);
    const stand = cv.dataset.stand === '1', sc = stand ? standScreen : waveScreen;
    drawAccessory(g, cv.dataset.acc, { l: sc.l * w, t: sc.t * h, w: (sc.r - sc.l) * w, h: (sc.b - sc.t) * h }, stand ? 0 : waveTilt, 0);
  }
}

/* ------------------------------ barre du haut ------------------------------ */
export function topBar(title = '') {
  const d = S.d, k = Math.min(1, d.xp / xpForLevel(d.level));
  return `<header class="topbar">
    <div class="lvl" style="--k:${k}"><b>${d.level}</b></div>
    <div class="tb-title">${title}</div>
    <button class="pill tap" data-act="goShop">${coin(24)}<b>${short(d.coins)}</b><i class="plus">${icon('add')}</i></button>
    <button class="pill tap" data-act="goShop">${gem(24)}<b>${short(d.credits)}</b><i class="plus">${icon('add')}</i></button>
  </header>`;
}

const sideBtn = (ic, label, color, act, n = 0) => `<button class="side-btn tap" data-act="${act}" style="--c:${color}"><span class="sb-ic">${['gift', 'tasks', 'chest', 'lock'].includes(ic) ? `<img src="./arcade-home/${ic === 'tasks' ? 'list' : ic}.svg" width="32" height="32" alt="">` : icon(ic)}</span><small>${esc(label)}</small>${badge(n)}</button>`;

/* --------------------------------- Accueil --------------------------------- */
export const Home = {
  goalIdx: 0,
  render(node, app) {
    const d = S.d;
    const stage = Math.min(d.stage, totalStages - 1);
    const world = worlds[Math.floor(stage / stagesPerWorld)];
    const allDone = d.stage >= totalStages;
    const goals = Flow.nextGoals();
    const goal = goals.length ? goals[this.goalIdx % goals.length] : null;
    const chestMs = Flow.chestReadyInMs();
    const daily = Flow.dailyStatus();
    const arenaOpen = d.stage >= 5;
    node.innerHTML = `${topBar(`<button class="round-btn tap" data-act="settings">${icon('settings')}</button>`)}
      <div class="logo"><img src="./arcade-home/layjou.webp" alt="Layjou"><strong>BALL</strong></div>
      <div class="home-mid">
        <div class="pedestal" style="--c:${S.skinDef.main}"></div>
        <button class="hero-tap" data-act="hangar">${d.skin === 'classic' && d.acc === 'none'
          ? '<div class="hero-view battle-wave"><img src="./arcade-home/battle-wave.webp" alt="Layjou" draggable="false"></div>'
          : heroView(d.skin, d.acc, 280)}</button>
        <div class="side left">${sideBtn('gift', t('Cadeau', 'Gift'), C.pink, 'daily', daily.claimable ? 1 : 0)}${sideBtn('tasks', t('Missions', 'Missions'), C.violet, 'missions', Flow.missionsBadge())}</div>
        <div class="side right">${sideBtn('chest', chestMs > 0 ? hms(chestMs) : t('Ouvrir !', 'Open!'), '#ffb13d', 'chest', chestMs > 0 ? 0 : 1)}${sideBtn(arenaOpen ? 'infinity' : 'lock', t('Arène', 'Arena'), C.red, 'arena')}</div>
        ${goal ? `<button class="goal tap" data-act="goal" data-go="${goal.go}">${icon('flag')}<span>${esc(goal.text)}</span></button>` : ''}
      </div>
      <div class="home-play">
        <div class="world-name" style="color:${world.color}">${allDone ? t('Tous les mondes sont sauvés !', 'Every world is saved!') : `${esc(tx(world.name))} · ${t('niveau', 'stage')} ${(stage % stagesPerWorld) + 1}/${stagesPerWorld}`}</div>
        ${jelly({ label: allDone ? t('ARÈNE INFINIE', 'ENDLESS ARENA') : fmt(t('JOUER  ·  NIVEAU {n}', 'PLAY  ·  STAGE {n}'), { n: stage + 1 }), icon: 'play', act: 'play', color: C.green, h: 70, fs: 26, expand: true, pulse: true })}
      </div>`;
    paintHeroes(node);
    if (!node.dataset.bound) {
      node.dataset.bound = '1';
      bind(node, {
        goShop: () => app.go('shop'),
        settings: () => showSettings(() => app.refresh()),
        hangar: () => { Sfx.play('click'); app.go('hangar'); },
        daily: () => showDaily(() => app.refresh()),
        missions: () => showMissions(() => app.refresh()),
        async chest() {
          const loot = Flow.openFreeChest();
          if (!loot) return toast(t('Le coffre se recharge… reviens plus tard !', 'The chest is recharging… come back later!'));
          Sfx.play('coin');
          await rewardPop(t('Coffre gratuit', 'Free chest'), loot);
          app.refresh();
        },
        arena: () => (S.d.stage >= 5 ? app.play(0, true) : toast(t('L’Arène s’ouvre après le niveau 5.', 'The Arena unlocks after stage 5.'), C.violet, 'lock')),
        goal: (b) => { const go = b.dataset.go; if (go === 'lab') app.go('lab'); else if (go === 'hangar') app.go('hangar'); else if (go === 'missions') showMissions(() => app.refresh()); },
        play: () => (S.d.stage >= totalStages ? app.play(0, true) : app.play(Math.min(S.d.stage, totalStages - 1))),
      });
    }
  },
  /** Tic d'une seconde : minuterie du coffre et rotation de l'objectif. */
  tick(node, n) {
    const ms = Flow.chestReadyInMs();
    const lab = node.querySelector('[data-act="chest"] small');
    if (lab) lab.textContent = ms > 0 ? hms(ms) : t('Ouvrir !', 'Open!');
    if (n % 6 === 0) {
      this.goalIdx++;
      const goals = Flow.nextGoals(), g = goals.length ? goals[this.goalIdx % goals.length] : null, b = node.querySelector('.goal');
      if (b && g) { b.dataset.go = g.go; b.querySelector('span').textContent = g.text; b.classList.remove('swap'); void b.offsetWidth; b.classList.add('swap'); }
    }
  },
};

/* --------------------------------- Hangar --------------------------------- */
export const Hangar = {
  tab: 0, prevSkin: null, prevAcc: null,
  render(node, app) {
    const d = S.d, skin = this.prevSkin || d.skin, acc = this.prevAcc || d.acc, ball = S.ballDef;
    const perk = describePerk(S.perk);
    const tabs = [[t('Skins', 'Skins'), 'palette'], [t('Accessoires', 'Accessories'), 'diamond'], [t('Balles', 'Balls'), 'ball']];
    const cards = this.tab === 0 ? skins.map((k) => this.card('skin', k, skin === k.id, `<img src="${heroImg(k.id, 'stand')}" height="110" alt="">`, ''))
      : this.tab === 1 ? accessories.map((a) => this.card('acc', a, acc === a.id, a.id === 'none' ? `<span class="none-ic">${icon('block')}</span>` : `<canvas class="acc-thumb" data-acc="${a.id}"></canvas>`, describePerk(a.perk)))
        : balls.map((b) => this.card('ball', b, d.ball === b.id, ballDot(b, 64), tx(b.desc)));
    node.innerHTML = `${topBar(`<b class="tb-name">${t('Hangar', 'Hangar')}</b>`)}
      <div class="hangar-top">${heroView(skin, acc, 180)}<div class="hangar-info"><b>${esc(tx(skins.find((x) => x.id === skin).name))}</b>
        ${acc !== 'none' ? `<span class="pinkish">${esc(tx(accessories.find((x) => x.id === acc).name))}</span>` : ''}
        <span class="ball-line">${ballDot(ball, 24)}<span style="color:${ball.glow}">${esc(tx(ball.name))}</span></span>${perk ? `<small class="perk">${esc(perk)}</small>` : ''}</div></div>
      <div class="seg">${tabs.map(([l, ic], i) => `<button class="tap${this.tab === i ? ' on' : ''}" data-act="tab" data-i="${i}">${icon(ic)}<span>${l}</span></button>`).join('')}</div>
      <div class="grid scroll">${cards.join('')}</div>`;
    paintHeroes(node);
    for (const cv of $$('.acc-thumb', node)) accThumb(cv);
    if (!node.dataset.bound) {
      node.dataset.bound = '1';
      bind(node, {
        goShop: () => app.go('shop'),
        tab: (b) => { this.tab = +b.dataset.i; this.prevSkin = this.prevAcc = null; this.render(node, app); },
        preview: (b) => { if (b.dataset.type === 'skin') this.prevSkin = b.dataset.id; else if (b.dataset.type === 'acc') this.prevAcc = b.dataset.id; else return; this.render(node, app); },
        equip: (b) => { this.equip(b.dataset.type, b.dataset.id); this.render(node, app); },
        buy: (b) => this.buy(b.dataset.type, b.dataset.id, node, app),
      });
    }
  },
  def(type, id) { return (type === 'skin' ? skins : type === 'acc' ? accessories : balls).find((x) => x.id === id); },
  card(type, it, selected, preview, sub) {
    const r = RARITY[it.rarity];
    return `<div class="card tap" data-act="preview" data-type="${type}" data-id="${it.id}" style="--rc:${r.color}${selected ? ';--sel:1' : ''}" ${selected ? 'data-sel' : ''}>
      <span class="rar">${esc(tx(r.label))}</span><div class="card-prev">${preview}</div>
      <b class="card-name">${esc(tx(it.name))}</b>${sub ? `<small class="card-sub">${esc(sub)}</small>` : ''}${this.priceBtn(type, it)}</div>`;
  },
  priceBtn(type, it) {
    const d = S.d, p = it.price, data = { type, id: it.id };
    if (S.owns(type, it.id)) {
      const eq = (type === 'skin' ? d.skin : type === 'acc' ? d.acc : d.ball) === it.id;
      return jelly({ label: eq ? t('Équipé', 'Equipped') : t('Équiper', 'Equip'), act: 'equip', data, h: 40, fs: 15, expand: true, color: eq ? C.off : C.teal, disabled: eq });
    }
    if (p.stage) {
      const ok = d.stage >= p.stage;
      return jelly({ html: `${icon(ok ? 'unlock' : 'lock')}<span>${ok ? t('Débloquer', 'Unlock') : fmt(t('Niveau {n}', 'Stage {n}'), { n: p.stage })}</span>`, act: 'buy', data, h: 40, fs: 14, expand: true, color: ok ? C.green : C.grey });
    }
    if (p.ads) return jelly({ html: `${icon('video')}<span>${d.adViews[`${type}:${it.id}`] || 0}/${p.ads}</span>`, act: 'buy', data, h: 40, fs: 14, expand: true, color: C.violet });
    const credits = p.credits > 0, amount = credits ? p.credits : p.coins, can = credits ? d.credits >= amount : d.coins >= amount;
    return jelly({ html: `${credits ? gem(20) : coin(20)}<span>${short(amount)}</span>`, act: 'buy', data, h: 40, fs: 15, expand: true, color: credits ? C.pink : can ? C.goldDark : C.grey });
  },
  equip(type, id) {
    if (type === 'skin') { S.d.skin = id; this.prevSkin = null; } else if (type === 'acc') { S.d.acc = id; this.prevAcc = null; } else S.d.ball = id;
    S.save();
  },
  async buy(type, id, node, app) {
    const it = this.def(type, id), p = it.price, d = S.d;
    const owned = () => { S.grant(type, id); Sfx.play('win'); Haptic.success(); this.equip(type, id); this.render(node, app); app.refreshTop(); };
    if (p.stage) {
      if (d.stage >= p.stage) owned();
      else toast(fmt(t('Termine le niveau {n} pour le débloquer.', 'Clear stage {n} to unlock it.'), { n: p.stage }), C.violet, 'lock');
      return;
    }
    if (p.ads) {
      const ok = await Ads.showRewarded(tx(it.name));
      if (!ok) return toast(t('Vidéo indisponible pour le moment.', 'No video available right now.'), C.red);
      const key = `${type}:${id}`, seen = (d.adViews[key] || 0) + 1;
      d.adViews[key] = seen;
      if (seen >= p.ads) owned(); else { S.save(); this.render(node, app); }
      return;
    }
    const credits = p.credits > 0, amount = credits ? p.credits : p.coins;
    if (!(credits ? S.spendCredits(amount) : S.spendCoins(amount))) {
      toast(credits ? t('Pas assez de crédits : la Boutique en propose !', 'Not enough credits: check the Shop!') : t('Pas assez de pièces : joue encore un niveau !', 'Not enough coins: play another stage!'), credits ? C.pinkDark : C.goldDark);
      return;
    }
    owned();
  },
};

export const ballDot = (b, size) => `<span class="ball-dot" style="--c:${b.color};width:${size}px;height:${size}px">${b.id === 'heart' ? icon('heart') : ''}</span>`;

function accThumb(cv) {
  const w = cv.clientWidth || 100, h = cv.clientHeight || 96, dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = w * dpr; cv.height = h * dpr;
  const g = cv.getContext('2d');
  g.scale(dpr, dpr);
  const sw = w * 0.5, sh = w * 0.4, sx = w / 2 - sw / 2, sy = h * 0.58 - sh / 2;
  g.fillStyle = '#f4f7ff'; g.beginPath(); g.roundRect(sx - 8, sy - 8, sw + 16, sh + 16, 22); g.fill();
  const gr = g.createLinearGradient(0, sy, 0, sy + sh); gr.addColorStop(0, '#1a56c4'); gr.addColorStop(1, '#0c3a96');
  g.fillStyle = gr; g.beginPath(); g.roundRect(sx, sy, sw, sh, 16); g.fill();
  g.fillStyle = '#56d6f5';
  for (const dx of [-0.2, 0.2]) { g.beginPath(); g.arc(w / 2 + sw * dx, sy + sh / 2 - 2, sw * 0.11, 0, Math.PI * 2); g.fill(); }
  drawAccessory(g, cv.dataset.acc, { l: sx, t: sy, w: sw, h: sh });
}

/* ---------------------------------- Labo ---------------------------------- */
export const Lab = {
  render(node, app) {
    const d = S.d;
    const stats = fmt(t('Statistiques de Layjou : {d} dégâts · {h} PV · {c} % critique · {b} balles', 'Layjou stats: {d} damage · {h} HP · {c}% crit · {b} balls'),
      { d: (10 * S.atkMul * S.ballDef.dmg).toFixed(1), h: Math.round(S.hpMax), c: Math.round(S.critChance * 100), b: S.startBalls });
    const card = (u) => {
      const lvl = d.up[u.id] || 0, cap = upCap(u, d.level), maxed = lvl >= u.max, capped = lvl >= cap, cost = upCost(u, lvl);
      const action = maxed ? `<b class="max">MAX</b>` : capped ? `<small class="need">${fmt(t('Niveau {n} requis', 'Level {n} needed'), { n: Math.floor((lvl - 3) / 2) + 1 })}</small>`
        : jelly({ html: `${coin(20)}<span>${short(cost)}</span>`, act: 'up', data: { id: u.id }, h: 50, fs: 16, color: d.coins >= cost ? C.green : C.grey, pulse: d.coins >= cost });
      return glass(`<div class="lab-row"><span class="lab-ic" style="--c:${u.color}">${icon(u.icon)}</span>
        <div class="lab-info"><b>${esc(tx(u.name))} · ${t('niv.', 'lv.')} ${lvl}</b><small>${esc(tx(u.desc))}</small><div class="bar"><i style="width:${Math.min(1, lvl / u.max) * 100}%;--c:${u.color}"></i></div></div>
        <div class="lab-act">${action}</div></div>`, { border: u.color, cls: 'pad12' });
    };
    node.innerHTML = `${topBar(`<b class="tb-name">${t('Labo', 'Lab')}</b>`)}<div class="scroll list">
      ${glass(`<div class="lab-stats">${icon('flask')}<span>${esc(stats)}</span></div>`, { cls: 'pad12' })}
      ${upgrades.map(card).join('')}<p class="hint">${t('Monte de niveau en jouant pour débloquer de nouveaux paliers.', 'Level up by playing to unlock new tiers.')}</p></div>`;
    if (!node.dataset.bound) {
      node.dataset.bound = '1';
      bind(node, {
        goShop: () => app.go('shop'),
        up: (b) => {
          const u = upgrades.find((x) => x.id === b.dataset.id), lvl = S.d.up[u.id] || 0;
          if (!S.spendCoins(upCost(u, lvl))) return toast(t('Pas assez de pièces : joue encore un niveau !', 'Not enough coins: play another stage!'), C.goldDark);
          S.d.up[u.id] = lvl + 1;
          Flow.progress('upgrade');
          S.save();
          Sfx.play('levelup');
          Haptic.success();
          this.render(node, app);
          app.refreshTop();
        },
      });
    }
  },
};

/* --------------------------------- Mondes --------------------------------- */
export const MapTab = {
  render(node, app) {
    const d = S.d;
    const worldCard = (w, wi) => {
      const unlocked = d.stage >= wi * stagesPerWorld;
      let stars = 0;
      for (let i = 0; i < stagesPerWorld; i++) stars += d.stars[wi * stagesPerWorld + i] || 0;
      const nodes = [];
      for (let i = 0; i < stagesPerWorld; i++) {
        const gi = wi * stagesPerWorld + i, open = gi <= d.stage, cur = gi === d.stage, boss = i === stagesPerWorld - 1, mini = i === 4, st = d.stars[gi] || 0;
        const cls = !open ? 'locked' : boss ? 'boss' : mini ? 'mini' : cur ? 'cur' : '';
        nodes.push(`<button class="node ${cls}${cur ? ' current' : ''}${open ? ' tap' : ''}" ${open ? `data-act="stage" data-i="${gi}"` : ''}><span class="nd">${!open ? icon('lock') : boss ? icon('flame') : gi + 1}</span>
          <span class="nstars">${[0, 1, 2].map((k) => `<i class="${k < st ? 'on' : ''}">${icon('star')}</i>`).join('')}</span></button>`);
      }
      return `<div class="world${unlocked ? '' : ' wlock'}" style="--wc:${w.color}"><div class="world-head">
        ${w.boss.kind === 'antijou' ? `<img class="wthumb" src="${heroImg('antijou', 'stand')}" alt="">` : `<canvas class="wthumb" data-kind="${w.boss.kind}" data-pal="${w.boss.pal}"></canvas>`}
        <div><b>${wi + 1}. ${esc(tx(w.name))}</b><small>${fmt(t('Boss : {b}', 'Boss: {b}'), { b: esc(tx(w.boss.name)) })}</small></div>
        <span class="wstars">${icon('star')}${stars}/${stagesPerWorld * 3}</span></div><div class="nodes">${nodes.join('')}</div></div>`;
    };
    node.innerHTML = `${topBar(`<b class="tb-name">${t('Mondes', 'Worlds')}</b>`)}<div class="scroll list">${worlds.map(worldCard).join('')}</div>`;
    for (const cv of $$('canvas.wthumb', node)) renderMonsterThumb(cv, cv.dataset.kind, monsterPals[cv.dataset.pal], { zoom: 1.1 });
    if (!node.dataset.bound) {
      node.dataset.bound = '1';
      bind(node, { goShop: () => app.go('shop'), stage: (b) => app.play(+b.dataset.i) });
    }
  },
};

/* -------------------------------- Boutique -------------------------------- */
export const Shop = {
  render(node, app) {
    const d = S.d, free = Flow.freeCreditsLeft();
    const packs = Iap.products.filter((p) => p.type === 'consumable');
    const starter = Iap.byId('lj_starter_pack');
    const pack = (p) => {
      const bonus = Math.round(((p.credits || 0) * (p.bonusPct || 0)) / 100);
      const tag = p.tag === 'popular' ? t('Populaire', 'Popular') : p.tag === 'best' ? t('Meilleure offre', 'Best value') : null;
      const gems = p.credits >= 2000 ? 5 : p.credits >= 1000 ? 4 : p.credits >= 400 ? 3 : 1;
      return `<div class="pack${tag ? ' tagged' : ''}">${tag ? `<span class="pack-tag">${tag}</span>` : ''}<div class="gems">${Array.from({ length: gems }, () => gem(gems > 3 ? 32 : 40)).join('')}</div>
        <b class="big">${p.credits}</b>${bonus ? `<small class="gold">+${bonus} bonus</small>` : ''}${jelly({ label: Purchases.priceOf(p.id), act: 'buy', data: { id: p.id }, h: 42, fs: 16, color: C.green, expand: true })}</div>`;
    };
    node.innerHTML = `${topBar(`<b class="tb-name">${t('Boutique', 'Shop')}</b>`)}<div class="scroll list">
      ${Purchases.sandbox ? glass(`<p class="center">${t('Version de démonstration : les achats sont simulés.', 'Demo build: purchases are simulated.')}</p>`, { tint: C.gold, cls: 'pad8' }) : ''}
      ${glass(`<div class="shop-row">${icon('video')}<div class="grow"><b>${fmt(t('+{n} crédits gratuits', '+{n} free credits'), { n: AdIds.freeCreditsAmount })}</b><small>${fmt(t('Regarde une vidéo · {n} restantes aujourd’hui', 'Watch a video · {n} left today'), { n: free })}</small></div>
        ${jelly({ html: `${gem(20)}<span>${AdIds.freeCreditsAmount}</span>`, act: 'free', h: 46, fs: 16, color: C.green, pulse: free > 0, disabled: free <= 0 })}</div>`, { tint: C.green, cls: 'pad12' })}
      ${d.starter ? '' : `<div class="starter"><img src="${heroImg('galaxy', 'wave')}" height="110" alt=""><div class="grow"><b class="s22">${t('Pack de départ', 'Starter Pack')}</b>
        <small>${fmt(t('Skin Galaxie · Balle Laser · {c} crédits · {p} pièces · sans pubs', 'Galaxy skin · Laser Ball · {c} credits · {p} coins · no ads'), { c: starter.credits, p: short(starter.coins) })}</small>
        ${jelly({ label: Purchases.priceOf(starter.id), act: 'buy', data: { id: starter.id }, h: 46, color: C.gold, pulse: true })}</div></div>`}
      <h3 class="sec">${icon('diamond')}${t('Crédits', 'Credits')}</h3><div class="packs">${packs.map(pack).join('')}</div>
      <h3 class="sec">${icon('coin')}${t('Pièces', 'Coins')}</h3>
      ${Economy.coinPacks.map((c, i) => glass(`<div class="shop-row">${coin(36)}<b class="grow s19">${short(c.coins)} ${t('pièces', 'coins')}</b>${jelly({ html: `${gem(20)}<span>${c.credits}</span>`, act: 'coins', data: { i }, h: 44, fs: 16, color: C.pink })}</div>`, { cls: 'pad10' })).join('')}
      ${d.noAds ? '' : glass(`<div class="shop-row">${icon('block')}<div class="grow"><b>${t('Sans pubs', 'No Ads')}</b><small>${t('Supprime les publicités entre les parties. Les vidéos bonus restent disponibles.', 'Removes ads between runs. Bonus videos stay available.')}</small></div>
        ${jelly({ label: Purchases.priceOf('lj_remove_ads'), act: 'buy', data: { id: 'lj_remove_ads' }, h: 44, fs: 16, color: C.violet })}</div>`, { tint: C.violet, cls: 'pad12' })}
      <button class="link tap" data-act="restore">${icon('restore')}${t('Restaurer mes achats', 'Restore purchases')}</button></div>`;
    if (!node.dataset.bound) {
      node.dataset.bound = '1';
      bind(node, {
        goShop: () => {},
        async free() {
          const ok = await Ads.showRewarded(t('Crédits gratuits', 'Free credits'));
          if (!ok) return toast(t('Vidéo indisponible pour le moment.', 'No video available right now.'), C.red);
          Flow.takeFreeCredits();
          Sfx.play('coin');
          toast(fmt(t('+{n} crédits !', '+{n} credits!'), { n: AdIds.freeCreditsAmount }), C.pinkDark, 'diamond');
          Shop.render(node, app); app.refreshTop();
        },
        async buy(b) {
          const r = await Purchases.buy(b.dataset.id);
          if (r.ok) { Sfx.play('win'); toast(t('Achat réussi, merci ! ♥', 'Purchase complete, thank you! ♥'), C.green, 'heart'); }
          else if (!r.cancelled && r.error !== 'pending') toast(r.error === 'store' ? t('La boutique du store est indisponible pour le moment.', 'The store is unavailable right now.') : t('L’achat n’a pas abouti.', 'The purchase did not go through.'), C.red);
          Shop.render(node, app); app.refreshTop();
        },
        coins(b) {
          const c = Economy.coinPacks[+b.dataset.i];
          if (!S.spendCredits(c.credits)) return toast(t('Pas assez de crédits.', 'Not enough credits.'), C.pinkDark);
          S.addCoins(c.coins);
          Sfx.play('coin');
          Shop.render(node, app); app.refreshTop();
        },
        async restore() { const n = await Purchases.restore(); toast(n ? t('Achats restaurés.', 'Purchases restored.') : t('Restauration demandée au store.', 'Restore requested from the store.')); Shop.render(node, app); },
      });
    }
  },
};
