import 'package:material_ui/material_ui.dart';

import '../core/ads.dart';
import '../core/config.dart';
import '../core/i18n.dart';
import '../core/iap.dart';
import '../core/retention.dart';
import '../core/sfx.dart';
import '../core/store.dart';
import '../data/catalog.dart';
import 'theme.dart';

/// Récompense simple (pièces / crédits).
class RewardPop extends StatelessWidget {
  final String title;
  final String? text;
  final int coins, credits;
  const RewardPop({super.key, required this.title, this.text, this.coins = 0, this.credits = 0});
  @override
  Widget build(BuildContext context) => PopCard(
    title: title,
    color: C.goldDark,
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (text != null)
          Text(
            text!,
            style: fx(17, w: FontWeight.w500),
            textAlign: TextAlign.center,
          ),
        const SizedBox(height: 14),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            if (coins > 0) ...[const CoinIcon(size: 40), const SizedBox(width: 6), Text('+${short(coins)}', style: fx(30))],
            if (coins > 0 && credits > 0) const SizedBox(width: 18),
            if (credits > 0) ...[const GemIcon(size: 40), const SizedBox(width: 6), Text('+$credits', style: fx(30))],
          ],
        ),
        const SizedBox(height: 18),
        JellyButton(label: t('Super !', 'Awesome!'), color: C.green, expand: true, onTap: () => Navigator.of(context).pop()),
      ],
    ),
  );
}

/* ------------------------------ cadeau du jour ------------------------------ */

Future<void> showDaily(BuildContext context) => showPop(context, (c) => const _DailyPop());

class _DailyPop extends StatefulWidget {
  const _DailyPop();
  @override
  State<_DailyPop> createState() => _DailyPopState();
}

class _DailyPopState extends State<_DailyPop> {
  @override
  Widget build(BuildContext context) {
    final st = FlowEngine.dailyStatus();
    return PopCard(
      title: t('Cadeau du jour', 'Daily gift'),
      color: C.pink,
      onClose: () => Navigator.of(context).pop(),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            t('Reviens chaque jour : le 7e jour cache un coffre !', 'Come back every day: day 7 hides a chest!'),
            style: fx(15, w: FontWeight.w500),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 12),
          Wrap(alignment: WrapAlignment.center, spacing: 8, runSpacing: 8, children: [for (var i = 0; i < 7; i++) _day(i, st)]),
          const SizedBox(height: 16),
          JellyButton(
            label: st.claimable ? t('Récupérer', 'Claim') : t('Reviens demain !', 'Come back tomorrow!'),
            color: C.green,
            expand: true,
            pulse: st.claimable,
            onTap: st.claimable
                ? () async {
                    final r = FlowEngine.claimDaily();
                    if (r == null) return;
                    Sfx.play('coin');
                    Navigator.of(context).pop();
                    await showPop(
                      context,
                      (c) => RewardPop(
                        title: fmt(t('Jour {n}', 'Day {n}'), {'n': r.index + 1}),
                        coins: r.coins + (r.chest?.coins ?? 0),
                        credits: r.r.credits + (r.chest?.credits ?? 0),
                      ),
                    );
                  }
                : null,
          ),
        ],
      ),
    );
  }

  Widget _day(int i, ({bool claimable, int index, int streak}) st) {
    final r = dailyRewards[i];
    final done = st.claimable ? i < st.index : i <= st.index;
    final today = st.claimable && i == st.index;
    return Container(
      width: i == 6 ? 150 : 72,
      height: 84,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(16),
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: today
              ? [const Color(0xFFFF9CC4), C.pink]
              : (done ? [const Color(0xFF6BE3B0), const Color(0xFF1FB57A)] : [const Color(0x40FFFFFF), const Color(0x1AFFFFFF)]),
        ),
        border: Border.all(color: today ? C.white : Colors.white24, width: today ? 3 : 1.5),
      ),
      child: Stack(
        children: [
          Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(fmt(t('Jour {n}', 'Day {n}'), {'n': i + 1}), style: fx(12)),
              const SizedBox(height: 4),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (r.coins > 0) const CoinIcon(size: 22) else const GemIcon(size: 22),
                  if (r.chest) const Icon(Icons.inventory_2_rounded, color: C.gold, size: 22),
                ],
              ),
              Text(r.coins > 0 ? short(r.coins) : '${r.credits}', style: fx(15)),
            ],
          ),
          if (done) const Positioned(right: 4, top: 4, child: Icon(Icons.check_circle_rounded, color: C.white, size: 18)),
        ],
      ),
    );
  }
}

/* -------------------------------- missions -------------------------------- */

Future<void> showMissions(BuildContext context) {
  FlowEngine.ensureDaily();
  return showPop(context, (c) => const _MissionsPop());
}

class _MissionsPop extends StatefulWidget {
  const _MissionsPop();
  @override
  State<_MissionsPop> createState() => _MissionsPopState();
}

