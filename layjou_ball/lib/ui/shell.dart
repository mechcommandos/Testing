import 'package:material_ui/material_ui.dart';

import '../core/i18n.dart';
import '../core/iap.dart';
import '../core/retention.dart';
import '../core/sfx.dart';
import '../core/store.dart';
import '../data/catalog.dart';
import '../game/game_screen.dart';
import 'dialogs.dart';
import 'hangar.dart';
import 'home.dart';
import 'lab.dart';
import 'map.dart';
import 'shop.dart';
import 'theme.dart';

/// Navigation principale : dock en bas (Boutique, Hangar, Jouer, Labo, Mondes).
class Shell extends StatefulWidget {
  const Shell({super.key});
  static ShellState? of(BuildContext context) => context.findAncestorStateOfType<ShellState>();
  @override
  State<Shell> createState() => ShellState();
}

class ShellState extends State<Shell> {
  int tab = const int.fromEnvironment('DEV_TAB', defaultValue: 2);

  @override
  void initState() {
    super.initState();
    Store.I.addListener(_refresh);
    Purchases.I.onDelivered = (def) {
      if (!mounted) return;
      Sfx.play('win');
      toast(context, t('Achat réussi, merci ! ♥', 'Purchase complete, thank you! ♥'), color: C.green, icon: Icons.favorite_rounded);
    };
    Purchases.I.onError = (msg) {
      if (!mounted) return;
      toast(
        context,
        msg == 'store'
            ? t('La boutique du store est indisponible pour le moment.', 'The store is unavailable right now.')
            : t('L’achat n’a pas abouti.', 'The purchase did not go through.'),
        color: C.red,
      );
    };
    const devPlay = int.fromEnvironment('DEV_PLAY', defaultValue: -1);
    WidgetsBinding.instance.addPostFrameCallback((_) => devPlay >= 0 ? play(devPlay) : _welcome());
  }

  @override
  void dispose() {
    Store.I.removeListener(_refresh);
    super.dispose();
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  /// À l'ouverture : cadeau de retour, puis cadeau quotidien.
  Future<void> _welcome() async {
    final back = FlowEngine.comebackGift();
    if (back != null && mounted) {
      await showPop(
        context,
        (c) => RewardPop(
          title: t('Bon retour !', 'Welcome back!'),
          text: t('Layjou t’attendait ! Voici un petit cadeau.', 'Layjou missed you! Here is a little gift.'),
          coins: back.coins,
          credits: back.credits,
        ),
      );
    }
    if (!mounted) return;
    if (FlowEngine.dailyStatus().claimable && Store.I.runs > 0) await showDaily(context);
  }

  void go(int i) => setState(() => tab = i);

  /// Lance un niveau, puis enchaîne selon le choix du joueur (suivant, rejouer, labo).
  Future<void> play(int stage, {bool arena = false}) async {
    var s = stage;
    while (mounted) {
      final x = await Navigator.of(context).push<Exit>(
        PageRouteBuilder(
          pageBuilder: (_, _, _) => GameScreen(stageIndex: s, arena: arena),
          transitionDuration: const Duration(milliseconds: 380),
          transitionsBuilder: (_, a, _, child) => FadeTransition(
            opacity: a,
            child: ScaleTransition(scale: Tween(begin: 1.08, end: 1.0).animate(a), child: child),
          ),
        ),
      );
      if (!mounted) return;
      setState(() {});
      switch (x) {
        case Exit.next:
          s = (s + 1).clamp(0, totalStages - 1);
          continue;
        case Exit.retry:
          continue;
        case Exit.lab:
          setState(() => tab = 3);
          return;
        default:
          return;
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final pages = [const ShopTab(), const HangarTab(), const HomeTab(), const LabTab(), const MapTab()];
    final labReady = upgrades.any((u) {
      final l = Store.I.up[u.id] ?? 0;
      return l < u.cap(Store.I.level) && Store.I.coins >= u.cost(l);
    });
    return Scaffold(
      body: DreamBackground(
        child: Column(
          children: [
            Expanded(
              child: IndexedStack(index: tab, children: pages),
            ),
            _Dock(
              tab: tab,
              onTap: (i) {
                Sfx.play('click');
                go(i);
              },
              badges: [FlowEngine.freeCreditsLeft() > 0 ? 1 : 0, 0, FlowEngine.missionsBadge(), labReady ? 1 : 0, 0],
            ),
          ],
        ),
      ),
    );
  }
}

class _Dock extends StatelessWidget {
  final int tab;
  final ValueChanged<int> onTap;
  final List<int> badges;
  const _Dock({required this.tab, required this.onTap, required this.badges});

  @override
  Widget build(BuildContext context) {
    final items = [
      (Icons.storefront_rounded, t('Boutique', 'Shop'), C.pink),
      (Icons.checkroom_rounded, t('Hangar', 'Hangar'), C.violet),
      (Icons.sports_baseball_rounded, t('Jouer', 'Play'), C.teal),
      (Icons.science_rounded, t('Labo', 'Lab'), const Color(0xFF3DDC97)),
      (Icons.map_rounded, t('Mondes', 'Worlds'), const Color(0xFFFFB13D)),
    ];
    return Container(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).padding.bottom + 6, top: 8, left: 6, right: 6),
      decoration: const BoxDecoration(
        gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xF02A1F6E), Color(0xFF15103F)]),
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        border: Border(top: BorderSide(color: Color(0x66FFFFFF), width: 2)),
      ),
      child: Row(
        children: [
          for (var i = 0; i < items.length; i++)
            Expanded(
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () => onTap(i),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 220),
                  curve: Curves.easeOutBack,
                  margin: const EdgeInsets.symmetric(horizontal: 3),
                  padding: EdgeInsets.symmetric(vertical: tab == i ? 8 : 6),
                  transform: Matrix4.translationValues(0, tab == i ? -10 : 0, 0),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(20),
                    gradient: tab == i
                        ? LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color.lerp(items[i].$3, C.white, 0.2)!, items[i].$3])
                        : null,
                    border: tab == i ? Border.all(color: C.white, width: 2) : null,
                  ),
                  child: Stack(
                    clipBehavior: Clip.none,
                    alignment: Alignment.center,
                    children: [
                      Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          if (tab == 2)
                            Image.asset('assets/images/home/${const ['shop', 'hanger', 'play', 'flask', 'map'][i]}.png', width: tab == i ? 30 : 26)
                          else
                            Icon(items[i].$1, color: C.white, size: tab == i ? 30 : 26),
                          const SizedBox(height: 2),
                          Text(
                            items[i].$2,
                            style: fx(12, w: FontWeight.w600),
                            maxLines: 1,
                            overflow: TextOverflow.fade,
                            softWrap: false,
                          ),
                        ],
                      ),
                      if (badges[i] > 0) Positioned(right: 4, top: -4, child: CountBadge(badges[i])),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
