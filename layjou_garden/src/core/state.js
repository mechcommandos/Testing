/* Sauvegarde locale + économie du joueur. */
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { CONFIG } from './config.js';
import { ACCESSORIES, UPGRADES, byId, xpForLevel } from '../game/data.js';

const KEY = 'layjou-garden-save-v1';

const fresh = () => ({
  v: 1,
  coins: CONFIG.economy.startCoins, credits: CONFIG.economy.startCredits,
  xp: 0, level: 1,
  stage: 0, stars: {}, arenaBest: 0,
  owned: { skin: ['classic'], accessory: ['none'], weapon: ['blaster'] },
  equip: { skin: 'classic', accessory: 'none', weapon: 'blaster' },
  adProgress: {}, up: { atk: 0, hp: 0, energy: 0, crit: 0 },
  boosts: 0, noAds: false, iapOwned: [], iapTx: [],
  settings: { sfx: true, music: true, haptics: true, notif: false, notifAsked: false, lang: null },
  tut: {},
  stats: { battles: 0, wins: 0, losses: 0, sessions: 0, videos: 0, playSec: 0, spent: 0 },
  flow: { skill: 0, winStreak: 0, lossStreak: 0, stageLoss: {}, history: [], lastInterBattle: 0, lastInterAt: 0 },
  daily: { claimDay: 0, streak: 0, missionsDay: 0, missions: [], bonusClaimed: false, wheelDay: 0, wheelFreeUsed: false, wheelAds: 0, freeDay: 0, freeCount: 0, chestAt: 0 },
  garden: null, // partie en cours (dalles achetées, argent) : on reprend là où on s'était arrêté
  firstSeen: Date.now(), lastSeen: Date.now(),
});

export const S = { data: fresh() };
const listeners = new Set();
let saveTimer = null;

function merge(base, saved) {
  for (const k of Object.keys(saved || {})) {
    if (saved[k] && typeof saved[k] === 'object' && !Array.isArray(saved[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) merge(base[k], saved[k]);
    else base[k] = saved[k];
  }
  return base;
}

export async function loadState() {
  let raw = null;
  try { if (Capacitor.isNativePlatform()) raw = (await Preferences.get({ key: KEY })).value; } catch { /* stockage natif indisponible */ }
  if (!raw) { try { raw = localStorage.getItem(KEY); } catch { /* navigation privée */ } }
  if (raw) { try { S.data = merge(fresh(), JSON.parse(raw)); } catch { S.data = fresh(); } }
  return S.data;
}

export function save(now = false) {
  const write = () => {
    saveTimer = null;
    S.data.lastSeen = Date.now();
    const raw = JSON.stringify(S.data);
    try { localStorage.setItem(KEY, raw); } catch { /* quota */ }
    if (Capacitor.isNativePlatform()) Preferences.set({ key: KEY, value: raw }).catch(() => {});
  };
  if (now) { clearTimeout(saveTimer); write(); } else if (!saveTimer) saveTimer = setTimeout(write, 250);
}

export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export function emit(what = 'all') { for (const fn of listeners) fn(what); save(); }

/* ----------------------------- monnaies ----------------------------- */
export function addCoins(n) { S.data.coins = Math.max(0, Math.round(S.data.coins + n)); emit('coins'); }
export function addCredits(n) { S.data.credits = Math.max(0, Math.round(S.data.credits + n)); emit('credits'); }
export function spend(kind, n) {
  if (S.data[kind] < n) return false;
  S.data[kind] -= n; if (kind === 'credits') S.data.stats.spent += n; emit(kind); return true;
}

/** @returns {number[]} niveaux gagnés */
export function addXp(n) {
  const d = S.data, ups = [];
  d.xp += Math.round(n);
  while (d.xp >= xpForLevel(d.level)) { d.xp -= xpForLevel(d.level); d.level++; ups.push(d.level); }
  emit('xp'); return ups;
}

/* ---------------------------- inventaire ---------------------------- */
export const owns = (type, id) => S.data.owned[type].includes(id);
export function grant(type, id) { if (!owns(type, id)) { S.data.owned[type].push(id); emit('owned'); } }
export function equip(type, id) { if (owns(type, id)) { S.data.equip[type] = id; emit('equip'); } }

/** Statistiques du serpent dérivées des améliorations + accessoire. */
export function combatStats() {
  const d = S.data, perk = byId(ACCESSORIES, d.equip.accessory).perk || {};
  return {
    atk: 10 * (1 + 0.1 * d.up.atk) * (1 + (perk.atk || 0)),
    hp: Math.round(100 * (1 + 0.12 * d.up.hp) * (1 + (perk.hp || 0))),
    crit: 0.05 + 0.02 * d.up.crit + (perk.crit || 0),
    energyGain: (1 + 0.08 * d.up.energy) * (1 + (perk.energy || 0)),
    speedBonus: perk.dodge || 0,
    coinMul: 1 + (perk.coins || 0), xpMul: 1 + (perk.xp || 0),
  };
}

/** Statistiques du jardinier : améliorations du labo + bonus de l'accessoire. */
export function gardenStats() {
  const d = S.data, perk = byId(ACCESSORIES, d.equip.accessory).perk || {};
  return {
    sellMul: (1 + 0.1 * d.up.atk) * (1 + (perk.atk || 0) + (perk.coins || 0) * 0.5),
    cap: 6 + Math.floor(d.up.hp / 2) + Math.round((perk.hp || 0) * 20),
    speed: (1 + 0.04 * d.up.energy) * (1 + (perk.dodge || 0) + (perk.energy || 0) * 0.5),
    grow: (1 + 0.06 * d.up.crit) * (1 + (perk.crit || 0)),
    helperSpeed: 1 + 0.03 * d.up.energy,
  };
}

/** Indice de puissance affiché au joueur (motivation de progression). */
export function powerScore() {
  const g = gardenStats();
  return Math.round(g.sellMul * 100 + g.cap * 12 + g.speed * 80 + g.grow * 80);
}

export const totalStars = () => Object.values(S.data.stars).reduce((a, b) => a + b, 0);
export { UPGRADES };
