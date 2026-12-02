/* ------------------------------------------------------------------------ *
 *  FLOW ENGINE — l'algorithme de rétention de LayJou Ball (repris de lib/core/retention.dart).
 *  Difficulté dynamique, garde-fous anti-frustration, courbe de tension,
 *  boucles de récompense, « prochain objectif », publicité respectueuse.
 * ------------------------------------------------------------------------ */
import { S } from './store.js';
import { AdIds, Economy } from './config.js';
import { t, tx, fmt } from './i18n.js';
import { dayIndex, seeded, clamp } from './util.js';
import { missionDefs, upgrades, upCost, upCap, skins, accessories, balls, xpForLevel, totalStages, stagesPerWorld, dailyRewards } from '../data/catalog.js';

const TARGET_PERF = 0.45;

export const Flow = {
  sessionRuns: 0, sessionWins: 0, sessionStreak: 0, chestWins: 0,
  comeback: false, comebackGiven: false, awayDays: 0,

  /* ------------------------------ session ------------------------------ */
  sessionStart() {
    const d = S.d, now = Date.now();
    const away = d.lastSeen === 0 ? 0 : (now - d.lastSeen) / 86400000;
    this.awayDays = Math.floor(away);
    this.comeback = away >= 2 && d.runs > 0;
    this.sessionRuns = this.sessionWins = this.sessionStreak = this.chestWins = 0;
    d.sessions++;
    this.ensureDaily();
    S.save();
  },

  /** Cadeau de retour (≥ 2 jours d'absence). */
  comebackGift() {
    if (!this.comeback || this.comebackGiven) return null;
    this.comebackGiven = true;
    const coins = Math.round(150 * (1 + S.d.level * 0.25) * Math.min(3, this.awayDays / 2));
    S.addCoins(coins);
    S.addCredits(5);
    return { coins, credits: 5 };
  },

  /* ------------------------ difficulté dynamique ------------------------ */
  difficulty(stageIndex, arena = false) {
    const d = S.d, s = d.skill;
    let ease = 0;
    if (d.runs < 3) ease += 0.22; // premiers pas
    if (!arena) ease += Math.min(0.3, 0.1 * (d.stageLoss[stageIndex] || 0)); // clémence par niveau
    if (d.lossStreak >= 2) ease += 0.08; // anti-frustration
    if (this.comeback && this.sessionRuns < 2) ease += 0.12; // reprise en douceur
    const hard = 1 + 0.22 * s;
    return {
      hp: clamp(hard * (1 - ease), 0.55, 1.45),
      dmg: clamp((1 + 0.18 * s) * (1 - ease * 0.8), 0.55, 1.35),
      density: clamp((1 + 0.12 * s) * (1 - ease * 0.5), 0.7, 1.2),
      ease,
      rescues: ease > 0.15 ? 3 : s < 0.3 ? 2 : 1,
    };
  },

  /** Densité relative de la rangée `row` sur `total` : respirations et montée finale. */
  tension(row, total) {
    const k = row / Math.max(1, total - 1);
    const wave = 0.5 + 0.5 * Math.sin(row * 0.9);
    const ramp = 0.85 + 0.3 * k;
    const breath = row % 6 === 5 ? 0.55 : 1;
    return (0.75 + 0.35 * wave) * ramp * breath;
  },

  /** Met à jour le modèle de maîtrise après une partie. */
  record(r) {
    const d = S.d;
    let perf = r.win ? 0.25 + 0.75 * r.hpPct : -(0.3 + 0.7 * (1 - r.progress));
    perf -= 0.25 * r.revives;
    if (r.arena) perf = clamp((r.rows - 10) / 20, -0.6, 1);
    d.skill = clamp(d.skill + 0.2 * (perf - TARGET_PERF), -1, 1);
    d.runs++;
    this.sessionRuns++;
    this.sessionStreak++;
    const won = r.arena ? r.rows >= 10 : r.win;
    if (won) {
      d.wins++; this.sessionWins++; this.chestWins++; d.winStreak++; d.lossStreak = 0;
      if (!r.arena) delete d.stageLoss[r.stageIndex];
    } else {
      d.losses++; d.lossStreak++; d.winStreak = 0;
      if (!r.arena) d.stageLoss[r.stageIndex] = (d.stageLoss[r.stageIndex] || 0) + 1;
    }
    this.progress('kill', r.kills);
    this.progress('crit', r.crits);
    this.progress('skill', r.skills);
    this.progress('boss', r.bosses);
    this.progress('combo', r.combos);
    this.progress('bank', r.sideHits);
    if (r.win && !r.arena) this.progress('win');
    if (r.arena) this.progress('arena', r.rows);
    S.save();
  },

  /** Multiplicateur de pièces de la série de session (« encore une partie »). */
  streakMul() { return 1 + Math.min(0.5, 0.1 * this.sessionStreak); },

  takeSessionChest() {
    if (this.chestWins < 3) return null;
    this.chestWins -= 3;
    return this.rollChest(1.2);
  },

  rollChest(mult) {
    const d = S.d;
    const coins = Math.round(((120 + d.level * 40) * mult * (0.8 + Math.random() * 0.6)) / 5) * 5;
    const credits = Math.random() < 0.35 ? Math.round((3 + Math.floor(Math.random() * 6)) * mult) : 0;
    d.coins += coins;
    d.credits += credits;
    S.save();
    return { coins, credits };
  },

  /* ---------------------------- interstitiels ---------------------------- */
  shouldShowInterstitial() {
    const d = S.d;
    if (d.noAds) return false;
    if (d.runs < AdIds.interSkipFirstRuns) return false;
    if (d.lossStreak >= 2) return false;
    if (d.runs - d.lastInterRun < AdIds.interEveryNRuns) return false;
    if (Date.now() - d.lastInterAt < AdIds.interMinSeconds * 1000) return false;
    return true;
  },
  markInterstitial() { S.d.lastInterRun = S.d.runs; S.d.lastInterAt = Date.now(); S.save(); },

  /* ------------------------- boucle quotidienne ------------------------- */
  ensureDaily() {
    const d = S.d, today = dayIndex();
    if (d.missionsDay !== today) {
      d.missionsDay = today;
      d.bonusClaimed = false;
      const rnd = seeded(today * 7919 + 17);
      const tier = d.level < 5 ? 0 : d.level < 12 ? 1 : 2;
      const pool = missionDefs.filter((m) => m.id !== 'arena' || d.stage >= 5);
      const chosen = [pool[0]]; // toujours « terminer des niveaux »
      while (chosen.length < 3) {
        const m = pool[1 + Math.floor(rnd() * (pool.length - 1))];
        if (!chosen.includes(m)) chosen.push(m);
      }
      d.missions = chosen.map((m) => ({ id: m.id, n: m.n[tier], p: 0, r: Math.round((m.reward * (1 + 0.5 * tier) * (1 + d.level * 0.06)) / 10) * 10, c: false }));
    }
    if (d.freeDay !== today) { d.freeDay = today; d.freeCount = 0; }
    if (d.chestAt === 0) d.chestAt = Date.now() + 5 * 60000; // premier coffre rapide
  },

  progress(id, n = 1) {
    if (n <= 0) return;
    this.ensureDaily();
    for (const m of S.d.missions) if (m.id === id && !m.c && m.p < m.n) m.p = Math.min(m.n, m.p + n);
  },

  claimMission(m) {
    if (m.c || m.p < m.n) return null;
    m.c = true;
    S.addCoins(m.r);
    return m.r;
  },

  missionsBonusReady() { const d = S.d; return !d.bonusClaimed && d.missions.length > 0 && d.missions.every((m) => m.c); },

  claimMissionsBonus() {
    if (!this.missionsBonusReady()) return null;
    S.d.bonusClaimed = true;
    S.d.credits += 10;
    const c = this.rollChest(1.5);
    return { coins: c.coins, credits: c.credits + 10 };
  },

  missionsBadge() { return S.d.missions.filter((m) => !m.c && m.p >= m.n).length + (this.missionsBonusReady() ? 1 : 0); },

  /** { claimable, index (jour 0…6), streak } */
  dailyStatus() {
    const d = S.d, today = dayIndex();
    const claimable = d.claimDay !== today;
    const continues = d.claimDay === today - 1;
    const index = claimable ? (continues ? d.dailyStreak % 7 : 0) : (d.dailyStreak - 1 + 7) % 7;
    return { claimable, index, streak: claimable && !continues ? 0 : d.dailyStreak };
  },

  claimDaily() {
    const st = this.dailyStatus();
    if (!st.claimable) return null;
    const d = S.d, r = dailyRewards[st.index];
    d.dailyStreak = st.index === 0 ? 1 : d.dailyStreak + 1;
    d.claimDay = dayIndex();
    const coins = r.coins ? Math.round(r.coins * (1 + d.level * 0.05)) : 0;
    d.coins += coins;
    d.credits += r.credits || 0;
    const chest = r.chest ? this.rollChest(2) : null;
    S.save();
    return { r, coins, chest, index: st.index };
  },

  chestReadyInMs() { this.ensureDaily(); return Math.max(0, S.d.chestAt - Date.now()); },

  openFreeChest() {
    if (this.chestReadyInMs() > 0) return null;
    S.d.chestAt = Date.now() + Economy.freeChestHours * 3600000;
    return this.rollChest(1);
  },

  freeCreditsLeft() { this.ensureDaily(); return AdIds.freeCreditsPerDay - S.d.freeCount; },
  takeFreeCredits() { S.d.freeCount++; S.addCredits(AdIds.freeCreditsAmount); },

  /* ---------------------- prochain objectif (nudges) ---------------------- */
  nextGoals() {
    this.ensureDaily();
    const d = S.d, out = [];
    for (const m of d.missions) {
      if (m.c) continue;
      const def = missionDefs.find((x) => x.id === m.id);
      out.push(m.p >= m.n
        ? { text: t('Mission terminée : récupère ta récompense !', 'Mission complete: claim your reward!'), pct: 1.05, go: 'missions' }
        : { text: `${fmt(tx(def.text), { n: m.n })} (${m.p}/${m.n})`, pct: m.p / m.n, go: 'missions' });
    }
    for (const u of upgrades) {
      const lvl = d.up[u.id] || 0;
      if (lvl >= upCap(u, d.level)) continue;
      const cost = upCost(u, lvl);
      out.push(d.coins >= cost
        ? { text: fmt(t('« {n} » peut être amélioré !', '“{n}” can be upgraded!'), { n: tx(u.name) }), pct: 1.02, go: 'lab' }
        : { text: fmt(t('Plus que {c} pièces pour « {n} »', '{c} more coins for “{n}”'), { c: cost - d.coins, n: tx(u.name) }), pct: d.coins / cost, go: 'lab' });
    }
    const item = (type, id, name, p) => {
      if (S.owns(type, id) || !p.coins) return;
      out.push(d.coins >= p.coins
        ? { text: fmt(t('Tu peux t’offrir « {n} » !', 'You can afford “{n}”!'), { n: tx(name) }), pct: 1, go: 'hangar' }
        : { text: fmt(t('Plus que {c} pièces pour « {n} »', '{c} more coins for “{n}”'), { c: p.coins - d.coins, n: tx(name) }), pct: (d.coins / p.coins) * 0.95, go: 'hangar' });
    };
    for (const s of skins) item('skin', s.id, s.name, s.price);
    for (const a of accessories) item('acc', a.id, a.name, a.price);
    for (const b of balls) item('ball', b.id, b.name, b.price);
    out.push({ text: fmt(t('{n} XP avant le niveau {l}', '{n} XP to level {l}'), { n: xpForLevel(d.level) - d.xp, l: d.level + 1 }), pct: (d.xp / xpForLevel(d.level)) * 0.9, go: 'play' });
    if (d.stage < totalStages) {
      const inWorld = d.stage % stagesPerWorld;
      const toBoss = inWorld < 4 ? 4 - inWorld : 9 - inWorld;
      out.push(toBoss === 0
        ? { text: t('Un boss t’attend au prochain niveau !', 'A boss awaits in the next stage!'), pct: 0.97, go: 'play' }
        : { text: fmt(t('Boss dans {n} niveaux', 'Boss in {n} stages'), { n: toBoss }), pct: 1 - toBoss / 5, go: 'play' });
    }
    if (this.chestWins > 0 && this.chestWins < 3) {
      out.push({ text: fmt(t('Coffre de session dans {n} victoires', 'Session chest in {n} wins'), { n: 3 - this.chestWins }), pct: this.chestWins / 3 + 0.2, go: 'play' });
    }
    const seen = new Set();
    out.sort((a, b) => b.pct - a.pct);
    return out.filter((g) => {
      if (g.pct <= 0.25) return false;
      const k = g.go + (g.pct >= 1 ? 'r' : '');
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  },

  /** Conseil adapté à la façon dont la partie a été perdue. */
  defeatTip(r, crabHeavy, skillsTaken) {
    if (crabHeavy && r.sideHits < 5) return t('Les Pinz encaissent mal les coups sur les côtés : fais rebondir tes balles sur les murs !', 'Pinz hate side hits: bounce your balls off the walls!');
    if (skillsTaken < 3) return t('Élimine plus de monstres pour gagner de l’XP et choisir des compétences.', 'Defeat more monsters to gain XP and pick skills.');
    if ((S.d.up.atk || 0) < S.d.level) return t('Passe au Labo : la Puissance augmente les dégâts de toutes tes balles.', 'Visit the Lab: Power boosts the damage of every ball.');
    return t('Vise les trous entre les monstres : une balle coincée en haut frappe des dizaines de fois !', 'Aim for gaps: a ball trapped at the top hits dozens of times!');
  },
};
