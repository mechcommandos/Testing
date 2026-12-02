import 'dart:ui' as ui;

import 'package:material_ui/material_ui.dart';

import '../core/ads.dart';
import '../core/i18n.dart';
import '../core/sfx.dart';
import '../core/store.dart';
import '../data/catalog.dart';
import '../game/art.dart';
import 'hero_view.dart';
import 'home.dart';
import 'theme.dart';

/// Hangar : skins, accessoires et balles (les « armes » de Layjou).
class HangarTab extends StatefulWidget {
  const HangarTab({super.key});
  @override
  State<HangarTab> createState() => _HangarTabState();
}

class _HangarTabState extends State<HangarTab> {
  int _tab = 0;
  String? _previewSkin, _previewAcc;

  Store get s => Store.I;

  @override
  Widget build(BuildContext context) {
    final skin = _previewSkin ?? s.skin, acc = _previewAcc ?? s.accessory;
    return Column(
      children: [
        TopBar(title: Text(t('Hangar', 'Hangar'), style: fx(24))),
        SizedBox(
          height: 190,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              HeroView(skin: skin, accessory: acc, height: 180),
              const SizedBox(width: 10),
              SizedBox(
                width: 150,
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(skins.firstWhere((x) => x.id == skin).name.s, style: fx(17)),
                    if (acc != 'none') Text(accessories.firstWhere((x) => x.id == acc).name.s, style: fx(14, color: const Color(0xFFFFD0E4))),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        _BallDot(def: s.ballDef, size: 24),
                        const SizedBox(width: 6),
                        Flexible(
                          child: Text(s.ballDef.name.s, style: fx(14, color: s.ballDef.glow)),
                        ),
                      ],
                    ),
                    if (s.perk.describe().isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Text(
                        s.perk.describe(),
                        style: fx(12, color: const Color(0xFF9FF5D0), w: FontWeight.w600),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
          child: Row(
            children: [
              for (final (i, label, icon) in [
                (0, t('Skins', 'Skins'), Icons.palette_rounded),
                (1, t('Accessoires', 'Accessories'), Icons.diamond_outlined),
                (2, t('Balles', 'Balls'), Icons.sports_baseball_rounded),
              ])
                Expanded(
                  child: GestureDetector(
                    onTap: () => setState(() {
                      _tab = i;
                      _previewSkin = _previewAcc = null;
                    }),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 200),
                      margin: const EdgeInsets.symmetric(horizontal: 3),
                      padding: const EdgeInsets.symmetric(vertical: 9),
                      decoration: BoxDecoration(
                        color: _tab == i ? C.violet : const Color(0x331A1240),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: _tab == i ? C.white : Colors.white24, width: 2),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(icon, color: C.white, size: 18),
                          const SizedBox(width: 4),
                          Flexible(
                            child: Text(label, style: fx(14), overflow: TextOverflow.ellipsis),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
        Expanded(
          child: GridView.count(
            padding: const EdgeInsets.fromLTRB(14, 6, 14, 20),
            crossAxisCount: 2,
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
            childAspectRatio: 0.82,
            children: switch (_tab) {
              0 => [for (final k in skins) _skinCard(k)],
              1 => [for (final a in accessories) _accCard(a)],
              _ => [for (final b in balls) _ballCard(b)],
            },
          ),
        ),
      ],
    );
  }

  /* ------------------------------------ cartes ------------------------------------ */

  Widget _frame({
    required Rarity rarity,
    required bool selected,
    required Widget preview,
    required String name,
    String? sub,
    required Widget action,
    VoidCallback? onTap,
  }) => GestureDetector(
    onTap: onTap,
    child: Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [rarity.color.withValues(alpha: 0.35), const Color(0x661A1240)],
        ),
        border: Border.all(color: selected ? C.white : rarity.color.withValues(alpha: 0.8), width: selected ? 3.5 : 2),
        boxShadow: selected ? [BoxShadow(color: rarity.color.withValues(alpha: 0.6), blurRadius: 16)] : null,
      ),
      padding: const EdgeInsets.all(10),
      child: Column(
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(color: rarity.color, borderRadius: BorderRadius.circular(10)),
                child: Text(rarity.label.s, style: fx(11, color: C.ink, shadow: false)),
              ),
            ],
          ),
          Expanded(child: Center(child: preview)),
          Text(name, style: fx(15), textAlign: TextAlign.center, maxLines: 1, overflow: TextOverflow.ellipsis),
          if (sub != null)
            Text(
              sub,
              style: fx(11, color: const Color(0xFF9FF5D0), w: FontWeight.w600),
              textAlign: TextAlign.center,
              maxLines: 2,
            ),
          const SizedBox(height: 6),
          action,
        ],
      ),
    ),
  );

  Widget _priceButton(String type, String id, Price p, VoidCallback onOwned) {
    if (s.owns(type, id)) {
      final equipped = switch (type) {
        'skin' => s.skin == id,
        'acc' => s.accessory == id,
        _ => s.ball == id,
      };
      return JellyButton(
        label: equipped ? t('Équipé', 'Equipped') : t('Équiper', 'Equip'),
        height: 40,
        fontSize: 15,
        expand: true,
        color: equipped ? const Color(0xFF6B6F8F) : C.teal,
        onTap: equipped ? null : onOwned,
      );
    }
    if (p.stage > 0) {
      final ok = s.stage >= p.stage;
      return JellyButton(
        height: 40,
        fontSize: 14,
        expand: true,
        color: ok ? C.green : const Color(0xFF7D7FA6),
        onTap: ok
            ? () {
                s.grant(type, id);
                Sfx.play('win');
                onOwned();
              }
            : () =>
                  toast(context, fmt(t('Termine le niveau {n} pour le débloquer.', 'Clear stage {n} to unlock it.'), {'n': p.stage}), icon: Icons.lock_rounded),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(ok ? Icons.lock_open_rounded : Icons.lock_rounded, color: C.white, size: 18),
            const SizedBox(width: 4),
            Text(ok ? t('Débloquer', 'Unlock') : fmt(t('Niveau {n}', 'Stage {n}'), {'n': p.stage}), style: fx(14)),
          ],
        ),
      );
    }
    if (p.ads > 0) {
      final seen = s.adViews['$type:$id'] ?? 0;
      return JellyButton(
        height: 40,
        fontSize: 14,
        expand: true,
        color: C.violet,
        onTap: () async {
          final ok = await Ads.showRewarded();
          if (!mounted) return;
          if (!ok) {
            toast(context, t('Vidéo indisponible pour le moment.', 'No video available right now.'), color: C.red);
            return;
          }
          s.adViews['$type:$id'] = seen + 1;
          if (seen + 1 >= p.ads) {
            s.grant(type, id);
            Sfx.play('win');
            onOwned();
          } else {
            s.save();
            setState(() {});
          }
        },
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.smart_display_rounded, color: C.white, size: 18),
            const SizedBox(width: 4),
            Text('$seen/${p.ads}', style: fx(15)),
          ],
        ),
      );
    }
    final credits = p.credits > 0;
    final amount = credits ? p.credits : p.coins;
    final can = credits ? s.credits >= amount : s.coins >= amount;
    return JellyButton(
      height: 40,
      expand: true,
      color: credits ? C.pink : (can ? C.goldDark : const Color(0xFF7D7FA6)),
      onTap: () => _confirmBuy(type, id, credits, amount, onOwned),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          credits ? const GemIcon(size: 20) : const CoinIcon(size: 20),
          const SizedBox(width: 4),
          Text(short(amount), style: fx(15)),
        ],
      ),
    );
  }

  Future<void> _confirmBuy(String type, String id, bool credits, int amount, VoidCallback onOwned) async {
    final ok = credits ? s.spendCredits(amount) : s.spendCoins(amount);
    if (!ok) {
      toast(
        context,
        credits
            ? t('Pas assez de crédits : la Boutique en propose !', 'Not enough credits: check the Shop!')
            : t('Pas assez de pièces : joue encore un niveau !', 'Not enough coins: play another stage!'),
        color: credits ? C.pinkDark : C.goldDark,
      );
      return;
    }
    s.grant(type, id);
    Sfx.play('win');
    haptic(true);
    onOwned();
  }

  Widget _skinCard(SkinDef k) => _frame(
    rarity: k.rarity,
    selected: (_previewSkin ?? s.skin) == k.id,
    onTap: () => setState(() => _previewSkin = k.id),
    preview: Image.asset(k.stand, height: 110, filterQuality: FilterQuality.medium),
    name: k.name.s,
    action: _priceButton(
      'skin',
      k.id,
      k.price,
      () => setState(() {
        s.skin = k.id;
        _previewSkin = null;
        s.save();
      }),
    ),
  );

  Widget _accCard(AccessoryDef a) => _frame(
    rarity: a.rarity,
    selected: (_previewAcc ?? s.accessory) == a.id,
    onTap: () => setState(() => _previewAcc = a.id),
    preview: SizedBox(
      width: 100,
      height: 96,
      child: a.id == 'none' ? const Icon(Icons.block_rounded, color: Colors.white38, size: 46) : CustomPaint(painter: _AccThumb(a.id)),
    ),
    name: a.name.s,
    sub: a.perk.describe(),
    action: _priceButton(
      'acc',
      a.id,
      a.price,
      () => setState(() {
        s.accessory = a.id;
        _previewAcc = null;
        s.save();
      }),
    ),
  );

  Widget _ballCard(BallDef b) => _frame(
    rarity: b.rarity,
    selected: s.ball == b.id,
    preview: _BallDot(def: b, size: 64),
    name: b.name.s,
    sub: b.desc.s,
    action: _priceButton(
      'ball',
      b.id,
      b.price,
      () => setState(() {
        s.ball = b.id;
        s.save();
      }),
    ),
  );
}

