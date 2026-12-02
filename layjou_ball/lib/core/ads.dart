import 'dart:async';
import 'dart:io' show Platform;

import 'package:flutter/foundation.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';

import 'config.dart';
import 'retention.dart';
import 'store.dart';

/// Publicités AdMob : vidéos récompensées (toujours choisies par le joueur)
/// et interstitiels rares (gérés par le Flow Engine).
class Ads {
  static RewardedAd? _rewarded;
  static InterstitialAd? _inter;
  static bool _ready = false;
  static bool _loadingRewarded = false;

  static bool get supported => !kIsWeb && (Platform.isAndroid || Platform.isIOS);

  /// Consentement RGPD (Google UMP) : formulaire affiché seulement si la loi l'exige (Europe…).
  static Future<void> _consent() async {
    final done = Completer<void>();
    ConsentInformation.instance.requestConsentInfoUpdate(
      ConsentRequestParameters(),
      () => ConsentForm.loadAndShowConsentFormIfRequired((_) {
        if (!done.isCompleted) done.complete();
      }),
      (_) {
        if (!done.isCompleted) done.complete();
      },
    );
    await done.future.timeout(const Duration(seconds: 30), onTimeout: () {});
  }

  /// Le joueur peut revoir ses choix de confidentialité (bouton dans les réglages).
  static Future<bool> privacyOptionsRequired() async {
    if (!supported) return false;
    try {
      return await ConsentInformation.instance.getPrivacyOptionsRequirementStatus() == PrivacyOptionsRequirementStatus.required;
    } catch (_) {
      return false;
    }
  }

  static Future<void> showPrivacyOptions() => ConsentForm.showPrivacyOptionsForm((_) {});

  static Future<void> init() async {
    if (!supported) return;
    try {
      await _consent();
      if (!await ConsentInformation.instance.canRequestAds()) {
        debugPrint('Consentement publicitaire non obtenu : pubs désactivées pour cette session.');
        return;
      }
      await MobileAds.instance.initialize();
      await MobileAds.instance.updateRequestConfiguration(
        RequestConfiguration(
          ageRestrictedTreatment: AppConfig.childDirected ? AgeRestrictedTreatment.child : AgeRestrictedTreatment.unspecified,
          maxAdContentRating: AppConfig.childDirected ? MaxAdContentRating.g : MaxAdContentRating.pg,
        ),
      );
      _ready = true;
      _loadRewarded();
      _loadInterstitial();
    } catch (e) {
      debugPrint('AdMob indisponible : $e');
    }
  }

  static void _loadRewarded() {
    if (!_ready || _loadingRewarded || _rewarded != null || AdIds.rewarded.isEmpty) return;
    _loadingRewarded = true;
    RewardedAd.load(
      adUnitId: AdIds.rewarded,
      request: const AdRequest(),
      rewardedAdLoadCallback: RewardedAdLoadCallback(
        onAdLoaded: (ad) {
          _rewarded = ad;
          _loadingRewarded = false;
        },
        onAdFailedToLoad: (err) {
          _loadingRewarded = false;
          debugPrint('Vidéo récompensée non chargée : $err');
          Future.delayed(const Duration(seconds: 20), _loadRewarded);
        },
      ),
    );
  }

  static void _loadInterstitial() {
    if (!_ready || Store.I.noAds || _inter != null) return;
    InterstitialAd.load(
      adUnitId: AdIds.interstitial,
      request: const AdRequest(),
      adLoadCallback: InterstitialAdLoadCallback(
        onAdLoaded: (ad) => _inter = ad,
        onAdFailedToLoad: (err) => Future.delayed(const Duration(seconds: 60), _loadInterstitial),
      ),
    );
  }

  static bool get rewardedReady => _rewarded != null;

  /// Montre une vidéo récompensée. Renvoie `true` seulement si la récompense est acquise.
  static Future<bool> showRewarded() async {
    if (!supported) return false;
    if (_rewarded == null) {
      _loadRewarded();
      // laisse une chance au chargement en cours
      for (var i = 0; i < 16 && _rewarded == null; i++) {
        await Future.delayed(const Duration(milliseconds: 250));
      }
      if (_rewarded == null) return false;
    }
    final ad = _rewarded!;
    _rewarded = null;
    final done = Completer<bool>();
    var earned = false;
    ad.fullScreenContentCallback = FullScreenContentCallback(
      onAdDismissedFullScreenContent: (ad) {
        ad.dispose();
        _loadRewarded();
        if (!done.isCompleted) done.complete(earned);
      },
      onAdFailedToShowFullScreenContent: (ad, err) {
        ad.dispose();
        _loadRewarded();
        if (!done.isCompleted) done.complete(false);
      },
    );
    await ad.show(onUserEarnedReward: (_, _) => earned = true);
    return done.future;
  }

  /// Interstitiel entre deux parties, seulement si le Flow Engine l'autorise.
  static Future<void> maybeInterstitial() async {
    if (!supported || !FlowEngine.shouldShowInterstitial()) return;
    final ad = _inter;
    if (ad == null) {
      _loadInterstitial();
      return;
    }
    _inter = null;
    FlowEngine.markInterstitial();
    final done = Completer<void>();
    ad.fullScreenContentCallback = FullScreenContentCallback(
      onAdDismissedFullScreenContent: (ad) {
        ad.dispose();
        _loadInterstitial();
        done.complete();
      },
      onAdFailedToShowFullScreenContent: (ad, _) {
        ad.dispose();
        _loadInterstitial();
        done.complete();
      },
    );
    await ad.show();
    return done.future;
  }
}
