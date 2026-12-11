import 'dart:async';

import 'package:material_ui/material_ui.dart';

import '../core/i18n.dart';
import '../core/retention.dart';
import '../core/sfx.dart';
import '../core/store.dart';
import '../data/catalog.dart';
import 'dialogs.dart';
import 'hero_view.dart';
import 'shell.dart';
import 'theme.dart';

/// Barre du haut commune : niveau, pièces, crédits.
class TopBar extends StatelessWidget {
  final Widget? title;
  const TopBar({super.key, this.title});
  @override
  Widget build(BuildContext context) {
    final s = Store.I;
    final k = (s.xp / xpForLevel(s.level)).clamp(0.0, 1.0);
    return Padding(
      padding: EdgeInsets.fromLTRB(12, MediaQuery.of(context).padding.top + 8, 12, 6),
      child: Row(
        children: [
          SizedBox(
            width: 50,
            height: 50,
            child: Stack(
              alignment: Alignment.center,
              children: [
                SizedBox(
                  width: 50,
                  height: 50,
                  child: CircularProgressIndicator(
                    value: k,
                    strokeWidth: 5,
                    backgroundColor: const Color(0x55FFFFFF),
                    color: C.gold,
                    strokeCap: StrokeCap.round,
                  ),
                ),
                Container(
                  width: 38,
                  height: 38,
                  alignment: Alignment.center,
                  decoration: const BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: LinearGradient(colors: [Color(0xFF7FE9FF), C.tealDark]),
                  ),
                  child: Text('${s.level}', style: fx(18)),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          if (title != null) Expanded(child: title!) else const Spacer(),
          CurrencyPill(icon: Image.asset('assets/images/home/coin.png', width: 24), value: short(s.coins), onPlus: () => Shell.of(context)?.go(0)),
          const SizedBox(width: 6),
          CurrencyPill(icon: Image.asset('assets/images/home/gem.png', width: 24), value: short(s.credits), onPlus: () => Shell.of(context)?.go(0)),
        ],
      ),
    );
  }
}

class HomeTab extends StatefulWidget {
  const HomeTab({super.key});
  @override
  State<HomeTab> createState() => _HomeTabState();
}

class _HomeTabState extends State<HomeTab> {
  Timer? _timer;
  int _goalIdx = 0;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) return;
      if (t.tick % 6 == 0) _goalIdx++;
      setState(() {});
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  String _hms(int ms) {
    final s = ms ~/ 1000;
    final h = s ~/ 3600, m = (s % 3600) ~/ 60, ss = s % 60;
    return h > 0 ? '${h}h${m.toString().padLeft(2, '0')}' : '${m.toString().padLeft(2, '0')}:${ss.toString().padLeft(2, '0')}';
  }

  @override
  Widget build(BuildContext context) {
    final s = Store.I;
    final shell = Shell.of(context);
    final stage = s.stage.clamp(0, totalStages - 1);
    final world = worlds[stage ~/ stagesPerWorld];
    final inWorld = stage % stagesPerWorld;
    final allDone = s.stage >= totalStages;
    final goals = FlowEngine.nextGoals();
    final goal = goals.isEmpty ? null : goals[_goalIdx % goals.length];
    final chestMs = FlowEngine.chestReadyInMs();
    final daily = FlowEngine.dailyStatus();
    final arenaOpen = s.stage >= 5;
    return DecoratedBox(
      decoration: const BoxDecoration(
        image: DecorationImage(image: AssetImage('assets/images/home/scene.webp'), fit: BoxFit.cover),
      ),
      child: Column(
      children: [
        TopBar(
          title: Align(
            alignment: Alignment.centerLeft,
            child: GestureDetector(
              onTap: () => showSettings(context),
              child: Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: const Color(0x331A1240),
                  shape: BoxShape.circle,
                  border: Border.all(color: Colors.white30),
                ),
                child: Image.asset('assets/images/home/gear.png', scale: 3),
              ),
            ),
          ),
        ),
        const SizedBox(height: 4),
        Image.asset('assets/images/home/layjou.webp', height: MediaQuery.sizeOf(context).height * 0.076, semanticLabel: 'Layjou'),
        Text('BALL', style: fx(32, color: C.gold)),
        Expanded(
          child: LayoutBuilder(
            builder: (context, box) {
              // Layjou agrandi et remonté d'environ 2 cm (76 px logiques), sans que l'antenne sorte de la zone :
              // le haut de l'image est transparent sur 8,5 % de sa hauteur.
              final heroH = (box.maxHeight * 0.8).clamp(160.0, 368.0);
              final base = box.maxHeight * 0.08;
              final lift = (box.maxHeight - base - heroH * 0.915 - 4).clamp(0.0, 76.0);
              return Stack(
                alignment: Alignment.center,
                clipBehavior: Clip.none,
                children: [
                  // socle lumineux
                  Positioned(
                    bottom: box.maxHeight * 0.06 + lift,
                    child: Container(
                      width: heroH * 0.9,
                      height: heroH * 0.16,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(200),
                        gradient: RadialGradient(colors: [s.skinDef.main.withValues(alpha: 0.6), s.skinDef.main.withValues(alpha: 0)]),
                      ),
                    ),
                  ),
                  Positioned(
                    bottom: base + lift,
                    child: GestureDetector(
                      onTap: () {
                        Sfx.play('click');
                        shell?.go(1);
                      },
                      child: s.skin == 'classic' && s.accessory == 'none'
                          ? Image.asset('assets/images/home/battle-wave.webp', height: heroH, fit: BoxFit.contain, semanticLabel: 'Layjou')
                          : HeroView(skin: s.skin, accessory: s.accessory, height: heroH),
                    ),
                  ),
                  // côté gauche : cadeau du jour, missions
                  Positioned(
                    left: 12,
                    top: 8,
                    child: Column(
                      children: [
                        _SideBtn(
                          icon: Icons.card_giftcard_rounded,
                          label: t('Cadeau', 'Gift'),
                          color: C.pink,
                          badge: daily.claimable ? 1 : 0,
                          onTap: () => showDaily(context),
                        ),
                        const SizedBox(height: 12),
                        _SideBtn(
                          icon: Icons.task_alt_rounded,
                          label: t('Missions', 'Missions'),
                          color: C.violet,
                          badge: FlowEngine.missionsBadge(),
                          onTap: () => showMissions(context),
                        ),
                      ],
                    ),
                  ),
                  // côté droit : coffre gratuit, arène
                  Positioned(
                    right: 12,
                    top: 8,
                    child: Column(
                      children: [
                        _SideBtn(
                          icon: Icons.inventory_2_rounded,
                          label: chestMs > 0 ? _hms(chestMs) : t('Ouvrir !', 'Open!'),
                          color: const Color(0xFFFFB13D),
                          badge: chestMs > 0 ? 0 : 1,
                          onTap: () async {
                            final loot = FlowEngine.openFreeChest();
                            if (loot == null) {
                              toast(context, t('Le coffre se recharge… reviens plus tard !', 'The chest is recharging… come back later!'));
                              return;
                            }
                            Sfx.play('coin');
                            await showPop(context, (c) => RewardPop(title: t('Coffre gratuit', 'Free chest'), coins: loot.coins, credits: loot.credits));
                          },
                        ),
                        const SizedBox(height: 12),
                        _SideBtn(
                          icon: arenaOpen ? Icons.all_inclusive_rounded : Icons.lock_rounded,
                          label: t('Arène', 'Arena'),
                          color: const Color(0xFFFF4F6A),
                          onTap: () {
                            if (!arenaOpen) {
                              toast(context, t('L’Arène s’ouvre après le niveau 5.', 'The Arena unlocks after stage 5.'), icon: Icons.lock_rounded);
                              return;
                            }
                            shell?.play(0, arena: true);
                          },
                        ),
                      ],
                    ),
                  ),
                  if (goal != null)
                    Positioned(
                      bottom: 4,
                      left: 24,
                      right: 24,
                      child: GestureDetector(
                        onTap: () {
                          switch (goal.go) {
                            case 'lab':
                              shell?.go(3);
                            case 'hangar':
                              shell?.go(1);
                            case 'missions':
                              showMissions(context);
                            default:
                              break;
                          }
                        },
                        child: AnimatedSwitcher(
                          duration: const Duration(milliseconds: 350),
                          child: Glass(
                            key: ValueKey(goal.text),
                            radius: 18,
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.flag_rounded, color: C.pink, size: 20),
                                const SizedBox(width: 6),
                                Flexible(
                                  child: Text(
                                    goal.text,
                                    style: fx(14, w: FontWeight.w600),
                                    textAlign: TextAlign.center,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                ],
              );
            },
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(28, 8, 28, 12),
          child: Column(
            children: [
              Text(
                allDone
                    ? t('Tous les mondes sont sauvés !', 'Every world is saved!')
                    : '${world.name.s} · ${t('niveau', 'stage')} ${inWorld + 1}/$stagesPerWorld',
                style: fx(16, color: world.color),
              ),
              const SizedBox(height: 6),
              JellyButton(
                label: allDone ? t('ARÈNE INFINIE', 'ENDLESS ARENA') : fmt(t('JOUER  ·  NIVEAU {n}', 'PLAY  ·  STAGE {n}'), {'n': stage + 1}),
                icon: Icons.play_arrow_rounded,
                color: const Color(0xFF9861BC),
                height: 58,
                fontSize: 26,
                expand: true,
                pulse: false,
                onTap: () => allDone ? shell?.play(0, arena: true) : shell?.play(stage),
              ),
            ],
          ),
        ),
      ],
      ),
    );
  }
}

class _SideBtn extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final int badge;
  final VoidCallback onTap;
  const _SideBtn({required this.icon, required this.label, required this.color, this.badge = 0, required this.onTap});
  @override
  Widget build(BuildContext context) => GestureDetector(
    onTap: () {
      Sfx.play('click');
      haptic();
      onTap();
    },
    child: Stack(
      clipBehavior: Clip.none,
      children: [
        Column(
          children: [
            Container(
              width: 58,
              height: 58,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(20),
                gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFA343D62), Color(0xF2171D3A)]),
                border: Border.all(color: Colors.white38),
                boxShadow: [BoxShadow(color: color.withValues(alpha: 0.5), blurRadius: 12, offset: const Offset(0, 4))],
              ),
              child: Center(child: switch (icon) {
                Icons.card_giftcard_rounded => Image.asset('assets/images/home/gift.png', width: 32),
                Icons.task_alt_rounded => Image.asset('assets/images/home/list.png', width: 32),
                Icons.inventory_2_rounded => Image.asset('assets/images/home/chest.png', width: 32),
                Icons.lock_rounded => Image.asset('assets/images/home/lock.png', width: 32),
                _ => Icon(icon, color: C.white, size: 32),
              }),
            ),
            const SizedBox(height: 3),
            Text(label, style: fx(12)),
          ],
        ),
        if (badge > 0) Positioned(right: -6, top: -6, child: CountBadge(badge)),
      ],
    ),
  );
}
