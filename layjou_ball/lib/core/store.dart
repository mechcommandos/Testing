import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../data/catalog.dart';
import 'config.dart';

/// Mission du jour en cours.
class Mission {
  String id;
  int n, p, reward;
  bool claimed;
  Mission(this.id, this.n, this.reward, {this.p = 0, this.claimed = false});
  Map<String, dynamic> toJson() => {'id': id, 'n': n, 'p': p, 'r': reward, 'c': claimed};
  factory Mission.fromJson(Map<String, dynamic> j) => Mission(j['id'] as String, j['n'] as int, j['r'] as int, p: j['p'] as int, claimed: j['c'] as bool);
  bool get done => p >= n;
}

/// Sauvegarde locale du joueur (SharedPreferences, JSON).
class Store extends ChangeNotifier {
  Store._();
  static final Store I = Store._();
  static const _key = 'layjou_ball_save_v1';
  SharedPreferences? _prefs;

  // Monnaies et progression
  int coins = Economy.startCoins;
  int credits = Economy.startCredits;
  int level = 1;
  int xp = 0;
  int stage = 0; // index du prochain niveau à jouer (0…totalStages)
  Map<int, int> stars = {};
  int arenaBest = 0;

  // Collection
  Set<String> owned = {'skin:classic', 'acc:none', 'ball:heart'};
  Map<String, int> adViews = {};
  String skin = 'classic', accessory = 'none', ball = 'heart';
  Map<String, int> up = {for (final u in upgrades) u.id: 0};

  // Achats uniques
  bool noAds = false;
  bool starterBought = false;

  // Statistiques
  int runs = 0, wins = 0, losses = 0, kills = 0, sessions = 0;
  int lastSeen = 0;

  // Flow engine (voir retention.dart)
  double skill = 0;
  int lossStreak = 0, winStreak = 0;
  Map<int, int> stageLoss = {};
  int lastInterRun = -99, lastInterAt = 0;

  // Boucle quotidienne
  int missionsDay = -1, claimDay = -99, dailyStreak = 0, freeDay = -1, freeCount = 0, chestAt = 0;
  bool bonusClaimed = false;
  List<Mission> missions = [];

  // Réglages
  bool sound = true, haptics = true;
  bool tutorialDone = false;

  bool owns(String type, String id) => owned.contains('$type:$id');

  Future<void> load() async {
    _prefs = await SharedPreferences.getInstance();
    final raw = _prefs!.getString(_key);
    if (raw != null) {
      try {
        _fromJson(jsonDecode(raw) as Map<String, dynamic>);
      } catch (e) {
        debugPrint('Sauvegarde illisible, nouvelle partie : $e');
      }
    }
  }

  void save() {
    lastSeen = DateTime.now().millisecondsSinceEpoch;
    _prefs?.setString(_key, jsonEncode(_toJson()));
    notifyListeners();
  }

  void addCoins(int n) {
    coins += n;
    save();
  }

  void addCredits(int n) {
    credits += n;
    save();
  }

  bool spendCoins(int n) {
    if (coins < n) return false;
    coins -= n;
    save();
    return true;
  }

  bool spendCredits(int n) {
    if (credits < n) return false;
    credits -= n;
    save();
    return true;
  }

  /// Ajoute de l'XP joueur. Renvoie le nombre de niveaux gagnés.
  int addXp(int n) {
    xp += n;
    var gained = 0;
    while (xp >= xpForLevel(level)) {
      xp -= xpForLevel(level);
      level++;
      gained++;
      coins += 100 + level * 20;
    }
    save();
    return gained;
  }

  void grant(String type, String id) {
    owned.add('$type:$id');
    save();
  }

  // ------------------------------- dérivés -------------------------------

  SkinDef get skinDef => skins.firstWhere((s) => s.id == skin, orElse: () => skins.first);
  AccessoryDef get accDef => accessories.firstWhere((a) => a.id == accessory, orElse: () => accessories.first);
  BallDef get ballDef => balls.firstWhere((b) => b.id == ball, orElse: () => balls.first);
  Perk get perk => accDef.perk;

