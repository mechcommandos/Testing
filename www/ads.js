/* =========================================================
   Vidéos récompensées AdMob (applications Android et iOS).
   Sur le web, `ads.available` vaut false et rien ne s'affiche.
   ========================================================= */

// Identifiants de TEST fournis par Google : à remplacer par vos blocs
// d'annonces « avec récompense » avant de publier l'application.
const REWARDED_UNITS = {
  android: 'ca-app-pub-3940256099942544/5224354917',
  ios: 'ca-app-pub-6003645213510535/8104973180',
};

const TEST_ADS = false;
const INTERSTITIAL = { ios: 'ca-app-pub-6003645213510535/6975724347', enabled: true, skipFirstGames: 3, everyNGames: 3, minSecondsBetween: 150 };

const core = window.capacitorExports;
const platform = core?.Capacitor?.getPlatform?.() ?? 'web';
const AdMob = core?.Capacitor?.isNativePlatform?.() ? core.registerPlugin('AdMob') : null;

let pending = null;      // résolution de la vidéo en cours
let rewarded = false;
let retryTimer = 0;

let interAllowed = false;
let interLoaded = false, interGames = 0, interSince = 0, interLast = Date.now();
function preloadInter() {
  const I = INTERSTITIAL;
  if (platform !== 'ios' || !interAllowed || !AdMob || !I || !I.enabled || interLoaded) return;
  AdMob.prepareInterstitial({ adId: I[platform], isTesting: TEST_ADS }).then(() => { interLoaded = true; }).catch((e) => console.warn('[ads] interstitiel', e));
}

export const ads = {
  available: !!AdMob && !!REWARDED_UNITS[platform],
  ready: false,
  onChange: () => {},

  async init() {
    if (!this.available) return;
    try {
      // Consentement (RGPD) puis autorisation de suivi sur iOS
      let consent = await AdMob.requestConsentInfo();
      if (consent.isConsentFormAvailable && consent.status === 'REQUIRED') consent = await AdMob.showConsentForm();
      if (consent.canRequestAds === false) { this.available = false; this.onChange(); return; }
    } catch (e) { /* pas de formulaire configuré : on continue */ }
    try {
      if (platform === 'ios') await AdMob.requestTrackingAuthorization();
    } catch (e) { /* refus ou indisponible */ }
    try {
      await AdMob.initialize();
      AdMob.addListener('onRewardedVideoAdReward', () => { rewarded = true; });
      AdMob.addListener('onRewardedVideoAdDismissed', () => finish());
      AdMob.addListener('onRewardedVideoAdFailedToShow', () => finish());
      this.load();
      interAllowed = platform === 'ios';
      preloadInter();
    } catch (e) { this.available = false; this.onChange(); }
  },

  /** Avant chaque course : affiche parfois un interstitiel et attend sa fermeture. */
  async maybeInterstitial() {
    const I = INTERSTITIAL;
    interGames++; interSince++;
    if (platform !== 'ios' || !interAllowed || !AdMob || !I || !I.enabled) return;
    if (!interLoaded) { preloadInter(); return; }
    if (interGames <= I.skipFirstGames || interSince < I.everyNGames || Date.now() - interLast < I.minSecondsBetween * 1000) return;
    await new Promise((resolve) => {
      const hs = [];
      const done = () => { hs.forEach((h) => Promise.resolve(h).then((x) => x && x.remove && x.remove())); interLoaded = false; interSince = 0; interLast = Date.now(); preloadInter(); resolve(); };
      hs.push(AdMob.addListener('interstitialAdDismissed', done), AdMob.addListener('interstitialAdFailedToShow', done));
      AdMob.showInterstitial().catch(done);
    });
  },

  async load() {
    if (!this.available || this.ready) return;
    clearTimeout(retryTimer);
    try {
      await AdMob.prepareRewardVideoAd({ adId: REWARDED_UNITS[platform] });
      this.ready = true;
    } catch (e) {
      retryTimer = setTimeout(() => this.load(), 30000);   // pas d'annonce ou pas de réseau
    }
    this.onChange();
  },

  /** Affiche la vidéo. Résout à true si le joueur l'a regardée jusqu'à la récompense. */
  show() {
    if (!this.available || !this.ready || pending) return Promise.resolve(false);
    this.ready = false; rewarded = false;
    this.onChange();
    return new Promise((resolve) => {
      pending = resolve;
      AdMob.showRewardVideoAd().catch(() => finish());
    });
  },
};

function finish() {
  if (!pending) return;
  const resolve = pending; pending = null;
  resolve(rewarded);
  ads.load();   // prépare la vidéo suivante
}
