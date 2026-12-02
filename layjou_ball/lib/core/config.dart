import 'dart:io' show Platform;

/// LayJou Ball — configuration centrale.
///
/// AVANT PUBLICATION :
///  1. AdMob : identifiants réels configurés ; l'APK de démo utilise `--dart-define=TEST_ADS=true`.
///  2. Créer dans Google Play Console et App Store Connect les produits de [Iap.products].
///  3. Construire SANS `--dart-define=SANDBOX_IAP=true` (sinon les achats sont simulés).
class AppConfig {
  static const appName = 'LayJou Ball';
  static const version = '1.0.0';

  /// Achats simulés (démo, tests). Activé uniquement avec `--dart-define=SANDBOX_IAP=true`.
  static const sandboxPurchases = bool.fromEnvironment('SANDBOX_IAP');

  /// Public enfant (COPPA / programme Familles) : publicités non personnalisées, contenu « G ».
  static const childDirected = false;
}

class AdIds {
  /// Annonces de test Google : uniquement pour l'APK de démonstration et le développement
  /// (`--dart-define=TEST_ADS=true`). Ne jamais cliquer sur ses propres vraies annonces.
  static const useTestAds = bool.fromEnvironment('TEST_ADS');

  // Compte AdMob Layjou (pub-6003645213510535)
  // Android — application ca-app-pub-6003645213510535~2918642412
  static const _androidRewarded = 'ca-app-pub-6003645213510535/9619782138';
  static const _androidInterstitial = 'ca-app-pub-6003645213510535/8833314079';
  // iOS — application ca-app-pub-6003645213510535~2206169854
  static const _iosRewarded = 'ca-app-pub-6003645213510535/4992949442';
  static const _iosInterstitial = 'ca-app-pub-6003645213510535/2028533893';

  // Identifiants de test officiels Google
  static const _testAndroidRewarded = 'ca-app-pub-3940256099942544/5224354917';
  static const _testAndroidInterstitial = 'ca-app-pub-3940256099942544/1033173712';
  static const _testIosRewarded = 'ca-app-pub-3940256099942544/1712485313';
  static const _testIosInterstitial = 'ca-app-pub-3940256099942544/4411468910';

  static String get rewarded => useTestAds ? (Platform.isIOS ? _testIosRewarded : _testAndroidRewarded) : (Platform.isIOS ? _iosRewarded : _androidRewarded);
  static String get interstitial =>
      useTestAds ? (Platform.isIOS ? _testIosInterstitial : _testAndroidInterstitial) : (Platform.isIOS ? _iosInterstitial : _androidInterstitial);

  /// Interstitiels volontairement rares : jamais avant 4 parties, 1 toutes les 3 parties au plus,
  /// 150 s minimum d'écart, jamais après 2 défaites d'affilée, jamais avec « Sans pubs ».
  static const interSkipFirstRuns = 4;
  static const interEveryNRuns = 3;
  static const interMinSeconds = 150;

  /// Vidéos « crédits gratuits » par jour.
  static const freeCreditsPerDay = 5;
  static const freeCreditsAmount = 8;
}

enum ProductKind { consumable, nonConsumable }

class ProductDef {
  final String id;
  final ProductKind kind;
  final int credits;
  final int coins;
  final int bonusPct;
  final String fallbackPrice;
  final String? tag;
  final String? skin;
  final String? ball;
  const ProductDef(this.id, this.kind, {this.credits = 0, this.coins = 0, this.bonusPct = 0, required this.fallbackPrice, this.tag, this.skin, this.ball});
}

class Iap {
  static const products = <ProductDef>[
    ProductDef('lj_credits_80', ProductKind.consumable, credits: 80, fallbackPrice: '0,99 €'),
    ProductDef('lj_credits_450', ProductKind.consumable, credits: 450, bonusPct: 12, fallbackPrice: '4,99 €'),
    ProductDef('lj_credits_1000', ProductKind.consumable, credits: 1000, bonusPct: 25, fallbackPrice: '9,99 €', tag: 'popular'),
    ProductDef('lj_credits_2200', ProductKind.consumable, credits: 2200, bonusPct: 38, fallbackPrice: '19,99 €'),
    ProductDef('lj_credits_6000', ProductKind.consumable, credits: 6000, bonusPct: 50, fallbackPrice: '49,99 €', tag: 'best'),
    ProductDef('lj_starter_pack', ProductKind.nonConsumable, credits: 300, coins: 5000, skin: 'galaxy', ball: 'laser', fallbackPrice: '2,99 €'),
    ProductDef('lj_remove_ads', ProductKind.nonConsumable, fallbackPrice: '3,99 €'),
  ];
  static ProductDef byId(String id) => products.firstWhere((p) => p.id == id);
}

class Economy {
  static const startCoins = 300;
  static const startCredits = 30;

  /// Reprise payante après un K.O. (1re, 2e, 3e fois dans la même partie).
  static const reviveCosts = [25, 50, 100];
  static const reviveHpPct = 0.6;

  /// Relance des 3 compétences proposées contre des crédits (sinon : vidéo).
  static const rerollCost = 10;

  static const coinPacks = [(coins: 2500, credits: 40), (coins: 8000, credits: 110), (coins: 25000, credits: 300)];

  static const freeChestHours = 3;
}
