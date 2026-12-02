import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../core/i18n.dart';
import '../core/sfx.dart';
import '../core/store.dart';
import '../data/catalog.dart';
import '../game/monster_art.dart';
import 'home.dart';
import 'shell.dart';
import 'theme.dart';

/// Carte des 5 mondes de Layjou Battle, 10 niveaux chacun.
class MapTab extends StatelessWidget {
  const MapTab({super.key});
  @override
  Widget build(BuildContext context) {
    final s = Store.I;
    return Column(
      children: [
        TopBar(title: Text(t('Mondes', 'Worlds'), style: fx(24))),
        Expanded(
          child: ListView.builder(
            padding: const EdgeInsets.fromLTRB(14, 6, 14, 20),
            itemCount: worlds.length,
            itemBuilder: (context, wi) {
              final w = worlds[wi];
              final unlocked = s.stage >= wi * stagesPerWorld;
              final stars = List.generate(stagesPerWorld, (i) => s.stars[wi * stagesPerWorld + i] ?? 0).fold<int>(0, (a, b) => a + b);
              return Padding(
                padding: const EdgeInsets.only(bottom: 16),
                child: Opacity(
                  opacity: unlocked ? 1 : 0.55,
                  child: Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(28),
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [w.color.withValues(alpha: 0.55), const Color(0x661A1240)],
                      ),
                      border: Border.all(color: w.color, width: 2.5),
                    ),
                    child: Column(
                      children: [
                        Row(
                          children: [
                            SizedBox(
                              width: 74,
                              height: 64,
                              child: w.boss.kind == MonsterKind.antijou
                                  ? Image.asset('assets/images/hero/antijou_stand.webp', fit: BoxFit.contain)
                                  : CustomPaint(painter: _MonsterThumb(w.boss.kind, monsterPals[w.boss.pal]!)),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text('${wi + 1}. ${w.name.s}', style: fx(22)),
                                  Text(
                                    fmt(t('Boss : {b}', 'Boss: {b}'), {'b': w.boss.name.s}),
                                    style: fx(14, color: const Color(0xFFFFE1F0), w: FontWeight.w600),
                                  ),
                                ],
                              ),
                            ),
                            const Icon(Icons.star_rounded, color: C.gold),
                            Text('$stars/${stagesPerWorld * 3}', style: fx(15)),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Wrap(
                          spacing: 8,
                          runSpacing: 10,
                          alignment: WrapAlignment.center,
                          children: [for (var i = 0; i < stagesPerWorld; i++) _node(context, wi * stagesPerWorld + i, i)],
                        ),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _node(BuildContext context, int gi, int i) {
    final s = Store.I;
    final open = gi <= s.stage;
    final current = gi == s.stage;
    final boss = i == stagesPerWorld - 1, mini = i == 4;
    final st = s.stars[gi] ?? 0;
    final size = boss ? 62.0 : 52.0;
    return GestureDetector(
      onTap: open
          ? () {
              Sfx.play('click');
              Shell.of(context)?.play(gi);
            }
          : null,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: size,
            height: size,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: !open
                    ? const [Color(0xFF6B6F8F), Color(0xFF45486A)]
                    : boss
                    ? const [Color(0xFFFF8AB5), C.pinkDark]
                    : mini
                    ? const [Color(0xFFFFD27A), C.goldDark]
                    : current
                    ? const [Color(0xFF8DF5C4), Color(0xFF1FB57A)]
                    : const [Color(0xFF7FE9FF), C.tealDark],
              ),
              border: Border.all(color: C.white, width: current ? 4 : 2.5),
              boxShadow: current ? [const BoxShadow(color: Color(0xAA8DF5C4), blurRadius: 14)] : null,
            ),
            child: !open
                ? const Icon(Icons.lock_rounded, color: C.white, size: 22)
                : boss
                ? const Icon(Icons.whatshot_rounded, color: C.white, size: 30)
                : Text('${gi + 1}', style: fx(18)),
          ),
          const SizedBox(height: 2),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [for (var k = 0; k < 3; k++) Icon(Icons.star_rounded, size: 13, color: k < st ? C.gold : const Color(0x44FFFFFF))],
          ),
        ],
      ),
    );
  }
}

class _MonsterThumb extends CustomPainter {
  final MonsterKind kind;
  final MonsterPal pal;
  _MonsterThumb(this.kind, this.pal);
  @override
  void paint(Canvas canvas, Size size) {
    if (kind == MonsterKind.antijou) {
      // Anti-Jou : silhouette violette (le sprite est chargé en jeu)
      canvas.drawCircle(size.center(Offset.zero), size.height * 0.42, Paint()..color = const Color(0xFF7A1FD1));
      canvas.drawCircle(size.center(const Offset(-8, -4)), 6, Paint()..color = const Color(0xFFFF2B5C));
      canvas.drawCircle(size.center(const Offset(8, -4)), 6, Paint()..color = const Color(0xFFFF2B5C));
      return;
    }
    final meta = monsterMeta[kind]!;
    final sc = math.min(size.width / meta.w, size.height / meta.h);
    drawMonster(canvas, kind, MonsterLook(1.2, pal), size.width / 2, size.height, sc);
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}
