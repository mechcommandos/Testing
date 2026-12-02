import 'dart:math' as math;

import '../data/catalog.dart';
import 'config.dart';
import 'i18n.dart';
import 'store.dart';

/* ------------------------------------------------------------------------ *
 *  FLOW ENGINE — l'algorithme de rétention de LayJou Ball
 *  (adapté du Flow Engine de Layjou Battle).
 *
 *  But : garder le joueur dans la « zone de flow » — ni frustré, ni blasé —
 *  et lui donner à chaque instant une bonne raison de relancer une partie.
 *
 *   1. Difficulté dynamique (DDA) : un indice de maîtrise (−1…+1) est mis à
 *      jour après chaque partie selon la performance réelle (victoire, PV
 *      restants, reprises). Il module les PV et dégâts des monstres et la
 *      densité des rangées pour viser des victoires serrées.
 *   2. Garde-fous anti-frustration : clémence par niveau après chaque défaite
 *      (jusqu'à −30 %), démarrage en douceur, reprise facilitée après absence,
 *      « rangées de répit » quand Layjou est en danger (nombre limité).
 *   3. Courbe de tension dans chaque niveau : vagues denses / respirations,
 *      puis montée vers le mini-boss ou le boss.
 *   4. Boucles de récompense : série de session (jusqu'à ×1,5 pièces),
 *      coffre de session toutes les 3 victoires, cadeau quotidien sur 7 jours,
 *      3 missions par jour + bonus, coffre gratuit toutes les 3 h, cadeau de
 *      retour après 2 jours d'absence.
 *   5. « Prochain objectif » : l'accueil et l'écran de fin affichent le but le
 *      plus proche d'être atteint (effet de gradient d'objectif).
 *   6. Roguelite : à chaque niveau de partie, 3 compétences au choix ; la
 *      rareté s'ajuste pour garantir une montée en puissance ressentie.
 *   7. Publicité respectueuse : interstitiels rares, jamais pendant une série
 *      de défaites, jamais pour les nouveaux joueurs.
 *
 *  Tout est local et loyal : pas de faux compte à rebours, pas de difficulté
 *  gonflée pour pousser à l'achat.
 * ------------------------------------------------------------------------ */

const _targetPerf = 0.45;

class Difficulty {
  final double hp, dmg, density, ease;
  final int rescues;
  const Difficulty(this.hp, this.dmg, this.density, this.ease, this.rescues);
}

class RunResult {
  final bool win;
  final bool arena;
  final int stageIndex;
  final double hpPct; // PV restants (0…1)
  final double progress; // part du niveau accomplie (0…1)
  final int revives, rows, kills, crits, skills, bosses, combos, sideHits;
  const RunResult({
    required this.win,
    required this.arena,
    required this.stageIndex,
    required this.hpPct,
    required this.progress,
    this.revives = 0,
    this.rows = 0,
    this.kills = 0,
    this.crits = 0,
    this.skills = 0,
    this.bosses = 0,
    this.combos = 0,
    this.sideHits = 0,
  });
}

class Goal {
  final String text;
  final double pct;
  final String go; // 'play' | 'lab' | 'hangar' | 'missions'
  const Goal(this.text, this.pct, this.go);
}

class ChestLoot {
  final int coins, credits;
  const ChestLoot(this.coins, this.credits);
}

int dayIndex([DateTime? d]) {
  final n = d ?? DateTime.now();
  return DateTime.utc(n.year, n.month, n.day).millisecondsSinceEpoch ~/ 86400000;
}

class FlowEngine {
  static Store get S => Store.I;
  static int sessionRuns = 0, sessionWins = 0, sessionStreak = 0, chestWins = 0;
  static bool comeback = false, comebackGiven = false;
  static int awayDays = 0;
  static final _rnd = math.Random();

  /* ------------------------------ session ------------------------------ */
  static void sessionStart() {
    final now = DateTime.now().millisecondsSinceEpoch;
    final away = S.lastSeen == 0 ? 0.0 : (now - S.lastSeen) / 86400000;
    awayDays = away.floor();
    comeback = away >= 2 && S.runs > 0;
    sessionRuns = sessionWins = sessionStreak = chestWins = 0;
    S.sessions++;
    ensureDaily();
    S.save();
  }

