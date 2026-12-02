/*
 * Publicités : vidéos récompensées AdMob via @capacitor-community/admob.
 * Dans un navigateur (pas de natif), une fausse publicité de 5 s est affichée
 * pour pouvoir tester le déroulement du jeu.
 */
(function () {
  const cfg = window.LAYJOU_CONFIG.ads;
  const Cap = window.Capacitor;
  const isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  const AdMob = isNative ? Cap.Plugins.AdMob : null;
  const platform = isNative ? Cap.getPlatform() : 'web';

  const testAds = platform === 'ios' ? false : cfg.testMode;
  let interAllowed = false;
  let interLoaded = false, interGames = 0, interSince = 0, interLast = Date.now();
  function preloadInter() {
  const I = cfg.interstitial;
  if (platform !== 'ios' || !interAllowed || !AdMob || !I || !I.enabled || interLoaded) return;
  AdMob.prepareInterstitial({ adId: I[platform], isTesting: testAds }).then(() => { interLoaded = true; }).catch((e) => console.warn('[ads] interstitiel', e));
  }
  async function maybeInterstitial() {
  const I = cfg.interstitial;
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
  }

  let ready = false;      // une vidéo est préchargée
  let loading = null;     // promesse de chargement en cours
  let initDone = null;

  function adId() {
    return platform === 'ios' ? cfg.rewarded.ios : cfg.rewarded.android;
  }

  async function init() {
    if (!AdMob) return;
    if (initDone) return initDone;
    initDone = (async () => {
      try {
        await AdMob.initialize({ initializeForTesting: testAds });
        // Consentement RGPD (UMP) + suivi iOS (ATT)
        try {
          let info = await AdMob.requestConsentInfo();
          if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') {
            info = await AdMob.showConsentForm();
          }
          interAllowed = info?.canRequestAds === true;
        } catch (e) { console.warn('consent', e); }
        if (platform === 'ios') {
          try {
            const st = await AdMob.trackingAuthorizationStatus();
            if (st && st.status === 'notDetermined') await AdMob.requestTrackingAuthorization();
          } catch (e) { console.warn('att', e); }
        }
      } catch (e) { console.warn('admob init', e); }
      preload();
      preloadInter();
    })();
    return initDone;
  }

  function preload() {
    if (!AdMob || ready) return Promise.resolve(ready);
    if (loading) return loading;
    loading = AdMob.prepareRewardVideoAd({ adId: adId(), isTesting: testAds })
      .then(() => { ready = true; })
      .catch((e) => { console.warn('rewarded load', e); ready = false; })
      .then(() => { loading = null; return ready; });
    return loading;
  }

  /** Affiche une vidéo récompensée. Résout `true` si la récompense est acquise. */
  async function showRewarded() {
    if (!AdMob) return simulate();
    await init();
    if (!ready) await preload();
    if (!ready) return false;

    return new Promise((resolve) => {
      let rewarded = false, done = false;
      const handles = [];
      const finish = () => {
        if (done) return; done = true;
        handles.forEach((h) => Promise.resolve(h).then((x) => x && x.remove && x.remove()));
        ready = false;
        preload();                       // prépare la suivante
        resolve(rewarded);
      };
      handles.push(AdMob.addListener('onRewardedVideoAdReward', () => { rewarded = true; }));
      handles.push(AdMob.addListener('onRewardedVideoAdDismissed', () => setTimeout(finish, 50)));
      handles.push(AdMob.addListener('onRewardedVideoAdFailedToShow', finish));
      AdMob.showRewardVideoAd().then((r) => { if (r) rewarded = true; }).catch(finish);
    });
  }

  function simulate() {
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'sim-ad';
      el.innerHTML = '<div class="sim-ad-box"><div class="sim-ad-tag"></div><div class="sim-ad-emoji">🎬</div><div class="sim-ad-count"></div></div>';
      el.querySelector('.sim-ad-tag').textContent = t('simAd');
      document.body.appendChild(el);
      let n = 5;
      const tick = () => {
        if (n <= 0) { el.remove(); resolve(true); return; }
        el.querySelector('.sim-ad-count').textContent = t('simAdSkip', { n });
        n--; setTimeout(tick, 1000);
      };
      tick();
    });
  }

  window.Ads = { init, preload, showRewarded, isNative, maybeInterstitial };
})();