class _BallDot extends StatelessWidget {
  final BallDef def;
  final double size;
  const _BallDot({required this.def, required this.size});
  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    decoration: BoxDecoration(
      shape: BoxShape.circle,
      gradient: RadialGradient(
        center: const Alignment(-0.35, -0.35),
        colors: [C.white, def.color, Color.lerp(def.color, const Color(0xFF000000), 0.25)!],
        stops: const [0, 0.45, 1],
      ),
      boxShadow: [BoxShadow(color: def.color.withValues(alpha: 0.7), blurRadius: size * 0.4)],
    ),
    child: def.id == 'heart' ? Icon(Icons.favorite_rounded, color: Colors.white70, size: size * 0.45) : null,
  );
}

class _AccThumb extends CustomPainter {
  final String id;
  _AccThumb(this.id);
  @override
  void paint(Canvas canvas, Size size) {
    // un écran-visage miniature sert de support
    final sb = Rect.fromCenter(center: Offset(size.width / 2, size.height * 0.58), width: size.width * 0.5, height: size.width * 0.4);
    canvas.drawRRect(RRect.fromRectAndRadius(sb.inflate(8), const Radius.circular(22)), Paint()..color = const Color(0xFFF4F7FF));
    canvas.drawRRect(
      RRect.fromRectAndRadius(sb, const Radius.circular(16)),
      Paint()..shader = ui.Gradient.linear(sb.topCenter, sb.bottomCenter, [const Color(0xFF1A56C4), const Color(0xFF0C3A96)]),
    );
    for (final dx in [-0.2, 0.2]) {
      canvas.drawCircle(sb.center.translate(sb.width * dx, -2), sb.width * 0.11, Paint()..color = const Color(0xFF56D6F5));
    }
    drawAccessory(canvas, id, sb);
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}