class _MissionsPopState extends State<_MissionsPop> {
  @override
  Widget build(BuildContext context) {
    final s = Store.I;
    final bonus = FlowEngine.missionsBonusReady();
    return PopCard(
      title: t('Missions du jour', 'Daily missions'),
      color: C.violet,
      onClose: () => Navigator.of(context).pop(),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (final m in s.missions) ...[_mission(m), const SizedBox(height: 8)],
          const SizedBox(height: 6),
          Glass(
            tint: C.gold,
            padding: const EdgeInsets.all(10),
            child: Row(
              children: [
                const Icon(Icons.inventory_2_rounded, color: C.gold, size: 34),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(t('Termine les 3 missions : coffre + 10 crédits', 'Finish all 3: chest + 10 credits'), style: fx(14, w: FontWeight.w600)),
                ),
                JellyButton(
                  label: s.bonusClaimed ? '✓' : t('Ouvrir', 'Open'),
                  height: 42,
                  fontSize: 16,
                  color: C.goldDark,
                  pulse: bonus,
                  onTap: bonus
                      ? () {
                          final loot = FlowEngine.claimMissionsBonus();
                          if (loot == null) return;
                          Sfx.play('win');
                          setState(() {});
                          showPop(context, (c) => RewardPop(title: t('Coffre des missions', 'Mission chest'), coins: loot.coins, credits: loot.credits));
                        }
                      : null,
                ),
              ],
            ),
          ),
          const SizedBox(height: 6),
          Text(
            t('Nouvelles missions chaque jour à minuit.', 'New missions every day at midnight.'),
            style: fx(12, color: const Color(0xFFB9BCE6), w: FontWeight.w500),
          ),
        ],
      ),
    );
  }

  Widget _mission(Mission m) {
    final def = missionDefs.firstWhere((d) => d.id == m.id);
    final k = (m.p / m.n).clamp(0.0, 1.0);
    return Glass(
      padding: const EdgeInsets.all(10),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(fmt(def.text.s, {'n': m.n}), style: fx(15)),
                const SizedBox(height: 4),
                ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: LinearProgressIndicator(value: k, minHeight: 10, backgroundColor: const Color(0x33FFFFFF), color: m.done ? C.green : C.teal),
                ),
                const SizedBox(height: 2),
                Text('${m.p}/${m.n}', style: fx(12, color: const Color(0xFFB9BCE6))),
              ],
            ),
          ),
          const SizedBox(width: 10),
          JellyButton(
            height: 46,
            color: m.claimed ? const Color(0xFF6B6F8F) : C.green,
            pulse: m.done && !m.claimed,
            onTap: m.done && !m.claimed
                ? () {
                    FlowEngine.claimMission(m);
                    Sfx.play('coin');
                    setState(() {});
                  }
                : null,
            child: m.claimed
                ? const Icon(Icons.check_rounded, color: C.white)
                : Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const CoinIcon(size: 20),
                      const SizedBox(width: 4),
                      Text('${m.reward}', style: fx(15)),
                    ],
                  ),
          ),
        ],
      ),
    );
  }
}

/* -------------------------------- réglages -------------------------------- */

Future<void> showSettings(BuildContext context) => showPop(context, (c) => const _SettingsPop());

class _SettingsPop extends StatefulWidget {
  const _SettingsPop();
  @override
  State<_SettingsPop> createState() => _SettingsPopState();
}

class _SettingsPopState extends State<_SettingsPop> {
  @override
  Widget build(BuildContext context) {
    final s = Store.I;
    Widget row(String label, bool v, ValueChanged<bool> on) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Expanded(child: Text(label, style: fx(18))),
          Switch(value: v, onChanged: (x) => setState(() => on(x)), activeThumbColor: C.white, activeTrackColor: C.green),
        ],
      ),
    );
    return PopCard(
      title: t('Réglages', 'Settings'),
      onClose: () => Navigator.of(context).pop(),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          row(t('Sons', 'Sounds'), s.sound, (x) {
            s.sound = x;
            s.save();
          }),
          row(t('Vibrations', 'Haptics'), s.haptics, (x) {
            s.haptics = x;
            s.save();
          }),
          row('Français', Lang.fr, (x) {
            Lang.fr = x;
            s.save();
          }),
          const SizedBox(height: 10),
          JellyButton(
            label: t('Restaurer mes achats', 'Restore purchases'),
            icon: Icons.restore_rounded,
            color: C.violet,
            expand: true,
            fontSize: 18,
            onTap: () {
              Purchases.I.restore();
              toast(context, t('Restauration demandée au store.', 'Restore requested from the store.'));
            },
          ),
          FutureBuilder<bool>(
            future: Ads.privacyOptionsRequired(),
            builder: (context, snap) => snap.data == true
                ? Padding(
                    padding: const EdgeInsets.only(top: 10),
                    child: JellyButton(
                      label: t('Confidentialité des pubs', 'Ad privacy'),
                      icon: Icons.privacy_tip_rounded,
                      color: C.teal,
                      expand: true,
                      fontSize: 18,
                      onTap: Ads.showPrivacyOptions,
                    ),
                  )
                : const SizedBox(),
          ),
          const SizedBox(height: 12),
          Text(
            '${AppConfig.appName} ${AppConfig.version}${AppConfig.sandboxPurchases ? ' · DÉMO' : ''}',
            style: fx(12, color: const Color(0xFFB9BCE6), w: FontWeight.w500),
          ),
          Text(
            fmt(t('{r} parties · {k} monstres vaincus', '{r} runs · {k} monsters defeated'), {'r': s.runs, 'k': s.kills}),
            style: fx(12, color: const Color(0xFFB9BCE6), w: FontWeight.w500),
          ),
        ],
      ),
    );
  }
}
