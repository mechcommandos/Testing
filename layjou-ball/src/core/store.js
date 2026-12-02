/* Sauvegarde locale du joueur (Capacitor Preferences + localStorage), reprise de lib/core/store.dart. */
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { Economy } from './config.js';
import { skins, accessories, balls, upgrades, xpForLevel } from '../data/catalog.js';

const KEY = 'layjou_ball_save_v1';

const fresh = () => ({
  coins: Economy.startCoins,
  credits: Economy.startCredits,
  level: 1,
  xp: 0,
  stage: 0, // index du prochain niveau à jouer (0…totalStages)
  stars: {},
  arenaBest: 0,
  owned: ['skin:classic', 'acc:none', 'ball:heart'],
  adViews: {},
  skin: 'classic',
  acc: 'none',
  ball: 'heart',
  up: Object.fromEntries(upgrades.map((u) => [u.id, 0])),
  noAds: false,
  starter: false,
  iapTx: [],
  runs: 0, wins: 0, losses: 0, kills: 0, sessions: 0, lastSeen: 0,
  // Flow engine (voir retention.js)
  skill: 0, lossStreak: 0, winStreak: 0, stageLoss: {}, lastInterRun: -99, lastInterAt: 0,
  // Boucle quotidienne
  missionsDay: -1, claimDay: -99, dailyStreak: 0, freeDay: -1, freeCount: 0, chestAt: 0, bonusClaimed: false, missions: [],
  // Réglages
  sound: true, haptics: true, lang: null, tutorial: false,
});

const listeners = new Set();
let timer = 0;

export const S = {
  d: fresh(),

  async load() {
    let raw = null;
    try { if (Capacitor.isNativePlatform()) raw = (await Preferences.get({ key: KEY })).value; } catch { /* stockage natif indisponible */ }
    if (!raw) { try { raw = localStorage.getItem(KEY); } catch { /* navigation privée */ } }
    if (raw) {
      try {
        const j = JSON.parse(raw), base = fresh();
        this.d = { ...base, ...j, up: { ...base.up, ...(j.up || {}) }, owned: [...new Set([...base.owned, ...(j.owned || [])])] };
      } catch { this.d = fresh(); }
    }
  },

  save(now = false) {
    this.d.lastSeen = Date.now();
    const write = () => {
      timer = 0;
      const raw = JSON.stringify(this.d);
      try { localStorage.setItem(KEY, raw); } catch { /* quota */ }
      if (Capacitor.isNativePlatform()) Preferences.set({ key: KEY, value: raw }).catch(() => {});
    };
    if (now) { clearTimeout(timer); write(); } else if (!timer) timer = setTimeout(write, 250);
    for (const fn of listeners) fn();
  },

  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  owns(type, id) { return this.d.owned.includes(`${type}:${id}`); },
  grant(type, id) { if (!this.owns(type, id)) this.d.owned.push(`${type}:${id}`); this.save(); },
  addCoins(n) { this.d.coins += n; this.save(); },
  addCredits(n) { this.d.credits += n; this.save(); },
  spendCoins(n) { if (this.d.coins < n) return false; this.d.coins -= n; this.save(); return true; },
  spendCredits(n) { if (this.d.credits < n) return false; this.d.credits -= n; this.save(); return true; },

  /** Ajoute de l'XP joueur. Renvoie le nombre de niveaux gagnés. */
  addXp(n) {
    const d = this.d;
    d.xp += n;
    let gained = 0;
    while (d.xp >= xpForLevel(d.level)) {
      d.xp -= xpForLevel(d.level);
      d.level++;
      gained++;
      d.coins += 100 + d.level * 20;
    }
    this.save();
    return gained;
  },

  /* ------------------------------- dérivés ------------------------------- */
  get skinDef() { return skins.find((s) => s.id === this.d.skin) || skins[0]; },
  get accDef() { return accessories.find((a) => a.id === this.d.acc) || accessories[0]; },
  get ballDef() { return balls.find((b) => b.id === this.d.ball) || balls[0]; },
  get perk() { return this.accDef.perk; },
  get atkMul() { return (1 + 0.1 * (this.d.up.atk || 0)) * (1 + (this.perk.atk || 0)); },
  get hpMax() { return 100 * (1 + 0.1 * (this.d.up.hp || 0)) * (1 + (this.perk.hp || 0)); },
  get critChance() { return 0.05 + 0.02 * (this.d.up.crit || 0) + (this.perk.crit || 0); },
  get startBalls() { return 4 + Math.floor((this.d.up.balls || 0) / 3); },
};
