import 'package:material_ui/material_ui.dart';

import '../core/ads.dart';
import '../core/config.dart';
import '../core/i18n.dart';
import '../core/iap.dart';
import '../core/retention.dart';
import '../core/sfx.dart';
import '../core/store.dart';
import 'home.dart';
import 'theme.dart';

/// Boutique : crédits (achats intégrés), packs, pièces contre crédits, vidéos gratuites.
class ShopTab extends StatefulWidget {
  const ShopTab({super.key});
  @override
  State<ShopTab> createState() => _ShopTabState();
}

class _ShopTabState extends State<ShopTab> {
  @override
  void initState() {
    super.initState();
    Purchases.I.addListener(_r);
  }

  @override
  void dispose() {
    Purchases.I.removeListener(_r);
    super.dispose();
  }

  void _r() {
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final s = Store.I;
    final p = Purchases.I;
    final packs = Iap.products.where((x) => x.kind == ProductKind.consumable).toList();
    final free = FlowEngine.freeCreditsLeft();
    return Column(
      children: [
        TopBar(title: Text(t('Boutique', 'Shop'), style: fx(24))),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(14, 4, 14, 24),
            children: [
              if (p.sandbox)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Glass(
                    tint: C.gold,
                    padding: const EdgeInsets.all(8),
                    child: Text(
                      t('Version de démonstration : les achats sont simulés.', 'Demo build: purchases are simulated.'),
                      style: fx(13, w: FontWeight.w600),
                      textAlign: TextAlign.center,
                    ),
                  ),
                ),
              // vidéos gratuites
              Glass(
                tint: C.green,
                padding: const EdgeInsets.all(12),
                child: Row(
                  children: [
                    const Icon(Icons.smart_display_rounded, color: C.white, size: 40),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(fmt(t('+{n} crédits gratuits', '+{n} free credits'), {'n': AdIds.freeCreditsAmount}), style: fx(18)),
                          Text(
                            fmt(t('Regarde une vidéo · {n} restantes aujourd’hui', 'Watch a video · {n} left today'), {'n': free}),
                            style: fx(13, color: const Color(0xFFD6FFE9), w: FontWeight.w500),
                          ),
                        ],
                      ),
                    ),
                    JellyButton(
                      height: 46,
                      color: C.green,
                      pulse: free > 0,
                      onTap: free > 0 && Ads.supported
                          ? () async {
                              final ok = await Ads.showRewarded();
                              if (!context.mounted) return;
                              if (ok) {
                                FlowEngine.takeFreeCredits();
                                Sfx.play('coin');
                                toast(
                                  context,
                                  fmt(t('+{n} crédits !', '+{n} credits!'), {'n': AdIds.freeCreditsAmount}),
                                  color: C.pinkDark,
                                  icon: Icons.diamond_rounded,
                                );
                              } else {
                                toast(context, t('Vidéo indisponible pour le moment.', 'No video available right now.'), color: C.red);
                              }
                            }
                          : null,
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const GemIcon(size: 20),
                          Text(' ${AdIds.freeCreditsAmount}', style: fx(16)),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              // pack de départ
              if (!s.starterBought) ...[_starter(context), const SizedBox(height: 14)],
              _section(t('Crédits', 'Credits'), Icons.diamond_rounded),
              GridView.count(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                crossAxisCount: 2,
                mainAxisSpacing: 12,
                crossAxisSpacing: 12,
                childAspectRatio: 0.95,
                children: [for (final d in packs) _pack(d)],
              ),
              const SizedBox(height: 16),
              _section(t('Pièces', 'Coins'), Icons.paid_rounded),
              for (final c in Economy.coinPacks) ...[
                Glass(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  child: Row(
                    children: [
                      const CoinIcon(size: 36),
                      const SizedBox(width: 10),
                      Expanded(child: Text('${short(c.coins)} ${t('pièces', 'coins')}', style: fx(19))),
                      JellyButton(
                        height: 44,
                        color: C.pink,
                        onTap: () {
                          if (!s.spendCredits(c.credits)) {
                            toast(context, t('Pas assez de crédits.', 'Not enough credits.'), color: C.pinkDark);
                            return;
                          }
                          s.addCoins(c.coins);
                          Sfx.play('coin');
                        },
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const GemIcon(size: 20),
                            Text(' ${c.credits}', style: fx(16)),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 10),
              ],
              if (!s.noAds) ...[
                const SizedBox(height: 6),
                Glass(
                  tint: C.violet,
                  padding: const EdgeInsets.all(12),
                  child: Row(
                    children: [
                      const Icon(Icons.block_rounded, color: C.white, size: 38),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(t('Sans pubs', 'No Ads'), style: fx(19)),
                            Text(
                              t(
                                'Supprime les publicités entre les parties. Les vidéos bonus restent disponibles.',
                                'Removes ads between runs. Bonus videos stay available.',
                              ),
                              style: fx(12, color: const Color(0xFFE0D8FF), w: FontWeight.w500),
                            ),
                          ],
                        ),
                      ),
                      JellyButton(label: p.priceOf('lj_remove_ads'), height: 44, fontSize: 16, color: C.violet, onTap: () => p.buy('lj_remove_ads')),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 16),
              Center(
                child: TextButton.icon(
                  onPressed: () {
                    p.restore();
                    toast(context, t('Restauration demandée au store.', 'Restore requested from the store.'));
                  },
                  icon: const Icon(Icons.restore_rounded, color: Color(0xFFB9BCE6)),
                  label: Text(t('Restaurer mes achats', 'Restore purchases'), style: fx(14, color: const Color(0xFFB9BCE6), shadow: false)),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _section(String title, IconData icon) => Padding(
    padding: const EdgeInsets.only(bottom: 8, left: 4),
    child: Row(
      children: [
        Icon(icon, color: C.white),
        const SizedBox(width: 6),
        Text(title, style: fx(20)),
      ],
    ),
  );

  Widget _starter(BuildContext context) {
    final p = Purchases.I;
    final d = Iap.byId('lj_starter_pack');
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(26),
        gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF8F5BFF), Color(0xFFFF5C9D)]),
        border: Border.all(color: C.white, width: 2.5),
        boxShadow: const [BoxShadow(color: Color(0x668F5BFF), blurRadius: 20, offset: Offset(0, 8))],
      ),
      child: Row(
        children: [
          Image.asset('assets/images/hero/galaxy_wave.webp', height: 110),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(t('Pack de départ', 'Starter Pack'), style: fx(22)),
                const SizedBox(height: 4),
                Text(
                  fmt(t('Skin Galaxie · Balle Laser · {c} crédits · {p} pièces · sans pubs', 'Galaxy skin · Laser Ball · {c} credits · {p} coins · no ads'), {
                    'c': d.credits,
                    'p': short(d.coins),
                  }),
                  style: fx(13, w: FontWeight.w600),
                ),
                const SizedBox(height: 8),
                JellyButton(label: p.priceOf(d.id), height: 46, color: C.gold, pulse: true, onTap: () => p.buy(d.id)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _pack(ProductDef d) {
    final p = Purchases.I;
    final bonus = (d.credits * d.bonusPct / 100).round();
    final tag = d.tag == 'popular' ? t('Populaire', 'Popular') : (d.tag == 'best' ? t('Meilleure offre', 'Best value') : null);
    final gems = d.credits >= 2000 ? 5 : (d.credits >= 1000 ? 4 : (d.credits >= 400 ? 3 : 1));
    return Stack(
      clipBehavior: Clip.none,
      children: [
        Glass(
          tint: tag != null ? C.pink : null,
          border: tag != null ? C.pink : null,
          padding: const EdgeInsets.all(10),
          child: Column(
            children: [
              Expanded(
                child: Center(
                  child: Wrap(
                    alignment: WrapAlignment.center,
                    spacing: -6,
                    runSpacing: -10,
                    children: [for (var i = 0; i < gems; i++) GemIcon(size: gems > 3 ? 32 : 40)],
                  ),
                ),
              ),
              Text('${d.credits}', style: fx(24)),
              if (bonus > 0) Text('+$bonus bonus', style: fx(13, color: C.gold)),
              const SizedBox(height: 6),
              JellyButton(label: p.priceOf(d.id), height: 42, fontSize: 16, color: C.green, expand: true, onTap: () => p.buy(d.id)),
            ],
          ),
        ),
        if (tag != null)
          Positioned(
            top: -8,
            left: 0,
            right: 0,
            child: Center(
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 2),
                decoration: BoxDecoration(
                  color: C.pink,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: C.white, width: 1.5),
                ),
                child: Text(tag, style: fx(12)),
              ),
            ),
          ),
      ],
    );
  }
}
