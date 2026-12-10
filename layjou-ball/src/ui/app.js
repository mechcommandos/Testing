/* Navigation principale : dock en bas (Boutique, Hangar, Jouer, Labo, Mondes), fond animé (portage de lib/ui/shell.dart). */
import { S } from '../core/store.js';
import { Flow } from '../core/retention.js';
import { Sfx } from '../core/sfx.js';
import { Haptic } from '../core/haptics.js';
import { t } from '../core/i18n.js';
import { upgrades, upCost, upCap, totalStages } from '../data/catalog.js';
import { heartPath } from '../game/art.js';
import { runGame } from '../game/game.js';
import { $, el, badge, rewardPop, C } from './dom.js';
import { icon } from './icons.js';
import { Home, Hangar, Lab, MapTab, Shop } from './screens.js';
import { showDaily } from './dialogs.js';

const TABS = [
  { id: 'shop', screen: Shop, icon: 'store', label: () => t('Boutique', 'Shop'), color: C.pink },
  { id: 'hangar', screen: Hangar, icon: 'hanger', label: () => t('Hangar', 'Hangar'), color: C.violet },
  { id: 'home', screen: Home, icon: 'ball', label: () => t('Jouer', 'Play'), color: C.teal },
  { id: 'lab', screen: Lab, icon: 'flask', label: () => t('Labo', 'Lab'), color: '#3ddc97' },
  { id: 'map', screen: MapTab, icon: 'map', label: () => t('Mondes', 'Worlds'), color: '#ffb13d' },
];

export const App = {
  tab: 'home',
  ticks: 0,

  init() {
    $('#app').innerHTML = `<canvas id="dream"></canvas><main id="tabs">${TABS.map((x) => `<section class="tab" id="tab-${x.id}" hidden></section>`).join('')}</main><nav id="dock"></nav>`;
    startDream($('#dream'));
    $('#dock').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-tab]');
      if (!b) return;
      Sfx.play('click');
      Haptic.tap();
      this.go(b.dataset.tab);
    });
    S.onChange(() => this.renderDock());
    setInterval(() => {
      this.ticks++;
      if (this.tab === 'home' && !document.querySelector('.game')) Home.tick($('#tab-home'), this.ticks);
    }, 1000);
    this.go('home');
  },

  go(id) {
    this.tab = id;
    for (const x of TABS) $(`#tab-${x.id}`).hidden = x.id !== id;
    this.render();
  },

  render() {
    const x = TABS.find((tb) => tb.id === this.tab);
    const node = $(`#tab-${x.id}`);
    x.screen.render(node, this);
    node.querySelector('.scroll')?.scrollTo?.(0, 0);
    this.renderDock();
  },
  refresh() { this.render(); },
  /** Met à jour la barre du haut (pièces, crédits, niveau) sans redessiner l'onglet. */
  refreshTop() { this.render(); },

  renderDock() {
    const d = S.d;
    const labReady = upgrades.some((u) => { const l = d.up[u.id] || 0; return l < upCap(u, d.level) && d.coins >= upCost(u, l); });
    const badges = { shop: Flow.freeCreditsLeft() > 0 ? 1 : 0, hangar: 0, home: Flow.missionsBadge(), lab: labReady ? 1 : 0, map: 0 };
    $('#dock').innerHTML = TABS.map((x) => `<button class="dock-btn${this.tab === x.id ? ' on' : ''}" data-tab="${x.id}" style="--c:${x.color}">${this.tab === 'home' ? `<img src="./arcade-home/${({shop:'shop', hangar:'hanger', home:'play', lab:'flask', map:'map'})[x.id]}.svg" width="26" height="26" alt="">` : icon(x.icon)}<small>${x.label()}</small>${badge(badges[x.id])}</button>`).join('');
  },

  /** Lance un niveau, puis enchaîne selon le choix du joueur (suivant, rejouer, labo). */
  async play(stage, arena = false) {
    let s = stage;
    for (;;) {
      const x = await runGame(s, arena);
      if (x === 'next') { s = Math.min(totalStages - 1, s + 1); continue; }
      if (x === 'retry') continue;
      if (x === 'lab') { this.go('lab'); return; }
      this.render();
      return;
    }
  },

  /** À l'ouverture : cadeau de retour, puis cadeau quotidien. */
  async welcome() {
    const back = Flow.comebackGift();
    if (back) await rewardPop(t('Bon retour !', 'Welcome back!'), { text: t('Layjou t’attendait ! Voici un petit cadeau.', 'Layjou missed you! Here is a little gift.'), coins: back.coins, credits: back.credits });
    if (Flow.dailyStatus().claimable && S.d.runs > 0) await showDaily(() => this.render());
    this.render();
  },
};

/* ------------------------------- fond animé ------------------------------- */
/** Nuit violette avec bulles, cœurs et étoiles qui dérivent (DreamBackground). */
function startDream(cv) {
  const g = cv.getContext('2d');
  let rnd = 7;
  const r = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
  const seeds = Array.from({ length: 26 }, () => [r(), r(), r(), Math.floor(r() * 3)]);
  const t0 = performance.now();
  const draw = (now) => {
    if (!document.querySelector('.game')) {
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const a = ((now - t0) / 60000) % 1, tt = a * Math.PI * 2;
      const bg = g.createRadialGradient(w * 0.5, h * 0.28, 0, w * 0.5, h * 0.28, Math.max(w, h) * 0.85);
      bg.addColorStop(0, '#3b1f8f'); bg.addColorStop(0.55, '#1b1257'); bg.addColorStop(1, '#0d0a2c');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      for (const [cx, cy, col, rr] of [[0.15 + 0.05 * Math.sin(tt), 0.18, '28,195,210', 0.55], [0.9, 0.42 + 0.04 * Math.cos(tt * 2), '255,92,157', 0.5], [0.4, 0.95, '122,92,255', 0.6]]) {
        const x = w * cx, y = h * cy, R = w * rr;
        const gr = g.createRadialGradient(x, y, 0, x, y, R);
        gr.addColorStop(0, `rgba(${col},0.22)`); gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill();
      }
      for (const [x0, y0, sp, kind] of seeds) {
        const y = (((y0 - a * (0.6 + sp)) % 1) + 1) % 1 * (h + 60) - 30;
        const x = x0 * w + Math.sin(tt * 3 + y0 * 10) * 14;
        const s = 4 + sp * 9;
        g.globalAlpha = 0.18 + 0.2 * sp;
        if (kind === 0) { g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke(); }
        else if (kind === 1) { heartPath(g, x, y, s * 0.7); g.fillStyle = '#ff5c9d'; g.fill(); }
        else { g.beginPath(); g.arc(x, y, s * 0.35, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); }
      }
      g.globalAlpha = 1;
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