  /// Cadeau de retour (≥ 2 jours d'absence).
  static ChestLoot? comebackGift() {
    if (!comeback || comebackGiven) return null;
    comebackGiven = true;
    final coins = (150 * (1 + S.level * 0.25) * math.min(3, awayDays / 2)).round();
    S.addCoins(coins);
    S.addCredits(5);
    return ChestLoot(coins, 5);
  }

  /* ------------------------ difficulté dynamique ------------------------ */
  static Difficulty difficulty(int stageIndex, {bool arena = false}) {
    final s = S.skill;
    var ease = 0.0;
    if (S.runs < 3) ease += 0.22; // premiers pas
    if (!arena) ease += math.min(0.3, 0.1 * (S.stageLoss[stageIndex] ?? 0)); // clémence par niveau
    if (S.lossStreak >= 2) ease += 0.08; // anti-frustration
    if (comeback && sessionRuns < 2) ease += 0.12; // reprise en douceur
    final hard = 1 + 0.22 * s;
    return Difficulty(
      (hard * (1 - ease)).clamp(0.55, 1.45),
      ((1 + 0.18 * s) * (1 - ease * 0.8)).clamp(0.55, 1.35),
      ((1 + 0.12 * s) * (1 - ease * 0.5)).clamp(0.7, 1.2),
      ease,
      // rangées de répit disponibles quand Layjou est en danger
      ease > 0.15 ? 3 : (s < 0.3 ? 2 : 1),
    );
  }

  /// Densité relative de la rangée `row` sur `total` : respirations et montée finale.
  static double tension(int row, int total) {
    final k = row / math.max(1, total - 1);
    final wave = 0.5 + 0.5 * math.sin(row * 0.9); // vagues
    final ramp = 0.85 + 0.3 * k; // montée vers le boss
    final breath = (row % 6 == 5) ? 0.55 : 1.0; // respiration régulière
    return (0.75 + 0.35 * wave) * ramp * breath;
  }

  /// Met à jour le modèle de maîtrise après une partie.
  static void record(RunResult r) {
    var perf = r.win ? 0.25 + 0.75 * r.hpPct : -(0.3 + 0.7 * (1 - r.progress));
    perf -= 0.25 * r.revives;
    if (r.arena) perf = ((r.rows - 10) / 20).clamp(-0.6, 1.0);
    S.skill = (S.skill + 0.2 * (perf - _targetPerf)).clamp(-1.0, 1.0);
    S.runs++;
    sessionRuns++;
    sessionStreak++;
    final won = r.arena ? r.rows >= 10 : r.win;
    if (won) {
      S.wins++;
      sessionWins++;
      chestWins++;
      S.winStreak++;
      S.lossStreak = 0;
      if (!r.arena) S.stageLoss.remove(r.stageIndex);
    } else {
      S.losses++;
      S.lossStreak++;
      S.winStreak = 0;
      if (!r.arena) S.stageLoss[r.stageIndex] = (S.stageLoss[r.stageIndex] ?? 0) + 1;
    }
    progress('kill', r.kills);
    progress('crit', r.crits);
    progress('skill', r.skills);
    progress('boss', r.bosses);
    progress('combo', r.combos);
    progress('bank', r.sideHits);
    if (r.win && !r.arena) progress('win');
    if (r.arena) progress('arena', r.rows);
    S.save();
  }

  /// Multiplicateur de pièces de la série de session (« encore une partie »).
  static double streakMul() => 1 + math.min(0.5, 0.1 * sessionStreak);

  static ChestLoot? takeSessionChest() {
    if (chestWins < 3) return null;
    chestWins -= 3;
    return rollChest(1.2);
  }

  static ChestLoot rollChest(double mult) {
    final coins = ((120 + S.level * 40) * mult * (0.8 + _rnd.nextDouble() * 0.6) / 5).round() * 5;
    final credits = _rnd.nextDouble() < 0.35 ? ((3 + _rnd.nextInt(6)) * mult).round() : 0;
    S.coins += coins;
    S.credits += credits;
    S.save();
    return ChestLoot(coins, credits);
  }

  /* ---------------------------- interstitiels ---------------------------- */
  static bool shouldShowInterstitial() {
    if (S.noAds) return false;
    if (S.runs < AdIds.interSkipFirstRuns) return false;
    if (S.lossStreak >= 2) return false; // jamais quand le joueur est déjà frustré
    if (S.runs - S.lastInterRun < AdIds.interEveryNRuns) return false;
    if (DateTime.now().millisecondsSinceEpoch - S.lastInterAt < AdIds.interMinSeconds * 1000) return false;
    return true;
  }