  double get atkMul => (1 + 0.10 * (up['atk'] ?? 0)) * (1 + perk.atk);
  double get hpMax => 100 * (1 + 0.10 * (up['hp'] ?? 0)) * (1 + perk.hp);
  double get critChance => 0.05 + 0.02 * (up['crit'] ?? 0) + perk.crit;
  int get startBalls => 4 + ((up['balls'] ?? 0) / 3).floor();

  // --------------------------------- JSON ---------------------------------

  Map<String, dynamic> _toJson() => {
    'coins': coins,
    'credits': credits,
    'level': level,
    'xp': xp,
    'stage': stage,
    'stars': stars.map((k, v) => MapEntry('$k', v)),
    'arenaBest': arenaBest,
    'owned': owned.toList(),
    'adViews': adViews,
    'skin': skin,
    'acc': accessory,
    'ball': ball,
    'up': up,
    'noAds': noAds,
    'starter': starterBought,
    'runs': runs,
    'wins': wins,
    'losses': losses,
    'kills': kills,
    'sessions': sessions,
    'lastSeen': lastSeen,
    'skill': skill,
    'lossStreak': lossStreak,
    'winStreak': winStreak,
    'stageLoss': stageLoss.map((k, v) => MapEntry('$k', v)),
    'lastInterRun': lastInterRun,
    'lastInterAt': lastInterAt,
    'missionsDay': missionsDay,
    'claimDay': claimDay,
    'dailyStreak': dailyStreak,
    'freeDay': freeDay,
    'freeCount': freeCount,
    'chestAt': chestAt,
    'bonusClaimed': bonusClaimed,
    'missions': missions.map((m) => m.toJson()).toList(),
    'sound': sound,
    'haptics': haptics,
    'tutorial': tutorialDone,
  };

  void _fromJson(Map<String, dynamic> j) {
    T g<T>(String k, T d) => j[k] is T ? j[k] as T : d;
    Map<int, int> intMap(String k) => (j[k] as Map<String, dynamic>? ?? {}).map((key, v) => MapEntry(int.parse(key), (v as num).toInt()));
    coins = g('coins', coins);
    credits = g('credits', credits);
    level = g('level', level);
    xp = g('xp', xp);
    stage = g('stage', stage);
    stars = intMap('stars');
    arenaBest = g('arenaBest', 0);
    owned = {...owned, ...(j['owned'] as List? ?? []).cast<String>()};
    adViews = (j['adViews'] as Map<String, dynamic>? ?? {}).map((k, v) => MapEntry(k, (v as num).toInt()));
    skin = g('skin', skin);
    accessory = g('acc', accessory);
    ball = g('ball', ball);
    final u = j['up'] as Map<String, dynamic>? ?? {};
    for (final k in up.keys) {
      up[k] = (u[k] as num?)?.toInt() ?? 0;
    }
    noAds = g('noAds', false);
    starterBought = g('starter', false);
    runs = g('runs', 0);
    wins = g('wins', 0);
    losses = g('losses', 0);
    kills = g('kills', 0);
    sessions = g('sessions', 0);
    lastSeen = g('lastSeen', 0);
    skill = (j['skill'] as num? ?? 0).toDouble();
    lossStreak = g('lossStreak', 0);
    winStreak = g('winStreak', 0);
    stageLoss = intMap('stageLoss');
    lastInterRun = g('lastInterRun', -99);
    lastInterAt = g('lastInterAt', 0);
    missionsDay = g('missionsDay', -1);
    claimDay = g('claimDay', -99);
    dailyStreak = g('dailyStreak', 0);
    freeDay = g('freeDay', -1);
    freeCount = g('freeCount', 0);
    chestAt = g('chestAt', 0);
    bonusClaimed = g('bonusClaimed', false);
    missions = (j['missions'] as List? ?? []).map((m) => Mission.fromJson(m as Map<String, dynamic>)).toList();
    sound = g('sound', true);
    haptics = g('haptics', true);
    tutorialDone = g('tutorial', false);
  }
}
