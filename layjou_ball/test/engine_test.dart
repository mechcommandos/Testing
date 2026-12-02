import 'dart:math' as math;

import 'package:flutter_test/flutter_test.dart';
import 'package:layjou_ball/core/store.dart';
import 'package:layjou_ball/game/engine.dart';

/// Joue une partie automatiquement (visée aléatoire, première compétence) et renvoie l'état final.
({Phase phase, int turns, int kills, double hpPct, int revives}) autoplay(
  int stage, {
  int seed = 1,
  bool arena = false,
  int maxTurns = 400,
  bool smart = false,
}) {
  final rnd = math.Random(seed);
  final e = Engine(stageIndex: stage, arena: arena, seed: seed);
  var guard = 0;
  while (guard++ < 200000) {
    switch (e.phase) {
      case Phase.aim:
        Offset best = const Offset(0, -1);
        if (smart) {
          // joueur correct : vise la trajectoire qui va le plus loin avant de toucher (les trous)
          var bestLen = -1.0;
          for (var k = 0; k < 24; k++) {
            final a = -math.pi / 2 + (k / 23 - 0.5) * 2.6 + (rnd.nextDouble() - 0.5) * 0.04;
            final d = e.dirTo(kLaunch + Offset(math.cos(a), math.sin(a)) * 300)!;
            final pts = e.predict(d);
            var len = 0.0;
            for (var i = 1; i < pts.length; i++) {
              len += (pts[i] - pts[i - 1]).distance;
            }
            if (len > bestLen) {
              bestLen = len;
              best = d;
            }
          }
        } else {
          final a = -math.pi / 2 + (rnd.nextDouble() - 0.5) * 2.4;
          best = e.dirTo(kLaunch + Offset(math.cos(a), math.sin(a)) * 300)!;
        }
        e.fire(best);
      case Phase.choice:
        e.pick(e.offer.first);
      case Phase.down:
        if (e.revives < 1) {
          e.revive();
        } else {
          e.giveUp();
        }
      case Phase.win:
      case Phase.lose:
        return (phase: e.phase, turns: e.turns, kills: e.kills, hpPct: e.hp / e.maxHp, revives: e.revives);
      default:
        break;
    }
    if (arena && e.turns >= maxTurns) break;
    e.update(1 / 30);
  }
  return (phase: e.phase, turns: e.turns, kills: e.kills, hpPct: e.hp / e.maxHp, revives: e.revives);
}

void main() {
  setUp(() {
    final s = Store.I;
    s.up.updateAll((k, v) => 0);
    s.runs = 10;
    s.skill = 0;
  });

  test('le premier niveau se termine et se gagne en jouant au hasard', () {
    var wins = 0;
    for (var seed = 1; seed <= 6; seed++) {
      final r = autoplay(0, seed: seed);
      expect(r.phase == Phase.win || r.phase == Phase.lose, isTrue);
      if (r.phase == Phase.win) wins++;
      // ignore: avoid_print
      print('niveau 1 seed $seed -> ${r.phase.name} en ${r.turns} tours, ${r.kills} monstres, PV ${(r.hpPct * 100).round()} %, reprises ${r.revives}');
    }
    expect(wins, greaterThanOrEqualTo(4));
  });

  test('niveaux de boss et monde final jouables sans erreur', () {
    for (final st in [4, 9, 19, 29, 49]) {
      final r = autoplay(st, seed: st);
      // ignore: avoid_print
      print('niveau ${st + 1} -> ${r.phase.name} en ${r.turns} tours, ${r.kills} monstres, PV ${(r.hpPct * 100).round()} %');
      expect(r.phase == Phase.win || r.phase == Phase.lose, isTrue);
    }
  });

  test('progression : un joueur correct, équipé selon son avancée', () {
    final s = Store.I;
    var wins = 0, total = 0;
    for (final st in [9, 14, 19, 24, 29, 34, 39, 44, 49]) {
      s.up['atk'] = (st * 0.7).round();
      s.up['hp'] = (st * 0.6).round();
      s.up['crit'] = (st / 5).round();
      s.up['balls'] = (st / 6).round();
      for (var seed = 1; seed <= 3; seed++) {
        final r = autoplay(st, seed: seed * 31 + st, smart: true);
        total++;
        if (r.phase == Phase.win) wins++;
        // ignore: avoid_print
        print('équipé niveau ${st + 1} seed $seed -> ${r.phase.name} ${r.turns} tours, PV ${(r.hpPct * 100).round()} %, reprises ${r.revives}');
      }
    }
    // ignore: avoid_print
    print('victoires $wins / $total');
    s.up.updateAll((k, v) => 0);
  });

  test('arène : avance sans blocage', () {
    final r = autoplay(0, arena: true, maxTurns: 30);
    expect(r.turns, greaterThan(5));
  });
}