  static void markInterstitial() {
    S.lastInterRun = S.runs;
    S.lastInterAt = DateTime.now().millisecondsSinceEpoch;
    S.save();
  }

  /* ------------------------- boucle quotidienne ------------------------- */
  static void ensureDaily() {
    final today = dayIndex();
    if (S.missionsDay != today) {
      S.missionsDay = today;
      S.bonusClaimed = false;
      final rnd = math.Random(today * 7919 + 17);
      final tier = S.level < 5 ? 0 : (S.level < 12 ? 1 : 2);
      final pool = missionDefs.where((m) => m.id != 'arena' || S.stage >= 5).toList();
      final chosen = <MissionDef>[pool.first]; // toujours « terminer des niveaux »
      while (chosen.length < 3) {
        final m = pool[1 + rnd.nextInt(pool.length - 1)];
        if (!chosen.contains(m)) chosen.add(m);
      }
      S.missions = [for (final m in chosen) Mission(m.id, m.n[tier], ((m.reward * (1 + 0.5 * tier) * (1 + S.level * 0.06)) / 10).round() * 10)];
    }
    if (S.freeDay != today) {
      S.freeDay = today;
      S.freeCount = 0;
    }
    if (S.chestAt == 0) S.chestAt = DateTime.now().millisecondsSinceEpoch + 5 * 60000; // premier coffre rapide
  }

  static void progress(String id, [int n = 1]) {
    if (n <= 0) return;
    ensureDaily();
    for (final m in S.missions) {
      if (m.id == id && !m.claimed && m.p < m.n) m.p = math.min(m.n, m.p + n);
    }
  }

  static int? claimMission(Mission m) {
    if (m.claimed || !m.done) return null;
    m.claimed = true;
    S.addCoins(m.reward);
    return m.reward;
  }

  static bool missionsBonusReady() => !S.bonusClaimed && S.missions.isNotEmpty && S.missions.every((m) => m.claimed);

  static ChestLoot? claimMissionsBonus() {
    if (!missionsBonusReady()) return null;
    S.bonusClaimed = true;
    S.credits += 10;
    final c = rollChest(1.5);
    return ChestLoot(c.coins, c.credits + 10);
  }

  static int missionsBadge() => S.missions.where((m) => !m.claimed && m.done).length + (missionsBonusReady() ? 1 : 0);

  /// (récupérable aujourd'hui ?, index du jour 0…6, série en cours)
  static ({bool claimable, int index, int streak}) dailyStatus() {
    final today = dayIndex();
    final claimable = S.claimDay != today;
    final continues = S.claimDay == today - 1;
    final index = claimable ? (continues ? S.dailyStreak % 7 : 0) : (S.dailyStreak - 1 + 7) % 7;
    return (claimable: claimable, index: index, streak: claimable && !continues ? 0 : S.dailyStreak);
  }

  static ({Reward r, int coins, ChestLoot? chest, int index})? claimDaily() {
    final st = dailyStatus();
    if (!st.claimable) return null;
    final r = dailyRewards[st.index];
    S.dailyStreak = st.index == 0 ? 1 : S.dailyStreak + 1;
    S.claimDay = dayIndex();
    final coins = r.coins > 0 ? (r.coins * (1 + S.level * 0.05)).round() : 0;
    S.coins += coins;
    S.credits += r.credits;
    final chest = r.chest ? rollChest(2) : null;
    S.save();
    return (r: r, coins: coins, chest: chest, index: st.index);
  }

  static int chestReadyInMs() {
    ensureDaily();
    return math.max(0, S.chestAt - DateTime.now().millisecondsSinceEpoch);
  }

  static ChestLoot? openFreeChest() {
    if (chestReadyInMs() > 0) return null;
    S.chestAt = DateTime.now().millisecondsSinceEpoch + Economy.freeChestHours * 3600000;
    return rollChest(1);
  }

  static int freeCreditsLeft() {
    ensureDaily();
    return AdIds.freeCreditsPerDay - S.freeCount;
  }

  static void takeFreeCredits() {
    S.freeCount++;
    S.addCredits(AdIds.freeCreditsAmount);
  }

