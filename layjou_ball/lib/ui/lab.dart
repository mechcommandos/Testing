import 'package:material_ui/material_ui.dart';

import '../core/i18n.dart';
import '../core/retention.dart';
import '../core/sfx.dart';
import '../core/store.dart';
import '../data/catalog.dart';
import 'home.dart';
import 'theme.dart';

/// Labo : améliorations permanentes, plafonnées par le niveau du joueur.
class LabTab extends StatefulWidget {
  const LabTab({super.key});
  @override
  State<LabTab> createState() => _LabTabState();
}

class _LabTabState extends State<LabTab> {
  static const _icons = {'atk': Icons.flash_on_rounded, 'hp': Icons.shield_rounded, 'crit': Icons.gps_fixed_rounded, 'balls': Icons.scatter_plot_rounded};
  static const _colors = {'atk': Color(0xFFFF7A2F), 'hp': Color(0xFF4AA8FF), 'crit': Color(0xFFFFC531), 'balls': Color(0xFFFF5C9D)};

  @override
  Widget build(BuildContext context) {
    final s = Store.I;
    return Column(
      children: [
        TopBar(title: Text(t('Labo', 'Lab'), style: fx(24))),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(14, 4, 14, 20),
            children: [
              Glass(
                padding: const EdgeInsets.all(12),
                child: Row(
                  children: [
                    const Icon(Icons.science_rounded, color: C.green, size: 36),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        fmt(
                          t(
                            'Statistiques de Layjou : {d} dégâts · {h} PV · {c} % critique · {b} balles',
                            'Layjou stats: {d} damage · {h} HP · {c}% crit · {b} balls',
                          ),
                          {'d': (10 * s.atkMul * s.ballDef.dmg).toStringAsFixed(1), 'h': s.hpMax.round(), 'c': (s.critChance * 100).round(), 'b': s.startBalls},
                        ),
                        style: fx(14, w: FontWeight.w600),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              for (final u in upgrades) ...[_card(u), const SizedBox(height: 12)],
              Text(
                t('Monte de niveau en jouant pour débloquer de nouveaux paliers.', 'Level up by playing to unlock new tiers.'),
                textAlign: TextAlign.center,
                style: fx(13, color: const Color(0xFFB9BCE6), w: FontWeight.w500),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _card(UpgradeDef u) {
    final s = Store.I;
    final lvl = s.up[u.id] ?? 0;
    final cap = u.cap(s.level);
    final maxed = lvl >= u.max;
    final capped = lvl >= cap;
    final cost = u.cost(lvl);
    final col = _colors[u.id]!;
    return Glass(
      padding: const EdgeInsets.all(12),
      border: col.withValues(alpha: 0.7),
      child: Row(
        children: [
          Container(
            width: 62,
            height: 62,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(20),
              gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color.lerp(col, C.white, 0.3)!, col]),
              border: Border.all(color: C.white, width: 2.5),
            ),
            child: Icon(_icons[u.id], color: C.white, size: 34),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('${u.name.s}  ·  ${t('niv.', 'lv.')} $lvl', style: fx(19)),
                Text(
                  u.desc.s,
                  style: fx(14, color: const Color(0xFFD6D9FF), w: FontWeight.w500),
                ),
                const SizedBox(height: 4),
                ClipRRect(
                  borderRadius: BorderRadius.circular(6),
                  child: LinearProgressIndicator(value: (lvl / u.max).clamp(0, 1), minHeight: 8, backgroundColor: const Color(0x33FFFFFF), color: col),
                ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          SizedBox(
            width: 104,
            child: maxed
                ? Text(
                    'MAX',
                    style: fx(20, color: C.gold),
                    textAlign: TextAlign.center,
                  )
                : capped
                ? Text(
                    fmt(t('Niveau {n} requis', 'Level {n} needed'), {'n': (lvl - 3) ~/ 2 + 1}),
                    style: fx(13, color: const Color(0xFFB9BCE6)),
                    textAlign: TextAlign.center,
                  )
                : JellyButton(
                    height: 50,
                    color: s.coins >= cost ? C.green : const Color(0xFF7D7FA6),
                    pulse: s.coins >= cost,
                    onTap: () {
                      if (!s.spendCoins(cost)) {
                        toast(context, t('Pas assez de pièces : joue encore un niveau !', 'Not enough coins: play another stage!'), color: C.goldDark);
                        return;
                      }
                      s.up[u.id] = lvl + 1;
                      FlowEngine.progress('upgrade');
                      s.save();
                      Sfx.play('levelup');
                      setState(() {});
                    },
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const CoinIcon(size: 20),
                        const SizedBox(width: 4),
                        Text(short(cost), style: fx(16)),
                      ],
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}
