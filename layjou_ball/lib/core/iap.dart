import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:in_app_purchase/in_app_purchase.dart';

import 'config.dart';
import 'store.dart';

/// Achats intégrés (Google Play Billing / StoreKit) via `in_app_purchase`.
///
/// Mode bac à sable (`--dart-define=SANDBOX_IAP=true`) : les achats sont simulés pour tester
/// les parcours dans l'APK de démonstration. Jamais actif dans une build de production.
class Purchases extends ChangeNotifier {
  Purchases._();
  static final Purchases I = Purchases._();

  final Map<String, ProductDetails> _details = {};
  StreamSubscription<List<PurchaseDetails>>? _sub;
  bool available = false;
  bool busy = false;
  void Function(ProductDef def)? onDelivered;
  void Function(String message)? onError;

  bool get sandbox => AppConfig.sandboxPurchases;

  String priceOf(String id) => _details[id]?.price ?? Iap.byId(id).fallbackPrice;

  Future<void> init() async {
    if (sandbox) {
      available = true;
      return;
    }
    try {
      available = await InAppPurchase.instance.isAvailable();
      if (!available) return;
      _sub = InAppPurchase.instance.purchaseStream.listen(_onPurchases, onError: (Object e) => debugPrint('IAP: $e'));
      final resp = await InAppPurchase.instance.queryProductDetails(Iap.products.map((p) => p.id).toSet());
      for (final d in resp.productDetails) {
        _details[d.id] = d;
      }
      if (resp.notFoundIDs.isNotEmpty) debugPrint('Produits introuvables sur le store : ${resp.notFoundIDs}');
      notifyListeners();
    } catch (e) {
      available = false;
      debugPrint('IAP indisponible : $e');
    }
  }

  Future<void> buy(String id) async {
    final def = Iap.byId(id);
    if (busy) return;
    if (sandbox) {
      busy = true;
      notifyListeners();
      await Future.delayed(const Duration(milliseconds: 600));
      busy = false;
      _deliver(def);
      return;
    }
    final d = _details[id];
    if (!available || d == null) {
      onError?.call('store');
      return;
    }
    busy = true;
    notifyListeners();
    final param = PurchaseParam(productDetails: d);
    try {
      if (def.kind == ProductKind.consumable) {
        await InAppPurchase.instance.buyConsumable(purchaseParam: param);
      } else {
        await InAppPurchase.instance.buyNonConsumable(purchaseParam: param);
      }
    } catch (e) {
      busy = false;
      notifyListeners();
      onError?.call('$e');
    }
  }

  Future<void> restore() async {
    if (sandbox || !available) return;
    await InAppPurchase.instance.restorePurchases();
  }

  Future<void> _onPurchases(List<PurchaseDetails> list) async {
    for (final p in list) {
      switch (p.status) {
        case PurchaseStatus.pending:
          continue;
        case PurchaseStatus.error:
        case PurchaseStatus.canceled:
          busy = false;
          if (p.status == PurchaseStatus.error) onError?.call(p.error?.message ?? 'error');
        case PurchaseStatus.purchased:
        case PurchaseStatus.restored:
          busy = false;
          final def = Iap.products.where((d) => d.id == p.productID).firstOrNull;
          // NB : validation côté client uniquement. Pour un jeu à fort revenu,
          // vérifier `p.verificationData` sur un serveur avant de livrer.
          if (def != null) {
            final already = def.kind == ProductKind.nonConsumable && _ownsNonConsumable(def);
            if (!already) _deliver(def);
          }
      }
      if (p.pendingCompletePurchase) await InAppPurchase.instance.completePurchase(p);
    }
    notifyListeners();
  }

  bool _ownsNonConsumable(ProductDef def) => (def.id == 'lj_remove_ads' && Store.I.noAds) || (def.id == 'lj_starter_pack' && Store.I.starterBought);

  void _deliver(ProductDef def) {
    final s = Store.I;
    final bonus = (def.credits * def.bonusPct / 100).round();
    s.credits += def.credits + bonus;
    s.coins += def.coins;
    if (def.skin != null) s.owned.add('skin:${def.skin}');
    if (def.ball != null) s.owned.add('ball:${def.ball}');
    if (def.id == 'lj_remove_ads') s.noAds = true;
    if (def.id == 'lj_starter_pack') {
      s.starterBought = true;
      s.noAds = true; // le pack de départ retire aussi les interstitiels
    }
    s.save();
    onDelivered?.call(def);
    notifyListeners();
  }

  @override
  void dispose() {
    _sub?.cancel();
    super.dispose();
  }
}