  /* ---------------------- prochain objectif (nudges) ---------------------- */
  static List<Goal> nextGoals() {
    ensureDaily();
    final out = <Goal>[];
    for (final m in S.missions) {
      if (m.claimed) continue;
      final def = missionDefs.firstWhere((d) => d.id == m.id);
      out.add(
        m.done
            ? Goal(t('Mission terminée : récupère ta récompense !', 'Mission complete: claim your reward!'), 1.05, 'missions')
            : Goal('${fmt(def.text.s, {'n': m.n})} (${m.p}/${m.n})', m.p / m.n, 'missions'),
      );
    }
    for (final u in upgrades) {
      final lvl = S.up[u.id] ?? 0;
      if (lvl >= u.cap(S.level)) continue;
      final cost = u.cost(lvl);
      out.add(
        S.coins >= cost
            ? Goal(fmt(t('« {n} » peut être amélioré !', '“{n}” can be upgraded!'), {'n': u.name.s}), 1.02, 'lab')
            : Goal(fmt(t('Plus que {c} pièces pour « {n} »', '{c} more coins for “{n}”'), {'c': cost - S.coins, 'n': u.name.s}), S.coins / cost, 'lab'),
      );
    }
    void item(String type, String id, Txt name, Price p) {
      if (S.owns(type, id) || p.coins == 0) return;
      out.add(
        S.coins >= p.coins
            ? Goal(fmt(t('Tu peux t’offrir « {n} » !', 'You can afford “{n}”!'), {'n': name.s}), 1.0, 'hangar')
            : Goal(
                fmt(t('Plus que {c} pièces pour « {n} »', '{c} more coins for “{n}”'), {'c': p.coins - S.coins, 'n': name.s}),
                S.coins / p.coins * 0.95,
                'hangar',
              ),
      );
    }

    for (final s in skins) {
      item('skin', s.id, s.name, s.price);
    }
    for (final a in accessories) {
      item('acc', a.id, a.name, a.price);
    }
    for (final b in balls) {
      item('ball', b.id, b.name, b.price);
    }
    out.add(
      Goal(
        fmt(t('{n} XP avant le niveau {l}', '{n} XP to level {l}'), {'n': xpForLevel(S.level) - S.xp, 'l': S.level + 1}),
        S.xp / xpForLevel(S.level) * 0.9,
        'play',
      ),
    );
    if (S.stage < totalStages) {
      final inWorld = S.stage % stagesPerWorld;
      final toBoss = inWorld < 4 ? 4 - inWorld : 9 - inWorld;
      out.add(
        toBoss == 0
            ? Goal(t('Un boss t’attend au prochain niveau !', 'A boss awaits in the next stage!'), 0.97, 'play')
            : Goal(fmt(t('Boss dans {n} niveaux', 'Boss in {n} stages'), {'n': toBoss}), 1 - toBoss / 5, 'play'),
      );
    }
    if (chestWins > 0 && chestWins < 3) {
      out.add(Goal(fmt(t('Coffre de session dans {n} victoires', 'Session chest in {n} wins'), {'n': 3 - chestWins}), chestWins / 3 + 0.2, 'play'));
    }
    final seen = <String>{};
    out.sort((a, b) => b.pct.compareTo(a.pct));
    return out.where((g) => g.pct > 0.25 && seen.add(g.go + (g.pct >= 1 ? 'r' : ''))).toList();
  }

  /// Conseil adapté à la façon dont la partie a été perdue.
  static String defeatTip(RunResult r, {required bool crabHeavy, required int skillsTaken}) {
    if (crabHeavy && r.sideHits < 5) {
      return t(
        'Les Pinz encaissent mal les coups sur les côtés : fais rebondir tes balles sur les murs !',
        'Pinz hate side hits: bounce your balls off the walls!',
      );
    }
    if (skillsTaken < 3) {
      return t('Élimine plus de monstres pour gagner de l’XP et choisir des compétences.', 'Defeat more monsters to gain XP and pick skills.');
    }
    if ((S.up['atk'] ?? 0) < S.level) {
      return t('Passe au Labo : la Puissance augmente les dégâts de toutes tes balles.', 'Visit the Lab: Power boosts the damage of every ball.');
    }
    return t(
      'Vise les trous entre les monstres : une balle coincée en haut frappe des dizaines de fois !',
      'Aim for gaps: a ball trapped at the top hits dozens of times!',
    );
  }
}
